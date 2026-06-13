from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from .. import claude_client, scoring
from ..schemas import ReadingExercise

router = APIRouter(prefix="/api/reading", tags=["reading"])

SYSTEM = (
    "You are an expert TOEIC / Wall Street English exam-content writer. "
    "You produce realistic Reading-section practice that mirrors the real test: "
    "business/workplace English (emails, notices, articles, schedules). "
    "Questions test main idea, detail, inference, and vocabulary in context. "
    "Each question has exactly 4 options with one unambiguous correct answer "
    "and three plausible distractors. `correct_index` is the ZERO-BASED position "
    "of the correct option in the options array (0 = first option ... 3 = fourth). "
    "Explanations are concise and teach why the answer is right and the others are wrong."
)


class GenerateRequest(BaseModel):
    target_level: int = 13           # W.S.E level 3..20
    num_questions: int = 5
    topic: str | None = None


@router.post("/generate", response_model=ReadingExercise)
def generate(req: GenerateRequest):
    try:
        level = scoring.clamp_level(req.target_level)
        toeic = scoring.wse_to_toeic(level)
        n = max(3, min(8, req.num_questions))
        topic = f" Topic focus: {req.topic}." if req.topic else ""
        user = (
            f"Write one Reading passage and {n} multiple-choice questions at "
            f"W.S.E level {level} (approximately TOEIC {toeic}, CEFR "
            f"{scoring.cefr_for_toeic(toeic)}).{topic} "
            f"Calibrate vocabulary and sentence complexity to that level. "
            f"The passage should be 120-220 words. Vary the question types "
            f"(main idea, detail, inference, vocabulary)."
        )
        return claude_client.generate(SYSTEM, user, ReadingExercise, max_tokens=6000, feature="reading")
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=str(exc))
