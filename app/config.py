"""Конфигурация из переменных окружения (.env подхватывается автоматически)."""
from __future__ import annotations

import os
import secrets

from dotenv import load_dotenv

load_dotenv()


def _flag(name: str, default: bool = False) -> bool:
    return os.environ.get(name, str(default)).strip().lower() in {"1", "true", "yes", "on"}


class Settings:
    def __init__(self) -> None:
        self.password: str = os.environ.get("UPKEEP_PASSWORD", "").strip()
        self.secret_key: str = os.environ.get("UPKEEP_SECRET_KEY", "").strip()
        self.db_url: str = os.environ.get("UPKEEP_DB_URL", "sqlite:///./upkeep.db").strip()
        self.session_days: int = int(os.environ.get("UPKEEP_SESSION_DAYS", "30"))
        self.cookie_secure: bool = _flag("UPKEEP_COOKIE_SECURE", False)
        self.cors_origins: list[str] = [o.strip() for o in os.environ.get("UPKEEP_CORS", "").split(",") if o.strip()]

        self.ephemeral_secret = False
        if not self.secret_key:
            self.secret_key = secrets.token_hex(32)
            self.ephemeral_secret = True

    @property
    def auth_enabled(self) -> bool:
        """Авторизация включена, только если задан пароль."""
        return bool(self.password)


settings = Settings()
