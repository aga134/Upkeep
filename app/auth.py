"""Простая однопользовательская авторизация: пароль -> подписанная сессионная кука."""
from __future__ import annotations

import secrets

from fastapi import HTTPException, Request, Response, status
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer

from .config import settings

COOKIE_NAME = "upkeep_session"
_serializer = URLSafeTimedSerializer(settings.secret_key, salt="upkeep-session")


def verify_password(candidate: str) -> bool:
    if not settings.password:
        return False
    # Сравниваем БАЙТЫ, а не строки: secrets.compare_digest на str падает с TypeError,
    # если есть не-ASCII символ (кириллица и т.п.) — иначе не-ASCII пароль ломал бы вход в 500.
    return secrets.compare_digest(candidate.encode("utf-8"), settings.password.encode("utf-8"))


def issue_session(response: Response) -> None:
    token = _serializer.dumps({"u": "owner"})
    response.set_cookie(
        COOKIE_NAME,
        token,
        max_age=settings.session_days * 86400,
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
        path="/",
    )


def clear_session(response: Response) -> None:
    response.delete_cookie(COOKIE_NAME, path="/")


def is_authenticated(request: Request) -> bool:
    if not settings.auth_enabled:
        return True  # локальный режим без пароля
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        return False
    try:
        _serializer.loads(token, max_age=settings.session_days * 86400)
        return True
    except (BadSignature, SignatureExpired):
        return False


def require_auth(request: Request) -> None:
    """FastAPI-зависимость: 401, если нет валидной сессии."""
    if not is_authenticated(request):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="not authenticated")
