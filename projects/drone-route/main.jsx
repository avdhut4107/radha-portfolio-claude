import { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../shared.css'
import './style.css'
import { findRoute } from './astar.js'

const narrow = innerWidth < 640
const COLS = narrow ? 12 : 20
const ROWS = narrow ? 13 : 12
const START = COLS * Math.floor(ROWS / 2) + 1
const GOAL = COLS * Math.floor(ROWS / 2) + COLS - 2
const still = matchMedia('(prefers-reduced-motion: reduce)').matches

// A first map with two walls, so there is something to solve right away
const firstMap = () => {
  const s = new Set()
  const a = Math.floor(COLS * 0.35), b = Math.floor(COLS * 0.65)
  for (let r = 1; r < ROWS - 2; r++) s.add(r * COLS + a)
  for (let r = 3; r < ROWS; r++) s.add(r * COLS + b)
  return s
}

function App() {
  const [blocked, setBlocked] = useState(firstMap)
  const [start, setStart] = useState(START)
  const [goal, setGoal] = useState(GOAL)
  const [seen, setSeen] = useState(new Map())
  const [path, setPath] = useState([])
  const [drone, setDrone] = useState(START)
  const [say, setSay] = useState('Drag on the map to draw a no-fly zone. Drag the drone or the pad to move them.')
  const [cursor, setCursor] = useState(null)
  const timers = useRef([])
  const brush = useRef(null)

  const reset = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setSeen(new Map())
    setPath([])
  }, [])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  useEffect(() => { setDrone(start) }, [start, blocked, goal])

  const fly = () => {
    reset()
    setDrone(start)
    const { path: route, visited } = findRoute({ cols: COLS, rows: ROWS, start, goal, blocked })
    const gap = still ? 0 : Math.min(16, 1500 / visited.length)
    const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))
    setSay('Searching')
    setSeen(new Map(visited.map((c, i) => [c, i * gap])))
    const t0 = visited.length * gap + 250
    later(() => {
      setPath(route)
      setSay(route.length ? `Shortest route: ${route.length - 1} steps. I checked ${visited.length} squares to find it.` : 'No safe route. Erase part of a zone and try again.')
    }, t0)
    route.forEach((c, i) => later(() => setDrone(c), still ? t0 : t0 + 250 + i * 95))
  }

  const paint = (cell) => {
    const b = brush.current
    if (!b || cell === b.last) return
    b.last = cell
    if (b.mode === 'start') { if (cell !== goal && !blocked.has(cell)) { reset(); setStart(cell) } return }
    if (b.mode === 'goal') { if (cell !== start && !blocked.has(cell)) { reset(); setGoal(cell) } return }
    if (cell === start || cell === goal) return
    reset()
    setBlocked((s) => { const n = new Set(s); n[b.mode === 'add' ? 'add' : 'delete'](cell); return n })
  }
  const cellAt = (e) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-c]')
    return el ? Number(el.dataset.c) : null
  }
  const down = (e) => {
    const c = cellAt(e)
    if (c === null) return
    e.currentTarget.setPointerCapture(e.pointerId)
    brush.current = { mode: c === start ? 'start' : c === goal ? 'goal' : blocked.has(c) ? 'erase' : 'add', last: null }
    paint(c)
  }
  const move = (e) => { if (brush.current) { const c = cellAt(e); if (c !== null) paint(c) } }
  const up = () => { brush.current = null }

  const keys = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLS, ArrowUp: -COLS }[e.key]
    if (step) {
      e.preventDefault()
      setCursor((c) => { const n = (c ?? start) + step; return n >= 0 && n < COLS * ROWS ? n : c })
    }
    if (e.key === ' ' && cursor !== null) {
      e.preventDefault()
      brush.current = { mode: blocked.has(cursor) ? 'erase' : 'add', last: null }
      paint(cursor)
      brush.current = null
    }
  }
  const random = () => {
    reset()
    const n = new Set()
    for (let c = 0; c < COLS * ROWS; c++) if (c !== start && c !== goal && Math.random() < 0.26) n.add(c)
    setBlocked(n)
    setSay('New map. Find the route.')
  }
  const clear = () => { reset(); setBlocked(new Set()); setSay('Empty sky. Draw some no-fly zones.') }

  const onPath = new Set(path)
  const place = (c) => ({ '--x': c % COLS, '--y': Math.floor(c / COLS) })
  return (
    <>
      <header>
        <h1>Find the drone a safe way home</h1>
        <p className="say hint" aria-live="polite">{say}</p>
      </header>
      <div className="sky">
        <div className="map" style={{ '--cols': COLS, '--rows': ROWS }} role="application" tabIndex={0}
          aria-label="Map. Use the arrow keys to move and space to draw or erase a no-fly square."
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={keys} onBlur={() => setCursor(null)}>
          {Array.from({ length: COLS * ROWS }, (_, c) => (
            <i key={c} data-c={c} style={seen.has(c) ? { '--d': `${seen.get(c)}ms` } : undefined}
              className={[blocked.has(c) && 'no', seen.has(c) && 'seen', onPath.has(c) && 'path', cursor === c && 'cur'].filter(Boolean).join(' ')} />
          ))}
          <span className="pad" style={place(goal)} />
          <span className="drone" style={place(drone)}><svg viewBox="0 0 40 40"><g stroke="currentColor" strokeWidth="3"><path d="M10 10l20 20M30 10L10 30" /></g><rect x="13" y="13" width="14" height="14" rx="4" fill="currentColor" /><g className="rotors"><circle cx="9" cy="9" r="7" /><circle cx="31" cy="9" r="7" /><circle cx="9" cy="31" r="7" /><circle cx="31" cy="31" r="7" /></g></svg></span>
        </div>
      </div>
      <div className="row">
        <button className="btn go" onClick={fly}>Find route</button>
        <button className="btn" onClick={random}>Random map</button>
        <button className="btn" onClick={clear}>Clear map</button>
      </div>
    </>
  )
}
createRoot(document.getElementById('app')).render(<App />)
