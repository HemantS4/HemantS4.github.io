import React, { useEffect, useRef } from 'react'
import { process as steps } from './data.js'

// Design process as a row of grid cells, scrolled sideways.
// Visual language: hairline grid, a plus at every intersection, a mono step
// number, a bold title and a short mono line. The steps sit in two staggered
// rows like bricks (1, 3, 5 on top; 2, 4 below, offset by half a cell), so
// each cell is two grid columns wide. The section pins; scrolling slides the
// rows left while an orange line runs along the seam between the rows. As
// its head passes a step's left border the highlight turns the corner: it
// climbs that side and runs along the cell's outer edge; the plus marks turn,
// the title rises out of a mask and the text settles with a faint scanline.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (t) => t * t * (3 - 2 * t)
const GLYPHS = 'abcdefghijklmnopqrstuvwxyz/<>-_=+'

function decode(el, ms = 900) {
  if (!el) return
  const text = el.dataset.text || (el.dataset.text = el.textContent)
  const t0 = performance.now()
  cancelAnimationFrame(el._dec)
  const tick = (now) => {
    const k = smooth(clamp((now - t0) / ms))
    const head = Math.floor(k * (text.length + 1))
    let out = ''
    for (let i = 0; i < text.length; i++) {
      const c = text[i]
      out += i === head - 1 && c !== ' ' && Math.random() < 0.3 ? GLYPHS[(Math.random() * GLYPHS.length) | 0] : c
    }
    el.textContent = out
    if (k < 1) el._dec = requestAnimationFrame(tick)
    else el.textContent = text
  }
  el._dec = requestAnimationFrame(tick)
}

const Plus = ({ c }) => <i className={`pc-plus ${c}`} aria-hidden="true" />

export default function Process() {
  const sec = useRef(null)
  const win = useRef(null)
  const track = useRef(null)
  const cells = useRef([])
  const n = steps.length

  useEffect(() => {
    let raf = 0, sp = 0, last = 0, running = false, lean = 0
    const on = []
    const frame = (now) => {
      raf = running ? requestAnimationFrame(frame) : 0
      const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now
      const r = sec.current.getBoundingClientRect()
      // the bottom padding is breathing room after the pin, not scroll travel
      const pad = parseFloat(getComputedStyle(sec.current).paddingBottom) || 0
      const target = clamp(-r.top / Math.max(1, r.height - pad - window.innerHeight))
      const prev = sp
      sp += (target - sp) * Math.min(1, dt * 4.5)
      lean += (Math.max(-2.5, Math.min(2.5, (sp - prev) * 800)) - lean) * Math.min(1, dt * 6)
      const ww = win.current.clientWidth, tw = track.current.offsetWidth
      const x = -sp * Math.max(0, tw - ww)
      track.current.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`
      track.current.style.setProperty('--lean', `${lean.toFixed(3)}deg`)
      // an orange line runs along the seam between the rows; its head moves
      // left to right across the screen as you scroll
      const headX = sp * tw
      track.current.style.setProperty('--hx', `${headX.toFixed(1)}px`)
      // a step switches on as the head passes its left border: the highlight
      // climbs that side and runs along the cell's outer edge
      cells.current.forEach((c, i) => {
        if (!c) return
        const edge = c.offsetLeft + c.offsetWidth * 0.08
        const a = smooth(clamp((headX - edge + c.offsetWidth * 0.25) / (c.offsetWidth * 0.5)))
        c.style.setProperty('--a', a.toFixed(3))
        if (!on[i] && headX >= edge) {
          on[i] = true
          c.classList.add('on')
          c.querySelectorAll('[data-decode]').forEach((el, j) => setTimeout(() => decode(el, 650 + Math.min(700, el.textContent.length * 10)), 300 + j * 90))
        } else if (on[i] && headX < edge - c.offsetWidth * 0.05) { on[i] = false; c.classList.remove('on') }
      })
    }
    const start = () => { if (!running) { running = true; last = 0; raf = requestAnimationFrame(frame) } }
    const stop = () => { running = false; cancelAnimationFrame(raf) }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()))
    io.observe(sec.current)
    return () => { stop(); io.disconnect() }
  }, [n])

  return (
    <section id="process" className="pc light" ref={sec} style={{ '--n': n }}>
      <div className="pc-stage">
        <header className="pc-head">
          <div className="pc-titles">
            <span className="sh-label"><i />Process</span>
            <h2 className="pc-title"><span>My design</span><span>process</span></h2>
          </div>
          <p className="pc-intro">A background in biology and a master’s in design gave me one loop I trust: look closely, ask a sharp question, test it, measure honestly, and go again.</p>
        </header>
        <div className="pc-window" ref={win}>
          <div className="pc-track" ref={track}>
            <i className="pc-line" aria-hidden="true"><b /></i>
            {steps.map((s, i) => (
              <article className={`pc-cell pc-step ${i % 2 ? 'low' : 'high'}`} key={s.name} ref={(el) => (cells.current[i] = el)} style={{ '--i': i }}>
                <Plus c="tl" /><Plus c="tr" /><Plus c="bl" /><Plus c="br" />
                <i className="pc-side" aria-hidden="true" />
                <i className="pc-fill" aria-hidden="true" />
                <div className="pc-top">
                  <span className="pc-num" data-decode>{`${String(i + 1).padStart(2, '0')}/`}</span>
                </div>
                <div className="pc-body">
                  <h3 className="pc-name"><span>{s.name}</span></h3>
                  <p className="pc-text" data-decode>{s.work}</p>
                  <p className="pc-methods" data-decode>{s.methods.join(' · ')}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
