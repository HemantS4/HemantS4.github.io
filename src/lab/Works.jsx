import React, { useEffect, useRef } from 'react'
import { identity, works } from './content.js'
import { fitCanvas, range, scramble, store, visibleLoop } from './fx.js'

// Works: black field, wireframe globe with a spinning ring of serif text,
// pagination dots, one project plate at a time with a pixel-block wipe.
export default function Works() {
  const stage = useRef(null)
  const globe = useRef(null)
  const ring = useRef(null)
  const ringText = useRef(null)
  const plateImg = useRef(null)
  const wipe = useRef(null)
  const meta = useRef({})
  const N = works.length

  useEffect(() => {
    const c = globe.current
    const g = c.getContext('2d')
    const wc = wipe.current
    const wg = wc.getContext('2d')
    let sp = 0, cur = -1, spin = 0, kick = 0, wipeT = 1, pending = null
    const B = 22
    let order = []

    const stop = visibleLoop(stage.current, (ms) => {
      const t = ms / 1000
      sp += (store.works - sp) * 0.1
      const idx = Math.min(N - 1, Math.floor(range(sp, 0.02, 0.98) * N))

      if (idx !== cur) {
        const first = cur === -1
        cur = idx
        kick = 1
        const w = works[idx]
        const M = meta.current
        scramble(M.num, `N° ${String(idx + 1).padStart(2, '0')} / ${String(N).padStart(2, '0')}`, 450)
        scramble(M.title, w.title, 700)
        scramble(M.cat, w.category.toUpperCase(), 600)
        M.year.textContent = w.year
        M.blurb.textContent = w.blurb
        M.tools.textContent = w.tools.slice(0, 4).join(' · ')
        M.link.href = `/project/${w.id}`
        if (ringText.current) ringText.current.textContent = `${w.title} · ${w.year} · ${w.title} · ${w.category} · `
        document.querySelectorAll('.works-dots i').forEach((el, k) => el.classList.toggle('on', k === idx))
        if (first) { plateImg.current.src = w.thumbnail } else { pending = w.thumbnail; wipeT = 0 }
        const { w: ww, h: hh } = fitCanvas(wc, 1)
        const cols = Math.ceil(ww / B), rows = Math.ceil(hh / B)
        order = Array.from({ length: cols * rows }, (_, k) => [k % cols, (k / cols) | 0, Math.random()])
      }

      // pixel wipe: cover (0..0.5), swap image, uncover (0.5..1)
      if (wipeT < 1) {
        wipeT = Math.min(1, wipeT + 0.035)
        if (wipeT >= 0.5 && pending) { plateImg.current.src = pending; pending = null }
        const { w: ww, h: hh, dpr } = fitCanvas(wc, 1)
        wg.setTransform(dpr, 0, 0, dpr, 0, 0); wg.clearRect(0, 0, ww, hh)
        const cover = wipeT < 0.5 ? wipeT * 2 : 2 - wipeT * 2
        for (const [i, j, r] of order) {
          if (r < cover) { wg.fillStyle = r < cover * 0.15 ? '#e8432e' : '#0b0b0c'; wg.fillRect(i * B, j * B, B, B) }
        }
      }

      // globe
      kick *= 0.94
      spin += 0.0035 + kick * 0.06
      const { w, h, dpr } = fitCanvas(c, 1.5)
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
      const R = Math.min(w, h) * 0.36, cx = w / 2, cy = h / 2
      const tilt = 0.38
      const proj = (lat, lon) => {
        const x = Math.cos(lat) * Math.sin(lon + spin), y = Math.sin(lat), z = Math.cos(lat) * Math.cos(lon + spin)
        const y2 = y * Math.cos(tilt) - z * Math.sin(tilt), z2 = y * Math.sin(tilt) + z * Math.cos(tilt)
        return [cx + x * R, cy - y2 * R, z2]
      }
      g.lineWidth = 1
      const path = (pts) => {
        for (let k = 1; k < pts.length; k++) {
          const [x1, y1, z1] = pts[k - 1], [x2, y2, z2] = pts[k]
          const front = (z1 + z2) / 2
          g.strokeStyle = front > 0 ? 'rgba(245,244,240,.75)' : 'rgba(245,244,240,.14)'
          g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke()
        }
      }
      for (let lat = -75; lat <= 75; lat += 15) { const pts = []; for (let lon = 0; lon <= 360; lon += 6) pts.push(proj((lat * Math.PI) / 180, (lon * Math.PI) / 180)); path(pts) }
      for (let lon = 0; lon < 180; lon += 15) { const pts = []; for (let lat = -90; lat <= 270; lat += 6) pts.push(proj((lat * Math.PI) / 180, (lon * Math.PI) / 180)); path(pts) }
      g.strokeStyle = 'rgba(245,244,240,.9)'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke()
      // red marker on the globe for the current project
      const [mx, my, mz] = proj(0.35, cur * 0.63)
      if (mz > 0) { g.fillStyle = '#e8432e'; g.fillRect(mx - 4, my - 4, 8, 8); g.strokeStyle = '#e8432e'; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + 60, my - 40); g.lineTo(mx + 130, my - 40); g.stroke() }

      if (ring.current) ring.current.style.transform = `translate(-50%,-50%) rotate(${(t * 6 + spin * 40) % 360}deg)`
    })
    return stop
  }, [N])

  return (
    <section id="works-track" className="works-track" style={{ height: `${N * 70 + 60}vh` }}>
      <div className="works-stage" ref={stage}>
        <div className="frame">
          <i className="tick t" /><i className="tick b" /><i className="tick l" /><i className="tick r" />
        </div>
        <div className="works-dots">{works.map((_, i) => <i key={i} />)}</div>
        <div className="works-left">
          <span>SELECTED WORKS</span>
          <span>{identity.location}</span>
          <span>{identity.coords}</span>
        </div>
        <canvas ref={globe} className="globe" />
        <svg ref={ring} className="ring" viewBox="0 0 600 600" aria-hidden="true">
          <defs><path id="ringPath" d="M300,300 m-248,0 a248,248 0 1,1 496,0 a248,248 0 1,1 -496,0" /></defs>
          <text><textPath href="#ringPath" ref={ringText} /></text>
        </svg>

        <article className="plate">
          <div className="plate-media">
            <img ref={plateImg} alt="" />
            <canvas ref={wipe} className="plate-wipe" />
            <span className="plate-corner">FIG.</span>
          </div>
          <div className="plate-meta">
            <div className="pm-num" ref={(el) => (meta.current.num = el)} />
            <h3 ref={(el) => (meta.current.title = el)} />
            <div className="pm-cat" ref={(el) => (meta.current.cat = el)} />
            <p ref={(el) => (meta.current.blurb = el)} />
            <div className="pm-tools" ref={(el) => (meta.current.tools = el)} />
            <a className="pm-link" ref={(el) => (meta.current.link = el)} href="/">Open case file <span>→</span></a>
          </div>
        </article>
        <div className="works-year" ref={(el) => (meta.current.year = el)} />
      </div>
    </section>
  )
}
