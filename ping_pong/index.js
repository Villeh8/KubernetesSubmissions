const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')

const PORT = process.env.PORT || 3000
const COUNT_FILE = process.env.COUNT_FILE || '/usr/src/app/shared/pingpong.txt'

const loadCounter = () => {
  try {
    const value = Number.parseInt(fs.readFileSync(COUNT_FILE, 'utf8'), 10)
    return Number.isNaN(value) ? 0 : value
  } catch {
    return 0
  }
}

const saveCounter = (value) => {
  const tmpFile = `${COUNT_FILE}.tmp`
  try {
    fs.mkdirSync(path.dirname(COUNT_FILE), { recursive: true })
    fs.writeFileSync(tmpFile, `${value}\n`)
    fs.renameSync(tmpFile, COUNT_FILE)
  } catch (err) {
    console.error(`Could not save the counter to ${COUNT_FILE}: ${err.message}`)
  }
}

let counter = loadCounter()

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/pingpong') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end(`pong ${counter}\n`)
    counter += 1
    saveCounter(counter)
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' })
    res.end('Not found\n')
  }
})

server.listen(PORT, () => {
  console.log(`Server started in port ${PORT}, counter starts at ${counter}`)
})