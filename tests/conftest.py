"""Тестовая обвязка. ВАЖНО: переменные окружения ставим ДО импорта app."""
import os
import pathlib
import tempfile

os.environ.setdefault("UPKEEP_PASSWORD", "secret")
os.environ.setdefault("UPKEEP_SECRET_KEY", "test-secret-key-fixed")
_db = pathlib.Path(tempfile.gettempdir()) / "upkeep_test.db"
os.environ["UPKEEP_DB_URL"] = f"sqlite:///{_db.as_posix()}"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app import models  # noqa: E402
from app.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(autouse=True)
def _clean_db():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    db.query(models.Payment).delete()
    db.query(models.Item).delete()
    db.commit()
    db.close()
    yield


@pytest.fixture
def client():
    """Авторизованный клиент."""
    c = TestClient(app)
    r = c.post("/api/login", json={"password": "secret"})
    assert r.status_code == 200, r.text
    return c


@pytest.fixture
def anon():
    """Клиент без авторизации."""
    return TestClient(app)
