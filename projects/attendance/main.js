import { attendance } from './calc.js'

const $ = (id) => document.getElementById(id)
const SAVE = 'attendance'
const classes = (n) => `${n} ${n === 1 ? 'class' : 'classes'}`

try {
  const old = JSON.parse(localStorage.getItem(SAVE))
  if (old) for (const k of ['held', 'went', 'limit']) if (Number.isFinite(old[k])) $(k).value = old[k]
} catch { /* nothing saved yet */ }

const read = (id) => Math.min(999, Math.max(0, Math.floor(Number($(id).value) || 0)))

function draw() {
  const held = read('held'), went = read('went'), limit = read('limit')
  $('limitOut').textContent = `${limit}%`
  if (went > held) {
    $('answer').textContent = 'You can’t attend more classes than were held'
    $('why').textContent = 'Check the two numbers below.'
    $('seats').replaceChildren()
    return
  }
  const r = attendance(held, went, limit)
  document.body.dataset.state = r.safe ? (r.canMiss ? 'ok' : 'edge') : 'low'
  $('answer').textContent = held === 0 ? 'No classes yet. A perfect record!'
    : !r.safe ? `No. Attend the next ${classes(r.mustAttend)}`
      : r.canMiss === 0 ? 'Not this one. You’re right at the limit'
        : `Yes. You can miss ${classes(r.canMiss)}`
  $('why').textContent = held === 0 ? 'Add your numbers as the term goes on.'
    : `You’re at ${r.percent.toFixed(1)}%. ${r.safe ? `You need ${limit}%.` : `That brings you back to ${limit}%.`}`

  // one seat per class: filled if you went, empty if you missed it, raised if it is still to come
  const next = r.safe ? r.canMiss : r.mustAttend
  const seats = []
  const add = (n, c) => { for (let i = 0; i < n && seats.length < 160; i++) { const s = document.createElement('i'); s.className = c; s.style.setProperty('--n', seats.length); seats.push(s) } }
  add(went, 'went')
  add(held - went, 'missed')
  add(Math.min(next, 30), r.safe ? 'free' : 'must')
  $('seats').replaceChildren(...seats)
  try { localStorage.setItem(SAVE, JSON.stringify({ held, went, limit })) } catch { /* storage blocked */ }
}

for (const id of ['held', 'went', 'limit']) $(id).addEventListener('input', draw)
$('go').addEventListener('click', () => { $('held').value = read('held') + 1; $('went').value = read('went') + 1; draw() })
$('miss').addEventListener('click', () => { $('held').value = read('held') + 1; draw() })
draw()
