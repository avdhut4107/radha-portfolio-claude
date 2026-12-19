import { useEffect, useRef, useState } from 'react'
import { desk, profile } from '../data.js'
import { prefersStill, useTilt } from '../hooks.js'
import DepthPhoto from './DepthPhoto.jsx'

const WIDE = { x: 0.5, y: 0.6, zoom: 0 }

export default function Desk() {
  const tilt = useTilt()
  const list = useRef(null)
  const [active, setActive] = useState(-1)

  // The note nearest the reading line decides where the camera looks
  useEffect(() => {
    const on = () => {
      const line = innerHeight * (innerWidth < 900 ? 0.78 : 0.6)
      let now = -1
      ;[...list.current.children].forEach((el, i) => { if (el.getBoundingClientRect().top < line) now = i })
      setActive(now)
    }
    on()
    addEventListener('scroll', on, { passive: true })
    addEventListener('resize', on)
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on) }
  }, [])

  const goTo = (id) => document.getElementById(`desk-${id}`)?.scrollIntoView({ behavior: prefersStill() ? 'auto' : 'smooth', block: innerWidth < 900 ? 'end' : 'center' })

  return (
    <section id="about" className="desk stage">
      <div className="slot full" data-shape="field" aria-hidden="true" />
      <div className="wrap desk-grid">
        <div className="desk-photo" ref={tilt}>
          <div className="desk-frame">
            <DepthPhoto
              src="/img/desk.webp" depth="/img/desk-depth.webp"
              alt="A study desk in a library with a laptop, an open book, a notebook and a bookmark"
              view={active < 0 ? WIDE : desk[active]} pins={desk} active={active} onPin={goTo}
            />
          </div>
        </div>
        <div className="desk-text">
          <div className="desk-intro" data-rise>
            <h2>My story, told by one desk.</h2>
            <p className="lead">Keep scrolling, or tap anything on the table.</p>
          </div>
          <ol ref={list}>
            {desk.map((d, i) => (
              <li key={d.id} id={`desk-${d.id}`} className={i === active ? 'on' : ''}>
                <p className="label">{d.label}</p>
                <h3>{d.title}</h3>
                <p>{d.body}{d.id === 'now' && profile.college && ` I study at ${profile.college}.`}</p>
                {d.marks && (
                  <dl className="marks">
                    {d.marks.map((m) => (
                      <div key={m.label} style={{ '--v': m.value / 100 }}>
                        <dt>{m.label}</dt>
                        <dd>{m.text}</dd>
                        <i aria-hidden="true" />
                      </div>
                    ))}
                  </dl>
                )}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
