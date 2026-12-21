const { randomUUID } = require('node:crypto')

const randomString = randomUUID()

const printLine = () => {
  console.log(`${new Date().toISOString()}: ${randomString}`)
}

printLine()
setInterval(printLine, 5000)