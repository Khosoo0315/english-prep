"""FastAPI entrypoint for the English exam-prep app.

Run from the backend/ directory:
    uvicorn app.main:app --reload --port 8000
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import config, usage
from .routers import lessons, listening, reading, speaking, writing

app = FastAPI(title="English Exam Prep", version="1.0.0")

# Permissive CORS for local dev (Vite dev server, file://, etc.)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "model": config.CLAUDE_MODEL,
        "api_key_configured": bool(config.ANTHROPIC_API_KEY),
    }


@app.get("/api/usage")
def get_usage():
    """Cumulative token usage / estimated cost for this app's Claude calls."""
    data = usage.summary()
    data["model"] = config.CLAUDE_MODEL
    return data


@app.post("/api/usage/reset")
def reset_usage():
    usage.reset()
    return {"status": "reset"}


app.include_router(reading.router)
app.include_router(listening.router)
app.include_router(speaking.router)
app.include_router(writing.router)
app.include_router(lessons.router)
