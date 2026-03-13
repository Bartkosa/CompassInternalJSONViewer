from __future__ import annotations

import os
from typing import Generator

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker, Session


DATABASE_URL_ENV_VAR: str = "DATABASE_URL"

# Load environment variables from a local .env file in the backend directory
load_dotenv()

database_url = os.getenv(DATABASE_URL_ENV_VAR)
if not database_url:
    raise RuntimeError(
        f"{DATABASE_URL_ENV_VAR} environment variable is not set. "
        f"Set it to a valid PostgreSQL connection string, e.g. "
        f"postgresql+psycopg://user:password@localhost:5432/dbname"
    )

engine = create_engine(database_url, future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, class_=Session)

Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

