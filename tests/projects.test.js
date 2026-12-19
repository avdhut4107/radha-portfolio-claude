import test from 'node:test'
import assert from 'node:assert/strict'
import { findRoute } from '../projects/drone-route/astar.js'
import { gamePoint, newMatch, rally, serviceCourt } from '../projects/rally-score/rules.js'
import { attendance } from '../projects/attendance/calc.js'
import { contrast, fix, parse, toHex } from '../projects/contrast-coach/contrast.js'
import { countRight, fresh, learn } from '../projects/neuron/neuron.js'

// plain breadth-first search, used to prove A* really finds the shortest route
function shortest({ cols, rows, start, goal, blocked }) {
  const dist = new Map([[start, 0]]), queue = [start]
  for (const c of queue) {
    if (c === goal) return dist.get(c)
    const x = c % cols
    for (const n of [x + 1 < cols && c + 1, x > 0 && c - 1, c + cols < cols * rows && c + cols, c - cols >= 0 && c - cols]) {
      if (n === false || blocked.has(n) || dist.has(n)) continue
      dist.set(n, dist.get(c) + 1)
      queue.push(n)
    }
  }
  return null
}

test('A* matches breadth-first search on 400 random maps', () => {
  let solved = 0
  for (let k = 0; k < 400; k++) {
    const cols = 4 + (k % 17), rows = 4 + (k % 9), start = 0, goal = cols * rows - 1
    const blocked = new Set()
    for (let c = 1; c < goal; c++) if (Math.random() < 0.3) blocked.add(c)
    const map = { cols, rows, start, goal, blocked }
    const { path } = findRoute(map)
    const best = shortest(map)
    if (best === null) { assert.equal(path.length, 0); continue }
    solved++
    assert.equal(path.length - 1, best)
    for (let i = 1; i < path.length; i++) {
      const dx = Math.abs((path[i] % cols) - (path[i - 1] % cols)), dy = Math.abs(Math.floor(path[i] / cols) - Math.floor(path[i - 1] / cols))
      assert.equal(dx + dy, 1)
      assert.ok(!blocked.has(path[i]))
    }
  }
  assert.ok(solved > 50)
})

const play = (m, seq) => [...seq].reduce((s, c) => rally(s, Number(c)), m)
test('a game ends at 21 with a lead of two', () => {
  const m = play(newMatch(), '0'.repeat(20))
  assert.equal(gamePoint(m), 0)
  assert.deepEqual(rally(m, 0).games, [1, 0])
})
test('20-all goes on until a lead of two, and 30 always wins', () => {
  const deuce = play(newMatch(), '01'.repeat(20))
  assert.deepEqual(rally(deuce, 0).games, [0, 0])
  assert.deepEqual(play(deuce, '00').games, [1, 0])
  const late = play(deuce, '01'.repeat(9))
  assert.deepEqual(late.points, [29, 29])
  assert.deepEqual(rally(late, 1).games, [0, 1])
})
test('two games win the match and then scoring stops', () => {
  const m = play(newMatch(), '1'.repeat(42))
  assert.equal(m.winner, 1)
  assert.deepEqual(m.past, [[0, 21], [0, 21]])
  assert.equal(rally(m, 0), m)
})
test('serve side follows even and odd scores', () => {
  assert.equal(serviceCourt(newMatch()), 'right')
  assert.equal(serviceCourt(rally(newMatch(), 1)), 'left')
})

test('attendance answers hold for every count up to 60 classes', () => {
  for (const limit of [50, 60, 75, 80, 95]) for (let held = 0; held <= 60; held++) for (let went = 0; went <= held; went++) {
    const r = attendance(held, went, limit)
    const ok = (w, h) => w * 100 >= limit * h
    if (r.safe) {
      assert.ok(ok(went, held + r.canMiss))
      assert.ok(!ok(went, held + r.canMiss + 1))
    } else {
      assert.ok(ok(went + r.mustAttend, held + r.mustAttend))
      assert.ok(!ok(went + r.mustAttend - 1, held + r.mustAttend - 1))
    }
  }
})

test('contrast matches the WCAG reference values', () => {
  assert.equal(contrast([0, 0, 0], [255, 255, 255]), 21)
  assert.ok(Math.abs(contrast(parse('#777'), parse('#fff')) - 4.48) < 0.01)
  assert.equal(parse('#12'), null)
  assert.equal(toHex(parse('abc')), '#aabbcc')
})
test('the fix always reaches 4.5 to 1', () => {
  for (let i = 0; i < 600; i++) {
    const c = () => [0, 0, 0].map(() => Math.floor(Math.random() * 256))
    const back = c()
    assert.ok(contrast(fix(c(), back), back) >= 4.5)
  }
})

test('the neuron learns two separate groups', () => {
  const pts = [[-0.6, 0.5, 0], [-0.4, 0.3, 0], [-0.5, 0.7, 0], [0.5, -0.4, 1], [0.6, -0.6, 1], [0.3, -0.5, 1]].map(([x, y, kind]) => ({ x, y, kind }))
  let n = fresh()
  for (let i = 0; i < 2000; i++) n = learn(n, pts)
  assert.equal(countRight(n, pts), pts.length)
})
