import React, { useEffect, useRef } from 'react'
import { mountCloth } from './cloth.js'

// Project list laid out on the 4-column grid in a repeating pattern:
// a wide card across the two middle columns, then a narrow card on the left
// paired with a wide card on the right that sits lower.
// Each image hangs as cloth from the two ropes either side of it (cloth.js).
// Hover: the cloth wakes up in colour and follows the cursor like fabric,
// a VIEW badge follows the cursor, the name rolls. Click opens the sheet.
const PATTERN = ['w-mid', 'w-left', 'w-right']

function Card({ w, i, onOpen, open }) {
  const frame = useRef(null)
  const fig = useRef(null)
  const img = useRef(null)
  const cvs = useRef(null)
  const cloth = useRef(null)

  // the image hangs as cloth from two ropes (see cloth.js)
  useEffect(() => {
    const c = mountCloth({ canvas: cvs.current, frame: frame.current, fig: fig.current, img: img.current })
    cloth.current = c
    return () => c.destroy()
  }, [])

  const enter = (e) => cloth.current?.enter(e.clientX, e.clientY)
  const leave = () => cloth.current?.leave()
  const move = (e) => {
    cloth.current?.move(e.clientX, e.clientY)
    const r = fig.current.getBoundingClientRect()
    fig.current.style.setProperty('--bx', `${e.clientX - r.left}px`)
    fig.current.style.setProperty('--by', `${e.clientY - r.top}px`)
  }
  const tags = (w.category || '').split(/[·&,]/).map((s) => s.trim()).filter(Boolean).slice(0, 3)
  const name = w.title.split(/\s+[—–-]\s+/)[0] // "Lumen — Companion for…" -> "Lumen"
  return (
    <article className={`wcard ${PATTERN[i % 3]} ${open ? 'is-open' : ''}`} data-flip-id={`tile-${w.id}`}>
      <button type="button" className="wcard-hit" onClick={() => onOpen(w.id)} onPointerEnter={enter} onPointerLeave={leave} onPointerMove={move} aria-label={`Open ${w.title}`}>
        <span className="wcard-frame" ref={frame}>
          <i className="pl tl" /><i className="pl tr" /><i className="pl bl" /><i className="pl br" />
          <canvas className="wcard-cloth" ref={cvs} aria-hidden="true" />
          <figure className="wcard-img" ref={fig} data-flip-id={`media-${w.id}`}>
            <img ref={img} src={w.thumbnail} alt="" loading="lazy" />
            <span className="wcard-view" aria-hidden="true">View</span>
          </figure>
        </span>
        <span className="wcard-meta">
          <span className="wcard-name"><span className="roll" aria-hidden="true"><span>{name}</span><span>{name}</span></span></span>
          <span className="wcard-tags">{tags.map((t) => <span key={t}>{t}</span>)}<span>{w.year}</span></span>
        </span>
      </button>
    </article>
  )
}

export default function Works({ works, onOpen, openId }) {
  return (
    <div className="wlist">
      {works.map((w, i) => <Card key={w.id} w={w} i={i} onOpen={onOpen} open={openId === w.id} />)}
    </div>
  )
}
