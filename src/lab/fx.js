// Shared mutable state + small effect helpers for the lab page.
// Kept outside React so rAF loops can read scroll progress without re-renders.

export const store = {
  loaded: false,
  scope: 0,        // 0..1 progress through the microscope track (smoothed in scenes)
  evo: 0,          // 0..1 progress through the evolution track
  works: 0,        // 0..1 progress through the works track
  mouse: { x: 0, y: 0, nx: 0, ny: 0 },
}

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, t) => a + (b - a) * t
// remap v from [a,b] to [0,1], clamped
export const range = (v, a, b) => clamp((v - a) / (b - a))
export const ease = {
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  expo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
}

const GLYPHS = '#%&*+=<>/\\|01ABCDEFGHJKLMNPRSTUVXYZ'

// Matrix-ish decode: scrambles el.textContent into `text` over `dur` ms.
export function scramble(el, text, dur = 700) {
  if (!el) return
  if (el._scr) cancelAnimationFrame(el._scr)
  const start = performance.now()
  const tick = (now) => {
    const t = clamp((now - start) / dur)
    let out = ''
    for (let i = 0; i < text.length; i++) {
      const reveal = t * (text.length + 6) - i
      if (text[i] === ' ' || reveal > 6) out += text[i]
      else if (reveal > 0) out += GLYPHS[(Math.random() * GLYPHS.length) | 0]
      else out += ' '
    }
    el.textContent = out
    if (t < 1) el._scr = requestAnimationFrame(tick)
  }
  el._scr = requestAnimationFrame(tick)
}

// 4x4 Bayer matrix for ordered dithering.
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)

// Fit a canvas to its CSS box at device pixel ratio (capped).
export function fitCanvas(canvas, maxDpr = 2) {
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr)
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
  }
  return { w, h, dpr }
}

// Run a rAF loop only while `el` is on screen.
export function visibleLoop(el, fn) {
  let raf = 0
  let on = false
  const loop = (t) => {
    fn(t)
    raf = requestAnimationFrame(loop)
  }
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !on) { on = true; raf = requestAnimationFrame(loop) }
    else if (!e.isIntersecting && on) { on = false; cancelAnimationFrame(raf) }
  })
  io.observe(el)
  return () => { io.disconnect(); cancelAnimationFrame(raf) }
}

// Procedural Drosophila (top view) as drawing primitives, unit space ~[-1,1].
// Used by the loader SVG, the poster x-ray and the pixel canvases.
export function flyGeometry() {
  // Right-side legs (x > 0); left side is the mirror image.
  const right = [
    [[0.08, -0.2], [0.27, -0.32], [0.38, -0.5], [0.42, -0.62]],
    [[0.09, -0.08], [0.32, -0.05], [0.5, 0.03], [0.6, 0.06]],
    [[0.08, 0.02], [0.25, 0.26], [0.36, 0.46], [0.4, 0.62]],
  ]
  const legs = []
  for (const leg of right) {
    legs.push(leg)
    legs.push(leg.map(([x, y]) => [-x, y]))
  }
  return {
    head: { cx: 0, cy: -0.42, rx: 0.15, ry: 0.11 },
    eyes: [{ cx: -0.12, cy: -0.43, rx: 0.075, ry: 0.095 }, { cx: 0.12, cy: -0.43, rx: 0.075, ry: 0.095 }],
    thorax: { cx: 0, cy: -0.14, rx: 0.17, ry: 0.2 },
    abdomen: { cx: 0, cy: 0.3, rx: 0.15, ry: 0.27 },
    segments: [0.12, 0.2, 0.28, 0.36, 0.44, 0.51],
    wings: [
      { cx: -0.36, cy: 0.12, rx: 0.36, ry: 0.13, rot: -0.55 },
      { cx: 0.36, cy: 0.12, rx: 0.36, ry: 0.13, rot: 0.55 },
    ],
    antennae: [[[-0.04, -0.52], [-0.08, -0.62], [-0.14, -0.66]], [[0.04, -0.52], [0.08, -0.62], [0.14, -0.66]]],
    legs,
  }
}
