from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Exercise, ExerciseSkill, ExerciseSource, Skill, Topic
from ..schemas import (
    ExamSourceSummary,
    ExerciseDetail,
    ExerciseListItem,
    ExerciseNeighbors,
    ExerciseSkillInfo,
    ExerciseUpdate,
    HealthResponse,
)


router = APIRouter(prefix="/api", tags=["exercises"])


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(status="ok")


@router.get("/exercises", response_model=List[ExerciseListItem])
def list_exercises(
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    source_id: int | None = Query(None, description="Filter by exam source_id"),
    db: Session = Depends(get_db),
) -> List[ExerciseListItem]:
    stmt = select(Exercise)
    if source_id is not None:
        stmt = stmt.where(Exercise.source_id == source_id)
    stmt = stmt.order_by(Exercise.id).limit(limit).offset(offset)
    results = db.execute(stmt).scalars().all()
    return [ExerciseListItem.from_orm(ex) for ex in results]


@router.get("/exercises/source-ids/list", response_model=List[int])
def list_source_ids(db: Session = Depends(get_db)) -> List[int]:
    """Return distinct source_id values for filter dropdown."""
    from sqlalchemy import distinct

    stmt = select(distinct(Exercise.source_id)).where(
        Exercise.source_id.isnot(None)
    ).order_by(Exercise.source_id)
    rows = db.execute(stmt).scalars().all()
    return list(rows)


@router.get("/exam-sources", response_model=List[ExamSourceSummary])
def list_exam_sources(db: Session = Depends(get_db)) -> List[ExamSourceSummary]:
    """Return distinct exam sources with year/session label for filters."""
    from sqlalchemy import distinct

    stmt = (
        select(
            distinct(ExerciseSource.id),
            ExerciseSource.year,
            ExerciseSource.session,
        )
        .join(
            Exercise,
            Exercise.source_id == ExerciseSource.id,
        )
        .where(Exercise.source_id.isnot(None))
        .order_by(ExerciseSource.year.desc(), ExerciseSource.session)
    )
    rows = db.execute(stmt).all()
    results: list[ExamSourceSummary] = []
    for exam_id, year, session in rows:
        if exam_id is None:
            continue
        year_session = f"{year} {session}"
        results.append(
            ExamSourceSummary(
                source_id=exam_id,
                year=year,
                session=session,
                year_session=year_session,
            )
        )
    return results


@router.get("/exercises/{exercise_id}/neighbors", response_model=ExerciseNeighbors)
def get_exercise_neighbors(
    exercise_id: int,
    db: Session = Depends(get_db),
) -> ExerciseNeighbors:
    """Return prev_id and next_id for navigation (by exercise id order)."""
    prev_id = (
        db.execute(
            select(Exercise.id).where(Exercise.id < exercise_id).order_by(Exercise.id.desc()).limit(1)
        ).scalar_one_or_none()
    )
    next_id = (
        db.execute(
            select(Exercise.id).where(Exercise.id > exercise_id).order_by(Exercise.id).limit(1)
        ).scalar_one_or_none()
    )
    return ExerciseNeighbors(prev_id=prev_id, next_id=next_id)


@router.get("/exercises/{exercise_id}", response_model=ExerciseDetail)
def get_exercise(
    exercise_id: int,
    db: Session = Depends(get_db),
) -> ExerciseDetail:
    exercise = db.get(Exercise, exercise_id)
    if exercise is None:
        raise HTTPException(status_code=404, detail="Exercise not found")
    return ExerciseDetail.from_orm(exercise)


@router.get("/exercises/{exercise_id}/skills", response_model=list[ExerciseSkillInfo])
def get_exercise_skills(
    exercise_id: int,
    db: Session = Depends(get_db),
) -> list[ExerciseSkillInfo]:
    # Ensure exercise exists; if not, return 404 for consistency with get_exercise.
    exercise = db.get(Exercise, exercise_id)
    if exercise is None:
        raise HTTPException(status_code=404, detail="Exercise not found")

    stmt = (
        select(
            Topic.cke_code,
            Topic.name,
            Skill.cke_code,
            Skill.name,
            Topic.grade_from,
            Topic.grade_to,
        )
        .select_from(ExerciseSkill)
        .join(Skill, ExerciseSkill.skill_id == Skill.id)
        .join(Topic, Skill.topic_id == Topic.id)
        .where(ExerciseSkill.exercise_id == exercise_id)
        .order_by(Topic.cke_code, Skill.cke_code)
    )
    rows = db.execute(stmt).all()

    skills: list[ExerciseSkillInfo] = []
    for topic_code, topic_name, skill_code, skill_name, grade_from, grade_to in rows:
        if grade_from is not None and grade_to is not None:
            graded = f"{grade_from} - {grade_to}"
        elif grade_from is not None:
            graded = str(grade_from)
        elif grade_to is not None:
            graded = str(grade_to)
        else:
            graded = ""
        skills.append(
            ExerciseSkillInfo(
                topic_code=topic_code,
                topic=topic_name,
                skill_code=skill_code,
                skill=skill_name,
                graded=graded,
            )
        )
    return skills


@router.patch("/exercises/{exercise_id}", response_model=ExerciseDetail)
def update_exercise(
    exercise_id: int,
    body: ExerciseUpdate,
    db: Session = Depends(get_db),
) -> ExerciseDetail:
    exercise = db.get(Exercise, exercise_id)
    if exercise is None:
        raise HTTPException(status_code=404, detail="Exercise not found")
    payload = body.dict(exclude_unset=True)
    if "content_json" in payload:
        exercise.content_json = payload["content_json"]
    if "correct_answer" in payload:
        exercise.correct_answer = payload["correct_answer"]
    db.commit()
    db.refresh(exercise)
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

