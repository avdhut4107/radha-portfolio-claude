import { useEffect, useState } from 'react'
import { Menu, Moon, Sun, X } from 'lucide-react'
import { nav, profile } from '../data.js'

export default function Nav({ theme, toggleTheme }) {
  const [open, setOpen] = useState(false)
  const [here, setHere] = useState('')

  useEffect(() => {
    const on = () => {
      let id = ''
      for (const [, h] of nav) {
        const el = document.querySelector(h)
        if (el && el.getBoundingClientRect().top < innerHeight * 0.45) id = h
      }
      setHere(id)
    }
    on()
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])
  useEffect(() => {
    if (!open) return
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [open])

  return (
    <header className="nav">
      <a className="nav-name" href="#home" onClick={() => setOpen(false)}>{profile.first} {profile.last}</a>
      <nav id="menu" className={open ? 'open' : ''} aria-label="Main">
        {nav.map(([label, href]) => (
          <a key={href} href={href} aria-current={here === href ? 'true' : undefined} onClick={() => setOpen(false)}>{label}</a>
        ))}
      </nav>
      <button className="icon-btn" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
        {theme === 'dark' ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
      </button>
      <button className="icon-btn menu-btn" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="menu" aria-label={open ? 'Close menu' : 'Open menu'}>
        {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
      </button>
    </header>
  )
}
