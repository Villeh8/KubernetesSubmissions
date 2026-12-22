const http = require('node:http')
const { randomUUID } = require('node:crypto')

const PORT = process.env.PORT || 3000

const randomString = randomUUID()

const getStatus = () => `${new Date().toISOString()}: ${randomString}`

const printLine = () => {
  console.log(getStatus())
}

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && (req.url === '/' || req.url === '/status')) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end(`${getStatus()}\n`)
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' })
    res.end('Not found\n')
  }
})

server.listen(PORT, () => {
  console.log(`Server started in port ${PORT}`)
})

printLine()
setInterval(printLine, 5000)