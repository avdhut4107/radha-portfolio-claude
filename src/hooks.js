import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

export const prefersStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Writes smoothed --mx / --my (-1..1) on an element so CSS can tilt it in 3D. */
export function useTilt() {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el || prefersStill()) return
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0
    const tick = () => {
      x += (tx - x) * 0.09
      y += (ty - y) * 0.09
      el.style.setProperty('--mx', x.toFixed(4))
      el.style.setProperty('--my', y.toFixed(4))
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(tick) : 0
    }
    const move = (e) => {
      const r = el.getBoundingClientRect()
      if (r.bottom < 0 || r.top > innerHeight) return
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))
      if (!raf) raf = requestAnimationFrame(tick)
    }
    addEventListener('pointermove', move, { passive: true })
    return () => { removeEventListener('pointermove', move); cancelAnimationFrame(raf) }
  }, [])
  return ref
}

/** Adds .in to every [data-rise] element when it scrolls into view. */
export function useRise() {
  useEffect(() => {
    const els = document.querySelectorAll('[data-rise]')
    const io = new IntersectionObserver((list) => {
      for (const e of list) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) }
    }, { rootMargin: '0px 0px -12% 0px' })
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}

// The theme is kept on <html>, where index.html sets it before the first paint
const listeners = new Set()
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }
const readTheme = () => document.documentElement.dataset.theme || 'light'
const toggleTheme = () => {
  const next = readTheme() === 'dark' ? 'light' : 'dark'
  document.documentElement.dataset.theme = next
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', next === 'dark' ? '#0c4530' : '#1a7446')
  try { localStorage.setItem('theme', next) } catch { /* storage blocked */ }
  listeners.forEach((fn) => fn())
}
export const useTheme = () => [useSyncExternalStore(subscribe, readTheme, () => 'light'), toggleTheme]

export function useTyping(words) {
  const [text, setText] = useState(words[0])
  useEffect(() => {
    if (prefersStill()) return
    let w = 0, n = words[0].length, dir = -1, timer
    const step = () => {
      n += dir
      setText(words[w].slice(0, n))
      let wait = dir > 0 ? 62 : 30
      if (dir > 0 && n === words[w].length) { dir = -1; wait = 1900 }
      else if (dir < 0 && n === 0) { dir = 1; w = (w + 1) % words.length; wait = 260 }
      timer = setTimeout(step, wait)
    }
    timer = setTimeout(step, 2200)
    return () => clearTimeout(timer)
  }, [words])
  return text
}
