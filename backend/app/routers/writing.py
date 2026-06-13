from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from .. import claude_client, scoring
from ..schemas import WritingFeedback, WritingPrompt

router = APIRouter(prefix="/api/writing", tags=["writing"])

GEN_SYSTEM = (
    "You are an expert writing-test designer for the TOEIC / Wall Street "
    "English exam. You create one writing task of type 'email', 'essay', "
    "'opinion', or 'describe'. The instruction states exactly what to write "
    "and any constraints (e.g. word count, who the email is to). 'context' "
    "gives the background/scenario."
)

GRADE_SYSTEM = (
    "You are an expert English writing examiner using the TOEIC / Wall Street "
    "English framework (W.S.E levels 3-20). You are given a writing task and the "
    "test-taker's response. "
    "Assess: Task completion, Organization & coherence, Grammar, Vocabulary, "
    "Mechanics (spelling/punctuation). Give each a 0-100 score and a short "
    "comment. List specific errors with corrections and brief explanations. "
    "Estimate an overall W.S.E level from 3 to 20. Provide an improved version "
    "of the text that keeps the writer's ideas but fixes the issues. Be "
    "encouraging but accurate."
)


class GenerateRequest(BaseModel):
    target_level: int = 13
    task_type: str | None = None


class GradeRequest(BaseModel):
    task_type: str
    instruction: str
    context: str
    essay: str
    target_level: int = 13


@router.post("/generate", response_model=WritingPrompt)
def generate(req: GenerateRequest):
    try:
        level = scoring.clamp_level(req.target_level)
        toeic = scoring.wse_to_toeic(level)
        kind = f" Use task_type '{req.task_type}'." if req.task_type else ""
        user = (
            f"Create one writing task at W.S.E level {level} "
            f"(approximately TOEIC {toeic}).{kind} Make it realistic and "
            f"workplace/everyday oriented."
        )
        return claude_client.generate(GEN_SYSTEM, user, WritingPrompt, max_tokens=1500, feature="writing")
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/grade", response_model=WritingFeedback)
def grade(req: GradeRequest):
    try:
        if not req.essay.strip():
            raise ValueError("Empty text — nothing to grade.")
        level = scoring.clamp_level(req.target_level)
        user = (
            f"TASK TYPE: {req.task_type}\n"
            f"INSTRUCTION: {req.instruction}\n"
            f"CONTEXT: {req.context}\n"
            f"TARGET LEVEL: W.S.E {level} (~TOEIC {scoring.wse_to_toeic(level)})\n\n"
            f"TEST-TAKER RESPONSE:\n\"\"\"\n{req.essay}\n\"\"\"\n\n"
            f"Grade this response."
        )
        # Large output: full rewrite + error list + criteria. Give ample headroom
        # so long essays don't truncate (which would fail schema validation).
        return claude_client.generate(GRADE_SYSTEM, user, WritingFeedback, max_tokens=12000, feature="writing")
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=str(exc))
