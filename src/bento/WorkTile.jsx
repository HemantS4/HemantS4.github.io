import React, { useEffect, useRef } from 'react'

const STEP_MS = 1300

// Work tile, hover choreography:
// 1. the card tilts toward the cursor on a spring, with a moving glare
// 2. the gallery plays like stories: bars at the top fill, shots crossfade
// 3. the title rerolls letter by letter, then the details unfold
// Everything writes to the DOM in one rAF loop; React never re-renders on hover.
export default function WorkTile({ w, onOpen, hidden, open }) {
  const ref = useRef(null)
  const st = useRef({ on: false, x: 0.5, y: 0.5, rx: 0, ry: 0, tx: 0, ty: 0, idx: 0, raf: 0, timer: 0, armed: false })
  const n = w.frames.length

  useEffect(() => () => { cancelAnimationFrame(st.current.raf); clearInterval(st.current.timer) }, [])

  const el = () => ref.current
  const setFrame = (i) => {
    const s = st.current, root = el()
    const imgs = root.querySelectorAll('.frame')
    const segs = root.querySelectorAll('.segs i')
    imgs[s.idx]?.classList.remove('on')
    imgs[i]?.classList.add('on')
    segs.forEach((g, k) => { g.classList.toggle('done', k < i); g.classList.remove('run') })
    void segs[i]?.offsetWidth // restart the fill animation
    segs[i]?.classList.add('run')
    s.idx = i
  }

  const loop = () => {
    const s = st.current, root = el()
    if (!root) return
    // spring the tilt toward target
    s.rx += (s.tx - s.rx) * 0.12
    s.ry += (s.ty - s.ry) * 0.12
    root.style.setProperty('--rx', `${s.rx.toFixed(2)}deg`)
    root.style.setProperty('--ry', `${s.ry.toFixed(2)}deg`)
    if (s.on || Math.abs(s.rx) > 0.02 || Math.abs(s.ry) > 0.02) s.raf = requestAnimationFrame(loop)
    else s.raf = 0
  }
  const kick = () => { if (!st.current.raf) st.current.raf = requestAnimationFrame(loop) }

  const enter = () => {
    const s = st.current, root = el()
    s.on = true
    if (!s.armed) {
      s.armed = true
      root.querySelectorAll('img[data-src]').forEach((im) => { im.src = im.dataset.src; im.removeAttribute('data-src') })
    }
    setFrame(0)
    clearInterval(s.timer)
    if (n > 1) s.timer = setInterval(() => setFrame((st.current.idx + 1) % n), STEP_MS)
    kick()
  }
  const move = (e) => {
    const s = st.current, root = el()
    const r = root.getBoundingClientRect()
    const px = e.clientX - r.left, py = e.clientY - r.top
    s.x = px / r.width; s.y = py / r.height
    s.ty = (s.x - 0.5) * 9
    s.tx = (0.5 - s.y) * 7
    root.style.setProperty('--gx', `${px}px`)
    root.style.setProperty('--gy', `${py}px`)
    kick()
  }
  const leave = () => {
    const s = st.current, root = el()
    s.on = false; s.tx = 0; s.ty = 0
    clearInterval(s.timer)
    setFrame(0)
    root.querySelectorAll('.segs i').forEach((g) => g.classList.remove('run', 'done'))
    kick()
  }

  const chars = [...w.title]

  return (
    <button
      ref={ref}
      type="button"
      className={`tile work ${hidden ? 'is-hidden' : ''} ${open ? 'is-open' : ''}`}
      style={{ '--c': w.c, '--r': w.r }}
      data-flip-id={`tile-${w.id}`}
      onPointerEnter={enter}
      onPointerMove={move}
      onPointerLeave={leave}
      onFocus={enter}
      onBlur={leave}
      onClick={() => onOpen(w.id)}
      aria-label={`${w.title}. ${w.blurb}. Open preview`}
    >
      <span className="card">
        <span className="media" data-flip-id={`media-${w.id}`}>
          {w.frames.map((src, i) => (
            <img key={src} className={`frame ${i === 0 ? 'on' : ''}`} alt="" {...(i === 0 ? { src } : { 'data-src': src })} />
          ))}
        </span>
        <span className="shade" />
        <span className="glare" />

        {n > 1 && <span className="segs" aria-hidden="true">{w.frames.map((_, i) => <i key={i}><b /></i>)}</span>}

        <span className="tags" aria-hidden="true">
          <span className="idx">{w.n}</span>
          <span className="cat">{w.category}</span>
        </span>

        <span className="cap" aria-hidden="true">
          <span className="title">
            {chars.map((ch, i) => <span key={i} className="tc" style={{ '--i': i }}><span>{ch === ' ' ? ' ' : ch}</span></span>)}
          </span>
          <span className="more">
            <span className="more-in">
              <span className="blurb">{w.blurb}</span>
              <span className="wfacts">
                <span><em>Year</em>{w.year}</span>
                {w.role && <span><em>Role</em>{w.role}</span>}
                {w.duration && <span><em>Time</em>{w.duration}</span>}
              </span>
              <span className="tools">{w.tools.slice(0, 5).map((t) => <i key={t}>{t}</i>)}</span>
            </span>
          </span>
          <span className="open">Open <svg viewBox="0 0 16 16"><path d="M4 12 12 4M6 4h6v6" /></svg></span>
        </span>
      </span>
    </button>
  )
}
