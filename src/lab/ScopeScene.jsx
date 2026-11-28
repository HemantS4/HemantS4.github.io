import React, { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Edges } from '@react-three/drei'
import { RoundedBoxGeometry } from 'three-stdlib'
import { ease, flyGeometry, lerp, range, store } from './fx.js'
import { ARTIFACTS, buildArtifactTextures } from './artifactTextures.js'

// Shared smoothed progress for the whole scope track.
const S = { p: 0, t: 0 }

// Scroll timeline (fractions of the scope track)
export const PH = {
  spinStart: 0.06, spinEnd: 0.4,
  ejectStart: 0.1,
  diveStart: 0.4, diveMid: 0.5, diveEnd: 0.555,
  tunnelEnd: 0.78, roomEnd: 0.86,
}

const SCOPE_POS = new THREE.Vector3(0, -1.45, 0)
const EYE_AXIS = new THREE.Vector3(0, Math.cos(0.62), Math.sin(0.62))
const EYE_BASE = new THREE.Vector3(0, 2.62, 0.12)
const EYE_LEN = 0.55
const EYE_TOP = EYE_BASE.clone().addScaledVector(EYE_AXIS, EYE_LEN).add(SCOPE_POS)
const TUNNEL = new THREE.Vector3(0, -200, 0)
const FLY_AT = new THREE.Vector3(0, -200, -76)

const CREAM = '#f1efe8'
const METAL = '#26272b'
const EDGE = '#141518'

// 3-tone ramp for cel shading: reads like a technical illustration.
const TOON = (() => {
  const d = new Uint8Array([90, 90, 90, 255, 178, 178, 178, 255, 255, 255, 255, 255])
  const t = new THREE.DataTexture(d, 3, 1)
  t.minFilter = t.magFilter = THREE.NearestFilter
  t.needsUpdate = true
  return t
})()

// Cel-shaded part with an inverted-hull ink outline and crease edges.
function Part({ children, geometry, color = CREAM, edge = true, outline = 1.04, ...rest }) {
  return (
    <group {...rest}>
      <mesh geometry={geometry}>
        {children}
        <meshToonMaterial color={color} gradientMap={TOON} />
        {edge && <Edges color={EDGE} threshold={28} />}
      </mesh>
      {outline && (
        <mesh geometry={geometry} scale={outline}>
          {children}
          <meshBasicMaterial color={EDGE} side={THREE.BackSide} />
        </mesh>
      )}
    </group>
  )
}

function Microscope() {
  const g = useRef()
  const [arm, armOutline] = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.2, -0.42), new THREE.Vector3(0, 1.1, -0.5),
      new THREE.Vector3(0, 2.0, -0.42), new THREE.Vector3(0, 2.45, -0.12),
    ])
    return [new THREE.TubeGeometry(c, 40, 0.14, 16, false), new THREE.TubeGeometry(c, 40, 0.152, 16, false)]
  }, [])
  const baseGeo = useMemo(() => new RoundedBoxGeometry(1.7, 0.22, 1.25, 4, 0.06), [])
  const headGeo = useMemo(() => new RoundedBoxGeometry(0.56, 0.34, 0.6, 4, 0.06), [])
  const objectives = [-0.5, 0, 0.5]

  useFrame((state) => {
    const p = S.p
    const spin = ease.inOut(range(p, PH.spinStart, PH.spinEnd))
    const idle = 1 - range(p, PH.spinStart, PH.spinStart + 0.06)
    g.current.rotation.y = lerp(-0.55, Math.PI * 2, spin) + Math.sin(state.clock.elapsedTime * 0.5) * 0.12 * idle
    g.current.position.x = lerp(window.innerWidth > 900 ? 1.55 : 0, 0, ease.inOut(range(p, 0.08, PH.spinEnd)))
    g.current.visible = p < PH.diveEnd + 0.01
  })

  return (
    <group ref={g} position={SCOPE_POS}>
      <Part geometry={baseGeo} position={[0, 0.11, 0]} outline={1.02} />
      <Part geometry={arm} edge={false} outline={false} />
      <mesh geometry={armOutline}>
        <meshBasicMaterial color={EDGE} side={THREE.BackSide} />
      </mesh>
      {/* light source */}
      <mesh position={[0, 0.3, 0.18]}>
        <cylinderGeometry args={[0.16, 0.2, 0.16, 32]} />
        <meshStandardMaterial color="#fff6d8" emissive="#ffcf6a" emissiveIntensity={1.4} />
      </mesh>
      {/* stage + slide */}
      <Part position={[0, 1.02, 0.12]}><boxGeometry args={[1.15, 0.07, 0.95]} /></Part>
      <Part position={[0, 1.07, 0.18]} color="#bfe3ea" edge={false}><boxGeometry args={[0.7, 0.012, 0.24]} /></Part>
      <mesh position={[0, 1.082, 0.18]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.04, 16]} />
        <meshBasicMaterial color="#1a1a1a" />
      </mesh>
      {[-0.42, 0.42].map((x) => (
        <Part key={x} position={[x, 1.07, 0.32]} color={METAL}><boxGeometry args={[0.08, 0.02, 0.32]} /></Part>
      ))}
      {/* focus knobs */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Part position={[s * 0.24, 0.86, -0.45]} rotation={[0, 0, Math.PI / 2]} color={METAL}><cylinderGeometry args={[0.2, 0.2, 0.1, 28]} /></Part>
          <Part position={[s * 0.34, 0.86, -0.45]} rotation={[0, 0, Math.PI / 2]} color={METAL}><cylinderGeometry args={[0.11, 0.11, 0.12, 24]} /></Part>
        </group>
      ))}
      {/* turret + objectives */}
      <Part position={[0, 1.68, 0.2]} color={METAL}><cylinderGeometry args={[0.3, 0.26, 0.16, 32]} /></Part>
      {objectives.map((a) => (
        <group key={a} position={[0, 1.6, 0.2]} rotation={[0, a * 2.1, 0]}>
          <Part position={[0, -0.14, 0.13]} rotation={[0.25, 0, 0]} color="#d8d6cf"><cylinderGeometry args={[0.06, 0.075, 0.32, 20]} /></Part>
        </group>
      ))}
      {/* body tube + head */}
      <Part position={[0, 2.08, 0.16]}><cylinderGeometry args={[0.13, 0.15, 0.68, 28]} /></Part>
      <Part geometry={headGeo} position={[0, 2.52, 0.04]} outline={1.035} />
      {/* eyepiece */}
      <group position={EYE_BASE} rotation={[0.62, 0, 0]}>
        <Part position={[0, EYE_LEN / 2, 0]} color={METAL}><cylinderGeometry args={[0.095, 0.11, EYE_LEN, 28]} /></Part>
        <Part position={[0, EYE_LEN, 0]} color={METAL}><cylinderGeometry args={[0.13, 0.13, 0.08, 28]} /></Part>
        <mesh position={[0, EYE_LEN + 0.041, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.1, 32]} />
          <meshBasicMaterial color="#050506" />
        </mesh>
      </group>
    </group>
  )
}

function Artifacts() {
  const textures = useMemo(() => buildArtifactTextures(), [])
  const refs = useRef([])
  const origin = useMemo(() => new THREE.Vector3(), [])

  useFrame((state) => {
    const p = S.p
    const time = state.clock.elapsedTime
    const fade = 1 - range(p, PH.diveStart, PH.diveStart + 0.07)
    origin.set(lerp(window.innerWidth > 900 ? 1.55 : 0, 0, ease.inOut(range(p, 0.08, PH.spinEnd))), -0.35, 0.15)
    ARTIFACTS.forEach((a, i) => {
      const m = refs.current[i]
      if (!m) return
      const t0 = PH.ejectStart + i * 0.017
      const u = ease.out(range(p, t0, t0 + 0.26))
      const th = i * 2.39996 + 0.4
      const R = 2.4 + (i % 4) * 0.75
      const swirl = th + u * 1.4
      m.position.set(
        origin.x + Math.cos(swirl) * R * u,
        origin.y + (0.5 + (i % 5) * 0.55) * u + Math.sin(time * 0.7 + i) * 0.06 * u,
        origin.z + Math.sin(swirl) * R * u * 0.6 + u * 1.2,
      )
      m.rotation.set(Math.sin(i * 1.7) * 0.45 * u, -swirl * 0.5 + Math.sin(time * 0.4 + i) * 0.1, Math.cos(i) * 0.35 * u)
      const s = u * (0.85 + (i % 3) * 0.12)
      m.scale.setScalar(Math.max(0.0001, s))
      m.material.opacity = fade * Math.min(1, u * 3)
      m.visible = u > 0.001 && fade > 0.001
    })
  })

  return ARTIFACTS.map((a, i) => (
    <mesh key={i} ref={(el) => (refs.current[i] = el)}>
      <planeGeometry args={a.size} />
      <meshBasicMaterial map={textures[i]} transparent side={THREE.DoubleSide} toneMapped={false} depthWrite={false} />
    </mesh>
  ))
}

function Tunnel() {
  const g = useRef()
  const geo = useMemo(() => {
    const W = 4.2, H = 2.6, L = 64, step = 0.7, ring = 2.2
    const v = []
    const push = (a, b) => v.push(...a, ...b)
    for (let x = -W; x <= W + 0.001; x += step) { push([x, -H, 0], [x, -H, -L]); push([x, H, 0], [x, H, -L]) }
    for (let y = -H; y <= H + 0.001; y += step) { push([-W, y, 0], [-W, y, -L]); push([W, y, 0], [W, y, -L]) }
    for (let z = 0; z >= -L; z -= ring) {
      push([-W, -H, z], [W, -H, z]); push([-W, H, z], [W, H, z]); push([-W, -H, z], [-W, H, z]); push([W, -H, z], [W, H, z])
    }
    const b = new THREE.BufferGeometry()
    b.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
    return b
  }, [])
  const glowMat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vUv; uniform float uTime;
      void main(){ vec2 c=vUv-.5; float d=length(c*vec2(1.,.7));
        float a=smoothstep(.5,.0,d); float flick=.85+.15*sin(uTime*3.+vUv.y*20.);
        vec3 col=mix(vec3(.95,.25,.12),vec3(1.,.72,.3),smoothstep(.35,0.,d));
        gl_FragColor=vec4(col*flick,a*.95); }`,
  }), [])
  const cells = useMemo(() => Array.from({ length: 16 }, (_, i) => ({
    x: Math.sin(i * 12.9) * 3, y: Math.cos(i * 7.3) * 1.8, z: -6 - i * 3.4, r: 0.18 + (i % 4) * 0.12,
  })), [])
  const cellRefs = useRef([])

  useFrame((state) => {
    const p = S.p
    g.current.visible = p > PH.diveEnd - 0.03
    glowMat.uniforms.uTime.value = state.clock.elapsedTime
    cellRefs.current.forEach((m, i) => { if (m) { m.rotation.x += 0.004 + i * 0.0003; m.rotation.y += 0.006 } })
  })

  return (
    <group ref={g} position={TUNNEL}>
      <lineSegments geometry={geo}>
        <lineBasicMaterial color="#9a9a9a" transparent opacity={0.55} />
      </lineSegments>
      <mesh position={[4.15, 0.1, -16]} rotation={[0, -Math.PI / 2, 0]} material={glowMat}><planeGeometry args={[7, 4]} /></mesh>
      <mesh position={[-4.15, -0.4, -38]} rotation={[0, Math.PI / 2, 0]} material={glowMat}><planeGeometry args={[5, 3]} /></mesh>
      <mesh position={[1.2, 2.55, -26]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[2.4, 0.12]} /><meshBasicMaterial color="#ff3b22" /></mesh>
      <mesh position={[-2.6, 2.55, -8]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[1.4, 0.08]} /><meshBasicMaterial color="#ff3b22" /></mesh>
      {cells.map((c, i) => (
        <mesh key={i} ref={(el) => (cellRefs.current[i] = el)} position={[c.x, c.y, c.z]}>
          <torusGeometry args={[c.r, 0.012, 8, 48]} />
          <meshBasicMaterial color={i % 5 === 0 ? '#ff5a3c' : '#d7f3f5'} transparent opacity={0.8} />
        </mesh>
      ))}
      <gridHelper args={[60, 60, '#2a2a2a', '#1a1a1a']} position={[0, -2.6, -92]} />
    </group>
  )
}

const holoVert = `
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){
    vec4 mv = modelViewMatrix*vec4(position,1.);
    vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz);
    vW = (modelMatrix*vec4(position,1.)).xyz;
    gl_Position = projectionMatrix*mv;
  }`
const holoFrag = `
  uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform float uScan; uniform float uAlpha;
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){
    float f = pow(1. - abs(dot(vN, vV)), 2.2);
    float band = .5 + .5*sin(vW.y*9. + vW.x*4. + uTime*1.4);
    vec3 col = mix(uA, uB, band);
    float lines = step(.86, fract(vW.y*38. - uTime*.6))*.25;
    float scan = smoothstep(.12, 0., abs(vW.y - uScan))*1.2;
    float a = (f*.95 + .05 + lines + scan) * uAlpha;
    gl_FragColor = vec4(col*(.6+f+scan), a);
  }`

function useHolo(a, b) {
  return useMemo(() => new THREE.ShaderMaterial({
    vertexShader: holoVert, fragmentShader: holoFrag, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uScan: { value: 0 }, uAlpha: { value: 0 } },
  }), [a, b])
}

function HoloFly() {
  const g = useRef()
  const wingL = useRef(); const wingR = useRef()
  const scanRing = useRef()
  const body = useHolo('#7fe9ff', '#c58bff')
  const eye = useHolo('#ff4a2a', '#ffb070')
  const wing = useHolo('#9ffcff', '#ff9ad5')
  const wire = useMemo(() => new THREE.MeshBasicMaterial({ color: '#9fefff', wireframe: true, transparent: true, opacity: 0.1, depthWrite: false }), [])
  const F = useMemo(() => flyGeometry(), [])
  const K = 2.4
  const legGeos = useMemo(() => F.legs.map((l) => {
    const pts = l.map(([x, y], k) => new THREE.Vector3(x * K, [0, 0.16, -0.12, -0.5][k], y * K))
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.014, 6, false)
  }), [F])
  const antGeos = useMemo(() => F.antennae.map((a) => new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(a.map(([x, y], k) => new THREE.Vector3(x * K, 0.12 + k * 0.08, y * K))), 12, 0.015, 5, false)), [F])
  const wingGeo = useMemo(() => {
    const sh = new THREE.Shape(); sh.absellipse(0, 0, F.wings[0].rx * K, F.wings[0].ry * K, 0, Math.PI * 2)
    return new THREE.ShapeGeometry(sh, 48)
  }, [F])
  const cloud = useMemo(() => {
    const n = 900, a = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = 2.4 + Math.random() * 1.6
      a[i * 3] = Math.sqrt(1 - u * u) * Math.cos(th) * r; a[i * 3 + 1] = u * r * 0.6; a[i * 3 + 2] = Math.sqrt(1 - u * u) * Math.sin(th) * r
    }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(a, 3)); return b
  }, [])

  const E = (e, y, h) => ({ position: [e.cx * K, y, e.cy * K], scale: [e.rx * K, h, e.ry * K] })

  useFrame((state) => {
    const p = S.p, t = state.clock.elapsedTime
    const on = range(p, PH.tunnelEnd - 0.04, PH.roomEnd)
    g.current.visible = on > 0.001
    const scanY = FLY_AT.y + Math.sin(t * 0.9) * 0.6
    ;[body, eye, wing].forEach((m) => { m.uniforms.uTime.value = t; m.uniforms.uScan.value = scanY; m.uniforms.uAlpha.value = on })
    wire.opacity = 0.1 * on
    const flap = Math.sin(t * 2.2) * 0.12
    if (wingL.current) wingL.current.rotation.z = 0.18 + flap
    if (wingR.current) wingR.current.rotation.z = -0.18 - flap
    g.current.rotation.y = t * 0.08
    if (scanRing.current) { scanRing.current.position.y = Math.sin(t * 0.9) * 0.6; scanRing.current.material.opacity = 0.5 * on }
  })

  const ell = (props, mat, key) => (
    <group key={key} {...props}>
      <mesh material={mat}><sphereGeometry args={[1, 40, 28]} /></mesh>
      <mesh material={wire}><sphereGeometry args={[1.002, 18, 12]} /></mesh>
    </group>
  )

  return (
    <group ref={g} position={FLY_AT}>
      {ell(E(F.head, 0.04, 0.26), body, 'h')}
      {F.eyes.map((e, i) => ell(E(e, 0.08, 0.2), eye, 'e' + i))}
      {ell(E(F.thorax, 0.06, 0.4), body, 't')}
      {ell(E(F.abdomen, -0.02, 0.32), body, 'a')}
      {F.segments.map((y, i) => (
        <mesh key={i} position={[0, -0.02, y * K]} rotation={[0, 0, 0]} material={body}>
          <torusGeometry args={[F.abdomen.rx * K * Math.sqrt(Math.max(0.05, 1 - ((y - F.abdomen.cy) / F.abdomen.ry) ** 2)), 0.008, 6, 40]} />
        </mesh>
      ))}
      {legGeos.map((geo, i) => <mesh key={i} geometry={geo} material={body} />)}
      {antGeos.map((geo, i) => <mesh key={i} geometry={geo} material={body} />)}
      {F.wings.map((w, i) => (
        <group key={i} position={[(F.thorax.cx + (i ? 0.1 : -0.1)) * K, 0.32, (F.thorax.cy + 0.06) * K]} rotation={[0, -w.rot, 0]}>
          <group ref={i ? wingR : wingL}>
            <mesh geometry={wingGeo} material={wing} position={[(i ? 1 : -1) * w.rx * K * 0.95, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} />
          </group>
        </group>
      ))}
      <points geometry={cloud}>
        <pointsMaterial size={0.018} color="#bfefff" transparent opacity={0.55} depthWrite={false} />
      </points>
      <mesh ref={scanRing} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.1, 2.13, 96]} />
        <meshBasicMaterial color="#ff5a3c" transparent opacity={0.5} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

function Rig() {
  const { camera, scene } = useThree()
  const fog = useMemo(() => new THREE.Fog('#050506', 5, 34), [])
  const v = useMemo(() => ({
    pos: new THREE.Vector3(), look: new THREE.Vector3(),
    A: new THREE.Vector3(0, 0.3, 8.7), lookA: new THREE.Vector3(0, 0.15, 0),
    B: EYE_TOP.clone().addScaledVector(EYE_AXIS, 2.3), C: EYE_TOP.clone().addScaledVector(EYE_AXIS, -0.12),
    lookC: EYE_TOP.clone().addScaledVector(EYE_AXIS, -3),
    tmp: new THREE.Vector3(), tmp2: new THREE.Vector3(),
  }), [])

  useFrame((state, dt) => {
    S.p += (store.scope - S.p) * Math.min(1, dt * 5.5)
    const p = S.p, t = state.clock.elapsedTime
    const mx = store.mouse.nx, my = store.mouse.ny

    if (p < PH.diveEnd) {
      const t1 = ease.inOut(range(p, PH.diveStart, PH.diveMid))
      const t2 = ease.in(range(p, PH.diveMid, PH.diveEnd))
      v.pos.lerpVectors(v.A, v.B, t1).lerp(v.C, t2)
      v.look.lerpVectors(v.lookA, EYE_TOP, t1).lerp(v.lookC, t2)
      const par = 1 - t1
      v.pos.x += mx * 0.35 * par; v.pos.y += -my * 0.2 * par
      camera.fov = lerp(lerp(34, 30, t1), 18, t2)
      scene.fog = null
    } else if (p < PH.tunnelEnd) {
      const t3 = range(p, PH.diveEnd, PH.tunnelEnd)
      v.pos.set(TUNNEL.x + mx * 0.6 + Math.sin(t * 0.6) * 0.15, TUNNEL.y - my * 0.35 + Math.cos(t * 0.5) * 0.1, TUNNEL.z + 1 - t3 * 61)
      v.look.set(v.pos.x * 0.6, v.pos.y, v.pos.z - 6)
      camera.fov = lerp(60, 48, t3)
      scene.fog = fog
    } else {
      const t4 = ease.inOut(range(p, PH.tunnelEnd, PH.roomEnd))
      const phi = -0.5 + range(p, PH.roomEnd, 1) * 1.1 + Math.sin(t * 0.15) * 0.1 + mx * 0.15
      const R = lerp(10.5, 9, range(p, PH.roomEnd, 1))
      v.tmp.set(FLY_AT.x + Math.sin(phi) * R, FLY_AT.y + 3.2 - my * 0.4, FLY_AT.z + Math.cos(phi) * R)
      v.tmp2.set(TUNNEL.x, TUNNEL.y, TUNNEL.z - 60)
      v.pos.lerpVectors(v.tmp2, v.tmp, t4)
      v.look.lerpVectors(v.tmp2.clone().setZ(v.tmp2.z - 6), FLY_AT, t4)
      camera.fov = lerp(48, 38, t4)
      scene.fog = fog
      fog.far = lerp(34, 60, t4)
    }
    camera.position.copy(v.pos)
    camera.lookAt(v.look)
    camera.updateProjectionMatrix()
  })
  return null
}

export default function ScopeScene() {
  return (
    <Canvas
      className="scope-canvas"
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ position: [0, 0.35, 7.6], fov: 34, near: 0.02, far: 260 }}
    >
      <hemisphereLight args={['#ffffff', '#5b6b70', 1.1]} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} />
      <directionalLight position={[-4, 2, -3]} intensity={0.5} color="#bfe9ff" />
      <Rig />
      <Microscope />
      <Artifacts />
      <Tunnel />
      <HoloFly />
    </Canvas>
  )
}
