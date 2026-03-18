from __future__ import annotations

from decimal import Decimal

from sqlalchemy import BigInteger, Column, ForeignKey, Integer, Numeric, Text
from sqlalchemy.dialects.postgresql import JSONB

from .db import Base


class Exercise(Base):
    __tablename__ = "exercises"
    __table_args__ = {"schema": "public"}

    id = Column(BigInteger, primary_key=True, index=True)
    source_id = Column(BigInteger, nullable=True, index=True)
    cke_task_number = Column(Integer, nullable=True, index=True)
    task_type = Column(Text, nullable=True)
    answer_type = Column(Text, nullable=True)
    max_points = Column(Numeric, nullable=True)
    content_json = Column(JSONB, nullable=False)
    correct_answer = Column(Text, nullable=True)

    # Helpful type hints for IDEs
    id: int
    source_id: int | None
    cke_task_number: int | None
    task_type: str | None
    answer_type: str | None
    max_points: Decimal | None
    content_json: dict
    correct_answer: str | None


class Topic(Base):
    __tablename__ = "topics"
    __table_args__ = {"schema": "public"}

    id = Column(BigInteger, primary_key=True, index=True)
    cke_code = Column(Text, nullable=False)
    name = Column(Text, nullable=False)
    grade_from = Column(Text, nullable=True)
    grade_to = Column(Text, nullable=True)

    # Type hints
    id: int
    cke_code: str
    name: str
    grade_from: str | None
    grade_to: str | None


class Skill(Base):
    __tablename__ = "skills"
    __table_args__ = {"schema": "public"}

    id = Column(BigInteger, primary_key=True, index=True)
    topic_id = Column(BigInteger, ForeignKey("public.topics.id"), nullable=False, index=True)
    cke_code = Column(Text, nullable=False)
    name = Column(Text, nullable=False)

    # Type hints
    id: int
    topic_id: int
    cke_code: str
    name: str


class ExerciseSkill(Base):
    __tablename__ = "exercise_skills"
    __table_args__ = {"schema": "public"}

    exercise_id = Column(BigInteger, ForeignKey("public.exercises.id"), primary_key=True)
    skill_id = Column(BigInteger, ForeignKey("public.skills.id"), primary_key=True)

    # Type hints
    exercise_id: int
    skill_id: int


class ExerciseSource(Base):
    __tablename__ = "exercise_sources"
    __table_args__ = {"schema": "public"}

    id = Column(BigInteger, primary_key=True, index=True)
    year = Column(Integer, nullable=False)
    session = Column(Text, nullable=False)

    # Type hints
    id: int
    year: int
    session: str

