// Progress history persisted in localStorage. Each attempt:
//   { section, targetLevel, achievedLevel, scorePct?, detail?, ts }

const KEY = 'english-prep-history-v1'

export function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || []
  } catch {
    return []
  }
}

export function addAttempt(attempt) {
  const history = loadHistory()
  history.push({ ...attempt, ts: Date.now() })
  localStorage.setItem(KEY, JSON.stringify(history))
  return history
}

export function clearHistory() {
  localStorage.removeItem(KEY)
}

// Latest attempt per section (used for the overall estimate).
export function latestPerSection(history) {
  const out = {}
  for (const a of history) {
    if (a.section === 'mock') continue
    if (!out[a.section] || a.ts > out[a.section].ts) out[a.section] = a
  }
  return out
}
