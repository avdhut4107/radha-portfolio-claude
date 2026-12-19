import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../shared.css'
import './style.css'
import { countRight, fresh, learn, predict } from './neuron.js'

const blob = (cx, cy, kind, n = 9) => Array.from({ length: n }, (_, i) => {
  const a = i * 2.4, r = 0.11 + 0.034 * i
  return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, kind }
})
const SETS = {
  'Two groups': () => [...blob(-0.45, 0.38, 0), ...blob(0.45, -0.35, 1)],
  'Impossible': () => [...blob(-0.5, 0.5, 0, 6), ...blob(0.5, -0.5, 0, 6), ...blob(0.5, 0.5, 1, 6), ...blob(-0.5, -0.5, 1, 6)]
}
const COLORS = [[211, 154, 88], [124, 193, 66]]

function App() {
  const [points, setPoints] = useState(SETS['Two groups'])
  const [kind, setKind] = useState(1)
  const [on, setOn] = useState(false)
  const [n, setN] = useState(fresh)
  const [steps, setSteps] = useState(0)
  const canvas = useRef(null)
  const live = useRef({})
  live.current = { points, n }

  useEffect(() => {
    if (!on) return
    let raf
    const tick = () => {
      setN(learn(live.current.n, live.current.points, 0.22))
      setSteps((s) => s + 1)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [on])

  // Paint what the neuron believes about every spot on the board
  useEffect(() => {
    const g = canvas.current.getContext('2d')
    const S = 60
    const im = g.createImageData(S, S)
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const p = predict(n, (i / (S - 1)) * 2 - 1, 1 - (j / (S - 1)) * 2)
      const k = (j * S + i) * 4
      for (let c = 0; c < 3; c++) im.data[k + c] = COLORS[0][c] + (COLORS[1][c] - COLORS[0][c]) * p
      im.data[k + 3] = 70 + Math.abs(p - 0.5) * 300
    }
    g.putImageData(im, 0, 0)
  }, [n])

  const add = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * 2 - 1, y = 1 - ((e.clientY - r.top) / r.height) * 2
    setPoints((p) => [...p, { x, y, kind }].slice(-120))
  }
  const restart = (next) => { setOn(false); setSteps(0); setN(fresh()); if (next) setPoints(next) }

  // the line where the neuron is exactly undecided
  const { w1, w2, b } = n
  const len = Math.hypot(w1, w2) || 1
  const mx = (-b * w1) / len ** 2, my = (-b * w2) / len ** 2
  const ux = (-w2 / len) * 4, uy = (w1 / len) * 4
  const right = countRight(n, points)
  const say = !points.length ? 'Tap the board to place some dots.'
    : right === points.length && steps > 0 ? `Learned it. All ${points.length} dots are on the right side.`
      : steps > 500 ? `Stuck at ${right} of ${points.length}. One neuron can only draw one straight line.`
        : `${right} of ${points.length} dots on the right side.`

  return (
    <>
      <header>
        <h1>Teach one neuron to tell dots apart</h1>
        <p className="hint">Tap the board to add dots, then press Learn. The line moves as the neuron corrects its mistakes.</p>
      </header>
      <div className="lab">
        <div className="board" onPointerDown={add} role="img" aria-label={`Board with ${points.length} dots`}>
          <canvas ref={canvas} width="60" height="60" />
          <svg viewBox="-1 -1 2 2">
            <line x1={mx - ux} y1={-(my - uy)} x2={mx + ux} y2={-(my + uy)} />
            {points.map((p, i) => <circle key={i} cx={p.x} cy={-p.y} r=".034" className={p.kind ? 'k1' : 'k0'} />)}
          </svg>
        </div>
        <div className="side">
          <p className="say" aria-live="polite">{say}</p>
          <div className="row">
            <button className="btn go" onClick={() => setOn(!on)} disabled={!points.length}>{on ? 'Pause' : 'Learn'}</button>
            <button className="btn" onClick={() => restart()}>Forget</button>
          </div>
          <div className="row" role="group" aria-label="Colour of the next dot">
            <button className="btn dot k1" aria-pressed={kind === 1} onClick={() => setKind(1)}>Green dots</button>
            <button className="btn dot k0" aria-pressed={kind === 0} onClick={() => setKind(0)}>Tan dots</button>
          </div>
          <div className="row">
            {Object.entries(SETS).map(([name, make]) => <button key={name} className="btn" onClick={() => restart(make())}>{name}</button>)}
            <button className="btn" onClick={() => restart([])}>Empty</button>
          </div>
          <dl>
            <div><dt>Weight 1</dt><dd>{w1.toFixed(2)}</dd></div>
            <div><dt>Weight 2</dt><dd>{w2.toFixed(2)}</dd></div>
            <div><dt>Bias</dt><dd>{b.toFixed(2)}</dd></div>
            <div><dt>Steps</dt><dd>{steps}</dd></div>
          </dl>
        </div>
      </div>
    </>
  )
}
createRoot(document.getElementById('app')).render(<App />)
