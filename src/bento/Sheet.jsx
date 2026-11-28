import React, { useEffect, useState } from 'react'

// Expanded project preview. The media block shares a data-flip-id with the
// tile it came from, so GSAP Flip morphs one into the other.
export default function Sheet({ w, index, total, onClose, onStep }) {
  const [shot, setShot] = useState(w.thumbnail)
  useEffect(() => { setShot(w.thumbnail) }, [w])

  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onStep(1)
      if (e.key === 'ArrowLeft') onStep(-1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose, onStep])

  const shots = [w.thumbnail, ...w.gallery.filter((g) => g !== w.thumbnail)].slice(0, 4)

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={w.title}>
      <div className="sheet-scrim" onClick={onClose} />
      <article className="sheet-card" data-flip-id={`tile-${w.id}`}>
        <div className="sheet-media" data-flip-id={`media-${w.id}`}>
          <img src={shot} alt={`${w.title} preview`} />
        </div>
        <div className="sheet-body">
          <header>
            <span className="n">{String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span>
            <button type="button" className="x" onClick={onClose} aria-label="Close preview">
              <svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8" /></svg>
            </button>
          </header>
          <h2 className="reveal" style={{ '--d': 0 }}>{w.title}</h2>
          <p className="cat reveal" style={{ '--d': 1 }}>{w.category} · {w.year}</p>
          <p className="desc reveal" style={{ '--d': 2 }}>{w.description || w.blurb}</p>
          <dl className="reveal" style={{ '--d': 3 }}>
            {w.role && <><dt>Role</dt><dd>{w.role}</dd></>}
            {w.duration && <><dt>Duration</dt><dd>{w.duration}</dd></>}
            {w.tools.length > 0 && <><dt>Tools</dt><dd>{w.tools.join(', ')}</dd></>}
          </dl>
          {shots.length > 1 && (
            <div className="thumbs reveal" style={{ '--d': 4 }}>
              {shots.map((s) => (
                <button type="button" key={s} className={s === shot ? 'on' : ''} onClick={() => setShot(s)} aria-label="Show image">
                  <img src={s} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
          <footer className="reveal" style={{ '--d': 5 }}>
            <a className="cta" href={w.href}>Read the case study <svg viewBox="0 0 16 16"><path d="M4 12 12 4M6 4h6v6" /></svg></a>
            <div className="step">
              <button type="button" onClick={() => onStep(-1)} aria-label="Previous project">←</button>
              <span>{index + 1}/{total}</span>
              <button type="button" onClick={() => onStep(1)} aria-label="Next project">→</button>
            </div>
          </footer>
        </div>
      </article>
    </div>
  )
}
