from __future__ import annotations

from decimal import Decimal
from typing import Any

from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str


class ExerciseListItem(BaseModel):
    id: int
    source_id: int | None
    cke_task_number: int | None
    task_type: str | None
    answer_type: str | None
    max_points: Decimal | None

    class Config:
        orm_mode = True


class ExerciseDetail(ExerciseListItem):
    source_id: int | None
    content_json: dict[str, Any]
    correct_answer: str | None


class ExerciseNeighbors(BaseModel):
    prev_id: int | None
    next_id: int | None


class ExerciseUpdate(BaseModel):
    content_json: dict[str, Any] | None = None
    correct_answer: str | None = None


class ExerciseSkillInfo(BaseModel):
    topic_code: str
    topic: str
    skill_code: str
    skill: str
    graded: str


class ExamSourceSummary(BaseModel):
    source_id: int
    year: int
    session: str
    year_session: str
