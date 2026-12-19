import {
  Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry,
  Mesh, PerspectiveCamera, Scene, ShaderMaterial, Vector3, WebGLRenderer
} from 'three'
import { SHAPES } from './shapes.js'

const WORLD = 10 // world units that fit the viewport height at z = 0
const FOV = 30
const CAM_Z = WORLD / 2 / Math.tan((FOV * Math.PI) / 360)

const PALETTES = {
  light: ['#f4fbec', '#7cc142', '#2f9159', '#0f5132', '#d39a58'],
  dark: ['#eef9e3', '#b4e85a', '#58bd7c', '#24885a', '#e2b077']
}
const BACKDROP = { light: '#e1f0d6', dark: '#0b2b1f' }
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)

const vertexShader = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute vec4 aMeta;   // colour from, size from, colour to, size to
  attribute vec4 aHub;    // spin centre + speed (drone blades)
  attribute float aRand;
  uniform float uT, uTime, uBurst, uScale;
  uniform vec3 uPal[5];
  varying vec3 vN, vCol, vEye;
  varying float vDepth;
  vec3 pal(float i) {
    return i < .5 ? uPal[0] : i < 1.5 ? uPal[1] : i < 2.5 ? uPal[2] : i < 3.5 ? uPal[3] : uPal[4];
  }
  void main() {
    float t = clamp((uT - aRand * .45) / .55, 0., 1.);
    t = t * t * (3. - 2. * t);
    vec3 to = aTo;
    if (aHub.w != 0.) {
      float a = uTime * aHub.w;
      vec2 q = to.xz - aHub.xz;
      to.xz = aHub.xz + vec2(cos(a) * q.x - sin(a) * q.y, sin(a) * q.x + cos(a) * q.y);
    }
    vec3 p = mix(aFrom, to, t);
    vec3 drift = vec3(sin(aRand * 41. + p.y * 3.), cos(aRand * 73. + p.x * 3.), sin(aRand * 97. + p.z * 3.));
    p += drift * sin(t * 3.14159) * .26;
    p += (normalize(p + vec3(.001)) + drift * .5) * uBurst * (.25 + aRand);
    p += drift * .004 * sin(uTime * 1.4 + aRand * 30.);
    float s = mix(aMeta.y, aMeta.w, t);
    vec4 mv = modelViewMatrix * vec4(p + position * s, 1.);
    vN = normalize(normalMatrix * position);
    vEye = normalize(-mv.xyz);
    vCol = mix(pal(aMeta.x), pal(aMeta.z), t);
    vDepth = (mv.z - modelViewMatrix[3].z) / uScale;
    gl_Position = projectionMatrix * mv;
  }
`
const fragmentShader = /* glsl */ `
  precision mediump float;
  uniform vec3 uBack;
  uniform float uFade;
  varying vec3 vN, vCol, vEye;
  varying float vDepth;
  void main() {
    vec3 n = normalize(vN);
    vec3 l = normalize(vec3(-.45, .8, .6));
    float diff = max(dot(n, l) * .6 + .4, 0.);
    float spec = pow(max(dot(reflect(-l, n), vEye), 0.), 22.) * .35;
    float rim = pow(1. - max(dot(n, vEye), 0.), 3.) * .18;
    vec3 c = vCol * (.42 + .72 * diff) + spec + rim * vCol;
    c *= mix(.6, 1.06, smoothstep(-.85, .6, vDepth)); // parts facing away sit in shade
    gl_FragColor = vec4(mix(c, uBack, uFade), 1.);
  }
`

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt))

export function createScene(canvas, { onRally } = {}) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const small = matchMedia('(max-width: 820px), (pointer: coarse)').matches
  const N = small ? 2000 : 3600
  const beadScale = Math.sqrt(3600 / N)

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  let dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75)
  const scene = new Scene()
  const camera = new PerspectiveCamera(FOV, 1, 1, 60)
  camera.position.z = CAM_Z

  // --- beads -----------------------------------------------------------------
  const ico = new IcosahedronGeometry(1, 1)
  const geo = new InstancedBufferGeometry()
  geo.setAttribute('position', ico.getAttribute('position'))
  geo.instanceCount = N
  const attr = (name, size) => {
    const a = new InstancedBufferAttribute(new Float32Array(N * size), size)
    geo.setAttribute(name, a)
    return a
  }
  const aFrom = attr('aFrom', 3), aTo = attr('aTo', 3), aMeta = attr('aMeta', 4), aHub = attr('aHub', 4), aRand = attr('aRand', 1)
  for (let i = 0; i < N; i++) aRand.array[i] = Math.random()

  const uniforms = {
    uT: { value: 1 }, uTime: { value: 0 }, uBurst: { value: 0 }, uScale: { value: 1 }, uFade: { value: 0 },
    uPal: { value: PALETTES.light.map((h) => new Vector3(...rgb(h))) },
    uBack: { value: new Vector3(...rgb(BACKDROP.light)) }
  }
  const mesh = new Mesh(geo, new ShaderMaterial({ vertexShader, fragmentShader, uniforms }))
  mesh.frustumCulled = false
  const group = new Group()
  group.add(mesh)
  scene.add(group)

  // Each shape is built once, then reused. Beads are shuffled so they fly in as a mixed swarm.
  const order = Array.from({ length: N }, (_, i) => i)
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  const cache = new Map()
  const getShape = (name) => {
    const def = SHAPES[name]
    const key = def.full ? `${name}:${camera.aspect.toFixed(1)}` : name
    if (!cache.has(key)) cache.set(key, def.make(N, camera.aspect))
    return cache.get(key)
  }

  function load(name, instant) {
    const beads = getShape(name)
    const T = uniforms.uT.value, time = uniforms.uTime.value
    const f = aFrom.array, to = aTo.array, m = aMeta.array, h = aHub.array
    for (let i = 0; i < N; i++) {
      // freeze every bead where it is right now, then give it a new home
      let t = Math.min(1, Math.max(0, (T - aRand.array[i] * 0.45) / 0.55))
      t = t * t * (3 - 2 * t)
      let x = to[i * 3], z = to[i * 3 + 2]
      const w = h[i * 4 + 3]
      if (w) {
        const a = time * w, qx = x - h[i * 4], qz = z - h[i * 4 + 2]
        x = h[i * 4] + Math.cos(a) * qx - Math.sin(a) * qz
        z = h[i * 4 + 2] + Math.sin(a) * qx + Math.cos(a) * qz
      }
      f[i * 3] += (x - f[i * 3]) * t
      f[i * 3 + 1] += (to[i * 3 + 1] - f[i * 3 + 1]) * t
      f[i * 3 + 2] += (z - f[i * 3 + 2]) * t
      m[i * 4] = t > 0.5 ? m[i * 4 + 2] : m[i * 4]
      m[i * 4 + 1] += (m[i * 4 + 3] - m[i * 4 + 1]) * t
      const b = beads[order[i]]
      to.set(b.p, i * 3)
      m[i * 4 + 2] = b.c
      m[i * 4 + 3] = b.s * beadScale
      if (b.hub) h.set(b.hub, i * 4)
      else h[i * 4 + 3] = 0
    }
    for (const a of [aFrom, aTo, aMeta, aHub]) a.needsUpdate = true
    uniforms.uT.value = instant || still ? 1 : 0
  }

  // --- stages ----------------------------------------------------------------
  // Sections with class "stage" hold a ".slot" element. The 3D object sits wherever
  // the slot is on the page, so layout stays in CSS.
  const stages = document.getElementsByClassName('stage')
  let stage = null, shape = null
  let vw = innerWidth, vh = innerHeight
  const px = () => WORLD / vh
  const cur = { x: 0, y: 0, s: 1 }, start = { x: 0, y: 0, s: 1 }
  let blend = 1
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 }
  const drag = { on: false, x: 0, y: 0, rx: 0, ry: 0, vx: 0 }

  function pick() {
    const line = vh * 0.55
    for (let i = stages.length - 1; i >= 0; i--) {
      const r = stages[i].getBoundingClientRect()
      if (r.top <= line && r.bottom > line) return stages[i]
    }
    return stage || stages[0]
  }

  // --- rally game ------------------------------------------------------------
  const G = 9, VT = 5.4
  const rally = { live: false, count: 0, x: 0, y: 0, vx: 0, vy: 0, back: 1 }
  let best = 0
  try { best = Number(localStorage.getItem('rally-best')) || 0 } catch { /* storage blocked */ }
  const report = () => onRally?.({ live: rally.live, count: rally.count, best })
  function hit(dx = 0) {
    if (shape !== 'shuttle' || !stage?.hasAttribute('data-rally')) return
    if (!rally.live) Object.assign(rally, { live: true, count: 0, vx: 0 })
    rally.count++
    rally.vy = 10.5
    rally.vx = Math.max(-5, Math.min(5, -dx * 5 + (Math.random() - 0.5) * 2.2 - rally.x * 0.35))
    uniforms.uBurst.value = still ? 0 : 0.3
    if (rally.count > best) {
      best = rally.count
      try { localStorage.setItem('rally-best', best) } catch { /* storage blocked */ }
    }
    report()
  }
  function endRally() {
    rally.live = false
    rally.back = 0
    rally.fx = rally.x
    rally.fy = rally.y
    report()
  }
  const serve = { t: 1 }

  const screenPos = () => ({ x: vw / 2 + (group.position.x / px()), y: vh / 2 - group.position.y / px(), r: (group.scale.x / px()) })
  const near = (e) => {
    const p = screenPos()
    const d = Math.hypot(e.clientX - p.x, e.clientY - p.y)
    return d < Math.max(p.r * 0.95, 56) ? (e.clientX - p.x) / p.r : null
  }
  const onMove = (e) => {
    pointer.x = (e.clientX / vw) * 2 - 1
    pointer.y = (e.clientY / vh) * 2 - 1
    if (drag.on) {
      drag.vx = (e.clientX - drag.x) * 0.011
      drag.ry += drag.vx
      drag.rx = Math.max(-0.9, Math.min(0.9, drag.rx + (e.clientY - drag.y) * 0.006))
      drag.x = e.clientX
      drag.y = e.clientY
    }
  }
  const onDown = (e) => {
    if (e.target.closest?.('a, button, input, textarea, dialog')) return
    if (shape === 'shuttle' && stage?.hasAttribute('data-rally')) {
      const dx = near(e)
      if (dx !== null) hit(dx)
    } else if (e.target.closest?.('.slot')) {
      Object.assign(drag, { on: true, x: e.clientX, y: e.clientY, vx: 0 })
    }
  }
  const onUp = () => { drag.on = false }

  function resize() {
    vw = document.documentElement.clientWidth
    vh = innerHeight
    camera.aspect = vw / vh
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(dpr)
    renderer.setSize(vw, vh, false)
  }

  // --- loop ------------------------------------------------------------------
  let raf = 0, last = performance.now(), slow = 0, seen = 0, rotX = 0, rotY = 0, rotZ = 0, spin = 0
  function frame(now) {
    raf = requestAnimationFrame(frame)
    const raw = (now - last) / 1000
    const dt = Math.min(raw, 0.05)
    last = now
    if (seen < 120 && raw < 0.5) { // drop resolution once if the device is struggling
      seen++
      slow += raw
      if (seen === 120 && slow / 120 > 0.03) { dpr = Math.min(1, dpr); resize() }
    }

    const next = pick()
    if (!next) return
    const slot = next.querySelector('.slot')
    if (next !== stage) {
      if (rally.live) endRally()
      if (stage) { Object.assign(start, cur); blend = 0 }
      stage = next
      Object.assign(drag, { on: false, rx: 0, ry: 0, vx: 0 })
    }
    const want = slot.dataset.shape
    if (want !== shape) {
      load(want, shape === null)
      shape = want
    }
    const def = SHAPES[shape]
    const u = uniforms
    u.uTime.value += still ? 0 : dt
    const time = u.uTime.value
    u.uT.value = Math.min(1, u.uT.value + dt / 1.25)
    u.uBurst.value *= Math.exp(-5 * dt)
    u.uFade.value = damp(u.uFade.value, def.fade || 0, 4, dt)

    // where the slot is, in world units
    let tx = 0, ty = 0, ts = WORLD / 2
    if (!def.full) {
      const r = slot.getBoundingClientRect()
      tx = (r.left + r.width / 2 - vw / 2) * px()
      ty = (vh / 2 - r.top - r.height / 2) * px()
      ts = (Math.min(r.width, r.height) / 2) * px()
    }
    blend = still ? 1 : Math.min(1, blend + dt / 1.15)
    const e = ease(blend)
    cur.x = start.x + (tx - start.x) * e
    cur.y = start.y + (ty - start.y) * e
    cur.s = start.s + (ts - start.s) * e

    // rally physics: gravity against strong air drag, like a real shuttlecock
    let angle = def.tilt[2]
    if (rally.live) {
      const sp = Math.hypot(rally.vx, rally.vy)
      const d = (G * sp) / (VT * VT)
      rally.vx -= rally.vx * d * dt
      rally.vy -= (G + rally.vy * d) * dt
      rally.x += rally.vx * dt
      rally.y += rally.vy * dt
      const limit = (vw / 2) * px() - cur.s * 0.5
      if (Math.abs(cur.x + rally.x) > limit) {
        rally.vx = -Math.sign(cur.x + rally.x) * Math.abs(rally.vx) * 0.7
        rally.x = Math.sign(cur.x + rally.x) * limit - cur.x
      }
      angle = Math.atan2(rally.vx, -rally.vy) // cork leads
      if (cur.y + rally.y < -WORLD / 2 + cur.s * 0.4) endRally()
    } else if (rally.back < 1) {
      rally.back = Math.min(1, rally.back + dt / 0.9)
      const k = 1 - ease(rally.back)
      rally.x = rally.fx * k
      rally.y = rally.fy * k
    }
    let sx = 0, sy = 0
    if (serve.t < 1) {
      serve.t = Math.min(1, serve.t + dt / 2.1)
      const k = serve.t < 0.45 ? serve.t / 0.45 : (1 - serve.t) / 0.55
      const side = serve.t < 0.45 ? 1 : -1
      const c = 1 - Math.pow(1 - k, 2)
      sx = side * c * (vw / 2) * px() * 1.2
      sy = c * WORLD * 0.75
      angle = serve.t < 0.45 ? 2.3 : 0.7
    }
    const hover = still ? 0 : Math.sin(time * 1.3) * (def.hover || 0.03)
    group.position.set(cur.x + rally.x + sx, cur.y + rally.y + sy + hover * cur.s, 0)
    group.scale.setScalar(cur.s)
    u.uScale.value = cur.s

    pointer.sx = damp(pointer.sx, still ? 0 : pointer.x, 4, dt)
    pointer.sy = damp(pointer.sy, still ? 0 : pointer.y, 4, dt)
    if (!drag.on) {
      drag.ry += drag.vx
      drag.vx *= Math.exp(-3 * dt)
      drag.rx = damp(drag.rx, 0, 1.5, dt)
    }
    const look = def.look ?? (def.full ? 0.06 : 0.28)
    const scroll = shape === 'field' ? scrollY * 0.00022 : 0
    const sway = still ? 0 : Math.sin(time * 0.55) * def.sway
    rotX = damp(rotX, def.tilt[0] + pointer.sy * look * 0.6 + scroll, 5, dt)
    rotY = damp(rotY, def.tilt[1] + sway + pointer.sx * look, 5, dt)
    let dz = (angle - rotZ) % (Math.PI * 2)
    if (dz > Math.PI) dz -= Math.PI * 2
    if (dz < -Math.PI) dz += Math.PI * 2
    rotZ += dz * (1 - Math.exp(-(rally.live || serve.t < 1 ? 11 : 4) * dt))
    group.rotation.set(rotX + drag.rx, rotY + drag.ry, rotZ)
    if (def.spin) spin += still ? 0 : dt * def.spin * (rally.live ? 9 : 1)
    else spin = damp(spin, Math.round(spin / (Math.PI * 2)) * Math.PI * 2, 5, dt)
    mesh.rotation.y = spin

    renderer.render(scene, camera)
  }

  resize()
  addEventListener('resize', resize)
  addEventListener('pointermove', onMove, { passive: true })
  addEventListener('pointerdown', onDown)
  addEventListener('pointerup', onUp)
  addEventListener('pointercancel', onUp)
  const onVis = () => {
    cancelAnimationFrame(raf)
    if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame) }
  }
  document.addEventListener('visibilitychange', onVis)
  onVis()
  report()

  // Build the remaining shapes while the browser is idle so no section stutters
  const queue = Object.keys(SHAPES)
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 60))
  const warm = () => { const k = queue.shift(); if (k) { getShape(k); idle(warm) } }
  idle(warm)

  return {
    hit,
    serve() { if (!still) { serve.t = 0; uniforms.uBurst.value = 0.35 } },
    burst() { if (!still) uniforms.uBurst.value = 0.3 },
    setTheme(name) {
      PALETTES[name].forEach((h, i) => uniforms.uPal.value[i].set(...rgb(h)))
      uniforms.uBack.value.set(...rgb(BACKDROP[name]))
    },
    dispose() {
      cancelAnimationFrame(raf)
      removeEventListener('resize', resize)
      removeEventListener('pointermove', onMove)
      removeEventListener('pointerdown', onDown)
      removeEventListener('pointerup', onUp)
      removeEventListener('pointercancel', onUp)
      document.removeEventListener('visibilitychange', onVis)
      geo.dispose()
      ico.dispose()
      mesh.material.dispose()
      renderer.dispose()
    }
  }
}
