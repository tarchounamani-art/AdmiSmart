import os
import json
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from openai import OpenAI

load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), ".env"))

app = FastAPI(title="Main Test AI Generator", version="1.0.0")


class QuestionTypeCount(BaseModel):
    QCM: int = Field(default=0)
    QROC: int = Field(default=0)
    WRITING: int = Field(default=0)


class CriterionPayload(BaseModel):
    id: Optional[int] = None
    name: Optional[str] = None
    weight: Optional[int] = None
    order: Optional[int] = None


class DimensionPayload(BaseModel):
    id: Optional[int] = None
    name: Optional[str] = None
    weight: Optional[int] = None
    description: Optional[str] = None
    criteria: List[CriterionPayload] = Field(default_factory=list)


class ProgramPayload(BaseModel):
    id: Optional[int] = None
    name: Optional[str] = None
    description: Optional[str] = None
    dimensions: List[DimensionPayload] = Field(default_factory=list)


class GenerateQuestionsRequest(BaseModel):
    language: str
    educationalLevel: Optional[str] = None
    interest: Optional[str] = None
    duration: Optional[int] = None
    questionsPerType: QuestionTypeCount
    program: ProgramPayload


class GeneratedOption(BaseModel):
    text: str
    isCorrect: bool


class GeneratedQuestion(BaseModel):
    type: str
    dimension: Optional[str] = None
    criterion: Optional[str] = None
    question: str
    options: List[str] = Field(default_factory=list)
    correctAnswer: Optional[str] = None
    correctOptions: Optional[List[str]] = None
    explanation: Optional[str] = None


class GenerateQuestionsResponse(BaseModel):
    questions: List[GeneratedQuestion]


class QuestionGenerationError(Exception):
    pass


def build_prompt(payload: GenerateQuestionsRequest) -> str:
    program_summary = json.dumps(payload.program.model_dump(exclude_none=True), ensure_ascii=False, indent=2)
    questions_summary = json.dumps(payload.questionsPerType.model_dump(), ensure_ascii=False, indent=2)

    return """
You are generating questions for the MAIN TEST, not a CECRL language diagnostic test.

This is a program-based assessment. Every question must be tied to the program structure and its dimensions/criteria relationships.

Context:
- Language: {language}
- Educational level: {educational_level}
- Duration: {duration} minutes
- Interest: {interest}
- Program snapshot:
{program_summary}
- Required question counts by type:
{questions_summary}

Important design rules:
1. This is a MAIN TEST, so questions must reflect the program's academic objectives, dimensions, and criteria, not generic CECRL grammar practice.
2. Use the program dimensions and criteria as the main source of content coverage.
3. Each generated question must be mapped to a relevant dimension and, when possible, a criterion.
4. The distribution of questions must follow the required counts exactly.
5. The candidate's language and educational level must influence wording, terminology, and difficulty, but the test remains centered on the program content.
6. Do not generate unrelated CECRL questions like isolated grammar-only drills unless they are explicitly part of the program dimension/criterion.
7. Questions should reflect real academic or professional content related to the program and interest area.
8. Keep difficulty aligned with the educational level, but maintain a meaningful assessment value.
9. Question types available are exactly: QCM, QROC, and WRITING.
10. Output valid JSON only. No markdown fences, no explanation outside JSON.

Question generation logic:
- If the program has dimensions like COMMUNICATION, MOTIVATION, etc., distribute questions proportionally across those dimensions according to their structure and criteria.
- If a dimension has criteria, generate questions from those criteria.
- If a dimension is empty, do not force questions into it artificially; instead, use the remaining program information and the candidate profile to generate balanced questions.
- Ensure the final set covers the program dimensions/criteria reasonably, not just one dimension.
- QCM questions must have 4 options and one correct answer.
- QROC questions must be short constructed-response questions with a clear expected answer.
- WRITING questions must be open-ended written tasks intended for longer responses.

Return JSON in this exact format:
{{
  "questions": [
    {{
      "type": "QCM",
      "dimension": "COMMUNICATION",
      "criterion": "PRONONTIATION",
      "question": "...",
      "options": ["...", "...", "...", "..."],
      "correctAnswer": "...",
      "explanation": "..."
    }},
    {{
      "type": "QROC",
      "dimension": "COMMUNICATION",
      "criterion": "PRONONTIATION",
      "question": "...",
      "options": [],
      "correctAnswer": "...",
      "explanation": "..."
    }},
    {{
      "type": "WRITING",
      "dimension": "MOTIVATION",
      "criterion": "TEAMWORK",
      "question": "...",
      "options": [],
      "correctAnswer": "Open ended written answer",
      "explanation": "..."
    }}
  ]
}}
""".format(
        language=payload.language,
        educational_level=payload.educationalLevel or "not specified",
        duration=payload.duration or "not specified",
        interest=payload.interest or "not specified",
        program_summary=program_summary,
        questions_summary=questions_summary,
    )


def validate_generated_questions(raw_questions: List[Dict[str, Any]], expected_counts: Dict[str, int]) -> List[Dict[str, Any]]:
    counts = {"QCM": 0, "QROC": 0, "WRITING": 0}
    validated: List[Dict[str, Any]] = []

    for item in raw_questions:
        q_type = str(item.get("type", "")).upper()
        if q_type not in counts:
            continue

        if not item.get("question"):
            raise QuestionGenerationError("Question text is missing")

        out = {
            "type": q_type,
            "dimension": item.get("dimension"),
            "criterion": item.get("criterion"),
            "question": str(item.get("question", "")).strip(),
            "options": item.get("options") or [],
            "correctAnswer": item.get("correctAnswer") or item.get("correctOptions"),
            "explanation": item.get("explanation") or "",
        }

        if q_type == "QCM":
            if not isinstance(out["options"], list) or len(out["options"]) != 4:
                raise QuestionGenerationError("QCM questions must have exactly 4 options")
            if not out["correctAnswer"]:
                raise QuestionGenerationError("QCM question is missing a correct answer")

        if q_type in {"QROC", "WRITING"}:
            out["options"] = []

        counts[q_type] += 1
        validated.append(out)

    for q_type, expected in expected_counts.items():
        if counts.get(q_type, 0) != expected:
            raise QuestionGenerationError(
                f"Expected {expected} {q_type} questions but got {counts.get(q_type, 0)}"
            )

    return validated


def generate_questions_with_openai(prompt: str) -> List[Dict[str, Any]]:
    api_key = os.getenv("OPENAI_API_KEY")
    model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

    if not api_key:
        raise QuestionGenerationError("OPENAI_API_KEY is not configured")

    client = OpenAI(api_key=api_key)
    response = client.chat.completions.create(
        model=model,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": "You generate high-quality educational questions in valid JSON."},
            {"role": "user", "content": prompt},
        ],
        temperature=0.4,
    )

    content = response.choices[0].message.content
    if not content:
        raise QuestionGenerationError("Empty response from OpenAI")

    parsed = json.loads(content)
    questions = parsed.get("questions")
    if not isinstance(questions, list):
        raise QuestionGenerationError("OpenAI response did not contain a valid 'questions' array")

    return questions


@app.post("/generate-questions", response_model=GenerateQuestionsResponse)
def generate_questions(request: GenerateQuestionsRequest):
    try:
        prompt = build_prompt(request)
        raw_questions = generate_questions_with_openai(prompt)
        expected_counts = {
            "QCM": request.questionsPerType.QCM,
            "QROC": request.questionsPerType.QROC,
            "WRITING": request.questionsPerType.WRITING,
        }
        validated = validate_generated_questions(raw_questions, expected_counts)
        return {"questions": validated}
    except QuestionGenerationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:  # pragma: no cover
        raise HTTPException(status_code=500, detail=f"Question generation failed: {str(exc)}") from exc


@app.get("/health")
def healthcheck():
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PYTHON_SERVICE_PORT", "8001"))
    uvicorn.run("app:app", host="0.0.0.0", port=port, reload=True)
