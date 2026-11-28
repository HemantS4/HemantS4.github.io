import * as THREE from 'three'

// Canvas-drawn textures for the things that fly out of the microscope:
// papers, spreadsheets, slides, petri dishes, editor windows, sticky notes.

const INK = '#16171a'
const PAPER = '#f3f1ea'
const RED = '#e8432e'

function mk(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const g = c.getContext('2d')
  draw(g, w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

const mono = (px, w = 400) => `${w} ${px}px "JetBrains Mono", monospace`
const disp = (px) => `800 ${px}px "Archivo", sans-serif`

function lines(g, x, y, w, n, gap = 14, seed = 1) {
  g.fillStyle = 'rgba(22,23,26,.55)'
  for (let i = 0; i < n; i++) {
    const k = ((i * 37 + seed * 13) % 40) / 100
    g.fillRect(x, y + i * gap, w * (0.58 + k), 4)
  }
}

const makers = {
  paper(title, seed) {
    return mk(360, 480, (g, w, h) => {
      g.fillStyle = PAPER; g.fillRect(0, 0, w, h)
      g.fillStyle = INK; g.font = mono(11, 500); g.fillText('IISER MOHALI · DEPT. BIOLOGICAL SCIENCES', 24, 32)
      g.font = disp(26); wrap(g, title, 24, 74, w - 48, 28)
      lines(g, 24, 150, w - 48, 8, 14, seed)
      // figure box
      g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(24, 280, w - 48, 120)
      g.beginPath()
      for (let i = 0; i <= 40; i++) { const x = 30 + i * ((w - 60) / 40); const y = 360 - Math.sin(i * 0.35 + seed) * 30 - i * 0.8; i ? g.lineTo(x, y) : g.moveTo(x, y) }
      g.stroke()
      g.fillStyle = INK; g.font = mono(10); g.fillText('Fig. ' + (seed % 5 + 1) + '  response over time', 24, 420)
      lines(g, 24, 438, w - 48, 3, 12, seed + 3)
    })
  },
  sheet(title) {
    return mk(480, 340, (g, w, h) => {
      g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, w, h)
      g.fillStyle = '#1e6b45'; g.fillRect(0, 0, w, 34)
      g.fillStyle = '#fff'; g.font = mono(13, 600); g.fillText(title, 12, 22)
      g.strokeStyle = '#c9cfc9'; g.lineWidth = 1
      for (let x = 0; x <= w; x += 60) { g.beginPath(); g.moveTo(x + 0.5, 34); g.lineTo(x + 0.5, h); g.stroke() }
      for (let y = 34; y <= h; y += 22) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(w, y + 0.5); g.stroke() }
      g.fillStyle = INK; g.font = mono(11)
      const head = ['ID', 'temp', 'idx', 'n', 'Δt', 'sd', 'p', 'ok']
      head.forEach((t, i) => g.fillText(t, i * 60 + 8, 50))
      for (let r = 1; r < 13; r++) head.forEach((_, i) => {
        const v = i === 0 ? 'T-' + String(r).padStart(2, '0') : (Math.sin(r * 3.1 + i * 1.7) * 0.5 + 0.5).toFixed(i % 2 ? 2 : 3)
        g.fillText(v, i * 60 + 8, 50 + r * 22)
      })
      g.fillStyle = 'rgba(232,67,46,.18)'; g.fillRect(120, 34 + 22 * 4, 60, 22 * 3)
    })
  },
  dish() {
    return mk(400, 400, (g, w) => {
      g.clearRect(0, 0, w, w)
      g.fillStyle = 'rgba(240,244,240,.9)'; g.beginPath(); g.arc(200, 200, 190, 0, Math.PI * 2); g.fill()
      g.strokeStyle = 'rgba(22,23,26,.7)'; g.lineWidth = 4; g.stroke()
      g.lineWidth = 1.5; g.beginPath(); g.arc(200, 200, 172, 0, Math.PI * 2); g.stroke()
      for (let i = 0; i < 70; i++) {
        const a = i * 2.39996, r = Math.sqrt(i / 70) * 150
        const x = 200 + Math.cos(a) * r, y = 200 + Math.sin(a) * r
        g.fillStyle = i % 9 === 0 ? RED : 'rgba(210,170,60,.85)'
        g.beginPath(); g.arc(x, y, 4 + (i % 5) * 2, 0, Math.PI * 2); g.fill()
      }
      g.fillStyle = INK; g.font = mono(14, 600); g.fillText('YEAST AGAR · B-07', 120, 386)
    })
  },
  slide() {
    return mk(520, 180, (g, w, h) => {
      g.fillStyle = 'rgba(220,236,240,.55)'; g.fillRect(0, 0, w, h)
      g.fillStyle = '#f3f1ea'; g.fillRect(0, 0, 140, h)
      g.fillStyle = INK; g.font = mono(13, 600); g.fillText('D. mel', 18, 40); g.fillText('♀ wing', 18, 62)
      g.font = mono(11); g.fillText('2019-08-14', 18, 150)
      g.strokeStyle = 'rgba(22,23,26,.6)'; g.lineWidth = 2
      g.beginPath(); g.ellipse(330, 90, 120, 42, -0.12, 0, Math.PI * 2); g.stroke()
      for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(220, 92); g.quadraticCurveTo(320, 70 + i * 10, 440, 60 + i * 16); g.stroke() }
    })
  },
  unity(title) {
    return mk(520, 340, (g, w, h) => {
      g.fillStyle = '#1d1e21'; g.fillRect(0, 0, w, h)
      g.fillStyle = '#2b2c30'; g.fillRect(0, 0, w, 28)
      g.fillStyle = '#cfd2d6'; g.font = mono(12, 500); g.fillText(title, 12, 19)
      g.fillStyle = '#26272b'; g.fillRect(0, 28, 120, h); g.fillRect(w - 140, 28, 140, h)
      g.fillStyle = '#8b9096'; g.font = mono(10)
      ;['Main Camera', 'Directional', 'Player', '  Rig', '  Hitbox', 'Level_01', 'Canvas'].forEach((t, i) => g.fillText(t, 10, 52 + i * 18))
      ;['Transform', 'Rigidbody', 'PlayerCtrl.cs', 'Animator'].forEach((t, i) => g.fillText(t, w - 130, 52 + i * 18))
      // viewport grid
      g.strokeStyle = 'rgba(255,255,255,.07)'
      for (let x = 120; x < w - 140; x += 20) { g.beginPath(); g.moveTo(x, 28); g.lineTo(x, h); g.stroke() }
      for (let y = 28; y < h; y += 20) { g.beginPath(); g.moveTo(120, y); g.lineTo(w - 140, y); g.stroke() }
      g.fillStyle = RED; g.fillRect(230, 200, 40, 60)
      g.fillStyle = '#4b7bd8'; g.fillRect(150, 270, 220, 14)
      g.fillStyle = '#e5e5e5'; g.fillRect(300, 150, 22, 22)
    })
  },
  figma(title) {
    return mk(440, 340, (g, w, h) => {
      g.fillStyle = '#e9e9e6'; g.fillRect(0, 0, w, h)
      g.fillStyle = '#1a1a1a'; g.font = mono(11, 500); g.fillText(title, 14, 22)
      const frames = [[16, 36, 120, 240], [156, 36, 120, 240], [296, 36, 120, 240]]
      frames.forEach(([x, y, fw, fh], i) => {
        g.fillStyle = '#fff'; g.fillRect(x, y, fw, fh)
        g.fillStyle = i === 1 ? RED : '#1a1a1a'; g.fillRect(x + 10, y + 14, fw - 20, 46)
        g.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 0; k < 6; k++) g.fillRect(x + 10, y + 74 + k * 18, (fw - 20) * (0.5 + ((k * 31) % 40) / 100), 8)
      })
      g.strokeStyle = '#0d99ff'; g.lineWidth = 2; g.strokeRect(156, 36, 120, 240)
      g.fillStyle = '#0d99ff'; g.font = mono(10); g.fillText('120 × 240', 186, 296)
    })
  },
  note(text) {
    return mk(260, 260, (g, w, h) => {
      g.fillStyle = '#f2d14b'; g.fillRect(0, 0, w, h)
      g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(0, 0, w, 26)
      g.fillStyle = INK; g.font = '500 26px "Instrument Serif", serif'
      wrap(g, text, 20, 70, w - 40, 32)
    })
  },
  pcb() {
    return mk(420, 300, (g, w, h) => {
      g.fillStyle = '#1f5f7a'; g.fillRect(0, 0, w, h)
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3
      for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(20, 30 + i * 18); g.lineTo(140 + (i % 4) * 30, 30 + i * 18); g.lineTo(180 + (i % 4) * 30, 60 + i * 12); g.stroke() }
      g.fillStyle = '#111'; g.fillRect(240, 90, 120, 120)
      g.fillStyle = '#c8c8c8'; for (let i = 0; i < 14; i++) { g.fillRect(30 + i * 26, 12, 12, 10); g.fillRect(30 + i * 26, h - 22, 12, 10) }
      g.fillStyle = '#fff'; g.font = mono(14, 600); g.fillText('UNO · R3', 250, 240)
    })
  },
  sprite() {
    return mk(256, 256, (g) => {
      g.fillStyle = '#f3f1ea'; g.fillRect(0, 0, 256, 256)
      const map = [
        '..0000..', '.011110.', '01111110', '01011010', '01111110', '00111100', '.0.00.0.', '0.0..0.0',
      ]
      map.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch === '.') return
        g.fillStyle = ch === '0' ? INK : RED
        g.fillRect(32 + x * 24, 32 + y * 24, 24, 24)
      }))
    })
  },
  chart(title) {
    return mk(440, 300, (g, w, h) => {
      g.fillStyle = PAPER; g.fillRect(0, 0, w, h)
      g.fillStyle = INK; g.font = mono(12, 600); g.fillText(title, 16, 24)
      g.strokeStyle = INK; g.lineWidth = 1.5
      g.beginPath(); g.moveTo(40, 40); g.lineTo(40, 260); g.lineTo(420, 260); g.stroke()
      const vals = [0.32, 0.41, 0.38, 0.55, 0.61, 0.58, 0.72, 0.79, 0.76, 0.88]
      vals.forEach((v, i) => { g.fillStyle = i === 7 ? RED : 'rgba(22,23,26,.8)'; g.fillRect(52 + i * 36, 260 - v * 200, 22, v * 200) })
      g.fillStyle = INK; g.font = mono(10); g.fillText('D1 retention by build', 52, 284)
    })
  },
}

function wrap(g, text, x, y, maxW, lh) {
  const words = text.split(' ')
  let line = ''
  for (const w of words) {
    const t = line ? line + ' ' + w : w
    if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w } else line = t
  }
  g.fillText(line, x, y)
}

// Each artifact: texture kind, world size, and copy.
// PLACEHOLDER: the paper / spreadsheet titles are illustrative. Swap in the
// real thesis, assay and dataset names from the fly research.
export const ARTIFACTS = [
  { kind: 'paper', title: 'Locomotor behaviour in Drosophila', size: [0.9, 1.2] },
  { kind: 'sheet', title: 'assay_trials_2021.xlsx', size: [1.3, 0.92] },
  { kind: 'dish', size: [0.9, 0.9] },
  { kind: 'unity', title: 'ScamShield — Unity 2022.3', size: [1.4, 0.92] },
  { kind: 'slide', size: [1.2, 0.42] },
  { kind: 'note', title: 'Observe first. Fix later.', size: [0.62, 0.62] },
  { kind: 'figma', title: 'Lumen / onboarding v3', size: [1.2, 0.93] },
  { kind: 'paper', title: 'Circadian rhythm field notes', size: [0.9, 1.2] },
  { kind: 'chart', title: 'PLAYTEST 04 · n = 26', size: [1.2, 0.82] },
  { kind: 'pcb', size: [1.0, 0.72] },
  { kind: 'sprite', size: [0.55, 0.55] },
  { kind: 'note', title: 'Players are the sample.', size: [0.62, 0.62] },
  { kind: 'sheet', title: 'moti_economy_v2.xlsx', size: [1.3, 0.92] },
  { kind: 'paper', title: 'Methods: wing morphometrics', size: [0.9, 1.2] },
]

export function buildArtifactTextures() {
  return ARTIFACTS.map((a, i) => makers[a.kind](a.title || '', i + 1))
}
