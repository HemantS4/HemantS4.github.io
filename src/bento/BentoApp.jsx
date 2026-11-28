import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { Flip } from 'gsap/Flip'
import Lenis from 'lenis'
import Hero from './Hero.jsx'
import About from './About.jsx'
import { mountHanger } from './hanger.js'
import { mountFlute } from './flute.js'
import Process from './Process.jsx'
import Works from './Works.jsx'
import Sheet from './Sheet.jsx'
import { me, works } from './data.js'
import { Btn, Roll, ScrambleLink, SecHead } from './ui.jsx'
import { mountStrings } from './strings.js'

gsap.registerPlugin(Flip)

const byId = Object.fromEntries(works.map((w) => [w.id, w]))
const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function BentoApp() {
  const [openId, setOpenId] = useState(null)
  const [copied, setCopied] = useState(false)
  const flip = useRef(null)
  const lenis = useRef(null)
  const strCanvas = useRef(null)
  const foot = useRef(null)
  const hang = useRef(null)
  const flute = useRef(null)
  const page = useRef(null)
  const footInner = useRef(null)

  // background grid lines behave like guitar strings
  useEffect(() => mountStrings(strCanvas.current), [])
  // a 3D controller hangs by its cable from the bottom edge of the page
  useEffect(() => mountHanger(hang.current, foot.current, page.current), [])
  // the footer's background and wordmark seen through moving ribbed glass
  useEffect(() => mountFlute(flute.current, foot.current, page.current), [])
  // as the page lifts off the footer, the footer's content glides into place
  useEffect(() => {
    let raf = 0
    const run = () => {
      raf = 0
      const fh = foot.current.offsetHeight
      const p = Math.min(1, Math.max(0, (window.innerHeight - page.current.getBoundingClientRect().bottom) / fh))
      footInner.current.style.transform = `translate3d(0, ${((1 - p) * -28).toFixed(2)}%, 0)`
      foot.current.style.visibility = p > 0 ? 'visible' : 'hidden'
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(run) }
    window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on); run()
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf) }
  }, [])

  const copyEmail = async () => {
    try { await navigator.clipboard.writeText(me.email); setCopied(true); setTimeout(() => setCopied(false), 2200) }
    catch { window.location.href = `mailto:${me.email}` }
  }

  // smooth scroll
  useEffect(() => {
    const l = new Lenis({ lerp: 0.1 })
    lenis.current = l
    const tick = (t) => l.raf(t * 1000)
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0)
    return () => { gsap.ticker.remove(tick); l.destroy() }
  }, [])

  // anything marked [data-rv] fades up when it enters the viewport
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.setAttribute('data-in', ''); io.unobserve(e.target) }
    }), { rootMargin: '0px 0px -8% 0px' })
    document.querySelectorAll('.wcard, [data-rv]').forEach((t) => io.observe(t))
    return () => io.disconnect()
  }, [])

  const open = (id) => {
    flip.current = { type: 'open', state: Flip.getState(`[data-flip-id="tile-${id}"], [data-flip-id="media-${id}"]`) }
    setOpenId(id)
  }
  const close = useCallback(() => {
    flip.current = { type: 'close', id: openId, state: Flip.getState('.sheet-card, .sheet-media') }
    setOpenId(null)
  }, [openId])
  const step = useCallback((dir) => {
    const i = works.findIndex((w) => w.id === openId)
    const next = works[(i + dir + works.length) % works.length]
    gsap.fromTo('.sheet-body', { opacity: 0, x: dir * 24 }, { opacity: 1, x: 0, duration: 0.5, ease: 'expo.out' })
    gsap.fromTo('.sheet-media img', { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'expo.out' })
    setOpenId(next.id)
  }, [openId])

  // the card morphs into the preview sheet and back
  useLayoutEffect(() => {
    const f = flip.current
    if (!f) return
    flip.current = null
    if (reduce) return
    if (f.type === 'open') {
      lenis.current?.stop()
      Flip.from(f.state, { targets: '.sheet-card, .sheet-media', duration: 0.85, ease: 'expo.inOut', nested: true })
      gsap.fromTo('.sheet-scrim', { opacity: 0 }, { opacity: 1, duration: 0.6 })
    } else if (f.type === 'close') {
      lenis.current?.start()
      Flip.from(f.state, { targets: `[data-flip-id="tile-${f.id}"], [data-flip-id="media-${f.id}"]`, duration: 0.75, ease: 'expo.inOut', nested: true, zIndex: 60 })
    }
  }, [openId])

  const go = (sel) => (e) => {
    e.preventDefault()
    lenis.current?.scrollTo(sel, { offset: -64, duration: 1.4 })
  }
  const openW = openId ? byId[openId] : null
  const openIndex = openW ? works.findIndex((w) => w.id === openId) : 0

  return (
    <div className="b">
      {/* fixed 4-column grid lines with crosshair marks */}
      <canvas className="strings" ref={strCanvas} aria-hidden="true" />

      <header className="top">
        <a href="#" className="brand" onClick={go(0)}><b>HS</b><span>Hemant<br />Sharma</span></a>
        <nav>
          <ScrambleLink href="#about" onClick={go('#about')}>About</ScrambleLink>
          <ScrambleLink href="#process" onClick={go('#process')}>Process</ScrambleLink>
          <ScrambleLink href="#work" onClick={go('#work')}>Work</ScrambleLink>
          <ScrambleLink href="#contact" onClick={go('#contact')}>Contact</ScrambleLink>
        </nav>
        <a className="top-cta" href="#contact" onClick={go('#contact')}><Roll>Get in touch</Roll><span>→</span></a>
      </header>

      {/* the page slides up off a fixed footer, revealing it like a curtain */}
      <main className="page" ref={page}>
      <Hero />
      <About />
      <Process />

      <section id="work" className="sec dark">
        <SecHead label="Selected work" count={works.length} faded="Selected" solid="work" />
        <Works works={works} onOpen={open} openId={openId} />
      </section>

      <section id="contact" className="sec dark contact">
        <SecHead label="Contact" faded="Have a project" solid="in mind?" />
        <div className="contact-row">
          <button type="button" className="big" onClick={copyEmail} aria-label={`Copy ${me.email}`}>
            {[...me.email].map((ch, i) => (
              <span key={i} className="ch" style={{ '--i': i }} aria-hidden="true"><span>{ch}</span><span>{ch}</span></span>
            ))}
          </button>
          <div className="contact-actions">
            <span className={`toast ${copied ? 'on' : ''}`} role="status">{copied ? 'Copied' : ' '}</span>
            <Btn href={`mailto:${me.email}`}>Email</Btn>
            <Btn href={me.resume} target="_blank" rel="noreferrer">Resume</Btn>
          </div>
        </div>
      </section>
      </main>
      <div className="foot-spacer" aria-hidden="true" />

      <footer className="foot" ref={foot}>
        <canvas className="foot-flute" ref={flute} aria-hidden="true" />
        <div className="foot-inner" ref={footInner}>
          <nav className="foot-links" aria-label="Footer">
            <a href="#about" onClick={go('#about')}>About</a>
            <a href="#work" onClick={go('#work')}>Work</a>
            <a href={me.resume} target="_blank" rel="noreferrer">Resume</a>
            <a href={`mailto:${me.email}`}>Contact</a>
          </nav>
          <div className="foot-spacer-word" aria-hidden="true" />
          <div className="foot-base"><span>© 2026 {me.name}</span><span>{me.city}</span></div>
        </div>
        <canvas className="hanger" ref={hang} aria-hidden="true" />
      </footer>

      {openW && <Sheet w={openW} index={openIndex} total={works.length} onClose={close} onStep={step} />}
    </div>
  )
}
