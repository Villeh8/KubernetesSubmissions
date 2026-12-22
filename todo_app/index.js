const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')

const PORT = process.env.PORT || 3000
const IMAGE_DIR = process.env.IMAGE_DIR || '/usr/src/app/shared'
const IMAGE_URL = process.env.IMAGE_URL || 'https://picsum.photos/1200'
const CACHE_MS = Number(process.env.CACHE_SECONDS || 600) * 1000
const ENABLE_SHUTDOWN = process.env.ENABLE_SHUTDOWN === 'true'

const IMAGE_FILE = path.join(IMAGE_DIR, 'image.jpg')

const page = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Todo App</title>
    <style>
      body { font-family: sans-serif; max-width: 480px; margin: 2rem auto; text-align: center; color: #333; }
      img { width: 100%; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2); }
      p { color: #666; }
    </style>
  </head>
  <body>
    <h1>Todo App</h1>
    <img src="/image.jpg" alt="Random picture from Lorem Picsum">
    <p>DevOps with Kubernetes 2026</p>
  </body>
</html>
`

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