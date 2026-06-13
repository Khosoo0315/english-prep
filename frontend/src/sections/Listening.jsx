import React, { useState, useRef, useEffect } from 'react'
import { postJSON } from '../api.js'
import { addAttempt } from '../lib/storage.js'
import { estimateLevel } from '../lib/scoring.js'
import { speakLines, cancelSpeech, ttsSupported } from '../lib/speech.js'
import {
  Button, Card, ErrorBox, LevelPicker, LevelBadge, QuestionBlock,
  SectionHeader, Spinner,
} from '../components/ui.jsx'

export default function Listening() {
  const [level, setLevel] = useState(13)
  const [mode, setMode] = useState('conversation')
  const [exercise, setExercise] = useState(null)
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [activeLine, setActiveLine] = useState(-1)
  const cancelRef = useRef(null)

  useEffect(() => () => { cancelRef.current?.(); cancelSpeech() }, [])

  async function generate() {
    setLoading(true); setError(null); setExercise(null)
    setAnswers({}); setSubmitted(false); setActiveLine(-1)
    cancelSpeech(); setPlaying(false)
    try {
      const ex = await postJSON('/api/listening/generate', {
        target_level: level, mode, num_questions: 4,
      })
      setExercise(ex)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function play() {
    if (!exercise) return
    setPlaying(true); setActiveLine(-1)
    cancelRef.current = await speakLines(exercise.script, {
      onLineStart: (i) => setActiveLine(i),
      onEnd: () => { setPlaying(false); setActiveLine(-1) },
    })
  }

  function stop() {
    cancelRef.current?.(); cancelSpeech(); setPlaying(false); setActiveLine(-1)
  }

  function submit() {
    stop(); setSubmitted(true)
    const total = exercise.questions.length
    const correct = exercise.questions.reduce(
      (n, q, i) => n + (answers[i] === q.correct_index ? 1 : 0), 0,
    )
    const pct = total ? correct / total : 0
    addAttempt({
      section: 'listening',
      targetLevel: level,
      achievedLevel: estimateLevel(level, pct),
      scorePct: Math.round(pct * 100),
      detail: `${correct}/${total} зөв`,
    })
  }

  const total = exercise?.questions.length ?? 0
  const correct = exercise
    ? exercise.questions.reduce((n, q, i) => n + (answers[i] === q.correct_index ? 1 : 0), 0)
    : 0
  const pct = total ? correct / total : 0
  const allAnswered = exercise && total > 0 && Object.keys(answers).length === total

  return (
    <div>
      <SectionHeader
        title="🎧 Сонсох дасгал"
        desc="Аудиог сонсоод (браузер уншина) асуултад хариулна. Текст нь хариу шалгасны дараа харагдана."
      />

      {!ttsSupported() && (
        <div className="error-box">
          Энэ браузер дуу гаргахыг дэмжихгүй байна. Chrome эсвэл Edge ашиглана уу.
        </div>
      )}

      <Card className="controls">
        <LevelPicker value={level} onChange={setLevel} />
        <label className="field">
          <span>Төрөл</span>
          <select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="conversation">Яриа (2 хүн)</option>
            <option value="talk">Зар / илтгэл (1 хүн)</option>
          </select>
        </label>
        <Button onClick={generate} disabled={loading}>
          {loading ? 'Үүсгэж байна…' : 'Дасгал үүсгэх'}
        </Button>
      </Card>

      <ErrorBox error={error} />
      {loading && <Spinner label="Аудио бэлтгэж байна…" />}

      {exercise && (
        <>
          <Card className="audio-card">
            <h3>{exercise.title}</h3>
            <p className="audio-context">{exercise.context}</p>
            <div className="audio-controls">
              {!playing ? (
                <Button onClick={play}>▶ Тоглуулах</Button>
              ) : (
                <Button variant="ghost" onClick={stop}>⏹ Зогсоох</Button>
              )}
              {playing && <span className="playing-hint">🔊 Сонсож байна… (анхааралтай сонс)</span>}
            </div>
          </Card>

          <Card>
            {exercise.questions.map((q, i) => (
              <QuestionBlock
                key={i} q={q} index={i} selected={answers[i]}
                submitted={submitted}
                onSelect={(opt) => setAnswers({ ...answers, [i]: opt })}
              />
            ))}

            {!submitted ? (
              <Button onClick={submit} disabled={!allAnswered}>
                {allAnswered ? 'Хариу шалгах' : 'Бүх асуултад хариулна уу'}
              </Button>
            ) : (
              <div className="result">
                <div className="result-score">
                  Оноо: <strong>{correct}/{total}</strong> ({Math.round(pct * 100)}%)
                </div>
                <LevelBadge level={estimateLevel(level, pct)} prefix="Тооцоолсон түвшин: " />
                <Button variant="ghost" onClick={generate}>Шинэ дасгал</Button>
              </div>
            )}
          </Card>

          {submitted && (
            <Card className="transcript">
              <h4>📝 Бичлэгийн текст (transcript)</h4>
              {exercise.script.map((line, i) => (
                <p key={i}><strong>{line.speaker}:</strong> {line.text}</p>
              ))}
            </Card>
          )}
        </>
      )}
    </div>
  )
}
