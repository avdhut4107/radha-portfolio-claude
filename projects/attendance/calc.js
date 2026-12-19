// Whole-number maths only, so 75% never turns into 74.999999%.

/** held, went: class counts. limit: percent you must keep. */
export function attendance(held, went, limit) {
  const percent = held === 0 ? 100 : (went / held) * 100
  const safe = went * 100 >= limit * held
  return {
    percent,
    safe,
    // most classes in a row you can skip and still be at the limit
    canMiss: safe ? Math.floor((went * 100 - limit * held) / limit) : 0,
    // classes in a row you must attend to get back to the limit
    mustAttend: safe ? 0 : Math.ceil((limit * held - went * 100) / (100 - limit))
  }
}
