// Every object on the site is built from the same set of beads.
// A shape is a function that returns where each bead goes, its colour and its size.
// Coordinates sit roughly inside a -1..1 box.

const TAU = Math.PI * 2
const PALE = 0, LIGHT = 1, MID = 2, DARK = 3, CORK = 4

const frac = (x) => x - Math.floor(x)
// Evenly spread pseudo-random pair, so surfaces fill in without clumps
const r2 = (i) => [frac(0.5 + i * 0.7548776662466927), frac(0.5 + i * 0.5698402909980532)]
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const lerp = (a, b, t) => a + (b - a) * t

/** parts: [weight, (u, v, i, count) => [x, y, z], colour | fn, size, hub?] */
function build(n, parts) {
  const total = parts.reduce((s, p) => s + p[0], 0)
  const beads = []
  parts.forEach(([w, fn, col, size, hub], k) => {
    const count = k === parts.length - 1 ? n - beads.length : Math.round((n * w) / total)
    for (let i = 0; i < count; i++) {
      const [u, v] = r2(i)
      const p = fn(u, v, i, count)
      beads.push({ p, c: typeof col === 'function' ? col(p, u, v) : col, s: size, hub })
    }
  })
  return beads
}

const tube = (a, b, r) => (u, v, i, n) => {
  const t = (i + 0.5) / n
  const ang = i * 2.39996
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const len = Math.hypot(...d) || 1
  const dir = d.map((x) => x / len)
  const up = Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
  const s1 = cross(dir, up)
  const l1 = Math.hypot(...s1)
  const s = s1.map((x) => x / l1)
  const q = cross(dir, s)
  return [0, 1, 2].map((k) => a[k] + d[k] * t + (s[k] * Math.cos(ang) + q[k] * Math.sin(ang)) * r)
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

const ball = (c, r) => (u, v, i, n) => {
  const y = 1 - (2 * (i + 0.5)) / n
  const k = Math.sqrt(1 - y * y)
  const a = i * 2.39996
  return [c[0] + Math.cos(a) * k * r, c[1] + y * r, c[2] + Math.sin(a) * k * r]
}

function shuttle(n) {
  const FEATHERS = 16
  const radius = (t) => lerp(0.19, 0.68, Math.pow(t, 0.92))
  const yAt = (t) => lerp(-0.5, 0.98, t)
  return build(n, [
    // cork
    [0.17, (u, v, i, c) => {
      const t = (i + 0.5) / c
      const a = i * 2.39996
      if (t < 0.62) {
        const phi = (t / 0.62) * (Math.PI / 2)
        return [Math.cos(a) * Math.sin(phi) * 0.225, -0.76 - Math.cos(phi) * 0.225, Math.sin(a) * Math.sin(phi) * 0.225]
      }
      return [Math.cos(a) * 0.225, lerp(-0.76, -0.56, (t - 0.62) / 0.38), Math.sin(a) * 0.225]
    }, CORK, 0.026],
    // ribbon
    [0.06, (u, v, i) => {
      const a = i * 2.39996
      return [Math.cos(a) * 0.235, lerp(-0.57, -0.47, v), Math.sin(a) * 0.235]
    }, MID, 0.022],
    // quills
    [0.15, (u, v, i, c) => {
      const f = i % FEATHERS
      const t = (Math.floor(i / FEATHERS) + 0.5) / (c / FEATHERS)
      const a = (f / FEATHERS) * TAU
      const r = radius(t)
      return [Math.cos(a) * r, yAt(t), Math.sin(a) * r]
    }, PALE, 0.014],
    // binding threads
    [0.07, (u, v, i, c) => {
      const t = i % 2 ? 0.2 : 0.34
      const a = ((i + 0.5) / c) * TAU
      return [Math.cos(a) * radius(t), yAt(t), Math.sin(a) * radius(t)]
    }, MID, 0.015],
    // vanes
    [0.55, (u, v, i) => {
      const f = i % FEATHERS
      const [p, q] = r2(Math.floor(i / FEATHERS) + f * 7)
      const t = lerp(0.42, 1, p)
      const s = (t - 0.42) / 0.58
      const half = 0.135 * Math.pow(Math.sin(Math.PI * clamp(s * 0.86 + 0.1, 0, 1)), 0.6)
      const w = (q * 2 - 1) * half
      const a = (f / FEATHERS) * TAU
      const r = radius(t) + w * 0.34
      return [Math.cos(a) * r - Math.sin(a) * w, yAt(t), Math.sin(a) * r + Math.cos(a) * w]
    }, PALE, 0.0205]
  ])
}

/** Turn anything you can draw on a 2D canvas into a solid made of beads */
function fromCanvas(n, draw, depth, color) {
  const S = 240
  const cv = document.createElement('canvas')
  cv.width = cv.height = S
  const g = cv.getContext('2d', { willReadFrequently: true })
  g.fillStyle = '#000'
  g.strokeStyle = '#000'
  draw(g, S)
  const data = g.getImageData(0, 0, S, S).data
  const on = (x, y) => data[(Math.round(y) * S + Math.round(x)) * 4 + 3] > 120
  const grid = (step) => {
    const cells = []
    for (let y = step / 2; y < S - 1; y += step) for (let x = step / 2; x < S - 1; x += step) if (on(x, y)) cells.push([x, y])
    const layers = Math.max(2, Math.round((depth * S) / 2 / step))
    return { cells, layers }
  }
  let step = 3
  let g1 = grid(step)
  while (g1.cells.length * g1.layers > n && step < 24) {
    step += 0.25
    g1 = grid(step)
  }
  const unit = (step * 2) / S
  const beads = []
  for (let l = 0; l < g1.layers; l++) {
    for (const [x, y] of g1.cells) {
      const z = (l - (g1.layers - 1) / 2) * unit
      beads.push({ p: [(x / S) * 2 - 1, 1 - (y / S) * 2, z], c: color(l / (g1.layers - 1), x / S, y / S), s: unit * 0.54 })
    }
  }
  while (beads.length < n) {
    const b = beads[beads.length % (g1.cells.length * g1.layers)]
    beads.push({ ...b, s: 0 })
  }
  return beads
}

const textShape = (text, size) => (n) =>
  fromCanvas(n, (g, S) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `800 ${size}px "Archivo Variable", Arial, sans-serif`
    const w = g.measureText(text).width
    const k = Math.min(1, (S * 0.96) / w)
    g.translate(S / 2, S / 2 + size * 0.04)
    g.scale(k, k)
    g.fillText(text, 0, 0)
  }, 0.34, (l) => (l > 0.7 ? LIGHT : l > 0.3 ? MID : DARK))

const cursor = (n) =>
  fromCanvas(n, (g, S) => {
    const pts = [[0.24, 0.08], [0.24, 0.8], [0.41, 0.64], [0.52, 0.9], [0.65, 0.84], [0.54, 0.59], [0.77, 0.57]]
    g.beginPath()
    pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * S, y * S))
    g.closePath()
    g.lineJoin = 'round'
    g.lineWidth = S * 0.03
    g.stroke()
    g.fill()
  }, 0.34, (l) => (l > 0.7 ? LIGHT : l > 0.3 ? MID : DARK))

function atom(n) {
  const orbit = (tilt) => (u, v, i, c) => {
    const a = ((i + 0.5) / c) * TAU
    const k = i * 2.39996
    const r = 0.03
    const x = Math.cos(a) * (0.95 + Math.cos(k) * r)
    const y = Math.sin(a) * (0.36 + Math.cos(k) * r)
    return [x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt), Math.sin(k) * r + Math.sin(a) * 0.22]
  }
  return build(n, [
    [0.2, ball([0, 0, 0], 0.2), LIGHT, 0.028],
    [0.24, orbit(0), MID, 0.021],
    [0.24, orbit(TAU / 6), MID, 0.021],
    [0.24, orbit(-TAU / 6), MID, 0.021],
    [0.03, ball([0.95, 0, 0], 0.07), LIGHT, 0.02],
    [0.03, ball([-0.47, 0.82, 0], 0.07), LIGHT, 0.02],
    [0.02, ball([-0.47, -0.82, 0], 0.07), LIGHT, 0.02]
  ])
}

// Node.js skill: a hexagonal server block with a hub and three links
function hexagon(n) {
  const pt = (k, r, z) => [Math.sin((k * TAU) / 6) * r, Math.cos((k * TAU) / 6) * r, z]
  const parts = []
  for (let k = 0; k < 6; k++) {
    for (const z of [-0.24, 0.24]) parts.push([0.07, tube(pt(k, 0.92, z), pt(k + 1, 0.92, z), 0.045), z > 0 ? LIGHT : DARK, 0.023])
    parts.push([0.028, tube(pt(k, 0.92, -0.24), pt(k, 0.92, 0.24), 0.045), MID, 0.023])
  }
  for (let k = 0; k < 6; k += 2) parts.push([0.035, tube([0, 0, 0], pt(k, 0.88, 0), 0.032), MID, 0.021])
  parts.push([0.11, ball([0, 0, 0], 0.22), LIGHT, 0.026])
  return build(n, parts)
}

// DSA skill: a binary tree
function tree(n) {
  const nodes = [[0, 0.78, 0], [-0.48, 0.1, 0.12], [0.48, 0.1, -0.12], [-0.76, -0.64, 0.3], [-0.24, -0.64, -0.12], [0.24, -0.64, 0.14], [0.76, -0.64, -0.3]]
  const parts = nodes.slice(1).map((p, i) => [0.045, tube(nodes[Math.floor(i / 2)], p, 0.025), DARK, 0.018])
  nodes.forEach((p, i) => parts.push([i === 0 ? 0.16 : i < 3 ? 0.12 : 0.09, ball(p, i === 0 ? 0.22 : i < 3 ? 0.18 : 0.15), i === 0 ? LIGHT : i < 3 ? MID : i % 2 ? LIGHT : MID, 0.026]))
  return build(n, parts)
}

function racket(n) {
  const cy = 0.46, rx = 0.43, ry = 0.53
  const V = 10, H = 12
  return build(n, [
    [0.3, (u, v, i, c) => {
      const a = ((i + 0.5) / c) * TAU
      const k = i * 2.39996
      return [Math.cos(a) * (rx + Math.cos(k) * 0.028), cy + Math.sin(a) * (ry + Math.cos(k) * 0.028), Math.sin(k) * 0.034]
    }, MID, 0.02],
    [0.18, (u, v, i, c) => {
      const line = i % V
      const x = lerp(-rx, rx, (line + 1) / (V + 1))
      const t = (Math.floor(i / V) + 0.5) / (c / V)
      const h = ry * Math.sqrt(1 - (x / rx) ** 2)
      return [x, cy + lerp(-h, h, t), 0]
    }, LIGHT, 0.0095],
    [0.18, (u, v, i, c) => {
      const line = i % H
      const y = lerp(-ry, ry, (line + 1) / (H + 1))
      const t = (Math.floor(i / H) + 0.5) / (c / H)
      const w = rx * Math.sqrt(1 - (y / ry) ** 2)
      return [lerp(-w, w, t), cy + y, 0]
    }, LIGHT, 0.0095],
    [0.1, tube([0, -0.08, 0], [0, -0.6, 0], 0.022), DARK, 0.017],
    [0.2, tube([0, -0.58, 0], [0, -1.04, 0], 0.062), (p) => (Math.floor((p[1] + p[0] * 0.5) * 22) % 2 ? CORK : MID), 0.023]
  ])
}

function drone(n) {
  const R = 0.62
  const parts = [
    [0.2, (u, v, i) => {
      const f = i % 3
      const a = u * 2 - 1, b = v * 2 - 1
      const s = i % 2 ? 1 : -1
      const bx = 0.25, by = 0.085, bz = 0.3
      return f === 0 ? [a * bx, s * by, b * bz] : f === 1 ? [s * bx, a * by, b * bz] : [a * bx, b * by, s * bz]
    }, MID, 0.026],
    [0.05, ball([0, -0.1, 0.3], 0.095), CORK, 0.021],
    [0.045, tube([-0.26, -0.34, -0.36], [-0.26, -0.34, 0.36], 0.02), DARK, 0.018],
    [0.045, tube([0.26, -0.34, -0.36], [0.26, -0.34, 0.36], 0.02), DARK, 0.018],
    [0.015, tube([-0.2, -0.08, 0.16], [-0.26, -0.34, 0.18], 0.014), DARK, 0.016],
    [0.015, tube([0.2, -0.08, 0.16], [0.26, -0.34, 0.18], 0.014), DARK, 0.016],
    [0.015, tube([-0.2, -0.08, -0.16], [-0.26, -0.34, -0.18], 0.014), DARK, 0.016],
    [0.015, tube([0.2, -0.08, -0.16], [0.26, -0.34, -0.18], 0.014), DARK, 0.016]
  ]
  ;[[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([sx, sz], k) => {
    const hub = [sx * R, 0.13, sz * R]
    parts.push([0.05, tube([sx * 0.18, 0, sz * 0.18], [hub[0], 0.02, hub[2]], 0.034), DARK, 0.021])
    parts.push([0.025, tube([hub[0], -0.02, hub[2]], [hub[0], 0.15, hub[2]], 0.05), MID, 0.02])
    parts.push([0.075, (u, v, i) => {
      const side = i % 2 ? 1 : -1
      const len = 0.05 + u * 0.33
      const w = (v - 0.5) * 0.1 * (1.2 - u * 0.6)
      return [hub[0] + side * len, hub[1] + 0.03 + side * w * 0.25, hub[2] + w]
    }, LIGHT, 0.0165, [...hub, (k % 2 ? 1 : -1) * 13]])
  })
  return build(n, parts)
}

function brain(n) {
  // Folds follow the contour lines of a smooth wave, so they wander like real ones
  const fold = (x, y, z) => Math.sin((Math.sin(3.1 * x + 1.7 * y) + Math.cos(2.9 * y - 2.3 * z) + Math.sin(3.3 * z + 1.9 * x)) * 4.6)
  const sphere = (i, c) => {
    const y = 1 - (2 * (i + 0.5)) / c
    const k = Math.sqrt(1 - y * y)
    return [Math.cos(i * 2.39996) * k, y, Math.sin(i * 2.39996) * k]
  }
  const groove = (f) => (f < -0.35 ? 0.89 : 1 + 0.035 * f)
  const shade = (f) => (f < -0.35 ? DARK : f < 0.45 ? MID : LIGHT)
  const beads = []
  const part = (w, place, tone, size) => {
    const c = Math.round(n * w)
    for (let i = 0; i < c && beads.length < n; i++) {
      const s = sphere(i, c)
      const f = fold(...s)
      beads.push({ p: place(s, f), c: tone(f, s), s: size })
    }
  }
  for (const side of [1, -1]) {
    part(0.335, ([x, y, z], f) => {
      const r = groove(f)
      const inner = x * side < 0 ? 0.22 : 1 // flat where the two halves meet
      const front = 1 - 0.16 * Math.max(0, z) // narrower at the front
      return [side * 0.045 + x * inner * 0.6 * r * front, 0.16 + (y < -0.3 ? -0.3 + (y + 0.3) * 0.5 : y) * 0.64 * r, z * 0.98 * r]
    }, shade, 0.0268)
    part(0.095, ([x, y, z], f) => [side * 0.4 + x * 0.2 * groove(f), -0.16 + y * 0.2 * groove(f), 0.2 + z * 0.46 * groove(f)], shade, 0.025)
  }
  part(0.1, ([x, y, z]) => {
    const g = 1 + 0.05 * Math.sin(y * 30)
    return [x * 0.38 * g, -0.3 + y * 0.2 * g, -0.6 + z * 0.3 * g]
  }, (f, s) => (Math.sin(s[1] * 30) > 0 ? MID : DARK), 0.022)
  const left = n - beads.length
  const stem = tube([0, -0.25, -0.22], [0, -0.66, -0.36], 0.085)
  for (let i = 0; i < left; i++) beads.push({ p: stem(0, 0, i, left), c: DARK, s: 0.021 })
  return beads
}

// Loose beads floating through the whole viewport
function field(n, aspect) {
  const tall = aspect < 0.9
  const shown = tall ? 80 : 170
  return Array.from({ length: n }, (_, i) => {
    const [u, v] = r2(i)
    const w = frac(i * 0.618034)
    return {
      p: [(u * 2 - 1) * (aspect + 0.5), (v * 2 - 1) * 1.35, w * 1.5 - 1.25],
      c: i % 11 === 0 ? CORK : i % 3 === 0 ? LIGHT : i % 3 === 1 ? MID : PALE,
      s: i < shown ? 0.006 + Math.pow(frac(i * 0.381966), 3) * (tall ? 0.016 : 0.028) : 0
    }
  })
}

// A wide orbit that the project cards sit inside
function ring(n) {
  const shown = Math.min(n, 1500)
  return Array.from({ length: n }, (_, i) => {
    const a = i * 2.39996
    const w = frac(i * 0.754877)
    const band = i % 5 === 0 ? 1 : 0.83
    const r = band + (w - 0.5) * 0.11
    return {
      p: [Math.cos(a) * r, (frac(i * 0.56984) - 0.5) * 0.06, Math.sin(a) * r],
      c: i % 5 === 0 ? CORK : i % 3 === 0 ? LIGHT : MID,
      s: i < shown ? 0.003 + Math.pow(frac(i * 0.381966), 2) * 0.0085 : 0
    }
  })
}

/** tilt: resting rotation · sway: gentle back-and-forth · spin: turns on its own axis */
export const SHAPES = {
  shuttle: { make: shuttle, tilt: [0.3, 0, -0.5], sway: 0.1, spin: 0.35 },
  html: { make: textShape('</>', 150), tilt: [0.08, -0.4, 0], sway: 0.38 },
  css: { make: textShape('{ }', 170), tilt: [0.08, -0.4, 0], sway: 0.38 },
  js: { make: textShape('JS', 190), tilt: [0.08, -0.4, 0], sway: 0.38 },
  atom: { make: atom, tilt: [0.15, 0, 0], sway: 0.5 },
  hexagon: { make: hexagon, tilt: [0.12, -0.45, 0], sway: 0.45 },
  tree: { make: tree, tilt: [0.05, 0, 0], sway: 0.7 },
  cursor: { make: cursor, tilt: [0.1, -0.45, 0], sway: 0.4 },
  racket: { make: racket, tilt: [0.05, 0.35, -0.5], sway: 0.5 },
  drone: { make: drone, tilt: [0.5, 0.5, 0], sway: 0.45, hover: 0.05 },
  gdg: { make: textShape('GDG', 150), tilt: [0.08, -0.35, 0], sway: 0.36 },
  brain: { make: brain, tilt: [0.16, 1.15, 0], sway: 0.42 },
  field: { make: field, full: true, tilt: [0, 0, 0], sway: 0.02, fade: 0.6 },
  ring: { make: ring, tilt: [0.33, 0, -0.07], sway: 0, spin: 0.07, look: 0.08, fade: 0.1 }
}
