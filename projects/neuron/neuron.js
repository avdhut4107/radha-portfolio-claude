// One artificial neuron: two inputs, two weights and a bias, with a sigmoid on the end.
// It starts with a wrong guess on purpose, so there is something to learn
export const fresh = () => ({ w1: -1.3, w2: -1.1, b: 0.5 })
const sigmoid = (z) => 1 / (1 + Math.exp(-z))
export const predict = (n, x, y) => sigmoid(n.w1 * x + n.w2 * y + n.b)

/** One pass of gradient descent. Points are { x, y, kind } with kind 0 or 1. */
export function learn(n, points, rate = 0.6) {
  if (!points.length) return n
  let g1 = 0, g2 = 0, gb = 0
  for (const p of points) {
    const miss = predict(n, p.x, p.y) - p.kind
    g1 += miss * p.x
    g2 += miss * p.y
    gb += miss
  }
  const k = rate / points.length
  return { w1: n.w1 - k * g1, w2: n.w2 - k * g2, b: n.b - k * gb }
}
export const countRight = (n, points) => points.filter((p) => (predict(n, p.x, p.y) > 0.5 ? 1 : 0) === p.kind).length
