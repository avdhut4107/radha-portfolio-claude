import { ArrowUpRight } from 'lucide-react'
import { beyond } from '../data.js'

export default function Beyond({ openDemo }) {
  return (
    <section id="beyond" className="beyond">
      <div className="wrap" data-rise><h2>Beyond class</h2></div>
      {beyond.map((b) => (
        <div key={b.id} className="stage beyond-step">
          <div className="wrap beyond-grid">
            <div className="beyond-text" data-rise>
              <p className="label">{b.kicker}</p>
              <h3>{b.title}</h3>
              <p className="lead">{b.text}</p>
              {b.action.demo
                ? <button className="key-btn" onClick={() => openDemo(b.action.demo)}>{b.action.label} <ArrowUpRight size={18} aria-hidden="true" /></button>
                : <a className="key-btn" href={b.action.href}>{b.action.label} <ArrowUpRight size={18} aria-hidden="true" /></a>}
            </div>
            <div className="slot spin" data-shape={b.shape} role="img" aria-label={`3D ${b.id === 'gdg' ? 'GDG letters' : b.shape}`}>
              <span aria-hidden="true">Drag to turn</span>
            </div>
          </div>
        </div>
      ))}
    </section>
  )
}
