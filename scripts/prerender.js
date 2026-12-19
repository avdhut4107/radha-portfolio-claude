// Runs after "vite build". Writes the finished page into dist/index.html, so the name,
// photo and text show up before any JavaScript has loaded.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { build } from 'vite'

await build({ logLevel: 'warn', build: { ssr: 'src/entry-server.jsx', outDir: 'node_modules/.prerender', emptyOutDir: true, copyPublicDir: false } })
const { render } = await import('../node_modules/.prerender/entry-server.js')

const font = readdirSync('dist/assets').find((f) => /^archivo-latin-wdth-normal.*\.woff2$/.test(f))
const page = readFileSync('dist/index.html', 'utf8')
const empty = '<div id="root"></div>'
if (!page.includes(empty) || !font) throw new Error('Prerender could not find the root element or the font')
writeFileSync('dist/index.html', page
  .replace(empty, () => `<div id="root">${render()}</div>`)
  .replace('</head>', () => `  <link rel="preload" as="font" type="font/woff2" href="/assets/${font}" crossorigin />\n  </head>`))
console.log('Prerendered dist/index.html')
