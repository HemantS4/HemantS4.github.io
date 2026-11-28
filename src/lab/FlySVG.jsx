import React from 'react'
import { flyGeometry } from './fx.js'

const G = flyGeometry()
const S = 260 // unit -> px in the 600x600 viewBox
const tx = (x) => 300 + x * S
const ty = (y) => 300 + y * S
const pl = (pts) => pts.map(([x, y]) => `${tx(x)},${ty(y)}`).join(' ')

function E({ e, cls = '', i = 0 }) {
  return (
    <ellipse
      className={`draw ${cls}`}
      style={{ '--i': i }}
      pathLength="1"
      cx={tx(e.cx)}
      cy={ty(e.cy)}
      rx={e.rx * S}
      ry={e.ry * S}
      transform={e.rot ? `rotate(${(e.rot * 180) / Math.PI} ${tx(e.cx)} ${ty(e.cy)})` : undefined}
    />
  )
}

// Technical line drawing of a fruit fly with measurement callouts.
// Every stroke is drawn on via CSS (class "draw", staggered by --i).
export default function FlySVG({ callouts = true }) {
  let i = 0
  const veins = G.wings.flatMap((w, wi) => {
    const base = wi === 0 ? 0 : Math.PI
    const at = (th, k = 1) => {
      const lx = w.rx * Math.cos(th) * k, ly = w.ry * Math.sin(th) * k
      const c = Math.cos(w.rot), s = Math.sin(w.rot)
      return [w.cx + lx * c - ly * s, w.cy + lx * s + ly * c]
    }
    const b = at(base, 0.92)
    return [-0.55, -0.2, 0.15, 0.5].map((d) => {
      const t = at(base + Math.PI + d, 0.97)
      const m = [lerpPt(b[0], t[0], 0.5), lerpPt(b[1], t[1], 0.5) + 0.01]
      return [b, m, t]
    })
  })
  return (
    <svg className="fly-svg" viewBox="0 0 600 600" aria-hidden="true">
      <g className="fly-ink">
        {G.wings.map((w, k) => <E key={`w${k}`} e={w} cls="thin" i={i++} />)}
        {veins.map((v, k) => <polyline key={`v${k}`} className="draw hair" style={{ '--i': i++ }} pathLength="1" points={pl(v)} />)}
        {G.legs.map((l, k) => <polyline key={`l${k}`} className="draw" style={{ '--i': i++ }} pathLength="1" points={pl(l)} />)}
        <E e={G.abdomen} i={i++} />
        {G.segments.map((y, k) => {
          const half = G.abdomen.rx * Math.sqrt(Math.max(0, 1 - ((y - G.abdomen.cy) / G.abdomen.ry) ** 2))
          return <line key={`s${k}`} className="draw thin" style={{ '--i': i++ }} pathLength="1" x1={tx(-half)} x2={tx(half)} y1={ty(y)} y2={ty(y)} />
        })}
        <E e={G.thorax} i={i++} />
        <E e={G.head} i={i++} />
        {G.eyes.map((e, k) => <E key={`e${k}`} e={e} cls="eye" i={i++} />)}
        {G.antennae.map((a, k) => <polyline key={`a${k}`} className="draw thin" style={{ '--i': i++ }} pathLength="1" points={pl(a)} />)}
      </g>
      {callouts && (
        <g className="fly-callouts">
          <Callout from={[0.14, -0.46]} to={[0.62, -0.7]} label="COMPOUND EYE" sub="~760 ommatidia" i={i++} />
          <Callout from={[-0.12, -0.64]} to={[-0.62, -0.78]} label="ARISTA" sub="sensory" i={i++} />
          <Callout from={[-0.6, 0.2]} to={[-0.82, 0.46]} label="WING VEIN L3" sub="" i={i++} />
          <Callout from={[0.14, 0.38]} to={[0.66, 0.62]} label="ABDOMEN A1–A6" sub="" i={i++} />
          <Callout from={[0.16, -0.14]} to={[0.72, -0.2]} label="THORAX" sub="flight muscle" i={i++} />
          <g className="draw-fade" style={{ '--i': i++ }}>
            <line className="dim" x1={tx(-0.15)} x2={tx(0.15)} y1={ty(0.66)} y2={ty(0.66)} />
            <line className="dim" x1={tx(-0.15)} x2={tx(-0.15)} y1={ty(0.63)} y2={ty(0.69)} />
            <line className="dim" x1={tx(0.15)} x2={tx(0.15)} y1={ty(0.63)} y2={ty(0.69)} />
            <text x={300} y={ty(0.72) + 4} textAnchor="middle">0.5 mm</text>
          </g>
        </g>
      )}
    </svg>
  )
}

function lerpPt(a, b, t) { return a + (b - a) * t }

function Callout({ from, to, label, sub, i }) {
  const right = to[0] > from[0]
  const x2 = tx(to[0]) + (right ? 60 : -60)
  return (
    <g className="draw-fade" style={{ '--i': i }}>
      <circle cx={tx(from[0])} cy={ty(from[1])} r="2.5" className="dot" />
      <polyline className="lead" points={`${tx(from[0])},${ty(from[1])} ${tx(to[0])},${ty(to[1])} ${x2},${ty(to[1])}`} />
      <text x={right ? tx(to[0]) + 4 : x2} y={ty(to[1]) - 5}>{label}</text>
      {sub && <text className="sub" x={right ? tx(to[0]) + 4 : x2} y={ty(to[1]) + 11}>{sub}</text>}
    </g>
  )
}
