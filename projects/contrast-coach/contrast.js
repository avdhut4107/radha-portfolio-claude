// Contrast maths from the Web Content Accessibility Guidelines (WCAG 2).
export const parse = (hex) => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}
export const toHex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')

const light = (rgb) => {
  const [r, g, b] = rgb.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a, b) => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** The closest shade of `text` that reaches `goal`, found by mixing in black or white. */
export function fix(text, back, goal = 4.5) {
  if (contrast(text, back) >= goal) return text
  for (let i = 1; i <= 100; i++) {
    const tries = [0, 255].map((end) => text.map((v) => Math.round(v + ((end - v) * i) / 100))).filter((c) => contrast(c, back) >= goal)
    if (tries.length) return tries.sort((a, b) => contrast(b, back) - contrast(a, back))[0]
  }
  return contrast([0, 0, 0], back) > contrast([255, 255, 255], back) ? [0, 0, 0] : [255, 255, 255]
}
