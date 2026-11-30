import React, { useEffect, useRef } from 'react'
import { evolution } from './content.js'
import { BAYER, clamp, ease, fitCanvas, lerp, range, scramble, store, visibleLoop } from './fx.js'

// "Human evolution" line-up rendered as dithered pixels. Five figures walk
// as you scroll; each one resolves from coarse blocks to fine dots when its
// design-process stage becomes active.

const PAPER = [228, 227, 223]
const INK = [18, 18, 20]
const GLITCH = [[232, 67, 46], [242, 188, 46], [44, 92, 214]]

// Draw one walking figure into ctx (unit height ~1, feet at y=0).
// Angles: 0 = straight up, PI/2 = forward (+x), PI = straight down.
// Increasing the angle past PI swings a limb backward.
function drawFigure(g, s, phase, prop) {
  const hunch = 1 - s
  const rot = (a, l) => [Math.sin(a) * l, -Math.cos(a) * l]
  const add = (p, a, l) => { const [x, y] = rot(a, l); return [p[0] + x, p[1] + y] }
  const sw = Math.sin(phase)
  const bob = Math.abs(Math.cos(phase)) * 0.012
  const hip = [0, -lerp(0.4, 0.5, s) + bob]
  const lean = lerp(1.0, 0.1, s)
  const sh = add(hip, lean, lerp(0.29, 0.33, s))
  const neck = add(sh, lean * 0.75 + hunch * 0.15, 0.05)
  const head = add(neck, lean * 0.6 + hunch * 0.3, 0.07)
  const seg = (a, b, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke() }

  const leg = (dir) => {
    const thighA = Math.PI - dir * sw * 0.45 - hunch * 0.35
    const knee = add(hip, thighA, lerp(0.21, 0.26, s))
    const bend = 0.12 + hunch * 0.45 + Math.max(0, -dir * sw) * 0.55
    const foot = add(knee, thighA + bend, lerp(0.21, 0.25, s))
    seg(hip, knee, 0.052); seg(knee, foot, 0.042)
    seg(foot, add(foot, Math.PI / 2 + 0.15, 0.06), 0.028)
  }
  const arm = (dir, hold) => {
    const upA = Math.PI - lean * 0.25 + dir * sw * lerp(0.25, 0.5, s) - hunch * 0.15
    const elbow = add(sh, upA, lerp(0.27, 0.17, s))
    const foreA = hold ? Math.PI / 2 + 0.25 : upA - lerp(0.05, 0.3, s)
    const hand = add(elbow, foreA, lerp(0.26, 0.16, s))
    seg(sh, elbow, 0.038); seg(elbow, hand, 0.032)
    return hand
  }

  // far side first
  leg(-1); arm(-1, false)
  // torso as a tapered quad
  const n = [Math.cos(lean), Math.sin(lean)]
  const hw = 0.045, cw = lerp(0.075, 0.068, s)
  g.beginPath()
  g.moveTo(hip[0] - n[0] * hw, hip[1] - n[1] * hw); g.lineTo(hip[0] + n[0] * hw, hip[1] + n[1] * hw)
  g.lineTo(sh[0] + n[0] * cw, sh[1] + n[1] * cw); g.lineTo(sh[0] - n[0] * cw * 0.7, sh[1] - n[1] * cw * 0.7)
  g.closePath(); g.fill()
  seg(sh, neck, 0.04)
  g.beginPath(); g.ellipse(head[0], head[1], lerp(0.068, 0.058, s), lerp(0.056, 0.07, s), lean * 0.5, 0, Math.PI * 2); g.fill()
  leg(1)
  const hand = arm(1, !!prop)
  if (prop === 'flask') { g.beginPath(); g.moveTo(hand[0] - 0.012, hand[1] - 0.02); g.lineTo(hand[0] + 0.012, hand[1] - 0.02); g.lineTo(hand[0] + 0.045, hand[1] + 0.06); g.lineTo(hand[0] - 0.045, hand[1] + 0.06); g.closePath(); g.fill() }
  if (prop === 'pad') { g.fillRect(hand[0] - 0.01, hand[1] - 0.035, 0.11, 0.06) }
}

export default function Evolution() {
  const stage = useRef(null)
  const cv = useRef(null)
  const txt = useRef({})

  useEffect(() => {
    const c = cv.current
    const g = c.getContext('2d')
    const low = document.createElement('canvas')
    const lg = low.getContext('2d', { willReadFrequently: true })
    const word = document.createElement('canvas')
    const wg = word.getContext('2d', { willReadFrequently: true })
    let sp = 0, active = -1, seed = 0
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

    // Render a mask (drawn by fn into a low-res canvas) as dithered blocks.
    const blit = (x, y, w, h, block, fn, color, alpha, glitch, t) => {
      const lw = Math.max(2, Math.ceil(w / block)), lh = Math.max(2, Math.ceil(h / block))
      low.width = lw; low.height = lh
      lg.clearRect(0, 0, lw, lh)
      lg.save(); lg.scale(lw / w, lh / h); fn(lg); lg.restore()
      const img = lg.getImageData(0, 0, lw, lh); const d = img.data
      seed = 1 + Math.floor(t * 12)
      for (let j = 0; j < lh; j++) {
        const rowGlitch = glitch > 0 && rnd() < glitch * 0.08
        for (let i = 0; i < lw; i++) {
          const k = (j * lw + i) * 4
          const a = (d[k + 3] / 255) * alpha
          const on = a > BAYER[(j % 4) * 4 + (i % 4)] * 0.9
          let col = color
          if (on && glitch > 0 && (rowGlitch || rnd() < glitch * 0.05)) col = GLITCH[(i + j) % 3]
          d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = on ? 255 : 0
        }
      }
      lg.putImageData(img, 0, 0)
      g.imageSmoothingEnabled = false
      const shift = glitch > 0 ? (rnd() - 0.5) * glitch * block * 3 : 0
      g.drawImage(low, x + shift, y, lw * block, lh * block)
    }

    const stop = visibleLoop(stage.current, (ms) => {
      const t = ms / 1000
      sp += (store.evo - sp) * 0.1
      const p = sp
      const { w, h, dpr } = fitCanvas(c, 1.5)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.fillStyle = `rgb(${PAPER})`; g.fillRect(0, 0, w, h)

      const inner = range(p, 0.08, 0.92) // walking span
      const n = evolution.length
      const cur = Math.min(n - 1, Math.floor(inner * n))
      const local = inner * n - cur

      // giant dithered word
      const wordH = Math.min(h * 0.34, w * 0.2)
      blit(w * 0.03, h * 0.5 - wordH * 0.62, w * 0.94, wordH * 1.15, Math.max(4, Math.round(w / 260)), (gg) => {
        gg.fillStyle = '#000'; gg.font = `italic 400 ${wordH}px "Instrument Serif", serif`
        gg.textBaseline = 'alphabetic'; gg.fillText('evolution', 0, wordH * 0.9)
      }, [150, 150, 146], 0.9, 0.15, t)

      // figures
      const figH = Math.min(h * 0.5, w * 0.3)
      const gap = Math.min(w / (n + 0.6), figH * 0.62)
      const x0 = w / 2 - (gap * (n - 1)) / 2 + inner * w * 0.04
      const ground = h * 0.5 + figH * 0.5
      for (let i = 0; i < n; i++) {
        const s = i / (n - 1)
        let block, alpha, glitch, col = INK
        if (i < cur) { block = 4; alpha = 1; glitch = 0 }
        else if (i === cur) { const e = ease.out(clamp(local * 1.6)); block = Math.round(lerp(18, 4, e)); alpha = lerp(0.6, 1, e); glitch = 1 - e + 0.15 }
        else { block = 9; alpha = 0.55; glitch = 0; col = [168, 167, 162] }
        const phase = p * 46 + i * 1.3
        const fw = figH * 0.75
        blit(x0 + i * gap - fw / 2, ground - figH * 1.02, fw, figH * 1.06, block, (gg) => {
          gg.translate(fw * 0.42, figH * 1.02); gg.scale(figH, figH)
          gg.fillStyle = '#000'; gg.strokeStyle = '#000'; gg.lineCap = 'round'; gg.lineJoin = 'round'
          drawFigure(gg, s, phase, i === 0 ? 'flask' : i === n - 1 ? 'pad' : null)
        }, col, alpha, glitch, t + i)
        // stage label under figure
        g.fillStyle = i <= cur ? '#121214' : 'rgba(18,18,20,.35)'
        g.font = '500 10px "JetBrains Mono", monospace'; g.textAlign = 'center'
        g.fillText(evolution[i].code, x0 + i * gap, ground + 22)
        g.fillText(evolution[i].era, x0 + i * gap, ground + 36)
      }
      g.textAlign = 'left'
      // ground line
      g.fillStyle = '#121214'; g.fillRect(w * 0.06, ground + 4, w * 0.88, 1)
      g.fillStyle = '#e8432e'; g.fillRect(w * 0.06, ground + 3, w * 0.88 * inner, 3)

      // pixel dissolve in (from black) and out (to black)
      const dIn = 1 - range(p, 0, 0.07), dOut = range(p, 0.93, 1)
      const dis = Math.max(dIn, dOut)
      if (dis > 0) {
        const B = 48, cols = Math.ceil(w / B), rows = Math.ceil(h / B)
        g.fillStyle = '#050506'
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
          const r = (Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1
          const thr = Math.abs(r) * 0.85 + (dOut > 0 ? (1 - j / rows) * 0.15 : (j / rows) * 0.15)
          if (dis > thr) g.fillRect(i * B, j * B, B + 0.5, B + 0.5)
        }
      }

      // copy swap
      if (cur !== active) {
        active = cur
        const e = evolution[cur]
        const T = txt.current
        scramble(T.code, `${e.code} / 05`, 500)
        scramble(T.name, e.name.toUpperCase(), 650)
        scramble(T.from, `formerly: ${e.from}`, 600)
        if (T.text) { T.text.textContent = e.text; T.text.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.16,1,.3,1)' }) }
        document.querySelectorAll('.evo-rail i').forEach((el, k) => el.classList.toggle('on', k <= cur))
      }
      if (T_opacity(txt.current.copy, p)) { /* handled */ }
    })
    return stop
  }, [])

  return (
    <section id="evo-track" className="evo-track">
      <div className="evo-stage" ref={stage}>
        <canvas ref={cv} className="evo-canvas" />
        <div className="evo-top">
          <div><span className="k">HUMAN</span><span className="d">How the method evolved</span></div>
          <div className="r"><span className="k">2017 — 2026</span><span className="d">Science researcher to systems designer</span></div>
        </div>
        <div className="evo-copy" ref={(el) => (txt.current.copy = el)}>
          <div className="evo-code" ref={(el) => (txt.current.code = el)}>STAGE 01 / 05</div>
          <h3 ref={(el) => (txt.current.name = el)}>OBSERVE</h3>
          <div className="evo-from" ref={(el) => (txt.current.from = el)}>formerly: Lab notebook</div>
          <p ref={(el) => (txt.current.text = el)}>{evolution[0].text}</p>
          <div className="evo-rail">{evolution.map((e, i) => <i key={i} className={i === 0 ? 'on' : ''} />)}</div>
        </div>
      </div>
    </section>
  )
}

function T_opacity(el, p) {
  if (!el) return false
  const v = Math.min(range(p, 0.07, 0.12), 1 - range(p, 0.9, 0.94))
  el.style.opacity = v
  return true
}
