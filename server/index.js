// Serves the built site and the quiz API. Plain Node.js, no framework.
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { dirname, extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { brotliCompress, gzip } from 'node:zlib'
import { quizApi } from './quiz.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const PORT = process.env.PORT || 3000
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8'
}
const SQUEEZE = new Set(['.html', '.js', '.css', '.svg', '.json', '.txt'])
const zip = { br: promisify(brotliCompress), gzip: promisify(gzip) }
const cache = new Map()

async function find(url) {
  let path
  try { path = decodeURIComponent(url.split('?')[0]) } catch { return null }
  const file = normalize(join(ROOT, path))
  if (path.includes('\0') || (file !== ROOT && !file.startsWith(ROOT + sep))) return null
  const info = await stat(file).catch(() => null)
  if (info?.isFile()) return { file }
  if (!info?.isDirectory()) return null
  if (!path.endsWith('/')) return { redirect: path + '/' }
  const index = join(file, 'index.html')
  return (await stat(index).catch(() => null)) ? { file: index } : null
}

async function body(file, ext, accept) {
  const how = SQUEEZE.has(ext) ? (accept.includes('br') ? 'br' : accept.includes('gzip') ? 'gzip' : '') : ''
  const key = `${how}:${file}`
  if (!cache.has(key)) {
    const raw = await readFile(file)
    cache.set(key, how ? await zip[how](raw) : raw)
  }
  return { how, data: cache.get(key) }
}

export const server = createServer(async (req, res) => {
  try {
    if (await quizApi(req, res)) return
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { allow: 'GET, HEAD' }); return res.end() }
    const hit = await find(req.url)
    if (hit?.redirect) { res.writeHead(301, { location: encodeURI(hit.redirect).replace(/^\/+/, '/') }); return res.end() }
    if (!hit) { res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }); return res.end('<!doctype html><title>Page not found</title><p>That page isn’t here. <a href="/">Go to the homepage</a>.') }
    const ext = extname(hit.file)
    const { how, data } = await body(hit.file, ext, String(req.headers['accept-encoding'] || ''))
    res.writeHead(200, {
      'content-type': TYPES[ext] || 'application/octet-stream',
      'content-length': data.length,
      'cache-control': hit.file.includes(`${sep}assets${sep}`) ? 'public, max-age=31536000, immutable' : ext === '.html' ? 'no-cache' : 'public, max-age=3600',
      'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'SAMEORIGIN', vary: 'accept-encoding',
      ...(how && { 'content-encoding': how })
    })
    res.end(req.method === 'HEAD' ? undefined : data)
  } catch (err) {
    console.error(err)
    if (!res.headersSent) res.writeHead(500)
    res.end()
  }
})

if (process.argv[1] === fileURLToPath(import.meta.url)) server.listen(PORT, '0.0.0.0', () => console.log(`Listening on ${PORT}`))
