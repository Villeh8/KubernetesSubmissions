const http = require('node:http')
const fs = require('node:fs')

const PORT = process.env.PORT || 3000
const LOG_FILE = process.env.LOG_FILE || '/usr/src/app/files/log.txt'
const INFO_FILE = process.env.INFO_FILE || '/usr/src/app/config/information.txt'
const PING_PONG_URL = process.env.PING_PONG_URL || 'http://ping-pong-svc:2345/pings'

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

const getPongs = async () => {
  try {
    const response = await fetch(PING_PONG_URL, { signal: AbortSignal.timeout(3000) })
    if (!response.ok) {
      throw new Error(`status ${response.status}`)
    }
    const pongs = Number.parseInt(await response.text(), 10)
    if (Number.isNaN(pongs)) {
      throw new Error('the response is not a number')
    }
    return pongs
  } catch (err) {
    console.error(`Could not get the pongs from ${PING_PONG_URL}: ${err.message}`)
    return 'unavailable'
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
    const pongs = await getPongs()


    const fileContent = (await readIfExists(INFO_FILE))?.trim() ?? '(file not found)'
    const message = process.env.MESSAGE ?? '(not set)'

    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end(`file content: ${fileContent}\nenv variable: MESSAGE=${message}\n${lastLine}\nPing / Pongs: ${pongs}\n`)
  } catch (err) {
    console.error(err)
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Could not read the files\n')
  }
})

server.listen(PORT, () => {
  console.log(`Server started in port ${PORT}`)
})