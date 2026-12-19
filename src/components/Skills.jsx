import { useState } from 'react'
import { projects, skills } from '../data.js'
import { useTilt } from '../hooks.js'

// Keycaps and the keyboard base are stacks of thin layers, which gives them solid 3D edges
const LAYERS = [0, 1, 2, 3, 4]
const ROWS = [skills.slice(0, 3), skills.slice(3, 6), skills.slice(6)]

export default function Skills({ onPress }) {
  const [at, setAt] = useState(3)
  const tilt = useTilt()
  const press = (i) => { setAt(i); onPress() }

  return (
    <section id="skills" className="skills stage">
      <div className="wrap skills-grid">
        <div className="skills-text">
          <div data-rise>
            <h2><span>Press a key.</span> <span>Watch it build.</span></h2>
            <p className="lead">These are the tools I’m learning. Each bar counts how many of my {projects.length} projects use it.</p>
          </div>
          <ul className="skill-list" data-rise>
            {skills.map((s, i) => (
              <li key={s.name}>
                <button aria-pressed={i === at} onClick={() => press(i)}>
                  <b>{s.name}</b>
                  <span className="bar" style={{ '--v': s.uses / projects.length }} aria-hidden="true"><i /></span>
                  <small>{s.uses} of {projects.length}</small>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="skills-show" ref={tilt}>
          <div className="slot skills-slot" data-shape={skills[at].shape} aria-hidden="true" />
          <p className="skill-note" aria-live="polite">{skills[at].text}</p>
          <div className="kb-scene">
            <div className="kb">
              {LAYERS.map((n) => <span key={n} className="plate" style={{ '--i': n }} aria-hidden="true" />)}
              {ROWS.map((row, r) => (
                <div className="kb-row" key={r}>
                  {row.map((s) => {
                    const i = skills.indexOf(s)
                    return (
                      <button key={s.name} className="keycap" style={{ '--w': s.width }} aria-pressed={i === at} onClick={() => press(i)}>
                        {LAYERS.map((n) => <span key={n} style={{ '--i': n }} aria-hidden="true" />)}
                        <span style={{ '--i': LAYERS.length }}>{s.name}</span>
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
