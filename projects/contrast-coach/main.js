import { contrast, fix, parse, toHex } from './contrast.js'

const $ = (id) => document.getElementById(id)
const color = { text: parse($('textC').value), back: parse($('backC').value) }
const TESTS = [['Small text', 4.5], ['Large headings', 3], ['Small text, strict', 7]]

function draw(skip) {
  for (const k of ['text', 'back']) {
    const hex = toHex(color[k])
    $(`${k}C`).value = hex
    if (skip !== k) $(`${k}H`).value = hex
    $(`${k}H`).removeAttribute('aria-invalid')
  }
  const r = contrast(color.text, color.back)
  const shown = Math.floor(r * 100) / 100
  $('poster').style.color = toHex(color.text)
  $('poster').style.background = toHex(color.back)
  $('ratio').textContent = `${shown.toFixed(2)} to 1`
  $('verdict').textContent = r >= 7 ? 'Easy to read for almost everyone' : r >= 4.5 ? 'Good. People can read this' : r >= 3 ? 'Only fine for big headings' : 'Too faint. Many people will miss this'
  $('detail').textContent = r >= 4.5 ? 'This pair passes the 4.5 to 1 rule for normal text.' : 'Normal text needs at least 4.5 to 1.'
  $('tests').replaceChildren(...TESTS.map(([name, need]) => {
    const li = document.createElement('li')
    const ok = r >= need
    li.className = ok ? 'ok' : 'no'
    const n = document.createElement('span')
    n.textContent = `${name} (${need} to 1)`
    const b = document.createElement('b')
    b.textContent = ok ? 'Pass' : 'Fail'
    li.append(n, b)
    return li
  }))
  $('fix').disabled = r >= 4.5
}

for (const k of ['text', 'back']) {
  $(`${k}C`).addEventListener('input', (e) => { color[k] = parse(e.target.value); draw() })
  $(`${k}H`).addEventListener('input', (e) => {
    const c = parse(e.target.value)
    if (c) { color[k] = c; draw(k) } else e.target.setAttribute('aria-invalid', 'true')
  })
  $(`${k}H`).addEventListener('blur', () => draw())
}
$('fix').addEventListener('click', () => { color.text = fix(color.text, color.back); draw() })
$('swap').addEventListener('click', () => { [color.text, color.back] = [color.back, color.text]; draw() })
draw()
