from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from .. import claude_client, scoring
from ..schemas import ListeningExercise

router = APIRouter(prefix="/api/listening", tags=["listening"])

SYSTEM = (
    "You are an expert TOEIC / Wall Street English Listening-section writer. "
    "You write short spoken passages that are read aloud to the test-taker: "
    "short conversations (2 speakers) or a single announcement/talk. "
    "The script must sound natural when spoken. Then write multiple-choice "
    "questions (4 options, one correct) that can ONLY be answered by having "
    "listened (do not repeat the answer verbatim in an obvious way). "
    "`correct_index` is the ZERO-BASED position of the correct option (0 = first "
    "option ... 3 = fourth). "
    "Keep speaker labels simple: 'Woman', 'Man', 'Narrator'."
)


class GenerateRequest(BaseModel):
    target_level: int = 13
    num_questions: int = 4
    mode: str = "conversation"       # conversation | talk
    topic: str | None = None


@router.post("/generate", response_model=ListeningExercise)
def generate(req: GenerateRequest):
    try:
        level = scoring.clamp_level(req.target_level)
        toeic = scoring.wse_to_toeic(level)
        n = max(2, min(6, req.num_questions))
        topic = f" Topic focus: {req.topic}." if req.topic else ""
        shape = (
            "a short two-person conversation"
            if req.mode == "conversation"
            else "a short single-speaker announcement or talk"
        )
        user = (
            f"Write {shape} and {n} multiple-choice questions at W.S.E level "
            f"{level} (approximately TOEIC {toeic}, CEFR "
            f"{scoring.cefr_for_toeic(toeic)}).{topic} "
            f"The spoken script should be 6-12 lines. 'context' is one short "
            f"sentence of setup shown before playback."
        )
        return claude_client.generate(SYSTEM, user, ListeningExercise, max_tokens=6000, feature="listening")
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=str(exc))
