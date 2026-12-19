import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { request } from 'node:http'
import { server } from '../server/index.js'
import { mark, pick } from '../server/quiz.js'
import { questions } from '../server/questions.js'

let base, port
before(() => new Promise((ok) => server.listen(0, '127.0.0.1', () => { port = server.address().port; base = `http://127.0.0.1:${port}`; ok() })))
after(() => server.close())

test('quiz questions never include the answer', async () => {
  const r = await (await fetch(`${base}/api/quiz`)).json()
  assert.equal(r.questions.length, 5)
  assert.equal(new Set(r.questions.map((q) => q.id)).size, 5)
  for (const q of r.questions) assert.deepEqual(Object.keys(q).sort(), ['id', 'options', 'q'])
})
test('marking gives the right score', () => {
  const all = pick().map(({ id }) => ({ id, choice: questions.find((q) => q.id === id).answer }))
  assert.equal(mark(all).score, 5)
  all[0].choice = (all[0].choice + 1) % 4
  assert.equal(mark(all).score, 4)
})
test('bad answers are refused', async () => {
  for (const body of ['nope', '{}', 'null', JSON.stringify({ answers: [null, 1, 2, 3, 4] }), JSON.stringify({ answers: Array(5).fill({ id: 1, choice: 0 }) }), JSON.stringify({ answers: [1, 2, 3, 4, 99].map((id) => ({ id, choice: 0 })) })]) {
    const r = await fetch(`${base}/api/quiz/mark`, { method: 'POST', body })
    assert.equal(r.status, 400)
  }
})
test('files outside the site folder stay private', async () => {
  const raw = (path) => new Promise((ok) => request({ port, host: '127.0.0.1', path }, (r) => { r.resume(); ok(r.statusCode) }).end())
  for (const p of ['/../package.json', '/%2e%2e/package.json', '/..%2fpackage.json', '/..%5cserver%5cquestions.js', '/%00', '/%zz']) assert.equal(await raw(p), 404, p)
})
test('every page loads', async () => {
  for (const p of ['/', '/projects/drone-route/', '/projects/rally-score/', '/projects/neuron/', '/projects/attendance/', '/projects/contrast-coach/', '/projects/quick-quiz/', '/Radha-Upadhye-Resume.pdf', '/img/radha.webp']) {
    const r = await fetch(base + p)
    assert.equal(r.status, 200, p)
    await r.arrayBuffer()
  }
  assert.equal((await fetch(`${base}/nope`)).status, 404)
})
test('the picture for shared links is a real JPEG', async () => {
  const page = await (await fetch(`${base}/`)).text()
  const url = new URL(/property="og:image" content="([^"]+)"/.exec(page)[1])
  const r = await fetch(base + url.pathname)
  assert.equal(r.headers.get('content-type'), 'image/jpeg')
  assert.deepEqual([...new Uint8Array(await r.arrayBuffer()).slice(0, 3)], [0xff, 0xd8, 0xff])
})
