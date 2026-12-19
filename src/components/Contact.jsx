import { useState } from 'react'
import { Download, Link, Mail, MessageCircle, Phone } from 'lucide-react'
import { profile } from '../data.js'
import { useTilt } from '../hooks.js'
import Court from './Court.jsx'

const check = {
  name: (v) => (v.trim().length < 2 ? 'Enter your name.' : ''),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter an email like name@example.com.'),
  message: (v) => (v.trim().length < 10 ? 'Write at least 10 characters.' : '')
}
const enc = encodeURIComponent

export default function Contact({ onServe }) {
  const tilt = useTilt()
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState(null)
  const [copied, setCopied] = useState(false)

  const subject = `Hello from ${form.name.trim()}`
  const body = `${form.message.trim()}\n\n${form.name.trim()}\n${form.email.trim()}`
  const gmail = `https://mail.google.com/mail/?view=cm&to=${profile.email}&su=${enc(subject)}&body=${enc(body)}`

  const set = (k) => (e) => {
    const v = e.target.value
    setForm((f) => ({ ...f, [k]: v }))
    if (errors[k]) setErrors((x) => ({ ...x, [k]: check[k](v) }))
  }
  const blur = (k) => (e) => {
    const v = e.target.value
    if (v) setErrors((x) => ({ ...x, [k]: check[k](v) }))
  }
  const send = (how) => {
    const bad = Object.fromEntries(Object.entries(check).map(([k, fn]) => [k, fn(form[k])]).filter(([, m]) => m))
    setErrors(bad)
    const first = Object.keys(bad)[0]
    if (first) { document.getElementById(`f-${first}`).focus(); return }
    onServe()
    setCopied(false)
    setSent(how)
    if (how === 'whatsapp') window.open(`https://wa.me/${profile.phoneRaw}?text=${enc(body)}`, '_blank', 'noopener')
    else window.location.href = `mailto:${profile.email}?subject=${enc(subject)}&body=${enc(body)}`
  }
  const copy = () => navigator.clipboard.writeText(body).then(() => setCopied(true), () => setCopied(false))

  const field = (k, label, props) => {
    const Tag = k === 'message' ? 'textarea' : 'input'
    return (
      <div className="field">
        <label htmlFor={`f-${k}`}>{label}</label>
        <Tag id={`f-${k}`} value={form[k]} onChange={set(k)} onBlur={blur(k)} aria-invalid={Boolean(errors[k])} aria-describedby={errors[k] ? `e-${k}` : undefined} {...props} />
        {errors[k] && <p className="error" id={`e-${k}`}>{errors[k]}</p>}
      </div>
    )
  }

  return (
    <section id="contact" className="contact stage" ref={tilt}>
      <Court />
      <div className="wrap contact-grid">
        <div className="contact-text">
          <h2>Your serve.</h2>
          <p className="lead">Tell me about your club, a project or an idea. I’d love to hear it.</p>
          <ul className="reach">
            <li><a href={`mailto:${profile.email}`}><Mail size={20} aria-hidden="true" /> {profile.email}</a></li>
            <li><a href={`tel:+${profile.phoneRaw}`}><Phone size={20} aria-hidden="true" /> {profile.phone}</a></li>
            <li><a href={profile.linkedin} target="_blank" rel="noreferrer"><Link size={20} aria-hidden="true" /> LinkedIn profile</a></li>
          </ul>
          <a className="key-btn lime" href={profile.resume} download>Download resume <Download size={18} aria-hidden="true" /></a>
        </div>
        <div className="slot contact-slot" data-shape="shuttle" aria-hidden="true" />
        <form className="contact-form" noValidate onSubmit={(e) => { e.preventDefault(); send('email') }}>
          {field('name', 'Your name', { autoComplete: 'name' })}
          {field('email', 'Your email', { type: 'email', autoComplete: 'email', inputMode: 'email' })}
          {field('message', 'Message', { rows: 5 })}
          <div className="form-actions">
            <button className="key-btn lime" type="submit">Send email <Mail size={18} aria-hidden="true" /></button>
            <button className="key-btn" type="button" onClick={() => send('whatsapp')}>Send on WhatsApp <MessageCircle size={18} aria-hidden="true" /></button>
          </div>
          <div role="status">
            {sent && (
              <p className="sent">
                {sent === 'email' ? 'Your message is ready in your email app. Press send there.' : 'Your message is ready in WhatsApp. Press send there.'}{' '}
                Nothing opened? <a href={gmail} target="_blank" rel="noreferrer">Use Gmail</a> or <button type="button" onClick={copy}>{copied ? 'copied' : 'copy the message'}</button>.
              </p>
            )}
          </div>
        </form>
      </div>
      <footer className="wrap">
        <p>{profile.first} {profile.last}, {profile.course.charAt(0).toLowerCase() + profile.course.slice(1)}</p>
        {profile.repo && <a href={profile.repo} target="_blank" rel="noreferrer">Code for this site on GitHub</a>}
      </footer>
    </section>
  )
}
