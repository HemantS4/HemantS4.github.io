import React, { useEffect, useRef } from 'react'
import { me } from './data.js'
import { strum } from './strings.js'

// About as a folded letter. The section pins while huge words sit behind it.
// As you scroll, a tri-folded sheet rises from below, the top flap swings up,
// the bottom flap swings down toward you, and the open letter drifts up so
// you can read to the signature. Each flap is a 3D panel with a blank back,
// and it is shaded by its angle so the fold reads as paper.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const out = (t) => 1 - Math.pow(1 - t, 3)

function Letter() {
  return (
    <div className="af-letter">
      <img className="af-face" src="/hero-bg.webp" alt={`Portrait of ${me.name}`} />
      <p>Hi, I’m Hemant, a multidisciplinary designer working across products, games and physical computing.</p>
      <p>I started in science. Research taught me to watch closely, ask one clear question and test it properly, and I still design that way: observe, try, measure, improve.</p>
      <p>I like systems that feel alive, interfaces that get out of the way, and ideas that are honest about what they know.</p>
      <p>If you are building something people should love to use, I’d love to hear about it.</p>
      <div className="af-sign">
        <span className="af-script" aria-hidden="true">Hemant</span>
        <strong>{me.name}</strong>
        <span>{me.role}</span>
        <a href={me.resume} target="_blank" rel="noreferrer">Resume ↗</a>
      </div>
    </div>
  )
}

export default function About() {
  const sec = useRef(null)
  const stage = useRef(null)

  useEffect(() => {
    let raf = 0, flapped = false
    const letters = [...stage.current.querySelectorAll('.af-l')]
    const N = letters.length
    const run = () => {
      raf = 0
      const r = sec.current.getBoundingClientRect(), vh = window.innerHeight
      const p = clamp(-r.top / Math.max(1, r.height - vh))
      const st = stage.current.style
      // the headline builds letter by letter while the section scrolls in and
      // pins, then the letter rises over it
      const q = clamp((vh - r.top) / vh) * 0.75 + clamp(p / 0.12) * 0.25
      letters.forEach((el, i) => {
        const t = clamp((q - 0.12 - (0.6 * i) / N) / 0.28)
        el.style.setProperty('--lt', out(t).toFixed(4))
      })
      const rise = out(clamp((p - 0.1) / 0.22))
      const top = ease(clamp((p - 0.32) / 0.2))
      const bot = ease(clamp((p - 0.52) / 0.2))
      const read = ease(clamp((p - 0.74) / 0.26))
      st.setProperty('--rise', rise.toFixed(4))
      st.setProperty('--top', top.toFixed(4))
      st.setProperty('--bot', bot.toFixed(4))
      st.setProperty('--read', read.toFixed(4))
      st.setProperty('--p', p.toFixed(4))
      // shade each flap by how edge-on it is
      st.setProperty('--sh1', (Math.sin(top * Math.PI) * 0.4).toFixed(3))
      st.setProperty('--sh3', (Math.sin(bot * Math.PI) * 0.45).toFixed(3))
      if (!flapped && top > 0.5) { flapped = true; strum(vh * 0.5, 22, 60) }
      if (p < 0.1) flapped = false
    }
    // letters near the cursor lift and lean away from it, like type on a spring
    const move = (e) => {
      letters.forEach((el) => {
        const b = el.getBoundingClientRect()
        const dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2)
        const k = Math.max(0, 1 - Math.hypot(dx, dy) / 260)
        el.style.setProperty('--cy', `${(-k * k * 26).toFixed(1)}px`)
        el.style.setProperty('--cr', `${(-Math.sign(dx) * k * k * 7).toFixed(2)}deg`)
      })
    }
    const leave = () => letters.forEach((el) => { el.style.setProperty('--cy', '0px'); el.style.setProperty('--cr', '0deg') })
    const on = () => { if (!raf) raf = requestAnimationFrame(run) }
    const stg = stage.current
    stg.addEventListener('pointermove', move); stg.addEventListener('pointerleave', leave)
    window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on); run()
    return () => { stg.removeEventListener('pointermove', move); stg.removeEventListener('pointerleave', leave); window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf) }
  }, [])

  return (
    <section id="about" className="about-fold light" ref={sec}>
      <div className="af-stage" ref={stage}>
        <h2 className="af-words" aria-label="Scientist turned designer">
          {['Scientist', 'turned', 'designer'].map((w) => (
            <span className="af-line" key={w} aria-hidden="true">
              <span>{[...w].map((ch, i) => <i className="af-l" key={i}>{ch}</i>)}</span>
            </span>
          ))}
        </h2>
        <span className="af-label">■ About</span>
        <div className="af-paper" aria-label="About Hemant">
          <div className="af-panel af-p1" aria-hidden="true">
            <div className="af-face-front"><Letter /></div>
            <div className="af-back" />
            <i className="af-shade" />
          </div>
          <div className="af-panel af-p2">
            <div className="af-face-front"><Letter /></div>
          </div>
          <div className="af-panel af-p3" aria-hidden="true">
            <div className="af-face-front"><Letter /></div>
            <div className="af-back" />
            <i className="af-shade" />
          </div>
        </div>
        <i className="af-vig" aria-hidden="true" />
      </div>
    </section>
  )
}
