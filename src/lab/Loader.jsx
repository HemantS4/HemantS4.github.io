import React, { useEffect, useRef, useState } from 'react'
import FlySVG from './FlySVG.jsx'
import AsciiHelix from './AsciiHelix.jsx'
import { BAYER, clamp, ease, flyGeometry, store } from './fx.js'
import { research, works } from './content.js'

const STATUS = [
  'MOUNTING SPECIMEN',
  'CALIBRATING OPTICS',
  'INDEXING FIELD NOTES',
  'RECONCILING DATASHEETS',
  'LOADING CASE FILES',
  'FOCUS LOCKED',
]

// Small dithered "micrograph" of the fly, drawn procedurally.
function DitherFly() {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current
    const W = 96, H = 96
    c.width = W; c.height = H
    const off = document.createElement('canvas')
    off.width = W; off.height = H
    const o = off.getContext('2d')
    const g = flyGeometry()
    o.fillStyle = '#fff'; o.fillRect(0, 0, W, H)
    o.translate(W / 2, H / 2 + 4); o.scale(W * 0.42, H * 0.42)
    const ell = (e, a) => { o.save(); o.translate(e.cx, e.cy); o.rotate(e.rot || 0); o.beginPath(); o.ellipse(0, 0, e.rx, e.ry, 0, 0, Math.PI * 2); o.fillStyle = `rgba(0,0,0,${a})`; o.fill(); o.restore() }
    g.wings.forEach((w) => ell(w, 0.22))
    o.lineWidth = 0.025; o.strokeStyle = 'rgba(0,0,0,.8)'
    g.legs.forEach((l) => { o.beginPath(); l.forEach(([x, y], k) => (k ? o.lineTo(x, y) : o.moveTo(x, y))); o.stroke() })
    ell(g.abdomen, 0.75); ell(g.thorax, 0.85); ell(g.head, 0.7); g.eyes.forEach((e) => ell(e, 0.95))
    const src = o.getImageData(0, 0, W, H).data
    const ctx = c.getContext('2d')
    const out = ctx.createImageData(W, H)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4
      const lum = src[i] / 255 + (Math.random() - 0.5) * 0.18
      const v = lum > BAYER[(y % 4) * 4 + (x % 4)] ? 236 : 20
      out.data[i] = out.data[i + 1] = out.data[i + 2] = v; out.data[i + 3] = 255
    }
    ctx.putImageData(out, 0, 0)
  }, [])
  return <canvas ref={ref} className="dither-fly" />
}

function Barcode({ seed = 7, bars = 46 }) {
  let s = seed
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
  let x = 0
  const rects = []
  for (let i = 0; i < bars; i++) { const w = 1 + Math.floor(rnd() * 3); if (rnd() > 0.35) rects.push(<rect key={i} x={x} y="0" width={w} height="28" />); x += w + 1 }
  return <svg className="barcode" viewBox={`0 0 ${x} 28`} preserveAspectRatio="none">{rects}</svg>
}

export default function Loader({ onDone }) {
  const [pct, setPct] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const tagRef = useRef(null)
  const hairX = useRef(null)
  const hairY = useRef(null)

  // Progress: time-based ease, held back until fonts + thumbnails are in.
  useEffect(() => {
    let ready = false
    const imgs = works.slice(0, 6).map((w) => new Promise((r) => { const im = new Image(); im.onload = im.onerror = r; im.src = w.thumbnail }))
    Promise.all([document.fonts?.ready, ...imgs]).then(() => { ready = true })
    const start = performance.now()
    const DUR = 3600
    let raf
    const tick = (now) => {
      let t = clamp((now - start) / DUR)
      if (!ready) t = Math.min(t, 0.9)
      // stepped, slightly hesitant count
      const v = Math.floor(ease.inOut(t) * 100 + Math.sin(now * 0.004) * 0.4)
      setPct((p) => Math.max(p, clamp(v, 0, 100)))
      if (t >= 1 && ready) {
        setPct(100)
        setTimeout(() => setLeaving(true), 450)
        setTimeout(() => { store.loaded = true; onDone?.() }, 1550)
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [onDone])

  // Crosshair + measurement tag follows the pointer.
  useEffect(() => {
    const move = (e) => {
      const x = e.clientX, y = e.clientY
      if (tagRef.current) {
        tagRef.current.style.transform = `translate(${x + 14}px, ${y - 30}px)`
        tagRef.current.textContent = `x: ${(x * 0.0627).toFixed(3)}  y: ${(y * 0.0627).toFixed(3)} µm`
      }
      if (hairX.current) hairX.current.style.transform = `translateY(${y}px)`
      if (hairY.current) hairY.current.style.transform = `translateX(${x}px)`
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [])

  const status = STATUS[Math.min(STATUS.length - 1, Math.floor((pct / 100) * STATUS.length))]
  const rows = [
    ['T-01', '24.8', '0.412', '18'], ['T-02', '25.1', '0.389', '21'], ['T-03', '24.6', '0.447', '17'],
    ['T-04', '25.3', '0.401', '23'], ['T-05', '24.9', '0.436', '19'], ['T-06', '25.0', '0.418', '20'],
  ]

  return (
    <div className={`loader ${leaving ? 'is-leaving' : ''}`}>
      <div className="loader-grid" />
      <div className="ruler ruler-top" />
      <div className="ruler ruler-left" />
      <AsciiHelix className="loader-helix" rows={30} width={18} />
      <div className="hair hair-x" ref={hairX} />
      <div className="hair hair-y" ref={hairY} />

      <header className="loader-menu">
        <span className="pill">{research.organism}</span>
        {['File', 'Specimen', 'Assay', 'View', 'Data', 'Window', 'Help'].map((m) => <span key={m}>{m}</span>)}
        <span className="scale-tag">1 : 2.414 mm</span>
      </header>

      <div className="loader-stage">
        <FlySVG />
      </div>

      <section className="panel p-assay">
        <div className="panel-bar"><span>Assay window</span><i /><i /><i /></div>
        {[['Exposure', 0.62], ['Gain', 0.38], ['Z-focus', 0.81], ['Threshold', 0.27]].map(([k, v]) => (
          <div className="slider" key={k}><label>{k}</label><div className="track"><b style={{ width: `${v * 100}%` }} /></div><em>{(v * 100).toFixed(1)}</em></div>
        ))}
        <div className="panel-foot">n = 120 · 25 °C · 12:12 LD</div>
      </section>

      <section className="panel p-paper">
        <div className="paper-head">
          <span>{research.institute} · {research.years}</span>
          <Barcode />
        </div>
        <h4>{research.thesis}</h4>
        <div className="paper-lines">{Array.from({ length: 9 }, (_, k) => <i key={k} style={{ width: `${62 + ((k * 37) % 36)}%` }} />)}</div>
        <div className="redact" />
        <div className="paper-lines">{Array.from({ length: 5 }, (_, k) => <i key={k} style={{ width: `${50 + ((k * 23) % 45)}%` }} />)}</div>
      </section>

      <section className="panel p-micro">
        <div className="panel-bar"><span>FIG. 2A · dorsal</span></div>
        <DitherFly />
        <div className="panel-foot">40× · brightfield</div>
      </section>

      <section className="panel p-table">
        <div className="panel-bar"><span>datasheet_assay.xlsx</span></div>
        <table>
          <thead><tr><th>ID</th><th>°C</th><th>idx</th><th>n</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody>
        </table>
      </section>

      <div className="loader-meta">
        <div>SPECIMEN 001</div>
        <div>{research.common.toUpperCase()}</div>
        <div className="dim">{research.organism}</div>
      </div>

      <div className="loader-count">
        <div className="status">{status}<span className="blink">_</span></div>
        <div className="num">{String(pct).padStart(3, '0')}<small>%</small></div>
        <div className="bar"><b style={{ transform: `scaleX(${pct / 100})` }} /></div>
      </div>

      <div className="mtag" ref={tagRef} />
    </div>
  )
}
