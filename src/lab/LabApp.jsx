import React, { useCallback, useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Loader from './Loader.jsx'
import ScopeSection from './ScopeSection.jsx'
import Evolution from './Evolution.jsx'
import Works from './Works.jsx'
import AsciiHelix from './AsciiHelix.jsx'
import { identity } from './content.js'
import { lerp, store } from './fx.js'

gsap.registerPlugin(ScrollTrigger)

const CHAPTERS = [
  { id: 'scope-track', label: 'Specimen', at: 0 },
  { id: 'scope-track', label: 'Journey', at: 0.55 },
  { id: 'scope-track', label: 'Subject', at: 0.84 },
  { id: 'evo-track', label: 'Process', at: 0 },
  { id: 'works-track', label: 'Works', at: 0 },
]

export default function LabApp() {
  const [loaded, setLoaded] = useState(false)
  const lenisRef = useRef(null)
  const hud = useRef({})

  const done = useCallback(() => setLoaded(true), [])

  // smooth scroll + scroll progress for each track
  useEffect(() => {
    window.history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
    const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 })
    lenisRef.current = lenis
    lenis.stop()
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (time) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    const mk = (id, key) => ScrollTrigger.create({
      trigger: `#${id}`, start: 'top top', end: 'bottom bottom',
      onUpdate: (s) => { store[key] = s.progress },
    })
    const st = [mk('scope-track', 'scope'), mk('evo-track', 'evo'), mk('works-track', 'works')]

    const move = (e) => {
      store.mouse.x = e.clientX; store.mouse.y = e.clientY
      store.mouse.nx = (e.clientX / window.innerWidth) * 2 - 1
      store.mouse.ny = (e.clientY / window.innerHeight) * 2 - 1
      const H = hud.current
      if (H.coord) { H.coord.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 14}px)`; H.coord.textContent = `${(e.clientX * 0.0627).toFixed(2)}, ${(e.clientY * 0.0627).toFixed(2)} µm` }
    }
    window.addEventListener('pointermove', move)

    // global HUD readouts
    let raf
    const loop = () => {
      const H = hud.current
      const doc = document.documentElement
      const total = Math.max(1, doc.scrollHeight - window.innerHeight)
      const g = window.scrollY / total
      if (H.mag) H.mag.textContent = `${Math.round(lerp(4, 1000, Math.pow(g, 1.6)))}×`
      if (H.prog) H.prog.style.transform = `scaleY(${g})`
      // active chapter
      let act = 0
      CHAPTERS.forEach((c, i) => {
        const el = document.getElementById(c.id)
        if (!el) return
        const y = el.offsetTop + (el.offsetHeight - window.innerHeight) * c.at
        if (window.scrollY >= y - 2) act = i
      })
      document.querySelectorAll('.chapters button').forEach((b, i) => b.classList.toggle('on', i === act))
      document.body.dataset.tone = act === 3 ? 'light' : act === 0 ? 'poster' : 'dark'
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      st.forEach((s) => s.kill()); gsap.ticker.remove(tick); lenis.destroy()
      window.removeEventListener('pointermove', move); cancelAnimationFrame(raf)
    }
  }, [])

  useEffect(() => {
    if (loaded) { lenisRef.current?.start(); ScrollTrigger.refresh() }
  }, [loaded])

  const jump = (c) => {
    const el = document.getElementById(c.id)
    if (!el) return
    lenisRef.current?.scrollTo(el.offsetTop + (el.offsetHeight - window.innerHeight) * c.at + 2, { duration: 2.2 })
  }

  return (
    <div className={`lab ${loaded ? 'is-loaded' : ''}`}>
      {!loaded && <Loader onDone={done} />}

      <header className="hud-top">
        <a className="mark" href="#" onClick={(e) => { e.preventDefault(); lenisRef.current?.scrollTo(0, { duration: 2 }) }}>
          <b>HS</b><span>{identity.name} / Specimen Lab</span>
        </a>
        <nav className="chapters">
          {CHAPTERS.map((c, i) => (
            <button key={c.label} onClick={() => jump(c)}><span>0{i + 1}</span>{c.label}</button>
          ))}
        </nav>
      </header>
      <div className="hud-bottom">
        <span>MAG <b ref={(el) => (hud.current.mag = el)}>4×</b></span>
        <span className="dim">{identity.coords}</span>
      </div>
      <div className="hud-rail"><b ref={(el) => (hud.current.prog = el)} /></div>
      <div className="hud-coord" ref={(el) => (hud.current.coord = el)} />

      <main>
        <ScopeSection />
        <Evolution />
        <Works />
        <footer className="lab-end">
          <div className="end-main">
            <div className="end-k">END OF RECORD · SPECIMEN 001</div>
            <h2>Let's run an <em>experiment</em> together.</h2>
            <div className="end-links">
              <a href={`mailto:${identity.email}`}>{identity.email}</a>
              <a href="/Resume.pdf" target="_blank" rel="noreferrer">Resume (PDF)</a>
              <a href="/">Classic portfolio</a>
            </div>
          </div>
          <aside className="end-side">
            <AsciiHelix rows={32} width={26} speed={0.7} className="end-helix" />
            <dl className="end-data">
              <dt>Subject</dt><dd>{identity.name}</dd>
              <dt>Class</dt><dd><i>{identity.specimen}</i></dd>
              <dt>Base</dt><dd>{identity.location}</dd>
              <dt>Status</dt><dd className="live">Specimen active</dd>
            </dl>
          </aside>
          <div className="end-foot">
            <span>© 2026 {identity.name}</span>
            <span>Built with React · three.js · way too many scroll ranges</span>
            <span>{identity.coords}</span>
          </div>
        </footer>
      </main>
      <div className="grain" />
    </div>
  )
}
