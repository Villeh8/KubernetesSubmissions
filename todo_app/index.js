const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')


const problems = []

const readText = (name) => {
  const value = (process.env[name] ?? '').trim()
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
const IMAGE_DIR = readText('IMAGE_DIR')
const IMAGE_URL = readText('IMAGE_URL')
const CACHE_MS = readPositiveInt('CACHE_SECONDS') * 1000
const BACKEND_URL = readText('BACKEND_URL')
const MAX_TODO_LENGTH = readPositiveInt('MAX_TODO_LENGTH')
const ENABLE_SHUTDOWN = process.env.ENABLE_SHUTDOWN === 'true'

if (problems.length > 0) {
  console.error('The app cannot start, the configuration is not valid:')
  problems.forEach((problem) => console.error(`  - ${problem}`))
  process.exit(1)
}

const IMAGE_FILE = path.join(IMAGE_DIR, 'image.jpg')

const escapeAttribute = (text) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')


const renderPage = () => `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Todo App</title>
    <style>
      body { font-family: sans-serif; max-width: 600px; margin: 2rem auto; padding: 0 1rem; text-align: center; color: #333; }
      img { width: 220px; height: 220px; object-fit: cover; border-radius: 12px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2); }
      form { display: flex; justify-content: center; gap: 0.75rem; margin: 2rem 0 0.5rem; }
      input { flex: 1; max-width: 400px; padding: 0.7rem; font-size: 1rem; border: 2px solid #ccc; border-radius: 4px; }
      input:focus { outline: none; border-color: #4caf50; }
      button { padding: 0.7rem 1.4rem; font-size: 1rem; color: #fff; background: #4caf50; border: none; border-radius: 4px; cursor: pointer; }
      button:hover { background: #43a047; }
      #message { color: #c62828; min-height: 1.2rem; margin: 0 0 1rem; }
      ul { list-style: none; padding: 0; text-align: left; }
      li { padding: 1rem; margin-bottom: 0.75rem; background: #fafafa; border-left: 4px solid #4caf50; border-radius: 4px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15); overflow-wrap: anywhere; }
    </style>
  </head>
  <body data-backend-url="${escapeAttribute(BACKEND_URL)}">
    <h1>Todo App</h1>
    <img src="/image.jpg" alt="Random picture from Lorem Picsum">
    <form id="todo-form">
      <input type="text" name="todo" maxlength="${MAX_TODO_LENGTH}" placeholder="Enter a new todo (max ${MAX_TODO_LENGTH} characters)" autocomplete="off" required>
      <button type="submit">Send</button>
    </form>
    <p id="message"></p>
    <h2>Todos</h2>
    <ul id="todo-list"></ul>
    <script>
      const backendUrl = document.body.dataset.backendUrl
      const form = document.getElementById('todo-form')
      const input = form.elements.todo
      const list = document.getElementById('todo-list')
      const message = document.getElementById('message')

      const render = (todos) => {
        list.replaceChildren(...todos.map((todo) => {
          const item = document.createElement('li')
          item.textContent = todo.text
          return item
        }))
      }

      const loadTodos = async () => {
        const response = await fetch(backendUrl)
        if (!response.ok) {
          throw new Error('The server answered with status ' + response.status)
        }
        render(await response.json())
      }

      form.addEventListener('submit', async (event) => {
        event.preventDefault()
        message.textContent = ''
        try {
          const response = await fetch(backendUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: input.value }),
          })
          if (!response.ok) {
            const body = await response.json().catch(() => ({}))
            throw new Error(body.error || 'The server answered with status ' + response.status)
          }
          input.value = ''
          await loadTodos()
        } catch (err) {
          message.textContent = 'Could not create the todo: ' + err.message
        }
      })

      loadTodos().catch((err) => {
        message.textContent = 'Could not load the todos: ' + err.message
      })
    </script>
  </body>
</html>
`

const page = renderPage()

const statOrNull = async (file) => {
  try {
    return await fs.promises.stat(file)
  } catch (err) {
    if (err.code === 'ENOENT') {
      return null
    }
    throw err
  }
}

const downloadImage = async () => {
  const response = await fetch(IMAGE_URL)
  if (!response.ok) {
    throw new Error(`Image request failed with status ${response.status}`)
  }
  const data = Buffer.from(await response.arrayBuffer())

  await fs.promises.mkdir(IMAGE_DIR, { recursive: true })
  const tmpFile = `${IMAGE_FILE}.tmp`
  await fs.promises.writeFile(tmpFile, data)
  await fs.promises.rename(tmpFile, IMAGE_FILE)
  console.log(`Fetched a new image (${data.length} bytes)`)
}

let refreshing = null

const refreshImage = () => {
  if (!refreshing) {
    refreshing = downloadImage().finally(() => {
      refreshing = null
    })
  }
  return refreshing
}


const getImage = async () => {
  const stats = await statOrNull(IMAGE_FILE)
  if (!stats) {
    await refreshImage()
  } else if (Date.now() - stats.mtimeMs > CACHE_MS) {
    refreshImage().catch((err) => console.error(`Could not refresh the image: ${err.message}`))
  }
  return fs.promises.readFile(IMAGE_FILE)
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(page)
  } else if (req.method === 'GET' && req.url === '/image.jpg') {
    try {
      const image = await getImage()
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-cache' })
      res.end(image)
    } catch (err) {
      console.error(`Could not serve the image: ${err.message}`)
      res.writeHead(502, { 'Content-Type': 'text/plain' })
      res.end('Could not get an image\n')
    }
  } else if (ENABLE_SHUTDOWN && req.method === 'POST' && req.url === '/shutdown') {
    console.log('Shutdown requested, exiting')
    res.writeHead(200, { 'Content-Type': 'text/plain' })
    res.end('Shutting down\n', () => process.exit(1))
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' })
    res.end('Not found\n')
  }
})

server.listen(PORT, () => {
  console.log(`Server started in port ${PORT}`)
})