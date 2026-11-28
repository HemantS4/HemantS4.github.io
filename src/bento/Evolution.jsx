import React, { useEffect, useRef } from 'react'
import { evolution } from './data.js'
import { SecHead } from './ui.jsx'
import { threadFor } from './evoThread.js'

// Process as a horizontal scroll (the section pins; vertical scroll moves the
// stages sideways, with a counter and progress bar).
// Under the stages runs ONE continuous thread. It travels along the ground,
// traces the outline of the next figure in the evolution (cut from an
// engraved march-of-progress illustration), then weaves back and forth across
// it row by row; the picture appears behind the thread as it is woven. Then
// the same thread carries on to the next figure. One figure per screen.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

export default function Evolution() {
  const sec = useRef(null)
  const cv = useRef(null)
  const track = useRef(null)
  const bar = useRef(null)
  const count = useRef(null)
  const panels = useRef([])
  const n = evolution.length

  useEffect(() => {
    const c = cv.current, g = c.getContext('2d')
    let W = 0, H = 0, raf = 0, running = false, sp = 0, last = 0, active = -1, ink = '17,17,17'
    let path = [], cum = [], Dw = 2, intro = 0, seen = false
    let figs = [] // per figure: { img, th, cx, s, oE, wS, wE, e }
    const imgs = evolution.map((_, i) => { const im = new Image(); im.src = `/evo/evo-${i + 1}.webp`; return im })
    let threads = null

    // Build the whole journey in world units (1 = the tallest figure's height).
    const build = () => {
      if (!threads) return
      const h = H * 0.68
      Dw = W / h // one figure per screen width
      path = []; figs = []
      const push = (x, y, j) => path.push(j ? [x, y, 1] : [x, y])
      // the line between figures drifts in a long, soft wave, like a loose thread
      const groundTo = (x) => {
        const p = path[path.length - 1]
        const span = Math.abs(x - p[0])
        const steps = Math.max(2, Math.ceil(span / 0.02))
        const amp = Math.min(0.1, span * 0.04)
        for (let s = 1; s <= steps; s++) {
          const u = s / steps
          push(lerp(p[0], x, u), lerp(p[1], 0, u) + Math.sin(u * Math.PI) * Math.sin(u * Math.PI * 2) * amp)
        }
      }
      push(-Dw * 0.62 - 0.1, 0)
      threads.forEach((th, i) => {
        const cx = i * Dw
        groundTo(cx + th.outline[0][0])
        const f = { img: imgs[i], th, cx, s: path.length - 1 }
        th.outline.forEach(([x, y]) => push(cx + x, y))
        f.oE = path.length - 1
        f.wS = path.length
        th.weave.forEach(([x, y, j]) => push(cx + x, y, j))
        f.wE = path.length - 1
        const ex = th.outline[th.outline.length - 1][0]
        push(cx + ex, 0, 1) // hop back to the front foot and carry on
        f.e = path.length - 1
        figs.push(f)
      })
      groundTo((n - 1) * Dw + Dw)
      cum = [0]
      // hops cost no length: the tip jumps to the next row or limb
      for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + (path[i][2] ? 0 : Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])))
    }
    const loaded = (im) => new Promise((res) => { if (im.complete && im.naturalWidth) res(); else { im.onload = res; im.onerror = res } })
    Promise.all(imgs.map(loaded)).then(() => {
      threads = imgs.map((im) => threadFor(im)); build()
    })
    const readInk = () => {
      const v = getComputedStyle(sec.current).getPropertyValue('--ink').trim()
      const m = v.match(/^#([0-9a-f]{6})$/i)
      if (m) ink = [0, 2, 4].map((k) => parseInt(m[1].slice(k, k + 2), 16)).join(',')
    }
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      W = c.clientWidth; H = c.clientHeight
      c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0)
      readInk(); build()
    }
    // arc length -> point index
    const idxAt = (L) => { let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < L) lo = m + 1; else hi = m } return lo }
    const lead = 0.18 // the pen runs a little past each figure before it rests
    // how far along figure f the pen is for a 0..1 drawing progress:
    // the first 28% traces the outline, the rest weaves the picture in
    const along = (f, q) => (q < 0.28 ? lerp(cum[f.s], cum[f.oE], q / 0.28) : lerp(cum[f.wS], cum[f.wE], clamp((q - 0.28) / 0.72)))

    const frame = (now) => {
      raf = running ? requestAnimationFrame(frame) : 0
      const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now
      const r = sec.current.getBoundingClientRect()
      const target = clamp(-r.top / Math.max(1, r.height - window.innerHeight))
      sp += (target - sp) * Math.min(1, dt * 6)
      const f = sp * (n - 1)
      const a = Math.min(n - 2, Math.floor(f)), b = a + 1, k = clamp(f - a)

      if (track.current) track.current.style.transform = `translate3d(${-sp * (n - 1) * 100}%,0,0)`
      if (bar.current) bar.current.style.transform = `scaleX(${(sp * (n - 1) + 1) / n})`
      const cur = Math.round(f)
      if (cur !== active) {
        active = cur
        if (count.current) count.current.textContent = `${String(cur + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`
      }
      g.clearRect(0, 0, W, H)
      if (!figs.length) return
      draw(f, a, b, k, r, dt)
    }
    const draw = (f, a, b, k, r, dt) => {

      // where the pen tip is along the thread
      if (r.top < window.innerHeight * 0.5) seen = true
      if (seen) intro = Math.min(1, intro + dt / 4.5)
      if (f > 0.3) intro = 1 // scrolled on: never hold the thread back
      const A = figs[a], B = figs[b]
      let head
      if (k < 0.4) head = lerp(cum[A.e] + lead, cum[B.s], ease(k / 0.4)) // along the ground
      else if (k < 0.95) head = along(B, (k - 0.4) / 0.55) // assemble the next figure
      else head = cum[B.e] + lead
      // the first figure assembles itself when the section arrives
      const F0 = figs[0]
      const introHead = intro < 0.18 ? lerp(0, cum[F0.s], ease(intro / 0.18)) : intro < 1 ? along(F0, (intro - 0.18) / 0.82) : cum[F0.e] + lead
      if (intro < 1) head = Math.min(head, introHead)

      // the camera follows the figures, not the raw pen, so each one holds still while it forms
      const camX = lerp(a * Dw, b * Dw, ease(clamp(k / 0.55)))
      const h = H * 0.68, gy = H * 0.9, ox = W * 0.62
      const SX = (x) => ox + (x - camX) * h, SY = (y) => gy + y * h

      g.lineCap = 'round'; g.lineJoin = 'round'
      const hi = Math.max(1, idxAt(head))
      const p0 = path[hi - 1], p1 = path[hi], q = clamp((head - cum[hi - 1]) / Math.max(1e-6, cum[hi] - cum[hi - 1]))
      const tip = [lerp(p0[0], p1[0], q), lerp(p0[1], p1[1], q)]
      const strokeRange = (from, to, alpha, width) => {
        g.strokeStyle = `rgba(${ink},${alpha})`; g.lineWidth = width
        g.beginPath()
        let started = false
        for (let i = from; i < to; i++) {
          const x = SX(path[i][0]), y = SY(path[i][1])
          if (x < -40 || x > W + 40) { started = false; continue }
          if (!started || path[i][2]) { g.moveTo(x, y); started = true } else g.lineTo(x, y)
        }
        if (started && !p1[2]) g.lineTo(SX(tip[0]), SY(tip[1]))
        g.stroke()
      }
      // each step's words write themselves as the thread assembles its figure
      figs.forEach((F, j) => {
        const fp = clamp((head - cum[F.s]) / Math.max(1e-6, cum[F.e] - cum[F.s]))
        panels.current[j]?.style.setProperty('--wp', fp.toFixed(3))
      })
      // 1. the whole thread so far
      strokeRange(0, hi, 0.88, 1.3)
      // 2. each figure's picture, revealed down to the row the thread has woven
      for (const F of figs) {
        const x0 = SX(F.cx - F.th.w / 2), x1 = SX(F.cx + F.th.w / 2)
        if (x1 < -20 || x0 > W + 20) continue
        let rev = 0
        if (hi > F.wE) rev = 1
        else if (hi >= F.wS) rev = clamp((tip[1] - F.th.top) / (0 - F.th.top))
        if (rev <= 0) continue
        const im = F.img, ih = im.naturalHeight, iw = im.naturalWidth
        const dh = F.th.h * h, dw = F.th.w * h
        g.drawImage(im, 0, 0, iw, ih * rev, x0, SY(-F.th.h), dw, dh * rev)
      }
      // 3. the row being woven sits on top of the picture, with the pen tip
      strokeRange(Math.max(0, hi - 70), hi, 0.95, 1.3)
      g.fillStyle = `rgba(${ink},1)`
      g.beginPath(); g.arc(SX(tip[0]), SY(tip[1]), 2.4, 0, Math.PI * 2); g.fill()
    }

    const start = () => { if (!running) { running = true; last = 0; raf = requestAnimationFrame(frame) } }
    const stop = () => { running = false; cancelAnimationFrame(raf) }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()))
    const ro = new ResizeObserver(resize)
    resize(); ro.observe(c); io.observe(sec.current)
    return () => { stop(); io.disconnect(); ro.disconnect() }
  }, [n])

  return (
    <section id="evolution" className="hz light" ref={sec} style={{ height: `${n * 90}vh` }}>
      <div className="hz-stage">
        <SecHead label="Process" count={n} faded="How my process" solid="evolved" />
        <div className="hz-body">
          <canvas className="hz-art" ref={cv} aria-hidden="true" />
          <div className="hz-window">
            <div className="hz-track" ref={track}>
              {evolution.map((e, i) => {
                const words = e.text.split(' ')
                return (
                  <article className="hz-panel" key={e.name} ref={(el) => (panels.current[i] = el)} style={{ '--n': words.length }}>
                    <span className="hz-n">{String(i + 1).padStart(2, '0')}/ <em>{e.hint}</em></span>
                    <h3>{e.name}</h3>
                    <p className="hz-text">{words.map((w, j) => <span key={j} style={{ '--i': j }}>{w} </span>)}</p>
                  </article>
                )
              })}
            </div>
          </div>
        </div>
        <div className="hz-foot">
          <div className="hz-bar"><b ref={bar} /></div>
          <span className="hz-count" ref={count}>01 / {String(n).padStart(2, '0')}</span>
        </div>
      </div>
    </section>
  )
}
