from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from .. import claude_client, scoring
from ..schemas import SpeakingFeedback, SpeakingSet

router = APIRouter(prefix="/api/speaking", tags=["speaking"])

GEN_SYSTEM = (
    "You are an expert speaking-test designer for the TOEIC / Wall Street "
    "English AI speaking exam. You create speaking tasks of these types: "
    "'read_aloud' (a short passage to read), 'describe' (describe a situation "
    "or picture in words), 'opinion' (give and justify an opinion), 'respond' "
    "(reply to a short scenario/question). Instructions are clear and the "
    "material is self-contained — no actual image is shown, so 'describe' "
    "tasks must describe a scene in text for the speaker to talk about."
)

GRADE_SYSTEM = (
    "You are an expert English speaking examiner using the TOEIC / Wall Street "
    "English framework (W.S.E levels 3-20). You are given a speaking task and a "
    "TRANSCRIPT of the test-taker's spoken answer (produced by speech-to-text, "
    "so punctuation/pronunciation are approximate). "
    "Assess: Task completion, Fluency & coherence, Grammar, Vocabulary range. "
    "Because the input is a transcript, judge pronunciation only indirectly and "
    "say so honestly. Give each criterion a 0-100 score and a short comment. "
    "Estimate an overall W.S.E level from 3 to 20. Provide concrete strengths, "
    "improvements, and a strong model answer to the same task. Be encouraging "
    "but accurate."
)


class GenerateRequest(BaseModel):
    target_level: int = 13
    count: int = 3


class GradeRequest(BaseModel):
    task_type: str
    instruction: str
    material: str
    transcript: str
    target_level: int = 13


@router.post("/generate", response_model=SpeakingSet)
def generate(req: GenerateRequest):
    try:
        level = scoring.clamp_level(req.target_level)
        toeic = scoring.wse_to_toeic(level)
        n = max(1, min(4, req.count))
        user = (
            f"Create {n} varied speaking tasks at W.S.E level {level} "
            f"(approximately TOEIC {toeic}). Use different task_type values "
            f"across the set."
        )
        return claude_client.generate(GEN_SYSTEM, user, SpeakingSet, max_tokens=3000, feature="speaking")
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/grade", response_model=SpeakingFeedback)
def grade(req: GradeRequest):
    try:
        if not req.transcript.strip():
            raise ValueError("Empty transcript — nothing to grade.")
        level = scoring.clamp_level(req.target_level)
        user = (
            f"TASK TYPE: {req.task_type}\n"
            f"INSTRUCTION: {req.instruction}\n"
            f"MATERIAL: {req.material}\n"
            f"TARGET LEVEL: W.S.E {level} (~TOEIC {scoring.wse_to_toeic(level)})\n\n"
            f"TEST-TAKER TRANSCRIPT:\n\"\"\"\n{req.transcript}\n\"\"\"\n\n"
            f"Grade this answer."
        )
        return claude_client.generate(GRADE_SYSTEM, user, SpeakingFeedback, max_tokens=6000, feature="speaking")
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=str(exc))
