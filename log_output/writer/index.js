const fs = require('node:fs')
const path = require('node:path')
const { randomUUID } = require('node:crypto')

const LOG_FILE = process.env.LOG_FILE || '/usr/src/app/files/log.txt'

const randomString = randomUUID()

fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true })

const writeLine = () => {
  const line = `${new Date().toISOString()}: ${randomString}`
  fs.appendFile(LOG_FILE, `${line}\n`, (err) => {
    if (err) {
      console.error(`Could not write to ${LOG_FILE}: ${err.message}`)
      return
    }
    console.log(line)
  })
}

console.log(`Writer started, writing to ${LOG_FILE}`)
writeLine()
setInterval(writeLine, 5000)