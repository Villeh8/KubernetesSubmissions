const http = require('node:http')


const problems = []

const readPositiveInt = (name) => {
  const text = (process.env[name] ?? '').trim()
  const value = Number(text)
  if (!text) {
    problems.push(`${name} is not set`)
  } else if (!(Number.isInteger(value) && value > 0)) {
    problems.push(`${name} must be a positive whole number, but it is "${text}"`)
  }
  return value
}

const PORT = readPositiveInt('PORT')
const MAX_TODO_LENGTH = readPositiveInt('MAX_TODO_LENGTH')
const MAX_BODY_BYTES = readPositiveInt('MAX_BODY_BYTES')

if (problems.length > 0) {
  console.error('The app cannot start, the configuration is not valid:')
  problems.forEach((problem) => console.error(`  - ${problem}`))
  process.exit(1)
}

const todos = [
  { id: 1, text: 'Learn Kubernetes basics' },
  { id: 2, text: 'Deploy the application to the cluster' },
  { id: 3, text: 'Configure persistent volumes' },
]
let nextId = todos.length + 1

const httpError = (status, message) => Object.assign(new Error(message), { status })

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

const createTodo = async (req) => {
  const body = await readBody(req)

  let data
  try {
    data = JSON.parse(body)
  } catch {
    throw httpError(400, 'The body must be valid JSON')
  }

  const text = typeof data?.text === 'string' ? data.text.trim() : ''
  if (!text) {
    throw httpError(400, 'The todo text is required')
  }
  if (text.length > MAX_TODO_LENGTH) {
    throw httpError(400, `The todo can be at most ${MAX_TODO_LENGTH} characters long`)
  }

  const todo = { id: nextId, text }
  nextId += 1
  todos.push(todo)
  return todo
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.url === '/todos' && req.method === 'GET') {
      sendJson(res, 200, todos)
    } else if (req.url === '/todos' && req.method === 'POST') {
      sendJson(res, 201, await createTodo(req))
    } else {
      sendJson(res, 404, { error: 'Not found' })
    }
  } catch (err) {
    if (err.status) {
      sendJson(res, err.status, { error: err.message })
    } else {
      console.error(err)
      sendJson(res, 500, { error: 'Internal server error' })
    }
  }
})

server.listen(PORT, () => {
  console.log(`Server started in port ${PORT}`)
})