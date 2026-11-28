// A 3D game controller hanging by its own braided cable from the bottom edge
// of the page, over the footer (after the hanging chilli-and-lime charm on
// merch.samayraina.co). As the page lifts off the footer the anchor rises with
// it, so the controller is lowered into view and swings. Physics: a short
// Verlet rope (position-based, fixed 120 Hz steps) ending in a rigid stick for
// the controller; sideways motion twists it on the cable and it untwists
// slowly. Grab it to pull it around; a click right after a drag is ignored.
// Rendered with three.js: a deep, pillowed, soft-touch body with domed
// buttons, dished thumbsticks, a touch pad, bumpers and a light bar, lit by a
// key, fill and rim light over a room environment, with a soft contact shadow.

import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

const STEP = 1 / 120
const GRAVITY = -2200      // px/s^2
const DAMPING = 0.985
const MAX_SPEED = 6        // px per step
let SEG = 34               // cable link (px); stretched to the footer's height on resize
const LINKS = 8
const S = 3.6              // controller scale (outline units -> px)
const BODY_L = 86 * S      // plug to bottom of the grips

// controller outline (x right, y down from where the cable enters)
const OUTLINE = [
  [0, 0], [30, 0, 52, 2, 62, 12], [74, 24, 80, 52, 75, 70], [71, 84, 58, 86, 50, 76], [42, 66, 34, 58, 20, 58],
  [-20, 58], [-34, 58, -42, 66, -50, 76], [-58, 86, -71, 84, -75, 70], [-80, 52, -74, 24, -62, 12], [-52, 2, -30, 0, 0, 0],
]


// The controller's skin: a two-tone white and black shell in the style of a
// current-generation controller, with a fan-made GTA VI sticker on the left
// grip (original artwork, not the official logo). Drawn once on a canvas and
// mapped onto the shell's front and back.
function skinTexture() {
  const W = 2048, H = 1152
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')
  g.scale(2, 2) // draw at 1024x576, store at double resolution for a crisp sticker
  // controller units -> canvas pixels (matches the UV mapping set on the shell)
  const SW = 176 * S, SH = 99 * S
  const P = (ux, uy) => [((ux * S) / SW + 0.5) * 1024, (0.07 + (uy * S) / SH) * 576]
  // white shell
  g.fillStyle = '#eeede8'; g.fillRect(0, 0, W, H)
  // black centre body: wide at the top, narrowing between the sticks
  g.fillStyle = '#141414'
  g.beginPath()
  g.moveTo(...P(-36, -6)); g.lineTo(...P(36, -6))
  g.bezierCurveTo(...P(34, 20), ...P(30, 40), ...P(26, 60))
  g.lineTo(...P(-26, 60))
  g.bezierCurveTo(...P(-30, 40), ...P(-34, 20), ...P(-36, -6))
  g.fill()
  // a soft panel line where white meets black
  g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 3; g.stroke()
  // a fan-made GTA VI sticker on the left grip (original artwork, not the
  // official logo): a die-cut retro-sunset scene with palms, a striped sun and
  // chrome lettering, with a holographic sheen and a thick white border
  g.save()
  const [sx, sy] = P(-54, 66)
  g.translate(sx, sy); g.rotate(-0.14)
  const w = 230, h = 128, r = 26
  const shape = (pad) => { g.beginPath(); g.roundRect(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2, r + pad) }
  // die-cut white border with a soft drop shadow
  g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 14; g.shadowOffsetY = 5
  shape(9); g.fillStyle = '#ffffff'; g.fill()
  g.shadowColor = 'transparent'
  g.save(); shape(0); g.clip()
  // sky
  const sky = g.createLinearGradient(0, -h / 2, 0, h / 2)
  sky.addColorStop(0, '#2b0f5e'); sky.addColorStop(0.35, '#c2186b'); sky.addColorStop(0.62, '#ff6a3d'); sky.addColorStop(1, '#ffc35a')
  g.fillStyle = sky; g.fillRect(-w / 2, -h / 2, w, h)
  // striped sun
  const sun = g.createLinearGradient(0, -30, 0, 40)
  sun.addColorStop(0, '#fff3a0'); sun.addColorStop(1, '#ff8a3d')
  g.fillStyle = sun; g.beginPath(); g.arc(0, 18, 46, Math.PI, 0); g.fill()
  g.fillStyle = '#ff6a3d'
  for (let i = 0; i < 5; i++) g.fillRect(-50, 0 + i * 4 + i * i * 0.8, 100, 1.5 + i * 0.7)
  // sea
  const sea = g.createLinearGradient(0, 18, 0, h / 2)
  sea.addColorStop(0, '#5b1a7a'); sea.addColorStop(1, '#16083a')
  g.fillStyle = sea; g.fillRect(-w / 2, 18, w, h / 2)
  g.fillStyle = 'rgba(255,170,90,.5)'
  for (let i = 0; i < 6; i++) g.fillRect(-26 + i * 3, 24 + i * 6, 52 - i * 6, 1.6)
  // palm silhouettes
  const palm = (x, y, sc, lean) => {
    g.save(); g.translate(x, y); g.scale(sc, sc); g.rotate(lean)
    g.strokeStyle = '#1a0630'; g.lineWidth = 3.2; g.lineCap = 'round'
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(4, -30, -2, -58); g.stroke()
    g.fillStyle = '#1a0630'
    for (let k = 0; k < 7; k++) {
      const a2 = -Math.PI / 2 + (k - 3) * 0.48
      g.beginPath(); g.moveTo(-2, -58)
      g.quadraticCurveTo(-2 + Math.cos(a2) * 18, -58 + Math.sin(a2) * 18 - 6, -2 + Math.cos(a2) * 34, -58 + Math.sin(a2) * 34 + 10)
      g.quadraticCurveTo(-2 + Math.cos(a2) * 18, -58 + Math.sin(a2) * 18 + 2, -2, -56)
      g.fill()
    }
    g.restore()
  }
  palm(-88, 40, 0.95, -0.12); palm(-64, 44, 0.7, 0.08); palm(92, 42, 0.85, 0.14)
  // lettering: small spaced "GTA", big chrome "VI"
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'
  g.font = '700 15px "IBM Plex Mono", monospace'; g.fillStyle = 'rgba(255,255,255,.92)'
  g.fillText('G  T  A', 0, -30)
  g.font = '800 64px "Host Grotesk", system-ui, sans-serif'
  g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#1a0630'; g.strokeText('VI', 0, 26)
  const chrome = g.createLinearGradient(0, -22, 0, 26)
  chrome.addColorStop(0, '#ffffff'); chrome.addColorStop(0.45, '#ffd6f0'); chrome.addColorStop(0.5, '#ff4fa3'); chrome.addColorStop(1, '#ffb24a')
  g.fillStyle = chrome; g.fillText('VI', 0, 26)
  // holographic sheen across the sticker
  const holo = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2)
  holo.addColorStop(0.3, 'rgba(255,255,255,0)'); holo.addColorStop(0.45, 'rgba(160,255,240,.22)'); holo.addColorStop(0.5, 'rgba(255,255,255,.35)'); holo.addColorStop(0.55, 'rgba(255,160,250,.22)'); holo.addColorStop(0.7, 'rgba(255,255,255,0)')
  g.fillStyle = holo; g.fillRect(-w / 2, -h / 2, w, h)
  g.restore()
  // a thin grey cut line inside the white border
  shape(1); g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 1; g.stroke()
  g.restore()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function buildController() {
  const group = new THREE.Group()
  const shape = new THREE.Shape()
  OUTLINE.forEach((p, i) => {
    const m = p.map((v, k) => (k % 2 ? -v : v) * S)
    if (i === 0) shape.moveTo(m[0], m[1])
    else if (m.length === 2) shape.lineTo(m[0], m[1])
    else shape.bezierCurveTo(m[0], m[1], m[2], m[3], m[4], m[5])
  })
  // a deep, soft-edged shell
  const depth = 30, bevel = 17
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: 14, bevelSegments: 12, curveSegments: 64 })
  geo.translate(0, 0, -depth / 2)
  // (a uniform depth: warping the big flat front face shows its triangles)
  const bulge = () => 1
  // soft-touch matte plastic with a faint sheen
  // the cap faces use x/y as UVs: scale the skin to the controller's size
  const skin = skinTexture()
  const SW = 176 * S, SH = 99 * S
  skin.repeat.set(1 / SW, 1 / SH); skin.offset.set(0.5, 0.93)
  const shell = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: skin, roughness: 0.48, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.4, envMapIntensity: 0.7 })
  group.add(new THREE.Mesh(geo, shell))

  const frontZ = (x, y) => (depth / 2 + bevel) * bulge(x, y)
  const at = (x, y) => [x * S, -y * S]
  const add = (g, m, [x, y], dz = 0, rx = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, frontZ(x, y) + dz); o.rotation.x = rx; group.add(o); return o }
  const rubber = new THREE.MeshPhysicalMaterial({ color: 0x111110, roughness: 0.75, clearcoat: 0.05 })
  const gloss = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 })

  // d-pad: a rounded cross sitting in a shallow well
  const cross = new THREE.Shape()
  const a = 6.5 * S * 0.62, b = 18 * S * 0.62
  cross.moveTo(-a, b); cross.lineTo(a, b); cross.lineTo(a, a); cross.lineTo(b, a); cross.lineTo(b, -a); cross.lineTo(a, -a)
  cross.lineTo(a, -b); cross.lineTo(-a, -b); cross.lineTo(-a, -a); cross.lineTo(-b, -a); cross.lineTo(-b, a); cross.lineTo(-a, a); cross.closePath()
  add(new THREE.ExtrudeGeometry(cross, { depth: 4, bevelEnabled: true, bevelThickness: 2.5, bevelSize: 2.5, bevelSegments: 4 }), rubber, at(-46, 36), -2)
  add(new THREE.CircleGeometry(b * 1.25, 48), new THREE.MeshPhysicalMaterial({ color: 0x1a1a19, roughness: 0.8 }), at(-46, 36), -0.5)

  // face buttons: dark glossy domes with light symbols (triangle, circle, cross, square)
  const dome = new THREE.SphereGeometry(8.2, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2)
  dome.rotateX(Math.PI / 2); dome.scale(1, 1, 0.55)
  const symM = new THREE.MeshStandardMaterial({ color: 0xcfd2d8, roughness: 0.4 })
  const outline = (pts) => { const sh = new THREE.Shape(); const hole = new THREE.Path(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); pts.forEach(([x, y], i) => (i ? hole.lineTo(x * 0.62, y * 0.62) : hole.moveTo(x * 0.62, y * 0.62))); sh.holes.push(hole); return new THREE.ShapeGeometry(sh) }
  const sym = {
    tri: outline([[0, 4.4], [3.9, -2.4], [-3.9, -2.4]]),
    sq: outline([[-3.4, 3.4], [3.4, 3.4], [3.4, -3.4], [-3.4, -3.4]]),
    circ: new THREE.RingGeometry(2.4, 3.7, 32),
  }
  const crossG = new THREE.Group()
  ;[Math.PI / 4, -Math.PI / 4].forEach((r) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 1.4), symM); m.rotation.z = r; crossG.add(m) })
  ;[[46, 26, 'tri'], [54.5, 34, 'circ'], [46, 42, 'cross'], [37.5, 34, 'sq']].forEach(([x, y, k]) => {
    add(dome, gloss(0x1b1c20), at(x, y), -1)
    const zTop = frontZ(x * S, -y * S) + 3.6
    const m = k === 'cross' ? crossG.clone() : new THREE.Mesh(sym[k], symM)
    m.position.set(x * S, -y * S, zTop); group.add(m)
  })

  // thumbsticks: a rubber collar, a stem and a dished cap with a grippy rim
  const collar = new THREE.TorusGeometry(15.5, 4.2, 18, 48)
  const stem = new THREE.CylinderGeometry(8, 9, 10, 32); stem.rotateX(Math.PI / 2)
  const cap = new THREE.CylinderGeometry(12.5, 12, 6, 48); cap.rotateX(Math.PI / 2)
  const dish = new THREE.CylinderGeometry(9.5, 9.5, 0.6, 48); dish.rotateX(Math.PI / 2)
  const rim = new THREE.TorusGeometry(11.6, 1.6, 12, 48)
  ;[[-18, 50], [18, 50]].forEach((p) => {
    add(collar, rubber, at(...p), 0)
    add(stem, rubber, at(...p), 5)
    add(cap, rubber, at(...p), 11)
    add(dish, new THREE.MeshPhysicalMaterial({ color: 0x1d1d1c, roughness: 0.95 }), at(...p), 14.2)
    add(rim, rubber, at(...p), 14)
  })

  // touch pad, menu buttons and the light bar
  const pad = new THREE.Shape(); const pw = 20 * S, ph = 12 * S, pr = 8
  pad.moveTo(-pw / 2 + pr, ph / 2); pad.lineTo(pw / 2 - pr, ph / 2); pad.quadraticCurveTo(pw / 2, ph / 2, pw / 2, ph / 2 - pr)
  pad.lineTo(pw / 2, -ph / 2 + pr); pad.quadraticCurveTo(pw / 2, -ph / 2, pw / 2 - pr, -ph / 2); pad.lineTo(-pw / 2 + pr, -ph / 2)
  pad.quadraticCurveTo(-pw / 2, -ph / 2, -pw / 2, -ph / 2 + pr); pad.lineTo(-pw / 2, ph / 2 - pr); pad.quadraticCurveTo(-pw / 2, ph / 2, -pw / 2 + pr, ph / 2)
  add(new THREE.ExtrudeGeometry(pad, { depth: 1.5, bevelEnabled: true, bevelThickness: 1, bevelSize: 1.2, bevelSegments: 3 }), new THREE.MeshPhysicalMaterial({ color: 0xf3f2ee, roughness: 0.3, clearcoat: 0.6 }), at(0, 30), -1)
  const pill = new THREE.CapsuleGeometry(2.6, 8, 6, 16); pill.rotateZ(Math.PI / 2)
  add(pill, rubber, at(-17, 22), 0); add(pill, rubber, at(17, 22), 0)
  const glow = new THREE.MeshStandardMaterial({ color: 0x4d8cff, emissive: 0x4d8cff, emissiveIntensity: 0.9 })
  const strip = new THREE.CapsuleGeometry(1.6, 11 * S, 6, 16)
  // RGB light strips: each carries a soft additive halo and a small coloured
  // light that spills onto the touch pad and shell around it
  const halo = document.createElement('canvas'); halo.width = halo.height = 128
  { const c = halo.getContext('2d'), gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128) }
  const haloTex = new THREE.CanvasTexture(halo)
  const lights = []
  ;[-11.6, 11.6].forEach((x) => {
    const o = add(strip, glow, at(x, 30), 0); o.rotation.z = x < 0 ? -0.12 : 0.12
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.85 }))
    sp.scale.set(44, 13 * S + 44, 1); sp.position.copy(o.position); sp.position.z += 4; group.add(sp)
    const pl = new THREE.PointLight(0xffffff, 2.2, 160, 1.6); pl.position.copy(o.position); pl.position.z += 14; group.add(pl)
    lights.push({ sp, pl })
  })
  // player indicator LEDs under the touch pad, and the mic-mute light
  const ledM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.2 })
  const led = new THREE.CapsuleGeometry(0.9, 3.2, 4, 8); led.rotateZ(Math.PI / 2)
  ;[-4.5, -1.5, 1.5, 4.5].forEach((x, i) => { if (i === 1) add(led, ledM, at(x, 38.6), 0) })
  add(new THREE.CapsuleGeometry(1.3, 5, 4, 12).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xff7a2a, emissive: 0xff7a2a, emissiveIntensity: 1.1 }), at(0, 54), 0)
  add(new THREE.CylinderGeometry(5.5, 5.5, 2, 32).rotateX(Math.PI / 2), gloss(0x2c2c2b), at(0, 47), 0) // home button

  // shoulder bumpers along the top edge, and the cable plug
  const bump = new THREE.CapsuleGeometry(6, 34, 8, 20); bump.rotateZ(Math.PI / 2)
  ;[-44, 44].forEach((x) => { const o = new THREE.Mesh(bump, rubber); o.position.set(x * S, -6 * S, 4); o.rotation.z = (x < 0 ? 1 : -1) * 0.18; group.add(o) })
  const plug = new THREE.CapsuleGeometry(8, 10, 6, 16); const po = new THREE.Mesh(plug, rubber); po.position.set(0, 6, 0); group.add(po)
  return { group, glow, lights }
}

export function mountHanger(canvas, footer, page) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.75
  pmrem.dispose()
  // key from the top left, a warm fill, and a rim behind to catch the edges
  const key = new THREE.DirectionalLight(0xfff4e8, 1.6); key.position.set(-300, 420, 520); scene.add(key)
  const fill = new THREE.DirectionalLight(0xffc9b0, 0.5); fill.position.set(400, -100, 300); scene.add(fill)
  const rimL = new THREE.DirectionalLight(0xffffff, 1.4); rimL.position.set(0, 300, -600); scene.add(rimL)
  // a narrow perspective camera: 1 world unit = 1px on the z = 0 plane, but
  // depth is real, so the controller's thickness and turns read as 3D
  const FOV = 26
  const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 6000)

  const { group: model, glow, lights } = buildController()
  const rgb = new THREE.Color()
  model.rotation.x = 0.26
  const charm = new THREE.Group(); charm.add(model); scene.add(charm)
  // a soft contact shadow on the footer behind it
  const sh = document.createElement('canvas'); sh.width = sh.height = 128
  { const c = sh.getContext('2d'), gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(60,15,0,.55)'); gr.addColorStop(1, 'rgba(60,15,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128) }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, depthWrite: false }))
  shadow.scale.set(170 * S, 90 * S, 1); scene.add(shadow)

  // braided cable: three thin plies twisting around the rope's centre line
  const cableM = new THREE.MeshStandardMaterial({ color: 0x1b1b1a, roughness: 0.85 })
  const plies = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), cableM); scene.add(m); return m })

  let W = 1, H = 1, raf = 0, last = 0, time = 0, visible = false
  const V = THREE.Vector3
  const point = (y, w) => ({ p: new V(0, y, 0), q: new V(0, y, 0), w })
  const pts = []
  for (let i = 0; i <= LINKS; i++) pts.push(point(-i * SEG, i ? 1 : 0))
  pts.push(point(-LINKS * SEG - BODY_L, 0.7)) // bottom of the controller (heavier)
  const top = pts[LINKS], bottom = pts[LINKS + 1]
  let twist = 0, spin = 0, sway = 0, lastEdge = null
  let grab = null, justDragged = false, glowT = 0

  const resize = () => {
    const r = footer.getBoundingClientRect()
    W = r.width; H = r.height
    renderer.setSize(W, H, false)
    // the cable lets the controller hang in front of the wordmark
    SEG = Math.max(22, (H * 0.2) / LINKS)
    camera.aspect = W / H
    camera.position.set(0, 0, H / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)))
    camera.updateProjectionMatrix()
  }
  // the page's bottom edge, in this footer's world space (y up, centre origin)
  const edgeY = () => {
    const fr = footer.getBoundingClientRect(), pr = page.getBoundingClientRect()
    return H / 2 - (pr.bottom - fr.top)
  }

  const step = () => {
    for (const pt of pts) {
      if (!pt.w) continue
      const vel = pt.p.clone().sub(pt.q).multiplyScalar(DAMPING).clampLength(0, MAX_SPEED)
      pt.q.copy(pt.p); pt.p.add(vel); pt.p.y += GRAVITY * STEP * STEP; pt.p.z *= 0.98
    }
    if (grab) {
      // pull the grabbed point of the controller toward the cursor, gently
      const goal = new V(grab.x, grab.y, 0)
      const held = top.p.clone().lerp(bottom.p, grab.f)
      const err = goal.sub(held).clampLength(0, 10).multiplyScalar(0.25)
      top.p.addScaledVector(err, 1 - grab.f); bottom.p.addScaledVector(err, grab.f + 0.3)
    }
    for (let n = 0; n < 30; n++) {
      for (let i = 0; i <= LINKS; i++) {
        const a = pts[i], b = pts[i + 1], L = i < LINKS ? SEG : BODY_L
        const d = b.p.clone().sub(a.p), dist = d.length() || 1e-6
        // the cable can slacken but not stretch; the controller is rigid
        if (i < LINKS && dist <= L) continue
        d.multiplyScalar((dist - L) / dist / (a.w + b.w))
        a.p.addScaledVector(d, a.w); b.p.addScaledVector(d, -b.w)
      }
    }
    if (!grab) spin += (bottom.p.x - bottom.q.x) * 0.0016
    spin = (spin - twist * 0.01) * 0.94
    twist += spin
  }

  const up = new V(0, 1, 0), tilt = new THREE.Quaternion(), yaw = new THREE.Quaternion()
  const sync = () => {
    const dir = top.p.clone().sub(bottom.p).normalize()
    tilt.setFromUnitVectors(up, dir)
    charm.position.copy(top.p)
    // a slow idle turn shows off its depth; it also tips back a little so you see the top edge
    const idle = Math.sin(performance.now() / 1000 * 0.55) * 0.32
    charm.quaternion.copy(tilt).multiply(yaw.setFromAxisAngle(up, twist + idle))
    // the shadow sits down-right of the body and narrows as it turns edge-on
    const mid = top.p.clone().lerp(bottom.p, 0.55)
    shadow.position.set(mid.x + 30, mid.y - 40, -120)
    shadow.scale.x = 170 * S * (0.35 + 0.65 * Math.abs(Math.cos(twist)))
    // cable through the links, ending inside the plug
    const curve = new THREE.CatmullRomCurve3(pts.slice(0, LINKS + 1).map((pt) => pt.p.clone()), false, 'chordal')
    const N = 48, centre = curve.getSpacedPoints(N), { normals, binormals } = curve.computeFrenetFrames(N, false), len = curve.getLength()
    plies.forEach((ply, k) => {
      const path = centre.map((c, i) => {
        const a = (2 * Math.PI * len * (1 - i / N)) / 16 + (k * 2 * Math.PI) / 3 + twist
        return c.clone().addScaledVector(normals[i], Math.cos(a) * 1.7).addScaledVector(binormals[i], Math.sin(a) * 1.7)
      })
      ply.geometry.dispose()
      ply.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), N, 1.7, 5)
    })
    // the light strips cycle slowly through the spectrum, brighter while held
    const hue = (performance.now() / 1000 * 0.07) % 1
    rgb.setHSL(hue, 1, 0.52)
    glow.color.copy(rgb); glow.emissive.copy(rgb)
    glow.emissiveIntensity = 0.85 + glowT * 0.6
    lights.forEach(({ sp, pl }) => { sp.material.color.copy(rgb); sp.material.opacity = 0.7 + glowT * 0.3; pl.color.copy(rgb); pl.intensity = 2.2 + glowT * 2 })
  }

  const frame = (now) => {
    raf = 0
    if (!visible) return
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now
    // the anchor follows the page's edge and leans a little as it moves
    const ey = edgeY()
    const vy = lastEdge === null ? 0 : ey - lastEdge; lastEdge = ey
    sway += (Math.max(-24, Math.min(24, vy * 1.5)) - sway) * 0.06
    glowT += ((grab ? 1 : 0) - glowT) * 0.1
    time += dt
    const steps = Math.floor(time / STEP); time -= steps * STEP
    const from = pts[0].p.clone(), to = new V(sway, ey, 0)
    for (let i = 1; i <= steps; i++) { pts[0].p.lerpVectors(from, to, i / steps); step() }
    sync()
    renderer.render(scene, camera)
    raf = requestAnimationFrame(frame)
  }
  const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame) } }

  // drag: pick the controller with a ray, then follow the cursor
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
  const toWorld = (ev) => { const r = footer.getBoundingClientRect(); return [ev.clientX - r.left - W / 2, H / 2 - (ev.clientY - r.top)] }
  const hit = (ev) => {
    const r = footer.getBoundingClientRect()
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(ndc, camera)
    return ray.intersectObject(charm, true)[0]
  }
  const down = (ev) => {
    const h = hit(ev); if (!h) return
    ev.preventDefault()
    const axis = bottom.p.clone().sub(top.p), f = Math.max(0, Math.min(1, h.point.clone().sub(top.p).dot(axis) / axis.lengthSq()))
    const [x, y] = toWorld(ev)
    grab = { x, y, f }
    footer.setPointerCapture?.(ev.pointerId); footer.style.cursor = 'grabbing'
  }
  const move = (ev) => {
    if (grab) { const [x, y] = toWorld(ev); grab.x = x; grab.y = y }
    else footer.style.cursor = hit(ev) ? 'grab' : ''
  }
  const release = () => { if (grab) { grab = null; justDragged = true; footer.style.cursor = '' } }
  const click = (ev) => { if (justDragged) { ev.preventDefault(); ev.stopPropagation() } justDragged = false }
  footer.addEventListener('pointerdown', down)
  footer.addEventListener('pointermove', move)
  footer.addEventListener('pointerup', release)
  footer.addEventListener('pointercancel', release)
  footer.addEventListener('click', click, true)

  // only run while some of the footer is uncovered
  const check = () => {
    const shown = page.getBoundingClientRect().bottom < window.innerHeight + 2
    if (shown && !visible) { visible = true; start() } else if (!shown) visible = false
  }
  window.addEventListener('scroll', check, { passive: true })
  const ro = new ResizeObserver(() => { resize(); check() })
  ro.observe(footer)
  resize(); check()
  // settle the rope straight under the anchor before the first look
  { const ey = edgeY(); pts.forEach((pt, i) => { const y = ey - (i <= LINKS ? i * SEG : LINKS * SEG + BODY_L); pt.p.set(0, y, 0); pt.q.set(0, y, 0) }) }

  return () => {
    cancelAnimationFrame(raf); ro.disconnect()
    window.removeEventListener('scroll', check)
    footer.removeEventListener('pointerdown', down); footer.removeEventListener('pointermove', move)
    footer.removeEventListener('pointerup', release); footer.removeEventListener('pointercancel', release)
    footer.removeEventListener('click', click, true)
    renderer.dispose()
  }
}
