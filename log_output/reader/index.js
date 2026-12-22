const http = require('node:http')
const fs = require('node:fs')

const PORT = process.env.PORT || 3000
const LOG_FILE = process.env.LOG_FILE || '/usr/src/app/files/log.txt'
const PINGPONG_FILE = process.env.PINGPONG_FILE || '/usr/src/app/shared/pingpong.txt'

const readIfExists = async (file) => {
  try {
    return await fs.promises.readFile(file, 'utf8')
  } catch (err) {
    if (err.code === 'ENOENT') {
      return null
    }
    throw err
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method !== 'GET' || (req.url !== '/' && req.url !== '/status')) {
    res.writeHead(404, { 'Content-Type': 'text/plain' })
    res.end('Not found\n')
    return
  }

  try {
    const log = await readIfExists(LOG_FILE)
    if (log === null) {
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('No log file yet, try again in a few seconds\n')
      return
    }

    const lastLine = log.split('\n').filter(Boolean).at(-1) ?? 'No log lines yet'
    const pongs = Number.parseInt((await readIfExists(PINGPONG_FILE)) ?? '', 10)

    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end(`${lastLine}\nPing / Pongs: ${Number.isNaN(pongs) ? 0 : pongs}\n`)
  } catch (err) {
    console.error(err)
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Could not read the files\n')
  }
})

server.listen(PORT, () => {
  console.log(`Server started in port ${PORT}`)
})