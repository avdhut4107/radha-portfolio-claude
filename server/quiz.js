import { questions } from './questions.js'

const SIZE = 5
const byId = new Map(questions.map((q) => [q.id, q]))

export function pick(random = Math.random) {
  const pool = [...questions]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, SIZE).map(({ id, q, options }) => ({ id, q, options }))
}

/** answers: [{ id, choice }]. Returns null when the input isn't a valid quiz. */
export function mark(answers) {
  if (!Array.isArray(answers) || answers.length !== SIZE) return null
  if (new Set(answers.map((a) => a?.id)).size !== SIZE) return null
  const results = []
  for (const a of answers) {
    const q = byId.get(a.id)
    if (!q || !Number.isInteger(a.choice) || a.choice < 0 || a.choice >= q.options.length) return null
    results.push({ id: q.id, right: a.choice === q.answer, answer: q.answer, why: q.why })
  }
  return { score: results.filter((r) => r.right).length, total: SIZE, results }
}

const json = (res, code, data) => {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
  res.end(JSON.stringify(data))
  return true
}

const readBody = (req, limit = 4096) => new Promise((ok, no) => {
  let text = ''
  req.on('data', (c) => {
    text += c
    if (text.length > limit) { no(new Error('Too long')); req.destroy() }
  })
  req.on('end', () => ok(text))
  req.on('error', no)
})

/** Answers /api requests. Resolves to false for anything else. */
export async function quizApi(req, res) {
  const path = (req.url || '').split('?')[0]
  if (!path.startsWith('/api/')) return false
  if (path === '/api/quiz' && req.method === 'GET') return json(res, 200, { questions: pick() })
  if (path === '/api/quiz/mark' && req.method === 'POST') {
    let data
    try { data = JSON.parse(await readBody(req)) } catch { return json(res, 400, { error: 'Send your answers as JSON.' }) }
    const result = mark(data?.answers)
    return result ? json(res, 200, result) : json(res, 400, { error: `Answer all ${SIZE} questions first.` })
  }
  return json(res, 404, { error: 'Not found' })
}
