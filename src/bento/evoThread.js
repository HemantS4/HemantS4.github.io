// Turn a cut-out figure image into the path a thread takes to "assemble" it:
//  1. the outline: up from the back foot, over the head, down to the front foot
//  2. the weave: back and forth across the figure, row by row from the top,
//     staying inside the figure (it hops across gaps between legs and arms)
// Coordinates are in units where 1 = UNIT_PX source pixels, feet at y = 0,
// y grows downward like the canvas, x centred on the figure's middle.

export const UNIT_PX = 719 // tallest figure's height in the source image
const WORK_H = 300 // working resolution for tracing

export function threadFor(img) {
  const iw = img.naturalWidth, ih = img.naturalHeight
  const sc = WORK_H / ih
  const W = Math.max(2, Math.round(iw * sc)), H = WORK_H
  const c = document.createElement('canvas'); c.width = W + 2; c.height = H + 2
  const g = c.getContext('2d', { willReadFrequently: true })
  g.drawImage(img, 1, 1, W, H)
  const d = g.getImageData(0, 0, W + 2, H + 2).data
  const CW = W + 2, CH = H + 2
  const on = (x, y) => x >= 0 && y >= 0 && x < CW && y < CH && d[(y * CW + x) * 4 + 3] > 90
  const toU = (x, y) => [((x - 1) / sc - iw / 2) / UNIT_PX, ((y - 1) / sc - ih) / UNIT_PX]

  // --- outline (Moore-neighbour tracing on the alpha mask)
  let maxY = 0
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (on(x, y)) maxY = y
  let start = null, endX = 0
  for (let y = maxY - 3; y <= maxY; y++) for (let x = 0; x < CW; x++) if (on(x, y)) { if (!start || x < start[0]) start = [x, y]; endX = Math.max(endX, x) }
  const D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]
  const loop = [start]
  let cur = start, dir = 6
  for (let n = 0; n < 30000; n++) {
    let found = false
    for (let i = 0; i < 8; i++) {
      const dd = (dir + 6 + i) % 8, nx = cur[0] + D[dd][0], ny = cur[1] + D[dd][1]
      if (on(nx, ny)) { cur = [nx, ny]; dir = dd; found = true; break }
    }
    if (!found || (cur[0] === start[0] && cur[1] === start[1])) break
    loop.push(cur)
  }
  let cut = loop.length - 1
  for (let i = 20; i < loop.length; i++) if (loop[i][1] >= maxY - 3 && loop[i][0] >= endX - 2) { cut = i; break }
  let pts = loop.slice(0, cut + 1)
  // smooth the staircase
  const thin = [pts[0]]
  let acc = 0
  for (let i = 1; i < pts.length; i++) { acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc >= 3) { thin.push(pts[i]); acc = 0 } }
  thin.push(pts[pts.length - 1]); pts = thin
  for (let it = 0; it < 2; it++) {
    const o = [pts[0]]
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1]
      o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75])
    }
    o.push(pts[pts.length - 1]); pts = o
  }
  const outline = pts.map(([x, y]) => toU(x, y))

  // --- weave: rows from the top, alternating direction, inside the figure only
  const weave = []
  let top = CH
  for (let y = 0; y < CH; y++) { for (let x = 0; x < CW; x++) if (on(x, y)) { top = y; break } if (top < CH) break }
  const gap = 4 // px between rows at working resolution
  let flip = false, last = null
  for (let y = top + 1; y <= maxY; y += gap) {
    const runs = []
    let s = -1
    for (let x = 0; x <= CW; x++) {
      const o = x < CW && on(x, y)
      if (o && s < 0) s = x
      if (!o && s >= 0) { if (x - s > 2) runs.push([s, x - 1]); s = -1 }
    }
    if (!runs.length) continue
    const order = flip ? runs.slice().reverse().map(([a, b]) => [b, a]) : runs
    order.forEach(([a, b]) => {
      const pa = toU(a, y), pb = toU(b, y)
      // a short step down from the previous row stays drawn; anything longer is a hop
      const hop = !last || Math.hypot(pa[0] - last[0], pa[1] - last[1]) > (gap * 3) / sc / UNIT_PX
      weave.push(hop ? [pa[0], pa[1], 1] : pa)
      const n = Math.max(2, Math.ceil(Math.abs(pb[0] - pa[0]) / 0.01))
      for (let k = 1; k <= n; k++) weave.push([pa[0] + ((pb[0] - pa[0]) * k) / n, pa[1]])
      last = pb
    })
    flip = !flip
  }
  return { outline, weave, w: iw / UNIT_PX, h: ih / UNIT_PX, top: toU(0, top)[1] }
}
