import React, { useEffect, useRef } from 'react'
import Poster from './Poster.jsx'
import ScopeScene, { PH } from './ScopeScene.jsx'
import { ARTIFACTS } from './artifactTextures.js'
import { achievements, identity, research, skills, timeline } from './content.js'
import { ease, fitCanvas, lerp, range, scramble, store } from './fx.js'

// DOM layers over the 3D scope scene. All motion is scrubbed from
// store.scope inside one rAF loop: no React state updates while scrolling.
export default function ScopeSection() {
  const r = useRef({})
  const set = (k) => (el) => { r.current[k] = el }

  useEffect(() => {
    let raf, sp = 0
    const tunnelEls = [...document.querySelectorAll('.tl-marker')]
    const hudEls = [...document.querySelectorAll('.hud-panel')]
    const ejectEls = [...document.querySelectorAll('.eject-line')]
    const leaderEls = [...document.querySelectorAll('.leaders polyline')]
    const loop = () => {
      sp += (store.scope - sp) * 0.09
      const p = sp
      const R = r.current
      const o = (el, v) => { if (el) el.style.opacity = v }

      // hero copy exits as the microscope starts turning
      const heroOut = ease.in(range(p, 0.05, 0.16))
      if (R.hero) { R.hero.style.opacity = 1 - heroOut; R.hero.style.transform = `translate3d(${-heroOut * 120}px,0,0)` }
      o(R.strip, 1 - range(p, 0.3, 0.42))
      o(R.emblem, 1 - range(p, 0.3, 0.42))
      o(R.cue, 1 - range(p, 0.02, 0.06))

      // eject log
      const ej = range(p, 0.12, 0.42)
      o(R.eject, Math.min(range(p, 0.12, 0.16), 1 - range(p, 0.38, 0.43)))
      ejectEls.forEach((el, i) => { const on = ej > i / ejectEls.length; el.classList.toggle('on', on) })
      if (R.ejectQuote) R.ejectQuote.style.transform = `translate3d(0,${(1 - range(p, 0.18, 0.3)) * 40}px,0)`

      // dive: reticle grows, backdrop goes black, flash at entry
      const dv = range(p, PH.diveStart, PH.diveEnd)
      o(R.poster, 1 - range(p, 0.44, 0.52))
      o(R.black, range(p, 0.42, 0.52))
      o(R.flash, Math.max(0, 1 - Math.abs(p - PH.diveEnd) / 0.025) * 0.9)
      if (R.reticle) { R.reticle.style.opacity = Math.min(range(p, 0.4, 0.44), 1 - range(p, 0.53, 0.56)); R.reticle.style.transform = `translate(-50%,-50%) scale(${lerp(0.6, 3.2, ease.in(dv))})` }
      if (R.mag) R.mag.textContent = `${Math.round(lerp(4, 400, ease.in(dv)))}×`

      // tunnel: depth counter + journey markers
      const tn = range(p, PH.diveEnd, PH.tunnelEnd)
      o(R.tunnelHud, Math.min(range(p, PH.diveEnd, PH.diveEnd + 0.02), 1 - range(p, PH.tunnelEnd - 0.02, PH.tunnelEnd + 0.01)))
      if (R.depth) R.depth.textContent = (tn * 3.27).toFixed(3)
      tunnelEls.forEach((el, i) => {
        const c = (i + 0.6) / (tunnelEls.length + 0.4)
        const d = (tn - c) / 0.11
        const vis = Math.max(0, 1 - Math.abs(d))
        el.style.opacity = vis
        el.style.transform = `translate3d(0,-50%,0) scale(${lerp(0.7, 1.5, range(d, -1, 1))})`
        el.style.filter = `blur(${Math.abs(d) * 6}px)`
      })

      // about HUD
      const ab = range(p, PH.roomEnd - 0.02, PH.roomEnd + 0.08)
      o(R.about, ab > 0 ? 1 : 0)
      if (R.about) R.about.style.pointerEvents = ab > 0.6 ? 'auto' : 'none'
      hudEls.forEach((el, i) => {
        const k = range(ab, i * 0.08, i * 0.08 + 0.5)
        el.style.opacity = k
        el.style.transform = `translate3d(0,${(1 - ease.out(k)) * 24}px,0)`
        if (k > 0.2 && !el.dataset.done) { el.dataset.done = 1; el.querySelectorAll('[data-scr]').forEach((h) => scramble(h, h.dataset.scr, 900)) }
      })
      const lead = 1 - ease.out(range(ab, 0.2, 0.9))
      leaderEls.forEach((el) => { el.style.strokeDashoffset = lead })

      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <section id="scope-track" className="scope-track">
      <div className="scope-stage">
        <div className="layer" ref={set('poster')}><Poster /></div>
        <div className="layer black" ref={set('black')} />
        <ScopeScene />

        {/* HERO */}
        <div className="hero" ref={set('hero')}>
          <div className="hero-sys">
            <span>SYSTEM ONLINE 2017 / VISUAL</span>
            <span>FEED ACTIVE · SPECIMEN 001</span>
            <span>FRAME STABLE · {identity.coords}</span>
          </div>
          <h1 className="hero-words">
            <span className="w red">Scientist</span>
            <span className="w outline">Researcher</span>
            <span className="w">Gamer</span>
            <span className="w red-outline">Creative Tech</span>
          </h1>
          <div className="hero-name">
            <em>{identity.name}</em>
            <span>specimen no. 001 — <i>{identity.specimen}</i></span>
            <span className="small">Trained on {research.organism}. Now designing systems for players.</span>
          </div>
        </div>

        <div className="v-strip" ref={set('strip')}>
          <span>EXPERIMENT 07 · {identity.name.toUpperCase()} · PORTFOLIO 2026 · {identity.location.toUpperCase()}</span>
        </div>
        <svg className="emblem" ref={set('emblem')} viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="30" />
          {Array.from({ length: 36 }, (_, i) => {
            const a = (i / 36) * Math.PI * 2
            return <line key={i} x1={50 + Math.cos(a) * 34} y1={50 + Math.sin(a) * 34} x2={50 + Math.cos(a) * (i % 3 ? 42 : 48)} y2={50 + Math.sin(a) * (i % 3 ? 42 : 48)} />
          })}
          <line x1="50" y1="26" x2="50" y2="74" /><line x1="26" y1="50" x2="74" y2="50" />
        </svg>
        <div className="scroll-cue" ref={set('cue')}><span>Scroll to focus</span><i /></div>

        {/* EJECT LOG */}
        <div className="eject" ref={set('eject')}>
          <div className="eject-log">
            {ARTIFACTS.map((a, i) => (
              <div key={i} className="eject-line">
                <span>{String(i + 1).padStart(2, '0')}</span> extracting <b>{a.title || a.kind}</b>
              </div>
            ))}
          </div>
          <p className="eject-quote" ref={set('ejectQuote')}>
            Five years of science, one year of research.<br /><em>Everything I learned there came with me.</em>
          </p>
        </div>

        {/* DIVE */}
        <div className="reticle" ref={set('reticle')}>
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r="90" /><circle cx="100" cy="100" r="60" className="dash" />
            <line x1="100" y1="0" x2="100" y2="70" /><line x1="100" y1="130" x2="100" y2="200" />
            <line x1="0" y1="100" x2="70" y2="100" /><line x1="130" y1="100" x2="200" y2="100" />
          </svg>
          <div className="reticle-read">ALIGNING EYEPIECE · MAG <b ref={set('mag')}>4×</b></div>
        </div>
        <div className="layer flash" ref={set('flash')} />

        {/* TUNNEL */}
        <div className="tunnel-hud" ref={set('tunnelHud')}>
          <div className="th-top">ENTERING SPECIMEN <span>· {research.organism}</span></div>
          <div className="th-depth">DEPTH <b ref={set('depth')}>0.000</b> mm</div>
          {timeline.map((t, i) => (
            <div className="tl-marker" key={i}>
              <span className="yr">{t.year}</span>
              <span className="tt">{t.title}</span>
              <span className="wh">{t.where}</span>
              <span className="nt">{t.note}</span>
            </div>
          ))}
        </div>

        {/* ABOUT HUD */}
        <div className="about-hud" ref={set('about')}>
          <svg className="leaders" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polyline pathLength="1" points="24,30 36,30 46,46" />
            <polyline pathLength="1" points="78,24 64,24 54,42" />
            <polyline pathLength="1" points="22,68 34,68 45,56" />
            <polyline pathLength="1" points="80,66 66,66 56,56" />
          </svg>

          <div className="hud-panel hp-id">
            <div className="hp-k">SPECIMEN 001</div>
            <h2 data-scr={identity.name.toUpperCase()}>{identity.name.toUpperCase()}</h2>
            <div className="hp-sub"><i>{identity.specimen}</i> · game systems designer</div>
            <p>
              Scientist by training, game designer by choice. A five-year science degree at IISER Mohali,
              ending in a year-long thesis on how fruit flies behave, taught me to watch first, form a question, and test it. I now run the
              same loop on players: systems, core loops, economies and the interfaces around them.
            </p>
          </div>

          <div className="hud-panel hp-skills">
            <div className="hp-k" data-scr="CAPABILITY SPECTRUM">CAPABILITY SPECTRUM</div>
            <div className="bars">
              {skills.map((s) => (
                <div key={s.group} className="bar"><span>{s.group}</span><div><b style={{ width: `${s.level * 100}%` }} /></div><em>{(s.level * 100).toFixed(0)}</em></div>
              ))}
            </div>
          </div>

          <div className="hud-panel hp-ident">
            <div className="hp-k" data-scr="IDENTIFICATION">IDENTIFICATION</div>
            <dl>
              <dt>Base</dt><dd>{identity.location}</dd>
              <dt>Origin</dt><dd>IISER Mohali · BS-MS Bio</dd>
              <dt>Current</dt><dd>NID · M.Des Game Design</dd>
              <dt>Signal</dt><dd><a href={`mailto:${identity.email}`}>{identity.email}</a></dd>
            </dl>
          </div>

          <div className="hud-panel hp-time">
            <div className="hp-k" data-scr="LINEAGE">LINEAGE</div>
            <ol>
              {timeline.map((t, i) => <li key={i}><span>{t.year}</span>{t.title}<em>{t.where}</em></li>)}
            </ol>
          </div>

          <div className="hud-panel hp-tools">
            <div className="hp-k" data-scr="TRAITS OBSERVED">TRAITS OBSERVED</div>
            {skills.map((s) => <div key={s.group} className="trait"><b>{s.group}</b>{s.items.join(' · ')}</div>)}
          </div>

          <div className="hud-panel hp-wave">
            <Waveform />
            <div className="ticker"><div>{[...achievements, ...achievements].map((a, i) => <span key={i}>{a}</span>)}</div></div>
            <a className="hud-btn" href="/Resume.pdf" target="_blank" rel="noreferrer">Open full record (PDF)</a>
          </div>
        </div>
      </div>
    </section>
  )
}

function Waveform() {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current
    const g = c.getContext('2d')
    let raf
    const draw = (ms) => {
      const t = ms / 1000
      const { w, h, dpr } = fitCanvas(c)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, w, h)
      g.strokeStyle = 'rgba(170,240,255,.85)'; g.lineWidth = 1
      for (let k = 0; k < 3; k++) {
        g.beginPath()
        for (let x = 0; x <= w; x += 2) {
          const y = h / 2 + Math.sin(x * 0.03 + t * (2 + k)) * (h * 0.18) * Math.sin(x * 0.004 + t * 0.6 + k) + Math.sin(x * 0.21 + t * 7) * 2
          x ? g.lineTo(x, y) : g.moveTo(x, y)
        }
        g.globalAlpha = 1 - k * 0.3; g.stroke()
      }
      g.globalAlpha = 1
      g.fillStyle = '#ff5a3c'
      for (let x = 0; x < w; x += 6) { const v = (Math.sin(x * 0.05 + t * 3) * 0.5 + 0.5) ** 3; g.fillRect(x, h - v * 14, 3, v * 14) }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} className="wave" />
}
