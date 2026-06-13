import React, { useState, useEffect } from 'react'
import { getJSON, postJSON } from '../api.js'
import { Button, Card, ErrorBox, SectionHeader, Spinner } from '../components/ui.jsx'

const USD_MNT = 3450 // approximate, for a rough ₮ figure only

const FEATURE_LABELS = {
  reading: '📖 Унших',
  listening: '🎧 Сонсох',
  speaking: '🎙 Ярих',
  writing: '✍️ Бичих',
  lessons: '📚 Хичээл',
  other: 'Бусад',
}

const fmt = (n) => (n ?? 0).toLocaleString('en-US')
const usd = (n) => '$' + (n ?? 0).toFixed(4)
const mnt = (n) => '≈' + Math.round((n ?? 0) * USD_MNT).toLocaleString('en-US') + '₮'

export default function Usage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  async function load() {
    setLoading(true); setError(null)
    try {
      setData(await getJSON('/api/usage'))
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  async function reset() {
    if (!confirm('Хэрэглээний тоолуурыг тэглэх үү? (зөвхөн энэ самбарын тоо)')) return
    try { await postJSON('/api/usage/reset', {}); load() } catch (e) { setError(e.message) }
  }

  const features = data
    ? Object.entries(data.by_feature || {}).sort((a, b) => b[1].cost_usd - a[1].cost_usd)
    : []

  return (
    <div>
      <SectionHeader
        title="💰 Token хэрэглээ"
        desc="Энэ апп таны Claude API key-ээр хийсэн дуудлагуудын token ба ойролцоо өртөг."
      />

      <div className="controls" style={{ marginBottom: 12 }}>
        <Button onClick={load} disabled={loading}>↻ Шинэчлэх</Button>
        <Button variant="ghost" onClick={reset}>Тэглэх</Button>
      </div>

      <ErrorBox error={error} />
      {loading && <Spinner label="Уншиж байна…" />}

      {data && !loading && (
        <>
          <Card className="overall-card">
            <div className="overall-big">
              <div className="overall-toeic">{usd(data.cost_usd)}</div>
              <div className="overall-sub">
                ойролцоо нийт өртөг · {mnt(data.cost_usd)} · {fmt(data.calls)} дуудлага · {data.model}
              </div>
            </div>
            <div className="section-estimates">
              <div className="sect-est">
                <span className="sect-name">Оруулсан (input)</span>
                <span className="sect-level">{fmt(data.input_tokens)}</span>
                <span className="sect-toeic">token</span>
              </div>
              <div className="sect-est">
                <span className="sect-name">Гаргасан (output)</span>
                <span className="sect-level">{fmt(data.output_tokens)}</span>
                <span className="sect-toeic">token</span>
              </div>
              <div className="sect-est">
                <span className="sect-name">Cache унших</span>
                <span className="sect-level">{fmt(data.cache_read_tokens)}</span>
                <span className="sect-toeic">token</span>
              </div>
              <div className="sect-est">
                <span className="sect-name">Cache бичих</span>
                <span className="sect-level">{fmt(data.cache_write_tokens)}</span>
                <span className="sect-toeic">token</span>
              </div>
            </div>
          </Card>

          {features.length > 0 && (
            <Card>
              <h3>Хэсгээр задаргаа</h3>
              <div className="table-scroll">
                <table className="usage-table">
                  <thead>
                    <tr><th>Хэсэг</th><th>Дуудлага</th><th>Input</th><th>Output</th><th>Өртөг</th></tr>
                  </thead>
                  <tbody>
                    {features.map(([key, f]) => (
                      <tr key={key}>
                        <td>{FEATURE_LABELS[key] || key}</td>
                        <td>{fmt(f.calls)}</td>
                        <td>{fmt(f.input_tokens)}</td>
                        <td>{fmt(f.output_tokens)}</td>
                        <td>{usd(f.cost_usd)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {data.recent?.length > 0 && (
            <Card>
              <h3>Сүүлийн дуудлагууд</h3>
              <div className="history-list">
                {data.recent.map((r, i) => (
                  <div key={i} className="history-row">
                    <span className="h-section">{FEATURE_LABELS[r.feature] || r.feature}</span>
                    <span className="h-detail">in {fmt(r.input_tokens)} · out {fmt(r.output_tokens)}</span>
                    <span className="h-pct">{usd(r.cost_usd)}</span>
                    <span className="h-date">{new Date(r.ts).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card>
            <p className="exam-note">
              ⚠️ Эдгээр нь <strong>ойролцоо тооцоо</strong> (Opus 4.8 үнэ: $5/сая input, $25/сая output).
              Албан ёсны төлбөрийг <code>console.anthropic.com → Usage</code>-ээс хараарай.
              ₮ дүн нь ≈{USD_MNT}₮/$ ханшаар тооцсон бүдүүвч тоо.
            </p>
          </Card>
        </>
      )}
    </div>
  )
}
