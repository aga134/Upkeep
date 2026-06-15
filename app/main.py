"""Точка входа FastAPI: API + отдача статического фронта."""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from .config import settings
from .database import Base, engine
from .routers import auth_routes, items, meta

log = logging.getLogger("upkeep")
logging.basicConfig(level=logging.INFO)

STATIC_DIR = Path(__file__).resolve().parent.parent / "static"


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    if not settings.auth_enabled:
        log.warning(
            "UPKEEP_PASSWORD не задан — приложение работает БЕЗ авторизации (локальный режим). "
            "Для деплоя на сервер обязательно задайте UPKEEP_PASSWORD."
        )
    if settings.ephemeral_secret:
        log.warning(
            "UPKEEP_SECRET_KEY не задан — сгенерирован временный (сессии не переживут перезапуск)."
        )
    yield


# В продакшене (когда задан пароль) прячем Swagger/OpenAPI — не светим схему API наружу.
_docs_off = {"docs_url": None, "redoc_url": None, "openapi_url": None} if settings.auth_enabled else {}
app = FastAPI(title="Upkeep", version="1.0.0", lifespan=lifespan, **_docs_off)


@app.exception_handler(RequestValidationError)
async def _validation_error_handler(request, exc):
    # Не эхоим сырой input: иначе NaN/Infinity в теле уронили бы сериализацию 422 в 500.
    detail = [
        {"loc": list(e.get("loc", [])), "msg": e.get("msg", ""), "type": e.get("type", "")}
        for e in exc.errors()
    ]
    return JSONResponse(status_code=422, content={"detail": detail})


MAX_BODY_BYTES = 5 * 1024 * 1024  # 5 МБ — крышка против гигантских тел (DoS); прокси ставит свой лимит тоже


@app.middleware("http")
async def _limit_body_size(request, call_next):
    cl = request.headers.get("content-length")
    if cl is not None:
        try:
            too_big = int(cl) > MAX_BODY_BYTES
        except ValueError:
            return JSONResponse(status_code=400, content={"detail": "invalid Content-Length"})
        if too_big:
            return JSONResponse(status_code=413, content={"detail": "request body too large"})
    return await call_next(request)


if settings.cors_origins:
    from fastapi.middleware.cors import CORSMiddleware

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

app.include_router(auth_routes.router)
app.include_router(items.router)
app.include_router(meta.router)


@app.get("/api/health")
def health():
    """Публичный health-check для мониторинга/reverse-proxy."""
    return {"status": "ok"}


# Статический фронт монтируется последним, чтобы /api/* имели приоритет.
app.mount("/", StaticFiles(directory=str(STATIC_DIR), html=True), name="static")
