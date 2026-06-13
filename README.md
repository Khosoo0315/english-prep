# English Exam Prep — TOEIC / Wall Street English

Wall Street English (W.S.E) / TOEIC шалгалтад бэлдэх дасгалжуулагч веб апп.
4 ур чадварыг бүгдийг хамарна: **Ярих · Бичих · Сонсох · Унших** + оноо самбар
+ 25 минутын **mock шалгалт**.

- **Контент үүсгэх ба оноо тавих:** Claude API (`claude-opus-4-8`)
- **Яриа таних (STT) ба аудио (TTS):** браузерын Web Speech API — үнэгүй, нэмэлт key хэрэггүй (Chrome / Edge)
- **Frontend:** React + Vite · **Backend:** FastAPI (Python)

---

## 1. Суулгах

### Backend
```powershell
cd english-prep\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env        # дараа нь .env дотор ANTHROPIC_API_KEY-гээ бичнэ
```

`.env` файл доторх `ANTHROPIC_API_KEY`-д өөрийн Claude API key-ээ оруулна
(https://console.anthropic.com/).

### Frontend
```powershell
cd english-prep\frontend
npm install
```

---

## 2. Ажиллуулах (2 терминал)

**Терминал 1 — backend:**
```powershell
cd english-prep\backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --port 8000
```

**Терминал 2 — frontend:**
```powershell
cd english-prep\frontend
npm run dev
```

Дараа нь браузераар нээнэ: **http://localhost:5173**

> Ярих / сонсох хэсэг **Chrome эсвэл Edge** дээр ажиллана (Web Speech API).

---

## 3. Бүтэц

```
english-prep/
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI, route-уудыг холбоно
│   │   ├── config.py          # .env ачаална
│   │   ├── claude_client.py   # messages.parse() + Pydantic schema
│   │   ├── scoring.py         # W.S.E ↔ TOEIC хүснэгт
│   │   ├── schemas.py         # бүх structured output загвар
│   │   └── routers/
│   │       ├── reading.py     # POST /api/reading/generate
│   │       ├── listening.py   # POST /api/listening/generate
│   │       ├── speaking.py    # /generate + /grade
│   │       └── writing.py     # /generate + /grade
│   └── requirements.txt
└── frontend/
    └── src/
        ├── App.jsx            # tab-ууд
        ├── api.js, lib/{scoring,speech,storage}.js
        ├── components/ui.jsx  # хуваалцсан UI
        └── sections/          # Dashboard, Reading, Listening, Speaking, Writing, MockExam
```

## 4. Оноо хэрхэн гарах вэ

- **Унших / Сонсох:** зөв хариултын хувь → тооцоолсон W.S.E түвшин
  (100% ≈ зорилт+2, 50% ≈ зорилт, 0% ≈ зорилт−2).
- **Ярих / Бичих:** Claude рубрикийн дагуу W.S.E түвшин (3–20) + дэд оноо тавина.
- **Нийт:** хэсгүүдийн дунджаар → W.S.E → TOEIC ([scoring.py](backend/app/scoring.py) хүснэгтээр).

> Оноо нь **ойролцоо тооцоо** — өөрийгөө сорих, ахиц хянахад зориулсан. Албан ёсны TOEIC оноо биш.

## 5. Зардал багасгах

Хямд / хурдан болгохыг хүсвэл `backend/.env` дотор:
```
CLAUDE_MODEL=claude-sonnet-4-6
```
