const http = require('node:http')
const { Pool } = require('pg')

const problems = []

const readText = (name) => {
  const value = (process.env[name] ?? '').trim()
  if (!value) {
    problems.push(`${name} is not set`)
  }
  return value
}
const readSecret = (name) => {
  const value = process.env[name] ?? ''
  if (!value) {
    problems.push(`${name} is not set`)
  }
  return value
}

const readPositiveInt = (name) => {
  const text = readText(name)
  const value = Number(text)
  if (text && !(Number.isInteger(value) && value > 0)) {
    problems.push(`${name} must be a positive whole number, but it is "${text}"`)
  }
  return value
}

const PORT = readPositiveInt('PORT')
const MAX_TODO_LENGTH = readPositiveInt('MAX_TODO_LENGTH')
const MAX_BODY_BYTES = readPositiveInt('MAX_BODY_BYTES')
const LOG_MAX_TEXT_LENGTH = readPositiveInt('LOG_MAX_TEXT_LENGTH')
const POSTGRES_HOST = readText('POSTGRES_HOST')
const POSTGRES_PORT = readPositiveInt('POSTGRES_PORT')
const POSTGRES_DB = readText('POSTGRES_DB')
const POSTGRES_USER = readText('POSTGRES_USER')
const POSTGRES_PASSWORD = readSecret('POSTGRES_PASSWORD')
const DB_CONNECT_TIMEOUT_MS = readPositiveInt('DB_CONNECT_TIMEOUT_SECONDS') * 1000
const DB_RETRY_DELAY_MS = readPositiveInt('DB_RETRY_SECONDS') * 1000

if (problems.length > 0) {
  console.error('The app cannot start, the configuration is not valid:')
  problems.forEach((problem) => console.error(`  - ${problem}`))
  process.exit(1)
}

const log = (level, fields) => {
  console.log(JSON.stringify({ time: new Date().toISOString(), level, ...fields }))
}

const clip = (value) => (value.length > LOG_MAX_TEXT_LENGTH ? `${value.slice(0, LOG_MAX_TEXT_LENGTH)}…` : value)

const pool = new Pool({
  host: POSTGRES_HOST,
  port: POSTGRES_PORT,
  database: POSTGRES_DB,
  user: POSTGRES_USER,
  password: POSTGRES_PASSWORD,
  connectionTimeoutMillis: DB_CONNECT_TIMEOUT_MS,
})

pool.on('error', (err) => log('error', { msg: 'database connection error', error: err.message }))

const httpError = (status, message) => Object.assign(new Error(message), { status })

let databaseReady = false
let waiting = false

const waitForDatabase = async () => {
  if (waiting) {
    return
  }
  waiting = true
  while (!databaseReady) {
    try {
      await pool.query('CREATE TABLE IF NOT EXISTS todos (id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, text text NOT NULL)')
      // The column "done" came later (exercise 4.5), so a table that was made before it gets it here.
      // The todos that exist are not done. Older versions of the backend keep working with the column.
      await pool.query('ALTER TABLE todos ADD COLUMN IF NOT EXISTS done boolean NOT NULL DEFAULT false')
      databaseReady = true
      log('info', { msg: 'the database is ready' })
    } catch (err) {
      log('warn', { msg: 'the database is not ready yet', error: err.message })
      await new Promise((resolve) => setTimeout(resolve, DB_RETRY_DELAY_MS))
    }
  }
  waiting = false
}

const query = async (text, params) => {
  if (!databaseReady) {
    throw httpError(503, 'The database is not ready yet')
  }
  try {
    return await pool.query(text, params)
  } catch (err) {
    log('error', { msg: 'the database query failed', error: err.message })
    if (err.code === '42P01') {
      databaseReady = false
      waitForDatabase()
    }
    throw httpError(503, 'The database is not available')
  }
}

const sendJson = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(body))
}

const readBody = (req) =>
  new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size <= MAX_BODY_BYTES) {
        chunks.push(chunk)
      }
    })
    req.on('end', () => {
      if (size > MAX_BODY_BYTES) {
        reject(httpError(413, 'The request body is too large'))
      } else {
        resolve(Buffer.concat(chunks).toString('utf8'))
      }
    })
    req.on('error', reject)
  })

const getTodos = async () => {
  const { rows } = await query('SELECT id, text, done FROM todos ORDER BY id')
  return rows
}

const createTodo = async (req, info) => {
  const body = await readBody(req)

  let data
  try {
    data = JSON.parse(body)
  } catch {
    info.body = clip(body)
    throw httpError(400, 'The body must be valid JSON')
  }

  const text = typeof data?.text === 'string' ? data.text.trim() : ''
  if (typeof data?.text === 'string') {
    info.todoLength = text.length
    info.todoText = clip(text)
  } else {
    info.body = clip(body)
  }

  if (!text) {
    throw httpError(400, 'The todo text is required')
  }
  if (text.length > MAX_TODO_LENGTH) {
    throw httpError(400, `The todo can be at most ${MAX_TODO_LENGTH} characters long`)
  }
  if (text.includes('\u0000')) {
    throw httpError(400, 'The todo text contains an invalid character')
  }

  info.msg = 'todo not saved'
  const { rows } = await query('INSERT INTO todos (text) VALUES ($1) RETURNING id, text, done', [text])
  return rows[0]
}

// Used by the readiness probe of Kubernetes: the backend is ready when the database answers.
// It does not use query() on purpose, so a failing probe (every few seconds) does not fill the log.
const HEALTH_QUERY_TIMEOUT_MS = 2500

const checkDatabase = async () => {
  if (!databaseReady) {
    throw new Error('the database is not ready yet')
  }
  await pool.query({ text: 'SELECT 1', query_timeout: HEALTH_QUERY_TIMEOUT_MS })
}

// PUT /todos/<id> with the body {"done": true} (or false) marks the todo as done (or not done)
const TODO_URL = /^\/todos\/(\d+)$/
const MAX_TODO_ID = 2147483647 // the id column is a 4-byte integer, a bigger id cannot exist

const updateTodo = async (req, info, id) => {
  info.todoId = id
  if (id > MAX_TODO_ID) {
    throw httpError(404, 'There is no todo with this id')
  }

  const body = await readBody(req)

  let data
  try {
    data = JSON.parse(body)
  } catch {
    info.body = clip(body)
    throw httpError(400, 'The body must be valid JSON')
  }

  if (typeof data?.done !== 'boolean') {
    info.body = clip(body)
    throw httpError(400, 'The field done must be true or false')
  }
  info.done = data.done

  // Stays like this if the database fails
  info.msg = 'todo not updated'
  const { rows } = await query('UPDATE todos SET done = $2 WHERE id = $1 RETURNING id, text, done', [id, data.done])
  if (rows.length === 0) {
    throw httpError(404, 'There is no todo with this id')
  }
  return rows[0]
}

const server = http.createServer(async (req, res) => {
  // The readiness probe of Kubernetes. It comes before the request logging below,
  // so the probe (every few seconds) does not write a line to the log.
  if (req.url === '/healthz' && req.method === 'GET') {
    try {
      await checkDatabase()
      sendJson(res, 200, { status: 'ok' })
    } catch (err) {
      sendJson(res, 503, { status: 'unhealthy', reason: err.message })
    }
    return
  }

  const started = process.hrtime.bigint()
  const info = {}

  res.on('finish', () => {
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info'
    log(level, {
      msg: 'request',
      method: req.method,
      path: clip(req.url),
      status: res.statusCode,
      durationMs: Math.round(Number(process.hrtime.bigint() - started) / 1e5) / 10,
      ...info,
    })
  })

  try {
    if (req.url === '/todos' && req.method === 'GET') {
      sendJson(res, 200, await getTodos())
    } else if (req.url === '/todos' && req.method === 'POST') {
      info.msg = 'todo rejected'
      const todo = await createTodo(req, info)
      info.msg = 'todo created'
      info.todoId = todo.id
      sendJson(res, 201, todo)
    } else if (req.method === 'PUT' && TODO_URL.test(req.url)) {
      info.msg = 'todo update rejected'
      const todo = await updateTodo(req, info, Number(req.url.slice('/todos/'.length)))
      info.msg = 'todo updated'
      sendJson(res, 200, todo)
    } else {
      sendJson(res, 404, { error: 'Not found' })
    }
  } catch (err) {
    if (err.status) {
      info.reason = err.message
      sendJson(res, err.status, { error: err.message })
    } else {
      log('error', { msg: 'unexpected error', error: err.stack })
      sendJson(res, 500, { error: 'Internal server error' })
    }
  }
})

server.listen(PORT, () => {
  log('info', { msg: 'server started', port: PORT })
})

waitForDatabase()

const shutdown = () => {
  log('info', { msg: 'shutting down' })
  server.close(() => {
    pool.end().finally(() => process.exit(0))
  })
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)