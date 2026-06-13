import React, { useState, useRef, useEffect } from 'react'
import { postJSON } from '../api.js'
import { addAttempt } from '../lib/storage.js'
import {
  sttSupported, createRecognizer, speakText, cancelSpeech, ttsSupported,
} from '../lib/speech.js'
import {
  Button, Card, ErrorBox, LevelPicker, LevelBadge, CriterionBar,
  SectionHeader, Spinner,
} from '../components/ui.jsx'

const TASK_LABELS = {
  read_aloud: 'Чанга унших',
  describe: 'Тайлбарлах',
  opinion: 'Санал бодол',
  respond: 'Хариулах',
}

export default function Speaking() {
  const [level, setLevel] = useState(13)
  const [prompts, setPrompts] = useState([])
  const [idx, setIdx] = useState(0)
  const [transcript, setTranscript] = useState('')
  const [interim, setInterim] = useState('')
  const [recording, setRecording] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [loading, setLoading] = useState(false)
  const [grading, setGrading] = useState(false)
  const [error, setError] = useState(null)
  const recRef = useRef(null)

  useEffect(() => () => { cancelSpeech(); recRef.current?.stop() }, [])

  const prompt = prompts[idx]

  async function generate() {
    setLoading(true); setError(null); setPrompts([]); setFeedback(null)
    setTranscript(''); setInterim(''); setIdx(0)
    try {
      const data = await postJSON('/api/speaking/generate', { target_level: level, count: 3 })
      setPrompts(data.prompts || [])
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  function startRec() {
    setError(null); setInterim('')
    const rec = createRecognizer({
      onResult: ({ final, interim }) => { setTranscript(final); setInterim(interim) },
      onEnd: () => { setRecording(false); setInterim('') },
      onError: (err) => { setError('Микрофон/таних алдаа: ' + err); setRecording(false) },
    })
    if (!rec) { setError('Энэ браузер яриа таних боломжгүй. Chrome/Edge ашиглана уу.'); return }
    recRef.current = rec
    rec.start()
    setRecording(true)
  }

  function stopRec() {
    recRef.current?.stop()
    setRecording(false)
  }

  async function grade() {
    if (!transcript.trim()) { setError('Эхлээд хариултаа ярьж бичүүлнэ үү.'); return }
    setGrading(true); setError(null); setFeedback(null)
    try {
      const fb = await postJSON('/api/speaking/grade', {
        task_type: prompt.task_type,
        instruction: prompt.instruction,
        material: prompt.material,
        transcript,
        target_level: level,
      })
      setFeedback(fb)
      addAttempt({
        section: 'speaking',
        targetLevel: level,
        achievedLevel: fb.estimated_wse_level,
        detail: TASK_LABELS[prompt.task_type] || prompt.task_type,
      })
    } catch (e) {
      setError(e.message)
    } finally {
      setGrading(false)
    }
  }

  function nextPrompt() {
    setIdx((i) => (i + 1) % prompts.length)
    setTranscript(''); setInterim(''); setFeedback(null); setError(null)
  }

  return (
    <div>
      <SectionHeader
        title="🎙 Ярих дасгал"
        desc="Даалгаврыг уншаад микрофоноор хариулна. Яриаг текст рүү хөрвүүлж, AI оноо/зөвлөгөө өгнө."
      />

      {!sttSupported() && (
        <div className="error-box">
          Энэ браузер яриа таних (speech-to-text) дэмжихгүй. Chrome эсвэл Edge дээр нээнэ үү.
        </div>
      )}

      <Card className="controls">
        <LevelPicker value={level} onChange={setLevel} />
        <Button onClick={generate} disabled={loading}>
          {loading ? 'Үүсгэж байна…' : 'Даалгавар үүсгэх'}
        </Button>
      </Card>

      <ErrorBox error={error} />
      {loading && <Spinner label="Даалгавар бэлтгэж байна…" />}

      {prompt && (
        <Card className="prompt-card">
          <div className="prompt-head">
            <span className="task-tag">{TASK_LABELS[prompt.task_type] || prompt.task_type}</span>
            <span className="prompt-nav">{idx + 1}/{prompts.length}</span>
          </div>
          <p className="prompt-instruction">{prompt.instruction}</p>
          <blockquote className="prompt-material">{prompt.material}</blockquote>
          {ttsSupported() && prompt.task_type === 'read_aloud' && (
            <Button variant="ghost" onClick={() => speakText(prompt.material)}>
              🔊 Жишээ дуудлага сонсох
            </Button>
          )}

          <div className="record-zone">
            {!recording ? (
              <Button onClick={startRec}>🎙 Бичиж эхлэх</Button>
            ) : (
              <Button variant="danger" onClick={stopRec}>⏹ Зогсоох</Button>
            )}
            {recording && <span className="rec-indicator">● Бичиж байна…</span>}
          </div>

          <div className="transcript-box">
            <label>Таны хариулт (бичиж дууссаны дараа засаж болно):</label>
            <textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Энд яриа текст болон гарч ирнэ…"
              rows={4}
            />
            {interim && <div className="interim-hint">… {interim}</div>}
          </div>

          <div className="prompt-actions">
            <Button onClick={grade} disabled={grading || !transcript.trim()}>
              {grading ? 'Шалгаж байна…' : 'Хариулт илгээх'}
            </Button>
            {prompts.length > 1 && (
              <Button variant="ghost" onClick={nextPrompt}>Дараагийн даалгавар →</Button>
            )}
          </div>
        </Card>
      )}

      {grading && <Spinner label="AI үнэлж байна…" />}
      {feedback && <SpeakingFeedbackView fb={feedback} />}
    </div>
  )
}

function SpeakingFeedbackView({ fb }) {
  return (
    <Card className="feedback">
      <div className="feedback-head">
        <h3>Үнэлгээ</h3>
        <LevelBadge level={fb.estimated_wse_level} prefix="Тооцоолсон түвшин: " />
      </div>
      <p className="overall">{fb.overall_comment}</p>

      <div className="criteria">
        {fb.criteria.map((c, i) => (
          <CriterionBar key={i} name={c.name} score={c.score} comment={c.comment} />
        ))}
      </div>

      <div className="feedback-cols">
        <div>
          <h4>✅ Сайн талууд</h4>
          <ul>{fb.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>
        <div>
          <h4>🔧 Сайжруулах</h4>
          <ul>{fb.improvements.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>
      </div>

      <div className="model-answer">
        <h4>⭐ Жишээ хариулт</h4>
        <p>{fb.model_answer}</p>
      </div>
    </Card>
  )
}
