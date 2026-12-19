import { ArrowDown, Mail } from 'lucide-react'
import { profile } from '../data.js'
import { useTilt, useTyping } from '../hooks.js'
import Court from './Court.jsx'

export default function Hero({ rally, onHit }) {
  const ref = useTilt()
  const typed = useTyping(profile.roles)
  const note = rally.live
    ? `Rally: ${rally.count}`
    : rally.count > 0
      ? `You hit ${rally.count}. Best: ${rally.best}`
      : rally.best > 0 ? `Your best rally: ${rally.best}` : 'Tap the shuttlecock. Keep it in the air.'

  return (
    <section id="home" className="hero stage" data-rally ref={ref}>
      <Court />
      <img className="hero-photo" src="/img/radha.webp" width="1181" height="1280" alt="Radha Upadhye, wearing round glasses and a black blazer" fetchPriority="high" />
      <h1 className="hero-name"><span>{profile.first}</span> <span>{profile.last}</span></h1>
      <div className="slot hero-slot" data-shape="shuttle" aria-hidden="true" />

      <button className="rally" onClick={onHit} aria-live="polite">{note}</button>

      <div className="hero-foot">
        <div className="hero-say">
          <p className="typing"><span className="sr-only">{profile.roles.join(', ')}</span><span aria-hidden="true">{typed}<i /></span></p>
          <p className="hero-intro">{profile.intro}</p>
        </div>
        <div className="hero-side">
          <p className="hero-status">{profile.status}</p>
          <div className="hero-actions">
            <a className="key-btn lime" href="#projects">View projects <ArrowDown size={18} aria-hidden="true" /></a>
            <a className="key-btn" href="#contact">Contact me <Mail size={18} aria-hidden="true" /></a>
          </div>
        </div>
      </div>
    </section>
  )
}
