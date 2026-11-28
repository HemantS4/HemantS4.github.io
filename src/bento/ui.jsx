import React, { useRef } from 'react'

// Section header: mono label with a count, a two-tone uppercase title
// (first line faded, second solid), and an optional note in the last column.
export function SecHead({ label, count, faded, solid, note, id }) {
  return (
    <header className="sh" id={id} data-rv>
      <span className="sh-label"><i />{label}{count != null && <em>({String(count).padStart(2, '0')})</em>}</span>
      <h2 className="sh-title"><span><span>{faded}</span></span><span><span>{solid}</span></span></h2>
      {note && <p className="sh-note">{note}</p>}
    </header>
  )
}

// Text that rolls up to a copy of itself on hover (used on buttons).
export function Roll({ children }) {
  return (
    <span className="roll" aria-hidden="true">
      <span>{children}</span>
      <span>{children}</span>
    </span>
  )
}

// Button-like link: mono caps label that rolls, plus an arrow that nudges.
export function Btn({ href, onClick, children, target, rel, className = '' }) {
  const Tag = href ? 'a' : 'button'
  return (
    <Tag className={`btn ${className}`} href={href} onClick={onClick} target={target} rel={rel} type={href ? undefined : 'button'} aria-label={typeof children === 'string' ? children : undefined}>
      <Roll>{children}</Roll>
      <span className="btn-arrow" aria-hidden="true">→</span>
    </Tag>
  )
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
// Nav link whose letters scramble for a moment on hover, then settle.
export function ScrambleLink({ href, onClick, children }) {
  const ref = useRef(null)
  const text = String(children)
  const run = () => {
    const el = ref.current
    if (!el || el._t) return
    let frame = 0
    const total = text.length * 2 + 4
    el._t = setInterval(() => {
      frame++
      el.textContent = [...text].map((ch, i) => (ch === ' ' || i < (frame - 4) / 2 ? ch : GLYPHS[(Math.random() * 26) | 0])).join('')
      if (frame >= total) { clearInterval(el._t); el._t = 0; el.textContent = text }
    }, 28)
  }
  return <a href={href} onClick={onClick} onPointerEnter={run} onFocus={run}><span ref={ref}>{text}</span></a>
}
