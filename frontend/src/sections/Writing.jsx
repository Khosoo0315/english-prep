import React, { useState } from 'react'
import { postJSON } from '../api.js'
import { addAttempt } from '../lib/storage.js'
import {
  Button, Card, ErrorBox, LevelPicker, LevelBadge, CriterionBar,
  SectionHeader, Spinner,
} from '../components/ui.jsx'

const TASK_LABELS = {
  email: 'Имэйл', essay: 'Эссэ', opinion: 'Санал бодол', describe: 'Тайлбарлах',
}

export default function Writing() {
  const [level, setLevel] = useState(13)
  const [taskType, setTaskType] = useState('')
  const [prompt, setPrompt] = useState(null)
  const [essay, setEssay] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [loading, setLoading] = useState(false)
  const [grading, setGrading] = useState(false)
  const [error, setError] = useState(null)

  async function generate() {
    setLoading(true); setError(null); setPrompt(null); setFeedback(null); setEssay('')
    try {
      const p = await postJSON('/api/writing/generate', {
        target_level: level, task_type: taskType || null,
      })
      setPrompt(p)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function grade() {
    if (!essay.trim()) { setError('Эхлээд хариултаа бичнэ үү.'); return }
    setGrading(true); setError(null); setFeedback(null)
    try {
      const fb = await postJSON('/api/writing/grade', {
        task_type: prompt.task_type,
        instruction: prompt.instruction,
        context: prompt.context,
        essay,
        target_level: level,
      })
      setFeedback(fb)
      addAttempt({
        section: 'writing',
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

  const wordCount = essay.trim() ? essay.trim().split(/\s+/).length : 0

  return (
    <div>
      <SectionHeader
        title="✍️ Бичих дасгал"
        desc="Даалгаврын дагуу англиар бичээд AI-аас дүрэм/үг/бүтцийн засвар, оноо авна."
      />

      <Card className="controls">
        <LevelPicker value={level} onChange={setLevel} />
        <label className="field">
          <span>Төрөл</span>
          <select value={taskType} onChange={(e) => setTaskType(e.target.value)}>
            <option value="">Санамсаргүй</option>
            <option value="email">Имэйл</option>
            <option value="essay">Эссэ</option>
            <option value="opinion">Санал бодол</option>
            <option value="describe">Тайлбарлах</option>
          </select>
        </label>
        <Button onClick={generate} disabled={loading}>
          {loading ? 'Үүсгэж байна…' : 'Даалгавар үүсгэх'}
        </Button>
      </Card>

      <ErrorBox error={error} />
      {loading && <Spinner label="Даалгавар бэлтгэж байна…" />}

      {prompt && (
        <Card className="prompt-card">
          <span className="task-tag">{TASK_LABELS[prompt.task_type] || prompt.task_type}</span>
          <p className="prompt-instruction">{prompt.instruction}</p>
          <blockquote className="prompt-material">{prompt.context}</blockquote>

          <div className="transcript-box">
            <label>Таны бичсэн зүйл:</label>
            <textarea
              value={essay}
              onChange={(e) => setEssay(e.target.value)}
              placeholder="Англиар энд бичнэ үү…"
              rows={9}
            />
            <div className="word-count">{wordCount} үг</div>
          </div>

          <Button onClick={grade} disabled={grading || !essay.trim()}>
            {grading ? 'Шалгаж байна…' : 'Хариулт илгээх'}
          </Button>
        </Card>
      )}

      {grading && <Spinner label="AI үнэлж байна…" />}
      {feedback && <WritingFeedbackView fb={feedback} />}
    </div>
  )
}

function WritingFeedbackView({ fb }) {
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

      {fb.errors?.length > 0 && (
        <div className="errors">
          <h4>🔍 Алдаа & засвар</h4>
          <table>
            <thead><tr><th>Алдаатай</th><th>Зөв</th><th>Тайлбар</th></tr></thead>
            <tbody>
              {fb.errors.map((e, i) => (
                <tr key={i}>
                  <td className="err-orig">{e.original}</td>
                  <td className="err-fix">{e.correction}</td>
                  <td>{e.explanation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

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
        <h4>⭐ Сайжруулсан хувилбар</h4>
        <p className="improved">{fb.improved_version}</p>
      </div>
    </Card>
  )
}
