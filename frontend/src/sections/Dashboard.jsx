import React, { useState } from 'react'
import { loadHistory, clearHistory, latestPerSection } from '../lib/storage.js'
import {
  WSE_TO_TOEIC, wseToToeic, cefrForToeic, clampLevel, SECTION_LABELS, levelOptions,
} from '../lib/scoring.js'
import { Button, Card, SectionHeader, LevelBadge } from '../components/ui.jsx'

export default function Dashboard({ onNavigate }) {
  const [history, setHistory] = useState(loadHistory())

  const latest = latestPerSection(history)
  const sections = ['reading', 'listening', 'speaking', 'writing']
  const have = sections.filter((s) => latest[s])
  const overall = have.length
    ? clampLevel(have.reduce((sum, s) => sum + latest[s].achievedLevel, 0) / have.length)
    : null

  function reset() {
    if (confirm('Бүх түүхийг устгах уу?')) {
      clearHistory()
      setHistory([])
    }
  }

  return (
    <div>
      <SectionHeader
        title="📊 Хяналтын самбар"
        desc="Дасгалын дүн, тооцоолсон түвшин болон шалгалтын мэдээлэл."
      />

      <Card className="overall-card">
        {overall ? (
          <>
            <div className="overall-big">
              <div className="overall-toeic">{wseToToeic(overall)}</div>
              <div className="overall-sub">
                ойролцоо TOEIC оноо · W.S.E {overall} · CEFR {cefrForToeic(wseToToeic(overall))}
              </div>
            </div>
            <div className="section-estimates">
              {sections.map((s) => (
                <div key={s} className={'sect-est' + (latest[s] ? '' : ' empty')}>
                  <span className="sect-name">{SECTION_LABELS[s]}</span>
                  {latest[s] ? (
                    <>
                      <span className="sect-level">W.S.E {latest[s].achievedLevel}</span>
                      <span className="sect-toeic">~{wseToToeic(latest[s].achievedLevel)}</span>
                    </>
                  ) : (
                    <span className="sect-empty">— дасгал хийгээгүй —</span>
                  )}
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="empty-state">
            <p>Одоогоор дүн алга. Аль нэг хэсгээс эхэлцгээе!</p>
            <div className="quick-start">
              <Button onClick={() => onNavigate('reading')}>📖 Унших</Button>
              <Button onClick={() => onNavigate('listening')}>🎧 Сонсох</Button>
              <Button onClick={() => onNavigate('speaking')}>🎙 Ярих</Button>
              <Button onClick={() => onNavigate('writing')}>✍️ Бичих</Button>
            </div>
          </div>
        )}
      </Card>

      {history.length > 0 && (
        <Card>
          <div className="history-head">
            <h3>Түүх ({history.length})</h3>
            <Button variant="ghost" onClick={reset}>Цэвэрлэх</Button>
          </div>
          <div className="history-list">
            {[...history].reverse().slice(0, 30).map((a, i) => (
              <div key={i} className="history-row">
                <span className="h-section">{SECTION_LABELS[a.section] || a.section}</span>
                <span className="h-detail">{a.detail}</span>
                {a.scorePct != null && <span className="h-pct">{a.scorePct}%</span>}
                <LevelBadge level={a.achievedLevel} />
                <span className="h-date">{new Date(a.ts).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <h3>Шалгалтын бэлэн байдал</h3>
        <ul className="checklist">
          <li>🌐 Интернэттэй тогтвортой орчин</li>
          <li>🎧 Микрофон болон чихэвч ажиллаж байгааг шалгах</li>
          <li>💻 Зөвхөн суурин эсвэл зөөврийн компьютер ашиглах</li>
          <li>⏱ Ойролцоогоор 25 минут үргэлжилнэ</li>
          <li>🌍 Chrome / Edge браузер (ярих, сонсох хэсэгт хэрэгтэй)</li>
        </ul>
        <p className="exam-note">
          📧 Шалгалтын мэйл <code>noreply@wallstreetenglish.com</code> хаягаас ирнэ.
          Бүтэц: Ярих (AI) · Бичих · Сонсох · Унших.
        </p>
      </Card>

      <Card>
        <h3>W.S.E → TOEIC хүснэгт</h3>
        <div className="wse-table">
          <table>
            <tbody>
              <tr className="row-head"><td>W.S.E</td>{levelOptions().map((l) => <td key={l}>{l}</td>)}</tr>
              <tr><td>TOEIC</td>{levelOptions().map((l) => <td key={l}>{WSE_TO_TOEIC[l]}</td>)}</tr>
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
