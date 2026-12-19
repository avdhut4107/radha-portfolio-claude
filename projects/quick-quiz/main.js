// The browser only ever gets questions. Answers are checked by server/quiz.js.
const app = document.getElementById('app')
let questions = [], choices = [], at = 0

const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props)
  n.append(...kids)
  return n
}
const button = (text, cls, onclick) => el('button', { className: `btn ${cls}`, textContent: text, onclick })

const ask = async (url, options) => {
  const r = await fetch(url, options)
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'The quiz server didn’t answer.')
  return r.json()
}
const sorry = (err, again) => app.replaceChildren(
  el('h1', { textContent: 'The quiz couldn’t load' }),
  el('p', { className: 'hint', textContent: `${err.message} Check your connection and try again.` }),
  el('div', { className: 'row' }, button('Try again', 'go', again))
)

async function start() {
  try {
    ({ questions } = await ask('/api/quiz'))
    choices = []
    at = 0
    draw()
  } catch (err) { sorry(err, start) }
}

function draw() {
  const q = questions[at]
  const card = el('div', { className: 'card' },
    el('p', { className: 'hint', textContent: `Question ${at + 1} of ${questions.length}` }),
    el('h1', { textContent: q.q, tabIndex: -1 }),
    el('div', { className: 'options' }, ...q.options.map((o, i) => button(o, '', () => {
      choices.push({ id: q.id, choice: i })
      at++
      if (at < questions.length) draw()
      else finish()
    })))
  )
  app.replaceChildren(card)
  if (at) card.querySelector('h1').focus()
}

async function finish() {
  try {
    const r = await ask('/api/quiz/mark', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ answers: choices }) })
    const title = r.score === r.total ? 'Full marks!' : r.score >= 3 ? `${r.score} out of ${r.total}. Nicely done` : `${r.score} out of ${r.total}. Read the notes and go again`
    const h = el('h1', { textContent: title, tabIndex: -1 })
    app.replaceChildren(h,
      el('ul', { className: 'review' }, ...r.results.map((x) => {
        const q = questions.find((k) => k.id === x.id)
        const mine = choices.find((k) => k.id === x.id).choice
        return el('li', { className: x.right ? 'ok' : 'no' },
          el('b', { textContent: x.right ? 'Right' : 'Wrong' }),
          el('div', {}, el('p', { className: 'q', textContent: q.q }),
            el('p', { textContent: x.right ? x.why : `You picked ${q.options[mine]}. The answer is ${q.options[x.answer]}. ${x.why}` })))
      })),
      el('div', { className: 'row' }, button('Play again', 'go', start))
    )
    h.focus()
  } catch (err) { sorry(err, finish) }
}
start()
