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
const POSTGRES_HOST = readText('POSTGRES_HOST')
const POSTGRES_PORT = readPositiveInt('POSTGRES_PORT')
const POSTGRES_DB = readText('POSTGRES_DB')
const POSTGRES_USER = readText('POSTGRES_USER')
const POSTGRES_PASSWORD = readSecret('POSTGRES_PASSWORD')

if (problems.length > 0) {
  console.error('The app cannot start, the configuration is not valid:')
  problems.forEach((problem) => console.error(`  - ${problem}`))
  process.exit(1)
}

const CONNECT_TIMEOUT_MS = 3000
const RETRY_DELAY_MS = 2000

const pool = new Pool({
  host: POSTGRES_HOST,
  port: POSTGRES_PORT,
  database: POSTGRES_DB,
  user: POSTGRES_USER,
  password: POSTGRES_PASSWORD,
  connectionTimeoutMillis: CONNECT_TIMEOUT_MS,
})

pool.on('error', (err) => console.error(`Database connection error: ${err.message}`))

let databaseReady = false
let waiting = false


const waitForDatabase = async () => {
  if (waiting) {
    return
  }
  waiting = true
  while (!databaseReady) {
    try {
      await pool.query('CREATE TABLE IF NOT EXISTS pingpong (id integer PRIMARY KEY, counter bigint NOT NULL)')
      databaseReady = true
      console.log('The database is ready')
    } catch (err) {
      console.error(`The database is not ready yet: ${err.message}`)
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS))
    }
  }
  waiting = false
}

const countPing = async () => {
  const { rows } = await pool.query(
    'INSERT INTO pingpong (id, counter) VALUES (1, 1) ON CONFLICT (id) DO UPDATE SET counter = pingpong.counter + 1 RETURNING counter',
  )
  return Number(rows[0].counter) - 1
}

const getPings = async () => {
  const { rows } = await pool.query('SELECT counter FROM pingpong WHERE id = 1')
  return rows.length > 0 ? Number(rows[0].counter) : 0
}

const sendText = (res, status, text) => {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end(text)
}

// Used by the readiness probe of Kubernetes: the app is ready when the database answers.
// The table must have been created (so the app has been connected) and a new query must work now.
const HEALTH_QUERY_TIMEOUT_MS = 2500

const checkDatabase = async () => {
  if (!databaseReady) {
    throw new Error('the database is not ready yet')
  }
  await pool.query({ text: 'SELECT 1', query_timeout: HEALTH_QUERY_TIMEOUT_MS })
}

const server = http.createServer(async (req, res) => {
  // The readiness probe of Kubernetes. It does not count as a ping and it writes nothing to the log,
  // because Kubernetes asks every few seconds.
  if (req.method === 'GET' && req.url === '/healthz') {
    try {
      await checkDatabase()
      sendText(res, 200, 'ok\n')
    } catch (err) {
      sendText(res, 503, `not ready: ${err.message}\n`)
    }
    return
  }


  const isPingPong = req.method === 'GET' && req.url === '/'
  const isPings = req.method === 'GET' && req.url === '/pings'

  if (!isPingPong && !isPings) {
    sendText(res, 404, 'Not found\n')
    return
  }
  if (!databaseReady) {
    sendText(res, 503, 'The database is not ready yet\n')
    return
  }

  try {
    if (isPingPong) {
      sendText(res, 200, `pong ${await countPing()}\n`)
    } else {
      sendText(res, 200, `${await getPings()}\n`)
    }
  } catch (err) {
    console.error(`The database query failed: ${err.message}`)
    if (err.code === '42P01') {
      databaseReady = false
      waitForDatabase()
    }
    sendText(res, 503, 'The database is not available\n')
  }
})

server.listen(PORT, () => {
  console.log(`Server started in port ${PORT}`)
})

waitForDatabase()

const shutdown = () => {
  console.log('Shutting down')
  server.close(() => {
    pool.end().finally(() => process.exit(0))
  })
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)