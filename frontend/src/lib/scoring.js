// W.S.E level <-> TOEIC, mirrored from the official exam sheet (3..20 -> 120..990).

export const WSE_TO_TOEIC = {
  3: 120, 4: 160, 5: 200, 6: 250, 7: 300, 8: 350, 9: 400, 10: 450,
  11: 500, 12: 550, 13: 600, 14: 650, 15: 700, 16: 750, 17: 800,
  18: 860, 19: 930, 20: 990,
}

export const MIN_LEVEL = 3
export const MAX_LEVEL = 20

export function clampLevel(l) {
  return Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, Math.round(l)))
}

export function wseToToeic(l) {
  return WSE_TO_TOEIC[clampLevel(l)]
}

export function cefrForToeic(toeic) {
  if (toeic >= 945) return 'C1'
  if (toeic >= 785) return 'B2'
  if (toeic >= 550) return 'B1'
  if (toeic >= 225) return 'A2'
  return 'A1'
}

export function levelOptions() {
  const out = []
  for (let l = MIN_LEVEL; l <= MAX_LEVEL; l++) out.push(l)
  return out
}

// Estimate an achieved W.S.E level from a score on content of a given target
// level. 100% -> target+2, 50% -> target, 0% -> target-2. A rough heuristic
// for self-study, not an official score.
export function estimateLevel(targetLevel, pct) {
  return clampLevel(targetLevel + 4 * (pct - 0.5))
}

export const SECTION_LABELS = {
  reading: 'Унших',
  listening: 'Сонсох',
  speaking: 'Ярих',
  writing: 'Бичих',
  mock: 'Mock шалгалт',
}
