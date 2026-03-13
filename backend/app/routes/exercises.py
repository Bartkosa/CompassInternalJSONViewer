from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Exercise
from ..schemas import ExerciseDetail, ExerciseListItem, HealthResponse


router = APIRouter(prefix="/api", tags=["exercises"])


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(status="ok")


@router.get("/exercises", response_model=List[ExerciseListItem])
def list_exercises(
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
) -> List[ExerciseListItem]:
    stmt = (
        select(Exercise)
        .order_by(Exercise.id)
        .limit(limit)
        .offset(offset)
    )
    results = db.execute(stmt).scalars().all()
    return [ExerciseListItem.from_orm(ex) for ex in results]


@router.get("/exercises/{exercise_id}", response_model=ExerciseDetail)
def get_exercise(
    exercise_id: int,
    db: Session = Depends(get_db),
) -> ExerciseDetail:
    exercise = db.get(Exercise, exercise_id)
    if exercise is None:
        raise HTTPException(status_code=404, detail="Exercise not found")
    return ExerciseDetail.from_orm(exercise)


@router.get("/exercises/by-task/{cke_task_number}", response_model=ExerciseDetail)
def get_exercise_by_task_number(
    cke_task_number: int,
    db: Session = Depends(get_db),
) -> ExerciseDetail:
    stmt = (
        select(Exercise)
        .where(Exercise.cke_task_number == cke_task_number)
        .order_by(Exercise.id)
        .limit(1)
    )
    exercise = db.execute(stmt).scalars().first()
    if exercise is None:
        raise HTTPException(status_code=404, detail="Exercise not found")
    return ExerciseDetail.from_orm(exercise)

