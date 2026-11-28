import React, { useEffect, useRef } from 'react'

// Rotating DNA double helix drawn with characters (after the "Oscillator"
// reference). Base pairs are rungs of dashes; strands are letters.
const BASES = 'ATGC'
const PAIR = { A: 'T', T: 'A', G: 'C', C: 'G' }

export default function AsciiHelix({ rows = 34, width = 22, speed = 1, className = '' }) {
  const ref = useRef(null)
  useEffect(() => {
    const seq = Array.from({ length: rows }, (_, i) => BASES[(i * 7 + (i >> 2)) % 4])
    let raf
    const draw = (ms) => {
      const t = (ms / 1000) * speed
      let out = ''
      for (let y = 0; y < rows; y++) {
        const a = y * 0.42 + t * 1.6
        const x1 = Math.round((Math.sin(a) * 0.5 + 0.5) * (width - 1))
        const x2 = Math.round((Math.sin(a + Math.PI) * 0.5 + 0.5) * (width - 1))
        const front = Math.cos(a) > 0
        const row = Array(width).fill(' ')
        const lo = Math.min(x1, x2), hi = Math.max(x1, x2)
        if (y % 2 === 0) for (let x = lo + 1; x < hi; x++) row[x] = Math.abs(x - (lo + hi) / 2) < 1 ? ':' : '-'
        const b = seq[y]
        row[x1] = front ? b : b.toLowerCase()
        row[x2] = front ? PAIR[b].toLowerCase() : PAIR[b]
        out += row.join('') + '\n'
      }
      if (ref.current) ref.current.textContent = out
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [rows, width, speed])
  return <pre ref={ref} className={`ascii-helix ${className}`} aria-hidden="true" />
}
