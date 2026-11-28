// A project image as a piece of cloth tied to two wires.
// The image is a grid of points simulated with Verlet integration and soft
// distance constraints (so it stretches a little), plus a weak pull back to
// its flat shape (so at rest it reads as a clean, flat tile). Its top corners
// hang firmly from the two wires either side of it, and its left and right
// edges are held toward those wires by short, slightly elastic ties: when a
// wire sways, bends or is pushed, the tile goes with it. The frame's hairlines
// and plus marks are drawn here too so they ride the wires.
// Moving the cursor across the cloth drags it like fabric, and the drag tugs
// the wires in turn. Rendered on a 2D canvas by texture-mapping each triangle.

import { ropeAt, tug } from './strings.js'

const C = 12 // columns of points
const PAD = { l: 70, r: 70, t: 30, b: 90 } // room around the frame for the cloth to swing into

export function mountCloth({ canvas, frame, fig, img }) {
  const g = canvas.getContext('2d')
  let dpr = 1, cw = 0, ch = 0, R = 9, w = 0, h = 0, ix = 0, iy = 0
  let X, Y, PX, PY, RX, RY, SL = null, SR = null
  let raf = 0, visible = false, hover = false
  let pointer = null, prevPointer = null
  let sx = 0, sy = 0, sw = 1, sh = 1

  const setup = () => {
    const fr = frame.getBoundingClientRect(), fg = fig.getBoundingClientRect()
    dpr = Math.min(2, window.devicePixelRatio || 1)
    cw = fr.width + PAD.l + PAD.r; ch = fr.height + PAD.t + PAD.b
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr)
    canvas.style.width = `${cw}px`; canvas.style.height = `${ch}px`
    w = fg.width; h = fg.height
    ix = fg.left - fr.left + PAD.l; iy = fg.top - fr.top + PAD.t
    R = Math.max(5, Math.round(((C - 1) * h) / w) + 1)
    const n = C * R
    X = new Float32Array(n); Y = new Float32Array(n); PX = new Float32Array(n); PY = new Float32Array(n)
    RX = new Float32Array(n); RY = new Float32Array(n)
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
      const k = j * C + i
      X[k] = PX[k] = RX[k] = ix + (i / (C - 1)) * w
      Y[k] = PY[k] = RY[k] = iy + (j / (R - 1)) * h
    }
    // object-fit: cover, centred
    const iw = img.naturalWidth || 1, ih = img.naturalHeight || 1
    const s = Math.max(w / iw, h / ih)
    sw = w / s; sh = h / s; sx = (iw - sw) / 2; sy = (ih - sh) / 2
  }

  const step = (fr) => {
    // how far each wire has swung at every row of the tile (screen space)
    const rl = new Float32Array(R), rr = new Float32Array(R)
    for (let j = 0; j < R; j++) {
      const ys = fr.top + (iy - PAD.t) + (j / (R - 1)) * h
      rl[j] = ropeAt(fr.left, ys); rr[j] = ropeAt(fr.right, ys)
    }
    // follow the wires through a gentle low-pass so the tile glides, never jitters
    if (!SL || SL.length !== R) { SL = Float32Array.from(rl); SR = Float32Array.from(rr) }
    for (let j = 0; j < R; j++) { SL[j] += (rl[j] - SL[j]) * 0.06; SR[j] += (rr[j] - SR[j]) * 0.06; rl[j] = SL[j]; rr[j] = SR[j] }
    const fTop = [ropeAt(fr.left, fr.top), ropeAt(fr.right, fr.top)]
    const fBot = [ropeAt(fr.left, fr.bottom), ropeAt(fr.right, fr.bottom)]
    const dx = w / (C - 1), dy = h / (R - 1), dd = Math.hypot(dx, dy)
    // cursor drag (in canvas space)
    let mvx = 0, mvy = 0, mx = -1e4, my = -1e4
    if (pointer && prevPointer) { mvx = pointer[0] - prevPointer[0]; mvy = pointer[1] - prevPointer[1] }
    if (pointer) { mx = pointer[0] - fr.left + PAD.l; my = pointer[1] - fr.top + PAD.t }
    prevPointer = pointer
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
      const k = j * C + i
      // rest shape rides the wires: blend the two wires across the width
      const u = i / (C - 1)
      RX[k] = ix + u * w + rl[j] * (1 - u) + rr[j] * u
      RY[k] = iy + (j / (R - 1)) * h
      const vx = (X[k] - PX[k]) * 0.9, vy = (Y[k] - PY[k]) * 0.9 // heavier damping: slow, soft motion
      PX[k] = X[k]; PY[k] = Y[k]
      // weak memory of the flat tile so it settles back to a clean rectangle
      const mem = 0.045 - (j / (R - 1)) * 0.015
      X[k] += vx + (RX[k] - X[k]) * mem
      Y[k] += vy + (RY[k] - Y[k]) * mem + 0.015
      if (hover) {
        const d = Math.hypot(X[k] - mx, Y[k] - my)
        if (d < 140) { const f = (1 - d / 140) ** 2 * 0.06; X[k] += mvx * f; Y[k] += mvy * f * 0.4 }
      }
    }
    // soft constraints: structural + shear, a few passes
    const link = (a, b, L, s) => {
      const ddx = X[b] - X[a], ddy = Y[b] - Y[a], dist = Math.hypot(ddx, ddy) || 1e-6
      const diff = ((dist - L) / dist) * 0.5 * s
      X[a] += ddx * diff; Y[a] += ddy * diff; X[b] -= ddx * diff; Y[b] -= ddy * diff
    }
    for (let it = 0; it < 3; it++) {
      for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
        const k = j * C + i
        if (i < C - 1) link(k, k + 1, dx, 0.8)
        if (j < R - 1) link(k, k + C, dy, 0.8)
        if (i < C - 1 && j < R - 1) { link(k, k + C + 1, dd, 0.35); link(k + 1, k + C, dd, 0.35) }
      }
      // side ties: each edge row is held toward its wire, a little elastic
      for (let j = 1; j < R; j++) {
        const kl = j * C, kr = j * C + C - 1
        X[kl] += (ix + rl[j] - X[kl]) * 0.3
        X[kr] += (ix + w + rr[j] - X[kr]) * 0.3
      }
      // top corners hang firmly from the wires
      X[0] = ix + rl[0]; Y[0] = iy; X[C - 1] = ix + w + rr[0]; Y[C - 1] = iy
    }
    // dragging the tile pulls its wires along at the height of the cursor
    if (hover && pointer && Math.abs(mvx) > 0.5) {
      tug(fr.left, pointer[1], mvx * 0.08); tug(fr.right, pointer[1], mvx * 0.08)
    }
    return { rl, rr, fTop, fBot, fw: fr.width, fh: fr.height }
  }

  // draw one triangle of the image, mapped from source (u,v) to cloth (x,y)
  const tri = (x0, y0, x1, y1, x2, y2, u0, v0, u1, v1, u2, v2) => {
    const cx = (x0 + x1 + x2) / 3, cy = (y0 + y1 + y2) / 3
    const grow = (x, y) => { const l = Math.hypot(x - cx, y - cy) || 1; return [x + ((x - cx) / l) * 0.6, y + ((y - cy) / l) * 0.6] }
    const [a0, b0] = grow(x0, y0), [a1, b1] = grow(x1, y1), [a2, b2] = grow(x2, y2)
    const den = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0)
    if (Math.abs(den) < 1e-9) return
    const A = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / den
    const B = ((x2 - x0) * (u1 - u0) - (x1 - x0) * (u2 - u0)) / den
    const Cc = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / den
    const D = ((y2 - y0) * (u1 - u0) - (y1 - y0) * (u2 - u0)) / den
    const E = x0 - A * u0 - B * v0, F = y0 - Cc * u0 - D * v0
    g.save()
    g.beginPath(); g.moveTo(a0, b0); g.lineTo(a1, b1); g.lineTo(a2, b2); g.closePath(); g.clip()
    g.transform(A, Cc, B, D, E, F)
    const umin = Math.max(0, Math.min(u0, u1, u2) - 1), vmin = Math.max(0, Math.min(v0, v1, v2) - 1)
    const umax = Math.min(img.naturalWidth, Math.max(u0, u1, u2) + 1), vmax = Math.min(img.naturalHeight, Math.max(v0, v1, v2) + 1)
    g.drawImage(img, umin, vmin, umax - umin, vmax - vmin, umin, vmin, umax - umin, vmax - vmin)
    g.restore()
  }

  const draw = ({ rl, rr, fTop, fBot, fw, fh }) => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, cw, ch)
    // the frame rides the wires: hairlines top and bottom, a plus at each tie
    const tl = [PAD.l + fTop[0], PAD.t], tr = [PAD.l + fw + fTop[1], PAD.t]
    const bl = [PAD.l + fBot[0], PAD.t + fh], br = [PAD.l + fw + fBot[1], PAD.t + fh]
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1
    g.beginPath(); g.moveTo(...tl); g.lineTo(...tr); g.moveTo(...bl); g.lineTo(...br); g.stroke()
    g.strokeStyle = 'rgba(242,242,239,.95)'
    g.beginPath()
    for (const [x, y] of [tl, tr, bl, br]) { g.moveTo(x - 8, y); g.lineTo(x + 8, y); g.moveTo(x, y - 8); g.lineTo(x, y + 8) }
    g.stroke()
    const U = (i) => sx + (i / (C - 1)) * sw, V = (j) => sy + (j / (R - 1)) * sh
    const restA = (w / (C - 1)) * (h / (R - 1))
    for (let j = 0; j < R - 1; j++) for (let i = 0; i < C - 1; i++) {
      const a = j * C + i, b = a + 1, c = a + C, d = c + 1
      tri(X[a], Y[a], X[b], Y[b], X[c], Y[c], U(i), V(j), U(i + 1), V(j), U(i), V(j + 1))
      tri(X[b], Y[b], X[d], Y[d], X[c], Y[c], U(i + 1), V(j), U(i + 1), V(j + 1), U(i), V(j + 1))
      // folds: squeezed cells darken, stretched cells catch a little light
      const area = Math.abs((X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]))
      const s = (restA - area) / restA
      if (Math.abs(s) > 0.02) {
        g.fillStyle = s > 0 ? `rgba(0,0,0,${Math.min(0.25, s * 1.2).toFixed(3)})` : `rgba(255,255,255,${Math.min(0.08, -s * 0.6).toFixed(3)})`
        g.beginPath(); g.moveTo(X[a], Y[a]); g.lineTo(X[b], Y[b]); g.lineTo(X[d], Y[d]); g.lineTo(X[c], Y[c]); g.closePath(); g.fill()
      }
    }
  }

  const loop = () => {
    raf = 0
    if (!visible || !img.naturalWidth) return
    const fr = frame.getBoundingClientRect()
    draw(step(fr))
    raf = requestAnimationFrame(loop)
  }
  const start = () => { if (!raf) raf = requestAnimationFrame(loop) }

  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start() }, { rootMargin: '120px' })
  const ro = new ResizeObserver(() => { if (img.naturalWidth) setup() })
  const ready = () => { setup(); frame.classList.add('has-cloth'); io.observe(frame); ro.observe(frame) }
  if (img.complete && img.naturalWidth) ready(); else img.addEventListener('load', ready, { once: true })

  return {
    move(x, y) { pointer = [x, y] },
    enter(x, y) { hover = true; pointer = [x, y]; prevPointer = null },
    leave() { hover = false; pointer = null; prevPointer = null },
    destroy() { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); img.removeEventListener('load', ready) },
  }
}
