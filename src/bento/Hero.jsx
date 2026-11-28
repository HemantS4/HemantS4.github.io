import React, { useEffect, useRef } from 'react'
import { me } from './data.js'
import { pluck, strum } from './strings.js'

// Hero: a big staggered name over a portrait and a short pitch.
// Motion: letters rise in one by one; the portrait drifts toward the cursor;
// on scroll the two words slide apart and the portrait sinks and dims.
export default function Hero() {
  const photo = useRef(null)
  const wrap = useRef(null)

  useEffect(() => {
    const root = wrap.current
    const move = (e) => {
      const r = root.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
      photo.current?.style.setProperty('--mx', `${(x * -18).toFixed(1)}px`)
      photo.current?.style.setProperty('--my', `${(y * -12).toFixed(1)}px`)
    }
    let raf = 0
    const scroll = () => {
      raf = 0
      const p = Math.min(1, Math.max(0, window.scrollY / root.offsetHeight))
      root.style.setProperty('--hp', p.toFixed(4))
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(scroll) }
    root.addEventListener('pointermove', move)
    window.addEventListener('scroll', onScroll, { passive: true }); scroll()
    // strum all the strings as the name lands
    const st = setTimeout(() => strum(window.innerHeight * 0.55, 46, 90), 900)
    // every few seconds the whole name glitches for a moment
    const name = root.querySelector('.hero-name')
    let gt = 0
    const tick = () => {
      gt = setTimeout(() => { name.classList.add('glitching'); setTimeout(() => name.classList.remove('glitching'), 420); tick() }, 3200 + Math.random() * 3800)
    }
    tick()
    return () => { clearTimeout(st); clearTimeout(gt); root.removeEventListener('pointermove', move); window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf) }
  }, [])

  // letters glitch when the cursor touches them, and twang a string if one is close
  const bounce = (e) => {
    const el = e.currentTarget, r = el.getBoundingClientRect()
    el.classList.remove('glitch'); void el.offsetWidth; el.classList.add('glitch')
    pluck(r.left + r.width / 2, r.top + r.height / 2, 24, 8)
  }
  const word = (w, base) => [...w].map((ch, i) => <i key={i} style={{ '--d': base + i }} data-ch={ch} onPointerEnter={bounce} onAnimationEnd={(e) => e.animationName === 'glitchShift' && e.currentTarget.classList.remove('glitch')}>{ch}</i>)

  return (
      <section className="hero" ref={wrap}>
        <div className="hero-photo" ref={photo} aria-hidden="true">
          <img src="/hero-bg.webp" alt="" />
        </div>
        <h1 className="hero-name" aria-label={me.name}>
          <span className="hn hn-1" aria-hidden="true"><span>{word('Hemant', 0)}</span></span>
          <span className="hn hn-2" aria-hidden="true"><span>{word('Sharma', 3)}</span></span>
        </h1>
        <p className="hero-pitch"><span>Multidisciplinary designer.</span> Scientist by training.</p>
        <span className="hero-vig" aria-hidden="true" />
        <span className="hero-scroll" aria-hidden="true"><i /></span>
      </section>
  )
}
