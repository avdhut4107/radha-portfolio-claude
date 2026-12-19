import { useEffect, useRef } from 'react'
import { prefersStill } from '../hooks.js'

// Turns a flat photo into a scene you can look around in. A greyscale depth map says how
// near each pixel is; near pixels move more than far ones as the camera pans and pushes in.
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}'
const FRAG = `precision highp float;varying vec2 v;
uniform sampler2D img,dep;uniform vec2 off,cover,eye;uniform float zoom;
void main(){
  vec2 s=vec2(v.x,1.-v.y)-.5; vec2 q=eye+s*cover; float d;
  for(int i=0;i<8;i++){ d=texture2D(dep,clamp(q,.002,.998)).r; q=mix(q, eye+s*cover/(1.+zoom*(.45+d))-off*(d-.45), .7); }
  gl_FragColor=texture2D(img,clamp(q,.001,.999));
}`
const PHOTO = 736 / 1308

export default function DepthPhoto({ src, depth, alt, view, pins, active, onPin }) {
  const box = useRef(null), canvas = useRef(null), pinBox = useRef(null)
  const target = useRef(view)
  target.current = view

  useEffect(() => {
    const root = box.current, el = canvas.current, pinEls = pinBox.current
    const gl = el.getContext('webgl', { antialias: false, alpha: false })
    if (!gl) return
    const sh = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s }
    const prog = gl.createProgram()
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    gl.useProgram(prog)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const U = Object.fromEntries(['img', 'dep', 'off', 'cover', 'eye', 'zoom'].map((k) => [k, gl.getUniformLocation(prog, k)]))
    gl.uniform1i(U.img, 0)
    gl.uniform1i(U.dep, 1)

    const load = (url, unit) => new Promise((ok, no) => {
      const im = new Image()
      im.onload = () => {
        gl.activeTexture(gl.TEXTURE0 + unit)
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        ok(im)
      }
      im.onerror = no
      im.src = url
    })

    const still = prefersStill()
    const cam = { x: 0.5, y: 0.5, z: 0, ox: 0, oy: 0 }
    const cover = [1, 1]
    let depthAt = () => 0.5
    let raf = 0, seen = false, ready = false, last = 0, mx = 0, my = 0

    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2)
      const w = root.clientWidth, h = root.clientHeight
      if (!w || !h) return
      el.width = Math.round(w * d)
      el.height = Math.round(h * d)
      gl.viewport(0, 0, el.width, el.height)
      const a = w / h
      cover[0] = a > PHOTO ? 1 : a / PHOTO
      cover[1] = a > PHOTO ? PHOTO / a : 1
    }
    const draw = (now) => {
      raf = seen && ready ? requestAnimationFrame(draw) : 0
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const t = target.current
      const k = still ? 1 : 1 - Math.exp(-2.6 * dt)
      const k2 = still ? 1 : 1 - Math.exp(-5 * dt)
      const keep = (c, half) => Math.min(1 - half, Math.max(half, c))
      cam.z += (t.zoom - cam.z) * k
      cam.x += (keep(t.x, cover[0] / 2 / (1 + cam.z * 0.5)) - cam.x) * k
      cam.y += (keep(t.y, cover[1] / 2 / (1 + cam.z * 0.5)) - cam.y) * k
      const drift = still ? 0 : 0.012
      cam.ox += (mx * 0.06 + Math.sin(now / 2300) * drift - cam.ox) * k2
      cam.oy += (my * 0.04 + Math.cos(now / 2900) * drift - cam.oy) * k2
      gl.uniform2f(U.off, cam.ox, cam.oy)
      gl.uniform2f(U.cover, cover[0], cover[1])
      gl.uniform2f(U.eye, cam.x, cam.y)
      gl.uniform1f(U.zoom, cam.z)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      // keep the pins glued to the objects
      const w = root.clientWidth, h = root.clientHeight
      for (const p of pinEls.children) {
        const X = +p.dataset.x, Y = +p.dataset.y, d = depthAt(X, Y)
        const m = 1 + cam.z * (0.45 + d)
        const sx = 0.5 + ((X - cam.x + cam.ox * (d - 0.45)) * m) / cover[0]
        const sy = 0.5 + ((Y - cam.y + cam.oy * (d - 0.45)) * m) / cover[1]
        const half = p.firstElementChild.offsetWidth / 2 + 10
        const left = Math.min(w - half, Math.max(half, sx * w))
        p.style.transform = `translate(${left.toFixed(1)}px,${(sy * h).toFixed(1)}px)`
        p.style.visibility = sx > 0.04 && sx < 0.96 && sy > 0.03 && sy < 0.97 ? 'visible' : 'hidden'
      }
    }
    const start = () => { if (!raf && seen && ready) { last = performance.now(); raf = requestAnimationFrame(draw) } }

    Promise.all([load(src, 0), load(depth, 1)]).then(([, d]) => {
      const c = document.createElement('canvas')
      c.width = d.width
      c.height = d.height
      const g = c.getContext('2d', { willReadFrequently: true })
      g.drawImage(d, 0, 0)
      const px = g.getImageData(0, 0, c.width, c.height).data
      depthAt = (x, y) => px[(Math.floor(y * (c.height - 1)) * c.width + Math.floor(x * (c.width - 1))) * 4] / 255
      ready = true
      size()
      root.classList.add('ready')
      start()
    }).catch(() => { /* the plain photo underneath stays visible */ })

    const ro = new ResizeObserver(size)
    ro.observe(root)
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; start() })
    io.observe(root)
    const move = (e) => {
      const r = root.getBoundingClientRect()
      mx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))
      my = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))
    }
    addEventListener('pointermove', move, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      seen = false
      ro.disconnect()
      io.disconnect()
      removeEventListener('pointermove', move)
    }
  }, [src, depth])

  return (
    <div className="depth" ref={box}>
      <img src={src} alt={alt} loading="lazy" />
      <canvas ref={canvas} aria-hidden="true" />
      <div className="pins" ref={pinBox}>
        {pins.map((p, i) => (
          <button key={p.id} data-x={p.pin[0]} data-y={p.pin[1]} className={i === active ? 'on' : ''} onClick={() => onPin(p.id)}>
            <span>{p.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
