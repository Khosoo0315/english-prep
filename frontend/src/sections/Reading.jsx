import React, { useState } from 'react'
import { postJSON } from '../api.js'
import { addAttempt } from '../lib/storage.js'
import { estimateLevel } from '../lib/scoring.js'
import {
  Button, Card, ErrorBox, LevelPicker, LevelBadge, QuestionBlock,
  SectionHeader, Spinner,
} from '../components/ui.jsx'

export default function Reading() {
  const [level, setLevel] = useState(13)
  const [numQuestions, setNumQuestions] = useState(5)
  const [topic, setTopic] = useState('')
  const [exercise, setExercise] = useState(null)
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function generate() {
    setLoading(true); setError(null); setExercise(null)
    setAnswers({}); setSubmitted(false)
    try {
      const ex = await postJSON('/api/reading/generate', {
        target_level: level,
        num_questions: numQuestions,
        topic: topic.trim() || null,
      })
      setExercise(ex)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  function submit() {
    setSubmitted(true)
    const total = exercise.questions.length
    const correct = exercise.questions.reduce(
      (n, q, i) => n + (answers[i] === q.correct_index ? 1 : 0), 0,
    )
    const pct = total ? correct / total : 0
    addAttempt({
      section: 'reading',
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
        title="📖 Унших дасгал"
        desc="TOEIC хэлбэрийн текст уншаад сонголттой асуултад хариулна."
      />

      <Card className="controls">
        <LevelPicker value={level} onChange={setLevel} />
        <label className="field">
          <span>Асуултын тоо</span>
          <input
            type="number" min="3" max="8" value={numQuestions}
            onChange={(e) => setNumQuestions(Number(e.target.value))}
          />
        </label>
        <label className="field grow">
          <span>Сэдэв (заавал биш)</span>
          <input
            type="text" placeholder="ж: business email, travel…"
            value={topic} onChange={(e) => setTopic(e.target.value)}
          />
        </label>
        <Button onClick={generate} disabled={loading}>
          {loading ? 'Үүсгэж байна…' : 'Дасгал үүсгэх'}
        </Button>
      </Card>

      <ErrorBox error={error} />
      {loading && <Spinner label="Текст бэлтгэж байна…" />}

      {exercise && (
        <>
          <Card className="passage">
            <h3>{exercise.title}</h3>
            <p className="passage-text">{exercise.passage}</p>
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
        </>
      )}
    </div>
  )
}
