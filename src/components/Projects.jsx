import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Code, Play } from 'lucide-react'
import { filters, profile, projects } from '../data.js'
import { prefersStill } from '../hooks.js'
import GitHubActivity from './GitHubActivity.jsx'

export default function Projects({ openDemo }) {
  const [filter, setFilter] = useState('All')
  const [at, setAt] = useState(0)
  const deck = useRef(null)
  const shown = useMemo(() => projects.filter((p) => filter === 'All' || p.tech.includes(filter)), [filter])

  // Each card turns in 3D by its distance from the middle of the deck. Scrolling stays native.
  useEffect(() => {
    const el = deck.current
    let raf = 0
    const place = () => {
      raf = 0
      const mid = el.scrollLeft + el.clientWidth / 2
      let near = 0, gap = Infinity
      ;[...el.children].forEach((card, i) => {
        const o = (card.offsetLeft + card.offsetWidth / 2 - mid) / card.offsetWidth
        const c = Math.max(-2.4, Math.min(2.4, o))
        card.style.setProperty('--o', c.toFixed(3))
        card.style.setProperty('--a', Math.abs(c).toFixed(3))
        card.style.zIndex = String(20 - Math.round(Math.abs(c) * 5))
        if (Math.abs(o) < gap) { gap = Math.abs(o); near = i }
      })
      setAt(near)
    }
    const on = () => { raf ||= requestAnimationFrame(place) }
    // open on a middle card so there is something to see on both sides
    const first = el.children[Math.min(1, Math.floor((shown.length - 1) / 2))]
    if (first) el.scrollTo({ left: first.offsetLeft + first.offsetWidth / 2 - el.clientWidth / 2, behavior: 'instant' })
    place()
    el.addEventListener('scroll', on, { passive: true })
    addEventListener('resize', on)
    return () => { cancelAnimationFrame(raf); el.removeEventListener('scroll', on); removeEventListener('resize', on) }
  }, [shown])

  const show = (i) => {
    const el = deck.current
    const card = el.children[i]
    if (card) el.scrollTo({ left: card.offsetLeft + card.offsetWidth / 2 - el.clientWidth / 2, behavior: prefersStill() ? 'auto' : 'smooth' })
  }
  const keys = (e) => {
    if (e.target !== e.currentTarget) return
    if (e.key === 'ArrowRight') { e.preventDefault(); show(Math.min(shown.length - 1, at + 1)) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(Math.max(0, at - 1)) }
  }

  return (
    <section id="projects" className="projects stage">
      <div className="wrap projects-head" data-rise>
        <div>
          <h2>Six small things that work.</h2>
          <p className="lead">Open any of them and try it right here.</p>
        </div>
        <div className="filters" role="group" aria-label="Filter projects by technology">
          {filters.map((f) => <button key={f} aria-pressed={f === filter} onClick={() => setFilter(f)}>{f}</button>)}
        </div>
      </div>

      <div className="deck-space">
      <div className="slot orbit" data-shape="ring" aria-hidden="true" />
      <div className="deck" ref={deck} tabIndex={0} role="group" aria-label="Projects, use the arrow keys to move" onKeyDown={keys}>
        {shown.map((p, i) => (
          <article key={p.slug} className={`card ${i === at ? 'front' : ''}`} onClick={() => i !== at && show(i)}>
            <img src={`/img/covers/${p.slug}.webp`} width="800" height="500" alt={`Screenshot of ${p.title}`} loading="lazy" draggable="false" />
            <div className="card-body">
              <h3>{p.title}</h3>
              <p>{p.text}</p>
              <p className="tech">{p.tech.join(', ')}</p>
              <div className="card-actions">
                <button className="key-btn lime" onClick={() => openDemo(p.slug)} aria-label={`Live demo of ${p.title}`}><Play size={16} aria-hidden="true" /> Live demo</button>
                {profile.repo && (
                  <a className="key-btn" href={`${profile.repo}/tree/main/projects/${p.slug}`} target="_blank" rel="noreferrer" aria-label={`GitHub code for ${p.title}`}>
                    <Code size={16} aria-hidden="true" /> GitHub
                  </a>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
      </div>

      <div className="deck-nav">
        <button className="key-btn" onClick={() => show(at - 1)} disabled={at === 0} aria-label="Previous project"><ArrowLeft size={18} aria-hidden="true" /></button>
        <p aria-live="polite">{at + 1} of {shown.length}</p>
        <button className="key-btn" onClick={() => show(at + 1)} disabled={at >= shown.length - 1} aria-label="Next project"><ArrowRight size={18} aria-hidden="true" /></button>
      </div>
      {profile.github && <GitHubActivity user={profile.github} />}
    </section>
  )
}
