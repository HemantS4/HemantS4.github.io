// The background grid lines as hanging chimes.
// Each of the 5 vertical lines is a chain of nodes hung from the top of the
// screen with a free lower end, simulated with a soft, slow wave equation.
// A gentle breeze keeps them drifting; the cursor brushes them aside;
// pluck(x, y, amp) and strum() give them a soft push from elsewhere on the page.
// Where a line is touched it glows softly and sheds a few points of light.

const NODES = 96
const KICK = 0.1       // how hard a strike hits

let strings = []
let W = 0, H = 0, dpr = 1, canvas = null, g = null, fx = null, fg = null, raf = 0
let mx = -9999, my = -9999, pmx = -9999
let acc = '255,90,42'
const sparks = []      // { x, y, vx, vy, life }
const glints = []      // { s, y, life } accent highlight where a string was touched

function layout() {
  const css = getComputedStyle(document.documentElement)
  const pad = parseFloat(css.getPropertyValue('--pad')) || 28
  const m = css.getPropertyValue('--acc').trim().match(/^#([0-9a-f]{6})$/i)
  if (m) acc = [0, 2, 4].map((k) => parseInt(m[1].slice(k, k + 2), 16)).join(',')
  // lay the strings exactly on the content grid of the full-bleed sections
  let left = Math.max(pad, (W - 1600) / 2 + pad), right = W - left
  const ref = document.querySelector('#work')
  if (ref) {
    const r = ref.getBoundingClientRect(), cs = getComputedStyle(ref)
    left = r.left + parseFloat(cs.paddingLeft); right = r.right - parseFloat(cs.paddingRight)
  }
  const old = strings
  strings = Array.from({ length: 5 }, (_, j) => ({
    x: left + (j * (right - left)) / 4,
    u: old[j] ? old[j].u : new Float32Array(NODES),
    v: old[j] ? old[j].v : new Float32Array(NODES),
  }))
}

function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1)
  W = window.innerWidth; H = window.innerHeight
  for (const [c, x] of [[canvas, g], [fx, fg]]) { c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0) }
  layout()
}

function spark(x, y, n, dir = 0) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2
    const sp = 0.2 + Math.random() * 0.9
    sparks.push({ x, y, vx: Math.cos(a) * sp + dir * 0.4, vy: Math.sin(a) * sp - 0.35, life: 0.7 + Math.random() * 0.3 })
  }
  if (sparks.length > 160) sparks.splice(0, sparks.length - 160)
}

function strike(s, y, amp, width, lit = true) {
  const idx = Math.round((y / H) * (NODES - 1))
  for (let i = 1; i < NODES; i++) s.v[i] += amp * Math.exp(-(((i - idx) / (width * 2.2)) ** 2)) * KICK * 0.35
  if (lit && Math.abs(amp) > 4) {
    glints.push({ s, y, life: 1 })
    spark(s.x + s.u[Math.max(0, Math.min(NODES - 1, idx))], y, Math.min(7, 2 + Math.abs(amp) / 10) | 0, Math.sign(amp))
  }
}

export function pluck(x, y, amp = 30, width = 6) {
  let bi = -1, bd = 1e9
  strings.forEach((s, i) => { const d = Math.abs(s.x - x); if (d < bd) { bd = d; bi = i } })
  if (bi < 0 || bd > 44) return
  strike(strings[bi], y, amp, width)
  // sympathetic vibration in the neighbours, no sparks
  if (strings[bi - 1]) strike(strings[bi - 1], y, amp * 0.14, width * 1.6, false)
  if (strings[bi + 1]) strike(strings[bi + 1], y, amp * 0.14, width * 1.6, false)
}

// How far the rope nearest to x has swung at screen height y (px), so things
// hanging from it can follow. Returns 0 if no rope is within 30px.
export function ropeAt(x, y) {
  let best = null, bd = 30
  for (const s of strings) { const d = Math.abs(s.x - x); if (d < bd) { bd = d; best = s } }
  if (!best || y < 0 || y > H) return 0
  const f = (y / H) * (NODES - 1), i = Math.max(0, Math.min(NODES - 2, Math.floor(f))), t = f - i
  return best.u[i] * (1 - t) + best.u[i + 1] * t
}

// Something hanging from a rope tugs it sideways (vx px/frame) at height y.
export function tug(x, y, vx) {
  let best = null, bd = 30
  for (const s of strings) { const d = Math.abs(s.x - x); if (d < bd) { bd = d; best = s } }
  if (!best) return
  const idx = Math.round((y / H) * (NODES - 1))
  for (let i = 1; i < NODES; i++) best.v[i] += vx * 0.05 * Math.exp(-(((i - idx) / 14) ** 2))
}

export function strum(y = H * 0.5, amp = 34, gap = 70) {
  strings.forEach((s, i) => setTimeout(() => strike(s, y + (i - 2) * 30, amp * (i % 2 ? -1 : 1), 10, false), i * gap))
}

// Chimes, not guitar strings: each line hangs from the top and its lower end
// is free, so it drifts and sways slowly in a soft breeze. The cursor doesn't
// grab a line; moving past one pushes it along like a hand through hanging
// chimes, and the motion travels lazily down the line.
let clock = 0
function step() {
  clock += 1 / 120
  const c = 0.09, damp = 0.0045, home = 0.0011
  const dx = mx - pmx
  strings.forEach((s, j) => {
    const { u, v } = s
    for (let i = 1; i < NODES; i++) {
      const y = i / (NODES - 1)
      // breeze: two slow, out-of-step gusts per line, stronger lower down
      const wind = (Math.sin(clock * 0.55 + j * 1.7 + y * 2.2) * 0.6 + Math.sin(clock * 1.27 + j * 0.9 - y * 3.1) * 0.4) * 0.0016 * y
      const left = u[i - 1], right = i < NODES - 1 ? u[i + 1] : u[i] // free lower end
      v[i] += c * (left + right - 2 * u[i]) - damp * v[i] - home * u[i] + wind
      // a hand moving through: push the line along with the cursor's motion
      if (my > 0 && Math.abs(dx) > 0.5) {
        const py = i * (H / (NODES - 1)), d = Math.hypot(mx - (s.x + u[i]), my - py)
        if (d < 70) v[i] += dx * 0.006 * (1 - d / 70) ** 2
      }
    }
    for (let i = 1; i < NODES; i++) u[i] = Math.max(-60, Math.min(60, u[i] + v[i]))
    // a soft glint where the cursor brushes a line
    const idx = Math.max(0, Math.min(NODES - 1, Math.round((my / H) * (NODES - 1))))
    if (Math.abs(mx - (s.x + u[idx])) < 10 && Math.abs(dx) > 1 && Math.random() < 0.25) { glints.push({ s, y: my, life: 0.7 }); spark(s.x + u[idx], my, 1) }
  })
  pmx = mx
}

function draw() {
  g.clearRect(0, 0, W, H)
  const gap = H / (NODES - 1)
  g.strokeStyle = 'rgba(255,255,255,.13)'
  g.lineWidth = 1
  for (const s of strings) {
    g.beginPath(); g.moveTo(s.x, 0)
    for (let i = 1; i < NODES; i++) {
      const x0 = s.x + s.u[i - 1], y0 = (i - 1) * gap, x1 = s.x + s.u[i], y1 = i * gap
      g.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2)
    }
    g.lineTo(s.x + s.u[NODES - 1], H)
    g.stroke()
  }
  g.fillStyle = 'rgba(255,255,255,.6)'
  g.font = '300 11px "IBM Plex Mono", monospace'
  g.textAlign = 'center'
  for (const s of strings) g.fillText('+', s.x + s.u[Math.round((57 / H) * (NODES - 1))], 61)

  // contact glow + sparkles: soft white light, drawn with the same difference
  // blend as the strings so it reads on dark and light sections alike
  fg.clearRect(0, 0, W, H)
  fg.globalCompositeOperation = 'lighter'
  for (let i = glints.length - 1; i >= 0; i--) {
    const q = glints[i]; q.life -= 0.022
    if (q.life <= 0) { glints.splice(i, 1); continue }
    const idx = Math.max(0, Math.min(NODES - 1, Math.round((q.y / H) * (NODES - 1))))
    const x = q.s.x + q.s.u[idx]
    const e = q.life * q.life
    // the touched stretch of string brightens and blooms
    fg.save()
    fg.shadowColor = `rgba(255,255,255,${(e * 0.9).toFixed(3)})`
    fg.shadowBlur = 14
    fg.strokeStyle = `rgba(255,255,255,${(e * 0.5).toFixed(3)})`
    fg.lineWidth = 1.2
    fg.beginPath()
    for (let k = -6; k <= 6; k++) {
      const j = Math.max(0, Math.min(NODES - 1, idx + k))
      const px = q.s.x + q.s.u[j], py = j * gap
      k === -6 ? fg.moveTo(px, py) : fg.lineTo(px, py)
    }
    fg.stroke()
    fg.restore()
    const r = 26
    const gr = fg.createRadialGradient(x, q.y, 0, x, q.y, r)
    gr.addColorStop(0, `rgba(255,255,255,${(e * 0.22).toFixed(3)})`); gr.addColorStop(1, 'rgba(255,255,255,0)')
    fg.fillStyle = gr; fg.fillRect(x - r, q.y - r, r * 2, r * 2)
  }
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i]
    p.x += p.vx; p.y += p.vy; p.vy += 0.012; p.vx *= 0.97; p.vy *= 0.97; p.life -= 0.016
    if (p.life <= 0) { sparks.splice(i, 1); continue }
    // tiny points of light that twinkle as they drift and fade
    const tw = 0.6 + 0.4 * Math.sin(p.life * 40 + p.x)
    const a = p.life * tw
    const r = 5 * p.life + 1.5
    const gr = fg.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
    gr.addColorStop(0, `rgba(255,255,255,${(a * 0.95).toFixed(3)})`)
    gr.addColorStop(0.25, `rgba(255,250,240,${(a * 0.4).toFixed(3)})`)
    gr.addColorStop(1, 'rgba(255,250,240,0)')
    fg.fillStyle = gr; fg.fillRect(p.x - r, p.y - r, r * 2, r * 2)
  }
  fg.globalCompositeOperation = 'source-over'
}

function loop() {
  step(); step()
  draw()
  raf = requestAnimationFrame(loop)
}

export function mountStrings(el) {
  canvas = el; g = canvas.getContext('2d')
  fx = document.createElement('canvas'); fx.className = 'strings-fx'; fx.setAttribute('aria-hidden', 'true')
  el.after(fx); fg = fx.getContext('2d')
  resize()
  const move = (e) => { mx = e.clientX; my = e.clientY }
  const out = () => { mx = my = -9999 }
  window.addEventListener('pointermove', move, { passive: true })
  document.addEventListener('pointerleave', out)
  window.addEventListener('resize', resize)
  raf = requestAnimationFrame(loop)
  return () => {
    cancelAnimationFrame(raf)
    fx.remove()
    window.removeEventListener('pointermove', move)
    document.removeEventListener('pointerleave', out)
    window.removeEventListener('resize', resize)
  }
}
