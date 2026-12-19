import { gamePoint, newMatch, rally, serviceCourt } from './rules.js'

const $ = (s) => document.querySelector(s)
const sides = [...document.querySelectorAll('.side')]
const names = [$('#n0'), $('#n1')]
let history = [newMatch()]

const name = (i) => names[i].value.trim() || (i ? 'Right' : 'Left')

function draw(scored) {
  const m = history.at(-1)
  const [a, b] = m.points
  sides.forEach((el, i) => {
    const num = el.querySelector('.num')
    num.textContent = m.points[i]
    if (scored === i) num.animate([{ transform: 'rotateX(-90deg)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' })
    el.querySelector('.games').textContent = `${m.games[i]} ${m.games[i] === 1 ? 'game' : 'games'}`
    el.setAttribute('aria-label', `Point to ${name(i)}. ${m.points[i]} points`)
    el.disabled = m.winner !== null
  })
  const s = $('.server')
  s.dataset.side = m.server
  s.dataset.court = serviceCourt(m)
  s.hidden = m.winner !== null

  const gp = gamePoint(m)
  const fresh = history.length === 1
  $('#title').textContent = m.winner !== null ? `${name(m.winner)} wins the match`
    : gp !== null ? `${m.games[gp] === 1 ? 'Match' : 'Game'} point for ${name(gp)}`
      : fresh ? 'Tap a side when they win the rally'
        : a === 0 && b === 0 ? `Game ${m.past.length + 1}. ${name(m.server)} serves first`
          : `${name(m.server)} serves from the ${serviceCourt(m)}`
  $('#note').textContent = a >= 20 && b >= 20 && m.winner === null ? 'Keep going until someone leads by two, or reaches 30.'
    : Math.max(a, b) === 11 && m.winner === null ? 'Someone has 11, so take a one-minute break.'
      : 'First to 21, and you must lead by two.'
  $('#past').textContent = m.past.length ? `Finished games: ${m.past.map((p) => p.join('-')).join(', ')}` : ''
  $('#undo').disabled = fresh
}

sides.forEach((el, i) => el.addEventListener('click', () => { history.push(rally(history.at(-1), i)); draw(i) }))
names.forEach((n) => n.addEventListener('input', () => draw()))
$('#undo').addEventListener('click', () => { if (history.length > 1) history.pop(); draw() })
$('#new').addEventListener('click', () => { history = [newMatch()]; draw() })
draw()
