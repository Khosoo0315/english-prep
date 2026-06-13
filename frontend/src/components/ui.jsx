import React from 'react'
import { levelOptions, wseToToeic, cefrForToeic } from '../lib/scoring.js'

export function Spinner({ label = 'Уншиж байна…' }) {
  return (
    <div className="spinner" role="status" aria-live="polite">
      <span className="dot" /><span className="dot" /><span className="dot" />
      <span className="spinner-label">{label}</span>
    </div>
  )
}

export function ErrorBox({ error }) {
  if (!error) return null
  return <div className="error-box">⚠ {String(error)}</div>
}

export function Button({ children, variant = 'primary', ...props }) {
  return (
    <button className={`btn btn-${variant}`} {...props}>
      {children}
    </button>
  )
}

export function Card({ children, className = '' }) {
  return <div className={`card ${className}`}>{children}</div>
}

export function LevelPicker({ value, onChange, label = 'Зорилтот түвшин' }) {
  return (
    <label className="level-picker">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {levelOptions().map((l) => (
          <option key={l} value={l}>
            W.S.E {l} · TOEIC {wseToToeic(l)} · {cefrForToeic(wseToToeic(l))}
          </option>
        ))}
      </select>
    </label>
  )
}

export function LevelBadge({ level, prefix = '' }) {
  const t = wseToToeic(level)
  return (
    <span className="level-badge">
      {prefix}W.S.E {level} · TOEIC {t} · {cefrForToeic(t)}
    </span>
  )
}

// Single multiple-choice question, reused by Reading / Listening / Mock.
export function QuestionBlock({ q, index, selected, onSelect, submitted }) {
  return (
    <div className="question">
      <div className="q-text">
        <span className="q-num">{index + 1}.</span> {q.question}
      </div>
      <div className="options">
        {q.options.map((opt, i) => {
          const isSel = selected === i
          const isCorrect = submitted && i === q.correct_index
          const isWrong = submitted && isSel && i !== q.correct_index
          const cls =
            'option' +
            (isSel ? ' selected' : '') +
            (isCorrect ? ' correct' : '') +
            (isWrong ? ' wrong' : '')
          return (
            <button
              key={i}
              type="button"
              className={cls}
              disabled={submitted}
              onClick={() => onSelect(i)}
            >
              <span className="opt-letter">{String.fromCharCode(65 + i)}</span>
              <span>{opt}</span>
            </button>
          )
        })}
      </div>
      {submitted && <div className="explanation">💡 {q.explanation}</div>}
    </div>
  )
}

// Horizontal 0..100 score bar for a named criterion.
export function CriterionBar({ name, score, comment }) {
  return (
    <div className="criterion">
      <div className="criterion-head">
        <span className="criterion-name">{name}</span>
        <span className="criterion-score">{score}/100</span>
      </div>
      <div className="bar"><div className="bar-fill" style={{ width: `${Math.max(0, Math.min(100, score))}%` }} /></div>
      {comment && <div className="criterion-comment">{comment}</div>}
    </div>
  )
}

export function SectionHeader({ title, desc }) {
  return (
    <div className="section-header">
      <h2>{title}</h2>
      {desc && <p>{desc}</p>}
    </div>
  )
}
