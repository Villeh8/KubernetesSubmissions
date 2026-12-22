const http = require('node:http')
const fs = require('node:fs')

const PORT = process.env.PORT || 3000
const LOG_FILE = process.env.LOG_FILE || '/usr/src/app/files/log.txt'

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' || (req.url !== '/' && req.url !== '/status')) {
    res.writeHead(404, { 'Content-Type': 'text/plain' })
    res.end('Not found\n')
    return
  }

  fs.readFile(LOG_FILE, 'utf8', (err, content) => {
    if (err) {
      const status = err.code === 'ENOENT' ? 503 : 500
      const message = err.code === 'ENOENT' ? 'No log file yet, try again in a few seconds' : 'Could not read the log file'
      res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end(`${message}\n`)
      return
    }
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end(content)
  })
})

server.listen(PORT, () => {
  console.log(`Server started in port ${PORT}`)
})