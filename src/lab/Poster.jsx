import React, { useEffect, useRef } from 'react'
import { fitCanvas, flyGeometry, store } from './fx.js'

// Live "exposure" poster behind the microscope: flowing halftone field,
// an x-ray fruit fly drawn in bone-white strokes, a sweeping scan bar.
const BG = '#93d3d2'
const DOT = 'rgba(20,70,75,'
const RED = '#e8432e'

// cheap smooth noise
function n2(x, y, t) {
  return (Math.sin(x * 1.7 + t) + Math.sin(y * 2.3 - t * 0.8) + Math.sin((x + y) * 1.1 + t * 0.6) + Math.sin(Math.hypot(x - 3, y - 2) * 2 - t * 1.3)) / 4
}

export default function Poster() {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current
    const g = c.getContext('2d')
    const F = flyGeometry()
    let raf
    const draw = (ms) => {
      if (store.scope > 0.6) { raf = requestAnimationFrame(draw); return }
      const t = ms / 1000
      const { w, h, dpr } = fitCanvas(c, 1.5)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.fillStyle = BG; g.fillRect(0, 0, w, h)

      // halftone field
      const cell = w < 700 ? 10 : 12
      const mx = store.mouse.x, my = store.mouse.y
      for (let y = cell / 2; y < h; y += cell) {
        for (let x = cell / 2; x < w; x += cell) {
          let v = n2(x / 160, y / 160, t * 0.35) * 0.5 + 0.5
          v *= 0.35 + 0.65 * (y / h) // denser toward bottom
          const d = Math.hypot(x - mx, y - my)
          if (d < 140) v += (1 - d / 140) * 0.45
          const s = Math.max(0, v - 0.28) * cell * 1.05
          if (s > 0.6) { g.fillStyle = DOT + (0.25 + v * 0.45) + ')'; g.fillRect(x - s / 2, y - s / 2, s, s) }
        }
      }

      // x-ray fly
      const cx = w * (w > 900 ? 0.6 : 0.5), cy = h * 0.55, k = Math.min(w, h) * 0.46
      g.save(); g.translate(cx, cy); g.scale(k, k)
      g.shadowColor = 'rgba(255,255,255,.9)'; g.shadowBlur = 14
      g.strokeStyle = 'rgba(250,255,255,.92)'; g.lineCap = 'round'; g.lineJoin = 'round'
      const ell = (e, lw, fill) => { g.save(); g.translate(e.cx, e.cy); g.rotate(e.rot || 0); g.beginPath(); g.ellipse(0, 0, e.rx, e.ry, 0, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill() } g.lineWidth = lw; g.stroke(); g.restore() }
      F.wings.forEach((wg, i) => {
        const flap = Math.sin(t * 2.4 + i) * 0.04
        ell({ ...wg, rot: wg.rot + (i ? flap : -flap) }, 0.004, 'rgba(255,255,255,.12)')
      })
      g.lineWidth = 0.006
      F.legs.forEach((l, i) => {
        const tw = Math.sin(t * 3 + i * 1.3) * 0.012
        g.beginPath(); l.forEach(([x, y], j) => { const xx = x + (j > 1 ? tw : 0); j ? g.lineTo(xx, y) : g.moveTo(xx, y) }); g.stroke()
        l.slice(1).forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 0.008, 0, Math.PI * 2); g.stroke() })
      })
      ell(F.abdomen, 0.006, 'rgba(255,255,255,.1)')
      F.segments.forEach((y) => {
        const half = F.abdomen.rx * Math.sqrt(Math.max(0, 1 - ((y - F.abdomen.cy) / F.abdomen.ry) ** 2))
        g.beginPath(); g.moveTo(-half, y); g.quadraticCurveTo(0, y + 0.02, half, y); g.stroke()
      })
      ell(F.thorax, 0.006, 'rgba(255,255,255,.14)')
      // spine
      g.lineWidth = 0.004; g.beginPath(); g.moveTo(0, -0.34); g.lineTo(0, 0.55); g.stroke()
      ell(F.head, 0.006, 'rgba(255,255,255,.16)')
      g.shadowBlur = 0
      F.eyes.forEach((e) => ell(e, 0.004, 'rgba(232,67,46,.85)'))
      g.restore()

      // scan bar
      const sy = ((t * 0.12) % 1) * h
      g.fillStyle = 'rgba(232,67,46,.85)'; g.fillRect(0, sy, w, 1.5)
      g.fillStyle = 'rgba(232,67,46,.08)'; g.fillRect(0, sy - 40, w, 40)
      g.fillStyle = '#16171a'; g.font = '500 10px "JetBrains Mono", monospace'
      g.fillText(`SCAN ${(sy / h * 100).toFixed(1).padStart(5, '0')}%  · Z ${(Math.sin(t) * 12).toFixed(2)} µm`, w - 280, sy - 6)

      // dot-matrix block (bottom-left)
      const bx = 28, by = h - 150
      for (let i = 0; i < 18; i++) for (let j = 0; j < 7; j++) {
        if (n2(i * 0.6, j * 0.6, t * 2) > 0.05) { g.fillStyle = RED; g.fillRect(bx + i * 9, by + j * 9, 6, 6) }
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} className="poster-canvas" />
}
