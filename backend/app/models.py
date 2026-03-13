from __future__ import annotations

from decimal import Decimal

from sqlalchemy import BigInteger, Column, Integer, Numeric, Text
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

