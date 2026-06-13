from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from .. import claude_client, scoring
from ..schemas import SentenceLesson, TutorAnswer, VocabLesson, WritingLesson

router = APIRouter(prefix="/api/lessons", tags=["lessons"])

# All lesson content explains in Mongolian — the learner is a Mongolian beginner.
BASE = (
    "You are a warm, patient English teacher for a MONGOLIAN beginner who is "
    "preparing for a TOEIC / Wall Street English exam and currently struggles with "
    "English. Write ALL explanations, meanings, tips and translations in natural, "
    "simple Mongolian (Cyrillic). Keep English words and example sentences in "
    "English. Be encouraging and concrete. Calibrate difficulty to the given level."
)

VOCAB_SYSTEM = BASE + (
    " For pronunciation, give a simple Mongolian-script approximation (e.g. "
    "'schedule' -> 'скэжүл', 'colleague' -> 'колииг'). part_of_speech in Mongolian "
    "('нэр үг', 'үйл үг', 'тэмдэг нэр', etc.). Choose practical, exam-relevant words."
)

SENTENCE_SYSTEM = BASE + (
    " Teach reusable sentence patterns/frames the learner can adapt. Show the "
    "pattern, explain in Mongolian when and how to use it, and give clear examples "
    "with Mongolian translations."
)

WRITING_SYSTEM = BASE + (
    " Teach HOW to write the given task type step by step (structure_mn = ordered "
    "steps in Mongolian). Give useful ready-to-use phrases (English + Mongolian), a "
    "complete model answer in English with a Mongolian translation, and short tips."
)

TUTOR_SYSTEM = BASE + (
    " The learner will ask a question (often in Mongolian) about English — grammar, "
    "a word, pronunciation, usage, or the exam. Answer clearly in Mongolian and give "
    "concrete English examples with Mongolian translations. If the question is "
    "unrelated to learning English, gently steer back."
)


class VocabRequest(BaseModel):
    target_level: int = 6
    topic: str | None = None
    count: int = 10


class SentenceRequest(BaseModel):
    target_level: int = 6
    topic: str | None = None
    count: int = 5


class WritingLessonRequest(BaseModel):
    target_level: int = 6
    task_type: str = "email"


class AskRequest(BaseModel):
    question: str
    target_level: int = 6


@router.post("/vocab", response_model=VocabLesson)
def vocab(req: VocabRequest):
    try:
        level = scoring.clamp_level(req.target_level)
        toeic = scoring.wse_to_toeic(level)
        n = max(5, min(15, req.count))
        topic = f" Topic: {req.topic}." if req.topic else " Choose a useful everyday/business topic."
        user = (
            f"Create a vocabulary lesson of {n} words at W.S.E level {level} "
            f"(~TOEIC {toeic}, CEFR {scoring.cefr_for_toeic(toeic)}).{topic}"
        )
        return claude_client.generate(VOCAB_SYSTEM, user, VocabLesson, max_tokens=5000, feature="lessons")
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/sentences", response_model=SentenceLesson)
def sentences(req: SentenceRequest):
    try:
        level = scoring.clamp_level(req.target_level)
        toeic = scoring.wse_to_toeic(level)
        n = max(3, min(8, req.count))
        topic = f" Topic/situation: {req.topic}." if req.topic else " Use everyday and workplace situations."
        user = (
            f"Create a lesson of {n} useful English sentence patterns at W.S.E level "
            f"{level} (~TOEIC {toeic}).{topic}"
        )
        return claude_client.generate(SENTENCE_SYSTEM, user, SentenceLesson, max_tokens=4000, feature="lessons")
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/writing", response_model=WritingLesson)
def writing(req: WritingLessonRequest):
    try:
        level = scoring.clamp_level(req.target_level)
        toeic = scoring.wse_to_toeic(level)
        user = (
            f"Teach how to write a '{req.task_type}' for the exam at W.S.E level "
            f"{level} (~TOEIC {toeic}). Include a full model answer."
        )
        return claude_client.generate(WRITING_SYSTEM, user, WritingLesson, max_tokens=4000, feature="lessons")
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/ask", response_model=TutorAnswer)
def ask(req: AskRequest):
    try:
        if not req.question.strip():
            raise ValueError("Асуултаа бичнэ үү.")
        level = scoring.clamp_level(req.target_level)
        user = (
            f"Learner level: W.S.E {level} (~TOEIC {scoring.wse_to_toeic(level)}).\n"
            f"Question: {req.question}"
        )
        return claude_client.generate(TUTOR_SYSTEM, user, TutorAnswer, max_tokens=2500, feature="lessons")
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=str(exc))
