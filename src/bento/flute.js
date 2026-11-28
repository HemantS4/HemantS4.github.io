// Reeded ("fluted") glass over the footer.
// The footer's background (slow, glowing red/black/orange light on orange and
// the big STRANGE OX wordmark) is painted, slightly softened, into an
// offscreen canvas. It is then copied to the visible canvas through narrow
// vertical ribs. Each rib is a small cylindrical lens: it is drawn in thin
// sub-columns whose source positions follow a lens curve, so the image is
// smoothly magnified in the middle of the rib and squeezed at its edges, the
// way real reeded glass bends light. Each rib gets a soft light-to-shadow
// falloff and a thin specular line. Behind the glass the orange breathes
// between vermilion and amber, pools of light wander and a soft beam of
// light sweeps across; the refraction flows in a slow wave and leans a
// little toward the cursor.

const RIB = 28        // rib width (px)
const SUB = 7         // sub-columns per rib

export function mountFlute(canvas, footer, page) {
  const g = canvas.getContext('2d')
  const src = document.createElement('canvas'), s = src.getContext('2d')
  const ribs = document.createElement('canvas'), rg = ribs.getContext('2d')
  let W = 1, H = 1, dpr = 1, raf = 0, visible = false, mx = 0, tmx = 0

  const resize = () => {
    const r = footer.getBoundingClientRect()
    dpr = Math.min(2, window.devicePixelRatio || 1)
    W = r.width; H = r.height
    for (const c of [canvas, src]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr) }
    canvas.style.width = `${W}px`; canvas.style.height = `${H}px`
    // one rib's lighting: a thin highlight near the left, shade toward the right
    const rw = Math.round(RIB * dpr)
    ribs.width = rw; ribs.height = 4
    const gr = rg.createLinearGradient(0, 0, rw, 0)
    gr.addColorStop(0, 'rgba(0,0,0,.10)')
    gr.addColorStop(0.16, 'rgba(255,255,255,.16)')
    gr.addColorStop(0.22, 'rgba(255,255,255,.30)')
    gr.addColorStop(0.3, 'rgba(255,255,255,.06)')
    gr.addColorStop(0.6, 'rgba(0,0,0,0)')
    gr.addColorStop(1, 'rgba(0,0,0,.14)')
    rg.clearRect(0, 0, rw, 4); rg.fillStyle = gr; rg.fillRect(0, 0, rw, 4)
  }

  const paintBehind = (t) => {
    s.setTransform(dpr, 0, 0, dpr, 0, 0)
    s.filter = 'none'
    // the base breathes between deep vermilion and warm amber
    const hue = 14 + Math.sin(t * 0.11) * 6, light = 55 + Math.sin(t * 0.07 + 1) * 4
    s.fillStyle = `hsl(${hue.toFixed(2)} 100% ${light.toFixed(2)}%)`; s.fillRect(0, 0, W, H)
    const blob = (x, y, r, c0, c1) => {
      const gr = s.createRadialGradient(x, y, 0, x, y, r)
      gr.addColorStop(0, c0); gr.addColorStop(1, c1)
      s.fillStyle = gr; s.fillRect(0, 0, W, H)
    }
    // pools of light that wander, swell and change shade
    blob(W * (0.25 + 0.14 * Math.sin(t * 0.23)), H * (0.4 + 0.18 * Math.cos(t * 0.19)), W * (0.42 + 0.06 * Math.sin(t * 0.3)), `hsla(${4 + Math.sin(t * 0.2) * 6} 85% 36% / .8)`, 'hsla(4 85% 36% / 0)')
    blob(W * (0.78 + 0.12 * Math.cos(t * 0.17)), H * (0.62 + 0.2 * Math.sin(t * 0.21)), W * 0.4, 'rgba(32,6,3,.6)', 'rgba(32,6,3,0)')
    blob(W * (0.5 + 0.22 * Math.sin(t * 0.13 + 1)), H * (0.25 + 0.14 * Math.sin(t * 0.27)), W * (0.3 + 0.05 * Math.cos(t * 0.4)), `hsla(${32 + Math.sin(t * 0.25) * 8} 100% 70% / .7)`, 'hsla(32 100% 70% / 0)')
    blob(W * (0.1 + 0.3 * (0.5 + 0.5 * Math.sin(t * 0.09))), H * 0.85, W * 0.35, 'hsla(340 80% 45% / .35)', 'hsla(340 80% 45% / 0)')
    // a slow sweep of light crossing the panel, like a lamp passing behind glass
    const sweep = ((t * 0.07) % 1.6) - 0.3
    const lx = sweep * W
    const lg = s.createLinearGradient(lx - W * 0.25, 0, lx + W * 0.25, H)
    lg.addColorStop(0, 'rgba(255,240,220,0)'); lg.addColorStop(0.5, 'rgba(255,236,210,.28)'); lg.addColorStop(1, 'rgba(255,240,220,0)')
    s.fillStyle = lg; s.fillRect(0, 0, W, H)
    // the wordmark, slightly softened as glass would
    const fs = Math.max(90, Math.min(280, W * 0.17))
    s.filter = 'blur(0.6px)'
    s.fillStyle = '#fbf3ee'; s.textAlign = 'center'; s.textBaseline = 'middle'
    s.font = `800 ${fs}px "Host Grotesk", system-ui, sans-serif`
    if ('letterSpacing' in s) s.letterSpacing = `${-fs * 0.05}px`
    s.fillText('STRANGE', W / 2, H / 2 - fs * 0.42)
    s.fillText('OX', W / 2, H / 2 + fs * 0.42)
    s.filter = 'none'
  }

  const frame = (now) => {
    raf = 0
    if (!visible) return
    const t = now / 1000
    mx += (tmx - mx) * 0.05
    paintBehind(t)
    g.setTransform(1, 0, 0, 1, 0, 0)
    const rib = RIB * dpr, Hp = H * dpr, Wp = W * dpr
    const sw = rib / SUB
    for (let x = 0, i = 0; x < Wp; x += rib, i++) {
      // a slow, gentle drift of the whole refraction, plus a lean toward the cursor
      // a continuous slow travel plus a gentle wave, so the glass always feels alive
      const drift = (Math.sin(t * 0.6 + i * 0.18) * 5 + Math.sin(t * 0.23) * 9 + mx * 12) * dpr
      for (let k = 0; k < SUB; k++) {
        const u = (k + 0.5) / SUB - 0.5 // -0.5 .. 0.5 across the rib
        // lens curve: magnified in the middle, compressed toward the edges
        const off = Math.sin(u * Math.PI) * rib * 0.32
        const sx = Math.max(0, Math.min(Wp - sw, x + rib / 2 + off + drift - sw / 2))
        g.drawImage(src, sx, 0, sw * 0.7, Hp, x + k * sw, 0, sw + 0.6, Hp)
      }
    }
    // light and shade across every rib
    g.fillStyle = g.createPattern(ribs, 'repeat'); g.fillRect(0, 0, Wp, Hp)
    // a faint overall sheen, brighter toward the top like light on glass
    const sheen = g.createLinearGradient(0, 0, 0, Hp)
    sheen.addColorStop(0, 'rgba(255,255,255,.08)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(0,0,0,.08)')
    g.fillStyle = sheen; g.fillRect(0, 0, Wp, Hp)
    raf = requestAnimationFrame(frame)
  }
  const start = () => { if (!raf) raf = requestAnimationFrame(frame) }
  const check = () => {
    const shown = page.getBoundingClientRect().bottom < window.innerHeight + 2
    if (shown && !visible) { visible = true; start() } else if (!shown) visible = false
  }
  const move = (e) => { tmx = e.clientX / window.innerWidth - 0.5 }

  window.addEventListener('scroll', check, { passive: true })
  footer.addEventListener('pointermove', move)
  const ro = new ResizeObserver(() => { resize(); check() })
  ro.observe(footer)
  resize(); check()
  return () => {
    cancelAnimationFrame(raf); ro.disconnect()
    window.removeEventListener('scroll', check); footer.removeEventListener('pointermove', move)
  }
}
