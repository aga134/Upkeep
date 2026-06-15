"""Маршруты авторизации."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException, Request, Response, status

from .. import auth
from ..config import settings
from ..schemas import LoginIn

router = APIRouter(prefix="/api", tags=["auth"])


@router.post("/login")
def login(data: LoginIn, response: Response):
    if not settings.auth_enabled:
        return {"ok": True, "auth_required": False}
    if not auth.verify_password(data.password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="wrong password")
    auth.issue_session(response)
    return {"ok": True, "auth_required": True}


@router.post("/logout")
def logout(response: Response):
    auth.clear_session(response)
    return {"ok": True}


@router.get("/me")
def me(request: Request):
    return {
        "authenticated": auth.is_authenticated(request),
        "auth_required": settings.auth_enabled,
    }
