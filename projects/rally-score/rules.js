// Badminton scoring: rally points, 21 to win, lead by two, capped at 30, best of three games.
export const newMatch = () => ({ points: [0, 0], games: [0, 0], past: [], server: 0, winner: null })

export const gameWon = ([a, b]) => {
  const top = Math.max(a, b), gap = Math.abs(a - b)
  return (top >= 21 && gap >= 2) || top === 30
}

/** Side 0 or 1 wins the rally. Returns a new match, so the old one can be kept for undo. */
export function rally(match, side) {
  if (match.winner !== null) return match
  const points = match.points.map((p, i) => p + (i === side ? 1 : 0))
  if (!gameWon(points)) return { ...match, points, server: side }
  const games = match.games.map((g, i) => g + (i === side ? 1 : 0))
  return { points: games[side] === 2 ? points : [0, 0], games, past: [...match.past, points], server: side, winner: games[side] === 2 ? side : null }
}

/** The server stands on the right when their score is even, on the left when it is odd. */
export const serviceCourt = (match) => (match.points[match.server] % 2 === 0 ? 'right' : 'left')

/** Is this side one rally away from the game? */
export function gamePoint(match) {
  if (match.winner !== null) return null
  for (const s of [0, 1]) if (gameWon(match.points.map((p, i) => p + (i === s ? 1 : 0)))) return s
  return null
}
