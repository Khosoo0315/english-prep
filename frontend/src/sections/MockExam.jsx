import React, { useState, useRef, useEffect } from 'react'
import { postJSON } from '../api.js'
import { addAttempt } from '../lib/storage.js'
import { estimateLevel, clampLevel, wseToToeic, cefrForToeic } from '../lib/scoring.js'
import {
  sttSupported, createRecognizer, speakLines, cancelSpeech,
} from '../lib/speech.js'
import {
  Button, Card, ErrorBox, LevelPicker, LevelBadge, QuestionBlock,
  SectionHeader, Spinner,
} from '../components/ui.jsx'

const EXAM_SECONDS = 25 * 60
const ORDER = ['speaking', 'writing', 'listening', 'reading']
const STEP_LABELS = {
  speaking: '🎙 Ярих', writing: '✍️ Бичих', listening: '🎧 Сонсох', reading: '📖 Унших',
}

function mmss(s) {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m}:${String(sec).padStart(2, '0')}`
}

export default function MockExam() {
  const [phase, setPhase] = useState('intro') // intro|loading|exam|grading|result
  const [level, setLevel] = useState(13)
  const [content, setContent] = useState(null)
  const [step, setStep] = useState(0)
  const [rAns, setRAns] = useState({})
  const [lAns, setLAns] = useState({})
  const [speakingText, setSpeakingText] = useState('')
  const [writingText, setWritingText] = useState('')
  const [recording, setRecording] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [timeLeft, setTimeLeft] = useState(EXAM_SECONDS)
  const [results, setResults] = useState(null)
  const [error, setError] = useState(null)
  const recRef = useRef(null)
  const finishRef = useRef(() => {})

  // Countdown while the exam is running.
  useEffect(() => {
    if (phase !== 'exam') return
    const id = setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000)
    return () => clearInterval(id)
  }, [phase])

  // Auto-finish when time runs out.
  useEffect(() => {
    if (phase === 'exam' && timeLeft <= 0) finishRef.current()
  }, [phase, timeLeft])

  useEffect(() => () => { cancelSpeech(); recRef.current?.stop() }, [])

  // On any step change: stop the mic and any audio, reset transient flags so a
  // recorder/player never keeps running after the user navigates away.
  useEffect(() => {
    recRef.current?.stop()
    setRecording(false)
    cancelSpeech()
    setPlaying(false)
  }, [step])

  async function start() {
    setPhase('loading'); setError(null)
    try {
      const [reading, listening, speakingSet, writingPrompt] = await Promise.all([
        postJSON('/api/reading/generate', { target_level: level, num_questions: 4 }),
        postJSON('/api/listening/generate', { target_level: level, mode: 'conversation', num_questions: 3 }),
        postJSON('/api/speaking/generate', { target_level: level, count: 1 }),
        postJSON('/api/writing/generate', { target_level: level }),
      ])
      setContent({
        reading, listening,
        speakingPrompt: speakingSet.prompts[0],
        writingPrompt,
      })
      setRAns({}); setLAns({}); setSpeakingText(''); setWritingText('')
      setStep(0); setTimeLeft(EXAM_SECONDS); setResults(null)
      setPhase('exam')
    } catch (e) {
      setError(e.message); setPhase('intro')
    }
  }

  async function finish() {
    cancelSpeech(); recRef.current?.stop(); setRecording(false); setPlaying(false)
    setPhase('grading')
    try {
      const sections = {}

      const rTotal = content.reading.questions.length
      const rCorrect = content.reading.questions.reduce((n, q, i) => n + (rAns[i] === q.correct_index ? 1 : 0), 0)
      sections.reading = { level: estimateLevel(level, rTotal ? rCorrect / rTotal : 0), detail: `${rCorrect}/${rTotal} зөв` }

      const lTotal = content.listening.questions.length
      const lCorrect = content.listening.questions.reduce((n, q, i) => n + (lAns[i] === q.correct_index ? 1 : 0), 0)
      sections.listening = { level: estimateLevel(level, lTotal ? lCorrect / lTotal : 0), detail: `${lCorrect}/${lTotal} зөв` }

      if (speakingText.trim()) {
        const fb = await postJSON('/api/speaking/grade', {
          task_type: content.speakingPrompt.task_type,
          instruction: content.speakingPrompt.instruction,
          material: content.speakingPrompt.material,
          transcript: speakingText, target_level: level,
        })
        sections.speaking = { level: fb.estimated_wse_level, comment: fb.overall_comment }
      }
      if (writingText.trim()) {
        const fb = await postJSON('/api/writing/grade', {
          task_type: content.writingPrompt.task_type,
          instruction: content.writingPrompt.instruction,
          context: content.writingPrompt.context,
          essay: writingText, target_level: level,
        })
        sections.writing = { level: fb.estimated_wse_level, comment: fb.overall_comment }
      }

      const levels = Object.values(sections).map((s) => s.level)
      const overall = levels.length ? clampLevel(levels.reduce((a, b) => a + b, 0) / levels.length) : null

      Object.entries(sections).forEach(([sec, v]) =>
        addAttempt({ section: sec, targetLevel: level, achievedLevel: v.level, detail: (v.detail || 'mock') + ' (mock)' }),
      )
      if (overall != null) addAttempt({ section: 'mock', targetLevel: level, achievedLevel: overall, detail: 'Бүрэн mock' })

      setResults({ sections, overall })
      setPhase('result')
    } catch (e) {
      setError(e.message); setPhase('result')
    }
  }
  finishRef.current = finish

  // ---- record / play helpers (speaking & listening steps) ----
  function startRec() {
    const rec = createRecognizer({
      onResult: ({ final, interim }) => setSpeakingText(final + (interim ? ' ' + interim : '')),
      onEnd: () => setRecording(false),
      onError: () => setRecording(false),
    })
    if (!rec) { setError('Яриа таних боломжгүй (Chrome/Edge ашиглана уу).'); return }
    recRef.current = rec; rec.start(); setRecording(true)
  }
  function stopRec() { recRef.current?.stop(); setRecording(false) }

  async function playListening() {
    setPlaying(true)
    await speakLines(content.listening.script, { onEnd: () => setPlaying(false) })
  }

  // ----------------------------- render -----------------------------------
  if (phase === 'intro') {
    return (
      <div>
        <SectionHeader title="⏱ Mock шалгалт" desc="Жинхэнэ шалгалтыг дуурайсан 25 минутын бүрэн дасгал." />
        <Card>
          <p>Дараалал: <strong>Ярих → Бичих → Сонсох → Унших</strong>. Цаг дуусахад автоматаар дуусна.</p>
          <ul className="checklist">
            <li>🎙 Микрофон, чихэвчээ бэлд</li>
            <li>🌍 Chrome / Edge браузер</li>
            <li>⏱ 25 минут — тасралтгүй гүйцэтгэ</li>
          </ul>
          {!sttSupported() && <div className="error-box">Анхаар: энэ браузер яриа таних дэмжихгүй тул ярих хэсэг бичигдэхгүй.</div>}
          <div className="controls">
            <LevelPicker value={level} onChange={setLevel} />
            <Button onClick={start}>Шалгалт эхлүүлэх</Button>
          </div>
          <ErrorBox error={error} />
        </Card>
      </div>
    )
  }

  if (phase === 'loading') return <Spinner label="Шалгалт бэлтгэж байна… (4 хэсэг)" />
  if (phase === 'grading') return <Spinner label="AI үнэлж байна…" />

  if (phase === 'result') {
    return <MockResult results={results} error={error} onRestart={() => setPhase('intro')} />
  }

  // phase === 'exam'
  const kind = ORDER[step]
  const lowTime = timeLeft <= 120
  return (
    <div>
      <div className={'exam-bar' + (lowTime ? ' low' : '')}>
        <span className="exam-timer">⏱ {mmss(timeLeft)}</span>
        <div className="exam-steps">
          {ORDER.map((k, i) => (
            <span key={k} className={'exam-step' + (i === step ? ' active' : '') + (i < step ? ' done' : '')}>
              {STEP_LABELS[k]}
            </span>
          ))}
        </div>
      </div>

      <ErrorBox error={error} />

      {kind === 'speaking' && (
        <Card className="prompt-card">
          <p className="prompt-instruction">{content.speakingPrompt.instruction}</p>
          <blockquote className="prompt-material">{content.speakingPrompt.material}</blockquote>
          <div className="record-zone">
            {!recording ? <Button onClick={startRec}>🎙 Бичиж эхлэх</Button>
              : <Button variant="danger" onClick={stopRec}>⏹ Зогсоох</Button>}
            {recording && <span className="rec-indicator">● Бичиж байна…</span>}
          </div>
          <div className="transcript-box">
            <textarea value={speakingText} onChange={(e) => setSpeakingText(e.target.value)}
              rows={4} placeholder="Яриа энд гарч ирнэ…" />
          </div>
        </Card>
      )}

      {kind === 'writing' && (
        <Card className="prompt-card">
          <p className="prompt-instruction">{content.writingPrompt.instruction}</p>
          <blockquote className="prompt-material">{content.writingPrompt.context}</blockquote>
          <div className="transcript-box">
            <textarea value={writingText} onChange={(e) => setWritingText(e.target.value)}
              rows={8} placeholder="Англиар бичнэ үү…" />
            <div className="word-count">{writingText.trim() ? writingText.trim().split(/\s+/).length : 0} үг</div>
          </div>
        </Card>
      )}

      {kind === 'listening' && (
        <Card>
          <p className="audio-context">{content.listening.context}</p>
          <div className="audio-controls">
            <Button onClick={playListening} disabled={playing}>{playing ? '🔊 Тоглож байна…' : '▶ Тоглуулах'}</Button>
          </div>
          {content.listening.questions.map((q, i) => (
            <QuestionBlock key={i} q={q} index={i} selected={lAns[i]} submitted={false}
              onSelect={(opt) => setLAns({ ...lAns, [i]: opt })} />
          ))}
        </Card>
      )}

      {kind === 'reading' && (
        <Card>
          <h3>{content.reading.title}</h3>
          <p className="passage-text">{content.reading.passage}</p>
          {content.reading.questions.map((q, i) => (
            <QuestionBlock key={i} q={q} index={i} selected={rAns[i]} submitted={false}
              onSelect={(opt) => setRAns({ ...rAns, [i]: opt })} />
          ))}
        </Card>
      )}

      <div className="exam-nav">
        {step > 0 && <Button variant="ghost" onClick={() => { cancelSpeech(); setStep(step - 1) }}>← Өмнөх</Button>}
        {step < ORDER.length - 1
          ? <Button onClick={() => { cancelSpeech(); setStep(step + 1) }}>Дараах →</Button>
          : <Button variant="primary" onClick={finish}>Шалгалт дуусгах</Button>}
      </div>
    </div>
  )
}

function MockResult({ results, error, onRestart }) {
  if (!results) {
    return (
      <Card>
        <ErrorBox error={error} />
        <Button onClick={onRestart}>Дахин эхлэх</Button>
      </Card>
    )
  }
  const { sections, overall } = results
  const order = ['speaking', 'writing', 'listening', 'reading']
  const labels = { speaking: 'Ярих', writing: 'Бичих', listening: 'Сонсох', reading: 'Унших' }
  return (
    <div>
      <SectionHeader title="✅ Шалгалтын дүн" />
      <Card className="overall-card">
        {overall != null && (
          <div className="overall-big">
            <div className="overall-toeic">{wseToToeic(overall)}</div>
            <div className="overall-sub">
              ойролцоо TOEIC · W.S.E {overall} · CEFR {cefrForToeic(wseToToeic(overall))}
            </div>
          </div>
        )}
        <div className="section-estimates">
          {order.filter((s) => sections[s]).map((s) => (
            <div key={s} className="sect-est">
              <span className="sect-name">{labels[s]}</span>
              <span className="sect-level">W.S.E {sections[s].level}</span>
              <span className="sect-toeic">~{wseToToeic(sections[s].level)}</span>
            </div>
          ))}
        </div>
      </Card>

      {(sections.speaking?.comment || sections.writing?.comment) && (
        <Card>
          <h3>Зөвлөмж</h3>
          {sections.speaking?.comment && <p><strong>Ярих:</strong> {sections.speaking.comment}</p>}
          {sections.writing?.comment && <p><strong>Бичих:</strong> {sections.writing.comment}</p>}
        </Card>
      )}

      <ErrorBox error={error} />
      <Button onClick={onRestart}>Дахин шалгалт өгөх</Button>
    </div>
  )
}
