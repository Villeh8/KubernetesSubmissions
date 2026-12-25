const problems = []

const readText = (name) => {
  const value = (process.env[name] ?? '').trim()
  if (!value) {
    problems.push(`${name} is not set`)
  }
  return value
}

const readUrl = (name) => {
  const text = readText(name)
  if (text) {
    try {
      new URL(text)
    } catch {
      problems.push(`${name} must be a full URL, but it is "${text}"`)
    }
  }
  return text
}

const readPositiveInt = (name) => {
  const text = readText(name)
  const value = Number(text)
  if (text && !(Number.isInteger(value) && value > 0)) {
    problems.push(`${name} must be a positive whole number, but it is "${text}"`)
  }
  return value
}

const RANDOM_ARTICLE_URL = readUrl('RANDOM_ARTICLE_URL')
const BACKEND_URL = readUrl('BACKEND_URL')
const REQUEST_TIMEOUT_MS = readPositiveInt('REQUEST_TIMEOUT_SECONDS') * 1000
const MAX_ATTEMPTS = readPositiveInt('MAX_ATTEMPTS')
const USER_AGENT = readText('USER_AGENT')

if (problems.length > 0) {
  console.error('The job cannot start, the configuration is not valid:')
  problems.forEach((problem) => console.error(`  - ${problem}`))
  process.exit(1)
}

const describe = (err) => {
  const reason = err.cause?.message || err.cause?.code
  return reason ? `${err.message} (${reason})` : err.message
}

const getRandomArticleUrl = async () => {
  const response = await fetch(RANDOM_ARTICLE_URL, {
    redirect: 'manual',
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  await response.body?.cancel()

  const location = response.headers.get('location')
  if (response.status < 300 || response.status >= 400 || !location) {
    throw new Error(`${RANDOM_ARTICLE_URL} did not answer with a redirect, the status was ${response.status}`)
  }
  return new URL(location, RANDOM_ARTICLE_URL).href
}

const createTodo = async (text) => {
  const response = await fetch(BACKEND_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  const body = await response.json().catch(() => ({}))
  return { status: response.status, body }
}

const main = async () => {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    let articleUrl
    try {
      articleUrl = await getRandomArticleUrl()
    } catch (err) {
      throw new Error(`Could not get a random article: ${describe(err)}`)
    }

    const text = `Read ${articleUrl}`
    let result
    try {
      result = await createTodo(text)
    } catch (err) {
      throw new Error(`Could not reach the backend at ${BACKEND_URL}: ${describe(err)}`)
    }
    const { status, body } = result

    if (status === 201) {
      console.log(`Created todo ${body.id}: ${body.text}`)
      return
    }
    if (status === 400) {
      console.log(`The backend did not accept "${text}" (${body.error}). Trying another article, attempt ${attempt} of ${MAX_ATTEMPTS}`)
      continue
    }
    throw new Error(`The backend answered with status ${status}: ${body.error ?? 'no message'}`)
  }
  throw new Error(`No article fit in a todo after ${MAX_ATTEMPTS} attempts`)
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(`The job failed: ${describe(err)}`)
    process.exit(1)
  },
)