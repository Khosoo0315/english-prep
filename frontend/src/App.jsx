import React, { useState } from 'react'
import Dashboard from './sections/Dashboard.jsx'
import Lessons from './sections/Lessons.jsx'
import Reading from './sections/Reading.jsx'
import Listening from './sections/Listening.jsx'
import Speaking from './sections/Speaking.jsx'
import Writing from './sections/Writing.jsx'
import MockExam from './sections/MockExam.jsx'
import Usage from './sections/Usage.jsx'

const TABS = [
  { id: 'dashboard', label: '📊 Хяналт', icon: '' },
  { id: 'lessons', label: '📚 Хичээл' },
  { id: 'reading', label: '📖 Унших' },
  { id: 'listening', label: '🎧 Сонсох' },
  { id: 'speaking', label: '🎙 Ярих' },
  { id: 'writing', label: '✍️ Бичих' },
  { id: 'mock', label: '⏱ Mock шалгалт' },
  { id: 'usage', label: '💰 Хэрэглээ' },
]

export default function App() {
  const [tab, setTab] = useState('dashboard')

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo">WSE</span>
          <div>
            <h1>English Exam Prep</h1>
            <p>TOEIC / Wall Street English — 4 ур чадварын бэлтгэл</p>
          </div>
        </div>
      </header>

      <nav className="tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={'tab' + (tab === t.id ? ' active' : '')}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <main className="content">
        {tab === 'dashboard' && <Dashboard onNavigate={setTab} />}
        {tab === 'lessons' && <Lessons />}
        {tab === 'reading' && <Reading />}
        {tab === 'listening' && <Listening />}
        {tab === 'speaking' && <Speaking />}
        {tab === 'writing' && <Writing />}
        {tab === 'mock' && <MockExam />}
        {tab === 'usage' && <Usage />}
      </main>

      <footer className="footer">
        Дасгал бүр Claude AI-аар үүсгэгдэж, оноо/зөвлөгөө өгдөг · оноо нь
        ойролцоо тооцоо
      </footer>
    </div>
  )
}
