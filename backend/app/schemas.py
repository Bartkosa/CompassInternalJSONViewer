from __future__ import annotations

from decimal import Decimal
from typing import Any

from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str


class ExerciseListItem(BaseModel):
    id: int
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

