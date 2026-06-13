"""Pydantic schemas for Claude structured outputs and API responses.

Note: structured-output JSON schema does not support min/max or length
constraints, so ranges (e.g. WSE level 3..20) are described in the prompt
and clamped on the client/scoring side rather than constrained here.
"""
from __future__ import annotations

from typing import List, Optional

from pydantic import BaseModel, Field


# ----------------------------- shared -----------------------------------
class MCQuestion(BaseModel):
    question: str
    options: List[str] = Field(description="Exactly 4 answer choices.")
    correct_index: int = Field(
        description="Zero-based index of the correct option in `options`: "
        "0 = first option, 1 = second, 2 = third, 3 = fourth."
    )
    explanation: str  # why the answer is correct (shown after)


class CriterionScore(BaseModel):
    name: str                   # e.g. "Grammar", "Fluency"
    score: int                  # 0..100
    comment: str


# ----------------------------- reading ----------------------------------
class ReadingExercise(BaseModel):
    title: str
    passage: str
    questions: List[MCQuestion]


# ----------------------------- listening --------------------------------
class ScriptLine(BaseModel):
    speaker: str                # "Narrator", "Woman", "Man", etc.
    text: str


class ListeningExercise(BaseModel):
    title: str
    context: str                # one line of context shown before playback
    script: List[ScriptLine]    # spoken aloud via browser TTS
    questions: List[MCQuestion]


# ----------------------------- speaking ---------------------------------
class SpeakingPrompt(BaseModel):
    task_type: str              # read_aloud | describe | opinion | respond
    instruction: str            # what the test-taker must do
    material: str               # text to read aloud / question / scenario


class SpeakingSet(BaseModel):
    prompts: List[SpeakingPrompt]


class SpeakingFeedback(BaseModel):
    estimated_wse_level: int    # 3..20
    criteria: List[CriterionScore]
    strengths: List[str]
    improvements: List[str]
    model_answer: str           # a strong sample response to the same prompt
    overall_comment: str


# ----------------------------- writing ----------------------------------
class WritingPrompt(BaseModel):
    task_type: str              # email | essay | opinion | describe
    instruction: str
    context: str


class WritingErrorItem(BaseModel):
    original: str
    correction: str
    explanation: str


class WritingFeedback(BaseModel):
    estimated_wse_level: int    # 3..20
    criteria: List[CriterionScore]
    errors: List[WritingErrorItem]
    strengths: List[str]
    improvements: List[str]
    improved_version: str
    overall_comment: str


# ----------------------------- lessons (Mongolian-explained) -------------
class VocabWord(BaseModel):
    word: str
    pronunciation: str          # simple Mongolian-script approximation, e.g. "скэжүл"
    part_of_speech: str         # in Mongolian, e.g. "нэр үг", "үйл үг"
    meaning_mn: str             # Mongolian meaning
    example_en: str
    example_mn: str             # Mongolian translation of the example
    tip_mn: str                 # short usage tip in Mongolian


class VocabLesson(BaseModel):
    topic: str
    intro_mn: str               # short friendly intro in Mongolian
    words: List[VocabWord]


class SentenceExample(BaseModel):
    en: str
    mn: str


class SentencePattern(BaseModel):
    pattern: str                # e.g. "I would like to + (verb)"
    usage_mn: str               # when/how to use it, in Mongolian
    examples: List[SentenceExample]


class SentenceLesson(BaseModel):
    topic: str
    intro_mn: str
    patterns: List[SentencePattern]


class Phrase(BaseModel):
    en: str
    mn: str


class WritingLesson(BaseModel):
    task_type: str
    intro_mn: str
    structure_mn: List[str]     # ordered steps, in Mongolian
    useful_phrases: List[Phrase]
    model_answer_en: str
    model_answer_mn: str        # Mongolian translation of the model answer
    tips_mn: List[str]


class TutorAnswer(BaseModel):
    answer_mn: str              # explanation in Mongolian
    examples: List[SentenceExample]
