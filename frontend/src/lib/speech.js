// Browser-native speech helpers — no API keys, no backend.
//   TTS  (SpeechSynthesis)      -> Listening playback, read-aloud models
//   STT  (SpeechRecognition)    -> Speaking transcripts
// STT works best in Chrome / Edge (uses webkitSpeechRecognition).

// ----------------------------- TTS --------------------------------------
export function ttsSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

function pickEnglishVoice() {
  const voices = window.speechSynthesis.getVoices() || []
  return (
    voices.find((v) => /en[-_]US/i.test(v.lang)) ||
    voices.find((v) => /^en/i.test(v.lang)) ||
    voices[0] ||
    null
  )
}

// Voices can load asynchronously; resolve once available.
function ensureVoices() {
  return new Promise((resolve) => {
    const existing = window.speechSynthesis.getVoices()
    if (existing && existing.length) return resolve(existing)
    const handler = () => {
      window.speechSynthesis.removeEventListener('voiceschanged', handler)
      resolve(window.speechSynthesis.getVoices())
    }
    window.speechSynthesis.addEventListener('voiceschanged', handler)
    // Fallback in case the event never fires.
    setTimeout(() => resolve(window.speechSynthesis.getVoices()), 800)
  })
}

function pitchForSpeaker(speaker = '') {
  const s = speaker.toLowerCase()
  if (s.includes('woman') || s.includes('female')) return 1.25
  if (s.includes('man') || s.includes('male')) return 0.8
  return 1.0
}

// Speak an array of {speaker, text} lines sequentially.
// Returns a cancel() function. Calls onLineStart(i) / onEnd().
// onEnd fires exactly once when ALL utterances finish or error — never if
// cancelled. Empty input resolves immediately.
export async function speakLines(lines, { rate = 0.95, onLineStart, onEnd } = {}) {
  if (!ttsSupported() || !lines || lines.length === 0) {
    onEnd && onEnd()
    return () => {}
  }
  await ensureVoices()
  const voice = pickEnglishVoice()
  window.speechSynthesis.cancel()

  let cancelled = false
  let remaining = lines.length
  let ended = false
  const finish = () => {
    if (!ended && !cancelled) { ended = true; onEnd && onEnd() }
  }
  const oneDone = () => { remaining -= 1; if (remaining <= 0) finish() }

  lines.forEach((line, i) => {
    const u = new SpeechSynthesisUtterance(line.text)
    if (voice) u.voice = voice
    u.lang = voice ? voice.lang : 'en-US'
    u.rate = rate
    u.pitch = pitchForSpeaker(line.speaker)
    u.onstart = () => { if (!cancelled) onLineStart && onLineStart(i) }
    u.onend = oneDone
    u.onerror = oneDone
    window.speechSynthesis.speak(u)
  })

  return () => {
    cancelled = true
    window.speechSynthesis.cancel()
  }
}

export async function speakText(text, opts = {}) {
  return speakLines([{ speaker: '', text }], opts)
}

export function cancelSpeech() {
  if (ttsSupported()) window.speechSynthesis.cancel()
}

// ----------------------------- STT --------------------------------------
export function sttSupported() {
  return (
    typeof window !== 'undefined' &&
    !!(window.SpeechRecognition || window.webkitSpeechRecognition)
  )
}

// Create a recognizer. Returns { start, stop } or null if unsupported.
// onResult({ final, interim }) fires as speech is recognised.
export function createRecognizer({ lang = 'en-US', onResult, onEnd, onError } = {}) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!SR) return null
  const rec = new SR()
  rec.lang = lang
  rec.continuous = true
  rec.interimResults = true

  let finalText = ''

  rec.onresult = (e) => {
    let interim = ''
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i]
      if (r.isFinal) finalText += r[0].transcript + ' '
      else interim += r[0].transcript
    }
    onResult && onResult({ final: finalText.trim(), interim })
  }
  rec.onerror = (e) => onError && onError(e.error || 'speech error')
  rec.onend = () => onEnd && onEnd(finalText.trim())

  return {
    start() {
      finalText = ''
      try { rec.start() } catch { /* already started */ }
    },
    stop() {
      try { rec.stop() } catch { /* already stopped */ }
    },
  }
}
