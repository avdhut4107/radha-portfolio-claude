import { useEffect, useRef, useState } from 'react'
import { beyond, desk, nav, profile, projects, skills } from '../data.js'
import { useTilt } from '../hooks.js'

const HELP = [
  ['about', 'who I am'], ['skills', 'what I’m learning'], ['projects', 'what I’ve built'], ['open 1', 'start a project demo'],
  ['clubs', 'life outside class'], ['contact', 'how to reach me'], ['resume', 'download my resume'], ['theme', 'switch light and dark'],
  ['go skills', 'jump to a section'], ['clear', 'empty the screen']
]

export default function Terminal({ openDemo, toggleTheme, theme }) {
  const tilt = useTilt()
  const screen = useRef(null), input = useRef(null)
  const [log, setLog] = useState([{ out: ['Hi, I’m a tiny terminal.', 'Type help, or tap a command below.'] }])
  const [value, setValue] = useState('')
  const past = useRef({ list: [], at: 0 })

  useEffect(() => { if (screen.current) screen.current.scrollTop = screen.current.scrollHeight }, [log])

  const commands = {
    help: () => HELP.map(([c, t]) => `${c.padEnd(11)}${t}`),
    about: () => [`${profile.first} ${profile.last}`, profile.course, ...desk.slice(1).map((d) => d.body)],
    skills: () => skills.map((s) => `${s.name.padEnd(11)}${'█'.repeat(s.uses)}${'░'.repeat(projects.length - s.uses)} ${s.uses} of ${projects.length}`),
    projects: () => [...projects.map((p, i) => `${i + 1}  ${p.title}`), 'Type open 1 to start the first one.'],
    open: (arg) => {
      const p = projects[Number(arg) - 1] || projects.find((q) => arg && q.slug.startsWith(arg))
      if (!p) return [`Type open and a number from 1 to ${projects.length}.`]
      openDemo(p.slug)
      return [`Opening ${p.title}`]
    },
    clubs: () => beyond.map((b) => `${b.title} (${b.kicker.toLowerCase()})`),
    contact: () => [profile.email, profile.phone, profile.linkedin],
    resume: () => {
      const a = document.createElement('a')
      a.href = profile.resume
      a.download = ''
      a.click()
      return ['Downloading my resume']
    },
    theme: () => { toggleTheme(); return [`Switched to ${theme === 'dark' ? 'light' : 'dark'} mode`] },
    go: (arg) => {
      const hit = nav.find(([l, h]) => arg && (h.slice(1).startsWith(arg) || l.toLowerCase().startsWith(arg)))
      if (!hit) return [`Try one of these: ${nav.map(([, h]) => h.slice(1)).join(', ')}.`]
      document.querySelector(hit[1])?.scrollIntoView()
      return [`Going to ${hit[0]}`]
    },
    clear: () => null
  }

  const run = (line) => {
    const text = line.trim()
    if (!text) return
    const [name, ...rest] = text.toLowerCase().split(/\s+/)
    const out = Object.hasOwn(commands, name) ? commands[name](rest.join(' ')) : [`I don’t know “${text}”. Type help to see what I can do.`]
    past.current.list.push(text)
    past.current.at = past.current.list.length
    setLog((l) => (out === null ? [] : [...l, { cmd: text, out }].slice(-30)))
    setValue('')
  }

  const keys = (e) => {
    const h = past.current
    if (e.key === 'ArrowUp' && h.list.length) { e.preventDefault(); h.at = Math.max(0, h.at - 1); setValue(h.list[h.at]) }
    if (e.key === 'ArrowDown' && h.list.length) { e.preventDefault(); h.at = Math.min(h.list.length, h.at + 1); setValue(h.list[h.at] || '') }
    if (e.key === 'Tab' && value) {
      const m = Object.keys(commands).find((c) => c.startsWith(value.toLowerCase()) && c !== value)
      if (m) { e.preventDefault(); setValue(m) }
    }
  }

  return (
    <section id="terminal" className="term-section stage">
      <div className="wrap term-grid">
        <div className="term-side">
          <div data-rise>
            <h2>Rather type than scroll?</h2>
            <p className="lead">Ask for anything on this page with a command.</p>
          </div>
          <div className="slot term-slot" data-shape="brain" aria-hidden="true" />
        </div>
        <div className="term-tilt" ref={tilt}>
          <div className="term">
            <div className="term-screen" ref={screen} role="log" aria-label="Terminal output" tabIndex={0}>
              {log.map((l, i) => (
                <div key={i}>
                  {l.cmd && <p className="cmd">{l.cmd}</p>}
                  <pre>{l.out.join('\n')}</pre>
                </div>
              ))}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); run(value) }}>
              <label htmlFor="cmd" className="sr-only">Type a command</label>
              <input id="cmd" ref={input} value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={keys} autoComplete="off" autoCapitalize="off" spellCheck="false" placeholder="help" />
              <button type="submit">Run</button>
            </form>
            <div className="term-keys">
              {['help', 'about', 'skills', 'projects', 'open 1', 'contact'].map((c) => <button key={c} type="button" onClick={() => run(c)}>{c}</button>)}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
