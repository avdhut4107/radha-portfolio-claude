// A* search on a grid. A cell is a number: row * cols + col.

/** A tiny binary heap, so the next best cell is always found quickly. */
class Heap {
  constructor() { this.a = [] }
  get size() { return this.a.length }
  push(item, rank) {
    const a = this.a
    a.push({ item, rank })
    for (let i = a.length - 1; i > 0;) {
      const up = (i - 1) >> 1
      if (a[up].rank <= a[i].rank) break
      ;[a[up], a[i]] = [a[i], a[up]]
      i = up
    }
  }
  pop() {
    const a = this.a
    const top = a[0]
    const last = a.pop()
    if (a.length) {
      a[0] = last
      for (let i = 0; ;) {
        const l = i * 2 + 1, r = l + 1
        let m = i
        if (l < a.length && a[l].rank < a[m].rank) m = l
        if (r < a.length && a[r].rank < a[m].rank) m = r
        if (m === i) break
        ;[a[m], a[i]] = [a[i], a[m]]
        i = m
      }
    }
    return top.item
  }
}

/** Returns { path, visited }. path is empty when there is no safe route. */
export function findRoute({ cols, rows, start, goal, blocked }) {
  const guess = (c) => Math.abs((c % cols) - (goal % cols)) + Math.abs(Math.floor(c / cols) - Math.floor(goal / cols))
  const cost = new Map([[start, 0]])
  const from = new Map()
  const done = new Set()
  const open = new Heap()
  open.push(start, guess(start))
  const visited = []

  while (open.size) {
    const c = open.pop()
    if (done.has(c)) continue
    done.add(c)
    visited.push(c)
    if (c === goal) {
      const path = [c]
      while (path[0] !== start) path.unshift(from.get(path[0]))
      return { path, visited }
    }
    const x = c % cols
    const next = []
    if (x + 1 < cols) next.push(c + 1)
    if (c + cols < cols * rows) next.push(c + cols)
    if (x > 0) next.push(c - 1)
    if (c - cols >= 0) next.push(c - cols)
    for (const n of next) {
      if (blocked.has(n) || done.has(n)) continue
      const g = cost.get(c) + 1
      if (g < (cost.get(n) ?? Infinity)) {
        cost.set(n, g)
        from.set(n, c)
        // the small extra weight breaks ties towards the goal without changing the length
        open.push(n, g + guess(n) * 1.0001)
      }
    }
  }
  return { path: [], visited }
}
