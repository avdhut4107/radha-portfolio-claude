import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowUp } from 'lucide-react'
import { useRise, useTheme } from './hooks.js'
import Nav from './components/Nav.jsx'
import Hero from './components/Hero.jsx'
import Desk from './components/Desk.jsx'
import Skills from './components/Skills.jsx'
import Projects from './components/Projects.jsx'
import Beyond from './components/Beyond.jsx'
import Terminal from './components/Terminal.jsx'
import Contact from './components/Contact.jsx'
import Demo from './components/Demo.jsx'
import { projects } from './data.js'

export default function App() {
  const canvas = useRef(null)
  const scene = useRef(null)
  const [theme, toggleTheme] = useTheme()
  const themeNow = useRef(theme)
  themeNow.current = theme
  const [rally, setRally] = useState({ live: false, count: 0, best: 0 })
  const [demo, setDemo] = useState(null)
  const [scrolled, setScrolled] = useState(false)
  useRise()

  // Three.js loads after the first paint, so the page is readable straight away
  useEffect(() => {
    let gone = false
    Promise.all([import('./three/scene.js'), document.fonts.load('800 150px "Archivo Variable"')])
      .then(([{ createScene }]) => {
        if (gone) return
        scene.current = createScene(canvas.current, { onRally: setRally })
        scene.current.setTheme(themeNow.current)
        canvas.current.classList.add('ready')
      })
      .catch((err) => console.warn('3D scene is off:', err.message))
    return () => { gone = true; scene.current?.dispose() }
  }, [])
  useEffect(() => { scene.current?.setTheme(theme) }, [theme])

  useEffect(() => {
    let last = scrollY
    const on = () => {
      const y = scrollY
      const end = y + innerHeight > document.documentElement.scrollHeight - 160
      if (y < innerHeight) setScrolled(false)
      else if (innerWidth >= 900 || end || y < last - 4) setScrolled(true)
      else if (y > last + 4) setScrolled(false)
      last = y
    }
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])

  const openDemo = useCallback((slug) => setDemo(projects.find((p) => p.slug === slug) || null), [])

  return (
    <>
      <a className="skip" href="#about">Skip to content</a>
      <canvas ref={canvas} id="scene" aria-hidden="true" />
      <Nav theme={theme} toggleTheme={toggleTheme} />
      <main>
        <Hero rally={rally} onHit={() => scene.current?.hit()} />
        <Desk />
        <Skills onPress={() => scene.current?.burst()} />
        <Projects openDemo={openDemo} />
        <Beyond openDemo={openDemo} />
        <Terminal openDemo={openDemo} toggleTheme={toggleTheme} theme={theme} />
        <Contact onServe={() => scene.current?.serve()} />
      </main>
      <a className={`key-btn to-top ${scrolled ? 'show' : ''}`} href="#home" aria-label="Back to top" tabIndex={scrolled ? 0 : -1}>
        <ArrowUp size={20} aria-hidden="true" />
      </a>
      <Demo project={demo} theme={theme} onClose={() => setDemo(null)} />
    </>
  )
}
