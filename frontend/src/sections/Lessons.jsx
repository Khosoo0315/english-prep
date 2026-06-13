import React, { useState } from 'react'
import { postJSON } from '../api.js'
import { speakText, ttsSupported } from '../lib/speech.js'
import {
  Button, Card, ErrorBox, LevelPicker, SectionHeader, Spinner,
} from '../components/ui.jsx'

const MODES = [
  { id: 'vocab', label: '📚 Үг' },
  { id: 'sentences', label: '🧩 Өгүүлбэр' },
  { id: 'writing', label: '✍️ Бичих заавар' },
  { id: 'ask', label: '💬 AI багш' },
]

// 🔊 speak an English string (browser TTS, Chrome/Edge).
function Speak({ text }) {
  if (!ttsSupported() || !text) return null
  return (
    <button className="speak-btn" type="button" title="Сонсох" onClick={() => speakText(text)}>
      🔊
    </button>
  )
}

export default function Lessons() {
  const [mode, setMode] = useState('vocab')
  return (
    <div>
      <SectionHeader
        title="📚 Хичээл"
        desc="Англи хэлийг монгол тайлбартайгаар суралц — доороос нь аажмаар. 🔊 дарж дуудлагыг нь сонс."
      />
      <div className="lesson-modes">
        {MODES.map((m) => (
          <button
            key={m.id}
            className={'lmode' + (mode === m.id ? ' active' : '')}
            onClick={() => setMode(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>
      {mode === 'vocab' && <Vocab />}
      {mode === 'sentences' && <Sentences />}
      {mode === 'writing' && <WritingGuide />}
      {mode === 'ask' && <Ask />}
    </div>
  )
}

// ----------------------------- Vocabulary -------------------------------
function Vocab() {
  const [level, setLevel] = useState(5)
  const [topic, setTopic] = useState('')
  const [data, setData] = useState(null)
  const [flipped, setFlipped] = useState({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function gen() {
    setLoading(true); setError(null); setData(null); setFlipped({})
    try {
      setData(await postJSON('/api/lessons/vocab', {
        target_level: level, topic: topic.trim() || null, count: 10,
      }))
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }

  return (
    <div>
      <Card className="controls">
        <LevelPicker value={level} onChange={setLevel} />
        <label className="field grow">
          <span>Сэдэв (заавал биш)</span>
          <input type="text" placeholder="ж: ажил, аялал, ресторан…"
            value={topic} onChange={(e) => setTopic(e.target.value)} />
        </label>
        <Button onClick={gen} disabled={loading}>{loading ? 'Үүсгэж байна…' : 'Үг сурах'}</Button>
      </Card>
      <ErrorBox error={error} />
      {loading && <Spinner label="Үгсийн сан бэлтгэж байна…" />}
      {data && (
        <>
          <Card><p className="lesson-intro">{data.intro_mn}</p>
            <p className="flip-hint">💡 Карт дээр дарвал эргэж, утга/жишээ харагдана.</p>
          </Card>
          <div className="vocab-grid">
            {data.words.map((w, i) => (
              <div key={i} className={'flashcard' + (flipped[i] ? ' flipped' : '')}
                onClick={() => setFlipped({ ...flipped, [i]: !flipped[i] })}>
                {!flipped[i] ? (
                  <div className="fc-front">
                    <div className="fc-word">{w.word} <Speak text={w.word} /></div>
                    <div className="fc-pron">[{w.pronunciation}]</div>
                    <div className="fc-pos">{w.part_of_speech}</div>
                  </div>
                ) : (
                  <div className="fc-back">
                    <div className="fc-meaning">{w.meaning_mn}</div>
                    <div className="fc-example">{w.example_en} <Speak text={w.example_en} /></div>
                    <div className="fc-example-mn">{w.example_mn}</div>
                    <div className="fc-tip">💡 {w.tip_mn}</div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// ----------------------------- Sentence patterns ------------------------
function Sentences() {
  const [level, setLevel] = useState(5)
  const [topic, setTopic] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function gen() {
    setLoading(true); setError(null); setData(null)
    try {
      setData(await postJSON('/api/lessons/sentences', {
        target_level: level, topic: topic.trim() || null, count: 5,
      }))
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }

  return (
    <div>
      <Card className="controls">
        <LevelPicker value={level} onChange={setLevel} />
        <label className="field grow">
          <span>Нөхцөл байдал (заавал биш)</span>
          <input type="text" placeholder="ж: танилцах, захиалга өгөх…"
            value={topic} onChange={(e) => setTopic(e.target.value)} />
        </label>
        <Button onClick={gen} disabled={loading}>{loading ? 'Үүсгэж байна…' : 'Өгүүлбэр сурах'}</Button>
      </Card>
      <ErrorBox error={error} />
      {loading && <Spinner label="Өгүүлбэрүүд бэлтгэж байна…" />}
      {data && (
        <>
          <Card><p className="lesson-intro">{data.intro_mn}</p></Card>
          {data.patterns.map((p, i) => (
            <Card key={i} className="pattern">
              <div className="pattern-frame">{p.pattern}</div>
              <div className="pattern-usage">{p.usage_mn}</div>
              <div className="pattern-examples">
                {p.examples.map((ex, j) => (
                  <div key={j} className="ex-row">
                    <div className="ex-en">{ex.en} <Speak text={ex.en} /></div>
                    <div className="ex-mn">{ex.mn}</div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </>
      )}
    </div>
  )
}

// ----------------------------- Writing guide ----------------------------
function WritingGuide() {
  const [level, setLevel] = useState(5)
  const [taskType, setTaskType] = useState('email')
  const [data, setData] = useState(null)
  const [showModelMn, setShowModelMn] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function gen() {
    setLoading(true); setError(null); setData(null); setShowModelMn(false)
    try {
      setData(await postJSON('/api/lessons/writing', { target_level: level, task_type: taskType }))
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }

  return (
    <div>
      <Card className="controls">
        <LevelPicker value={level} onChange={setLevel} />
        <label className="field">
          <span>Төрөл</span>
          <select value={taskType} onChange={(e) => setTaskType(e.target.value)}>
            <option value="email">Имэйл</option>
            <option value="essay">Эссэ</option>
            <option value="opinion">Санал бодол</option>
            <option value="describe">Тайлбарлах</option>
          </select>
        </label>
        <Button onClick={gen} disabled={loading}>{loading ? 'Үүсгэж байна…' : 'Заавар авах'}</Button>
      </Card>
      <ErrorBox error={error} />
      {loading && <Spinner label="Заавар бэлтгэж байна…" />}
      {data && (
        <>
          <Card><p className="lesson-intro">{data.intro_mn}</p></Card>
          <Card>
            <h4>🪜 Бүтэц (алхам алхмаар)</h4>
            <ol className="lesson-steps">{data.structure_mn.map((s, i) => <li key={i}>{s}</li>)}</ol>
          </Card>
          <Card>
            <h4>🧰 Хэрэгтэй хэллэгүүд</h4>
            <div className="phrase-list">
              {data.useful_phrases.map((p, i) => (
                <div key={i} className="phrase-row">
                  <div className="ph-en">{p.en} <Speak text={p.en} /></div>
                  <div className="ph-mn">{p.mn}</div>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <div className="feedback-head">
              <h4>⭐ Жишээ хариулт</h4>
              <Button variant="ghost" onClick={() => setShowModelMn(!showModelMn)}>
                {showModelMn ? 'Орчуулга нуух' : 'Монгол орчуулга'}
              </Button>
            </div>
            <p className="model-en">{data.model_answer_en} <Speak text={data.model_answer_en} /></p>
            {showModelMn && <p className="model-mn">{data.model_answer_mn}</p>}
            <h4>💡 Зөвлөмж</h4>
            <ul className="tips">{data.tips_mn.map((t, i) => <li key={i}>{t}</li>)}</ul>
          </Card>
        </>
      )}
    </div>
  )
}

// ----------------------------- AI tutor (ask) ---------------------------
function Ask() {
  const [level, setLevel] = useState(5)
  const [question, setQuestion] = useState('')
  const [asked, setAsked] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function send() {
    if (!question.trim()) return
    setLoading(true); setError(null); setData(null); setAsked(question)
    try {
      setData(await postJSON('/api/lessons/ask', { question, target_level: level }))
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }

  return (
    <div>
      <Card>
        <p className="lesson-intro">Англи хэлний талаар юу ч асууж болно — монголоор бичсэн ч болно.
          Ж: "Present perfect яаж хэрэглэх вэ?", "schedule гэдгийг яаж хэлэх вэ?"</p>
        <div className="controls">
          <LevelPicker value={level} onChange={setLevel} />
        </div>
        <div className="transcript-box">
          <textarea value={question} onChange={(e) => setQuestion(e.target.value)}
            rows={3} placeholder="Асуултаа энд бичнэ үү…" />
        </div>
        <Button onClick={send} disabled={loading || !question.trim()}>
          {loading ? 'Бодож байна…' : 'Асуух'}
        </Button>
      </Card>
      <ErrorBox error={error} />
      {loading && <Spinner label="AI багш бодож байна…" />}
      {data && (
        <Card className="tutor-answer">
          <div className="tutor-q">❓ {asked}</div>
          <p className="tutor-a">{data.answer_mn}</p>
          {data.examples?.length > 0 && (
            <div className="pattern-examples">
              {data.examples.map((ex, j) => (
                <div key={j} className="ex-row">
                  <div className="ex-en">{ex.en} <Speak text={ex.en} /></div>
                  <div className="ex-mn">{ex.mn}</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
