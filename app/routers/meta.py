"""Сводка, экспорт и импорт данных. Под авторизацией.

Экспорт/импорт переносят И платежи, И историю оплат (payments), чтобы «Экспорт»
был полноценным бэкапом, как обещано в README.
"""
from __future__ import annotations

import math
from datetime import date
from typing import Any

from fastapi import APIRouter, Body, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import auth, crud, models, schemas
from ..database import get_db

router = APIRouter(prefix="/api", tags=["meta"], dependencies=[Depends(auth.require_auth)])


@router.get("/summary", response_model=schemas.Summary)
def get_summary(db: Session = Depends(get_db)):
    return crud.summary(db)


@router.get("/export")
def export_data(db: Session = Depends(get_db)):
    items = crud.list_items(db)
    out: list[dict] = []
    for i in items:
        data = schemas.ItemCreate(
            name=i.name,
            amount=float(i.amount),
            currency=i.currency,
            cycle=i.cycle,
            custom_days=i.custom_days,
            next_due=i.next_due,
            provider=i.provider,
            category=i.category,
            url=i.url,
            notes=i.notes,
            active=i.active,
        ).model_dump(mode="json")
        data["payments"] = [
            {
                "amount": float(p.amount),
                "currency": p.currency,
                "period_due": p.period_due.isoformat(),
                "paid_on": p.paid_on.isoformat(),
            }
            for p in sorted(i.payments, key=lambda p: (p.paid_on, p.id))
        ]
        out.append(data)
    return {"version": 2, "items": out}


@router.post("/import")
def import_data(
    payload: Any = Body(...),
    replace: bool = False,  # безопасный дефолт: НЕ стирать (фронт явно шлёт ?replace=true)
    db: Session = Depends(get_db),
):
    raw = payload.get("items") if isinstance(payload, dict) else payload
    if not isinstance(raw, list):
        raise HTTPException(400, "ожидался объект {items: [...]} или список")

    # 1) Валидируем ВСЁ до единой мутации — битый файл ничего не стирает.
    entries: list[tuple[schemas.ItemCreate, list[dict]]] = []
    for idx, entry in enumerate(raw):
        if not isinstance(entry, dict):
            raise HTTPException(400, f"запись #{idx}: ожидался объект")
        try:
            item_data = schemas.ItemCreate(**entry)  # лишний ключ 'payments' Pydantic игнорирует
        except Exception as exc:  # noqa: BLE001 — отдаём пользователю причину
            raise HTTPException(400, f"запись #{idx}: {exc}") from exc
        payments = entry.get("payments") if isinstance(entry.get("payments"), list) else []
        entries.append((item_data, payments))

    # 2) Применяем в ОДНОЙ транзакции: удаление + вставки + один commit.
    #    Любая ошибка по ходу -> rollback, и БД остаётся в исходном состоянии.
    restored_payments = 0
    try:
        if replace:
            for item in crud.list_items(db):
                db.delete(item)
            db.flush()
        for item_data, payments in entries:
            item = models.Item(**item_data.model_dump())
            db.add(item)
            db.flush()  # нужен item.id для истории
            for p in payments:
                try:
                    amount = float(p["amount"])
                    if not math.isfinite(amount) or amount < 0 or amount > 1e11:
                        continue  # те же границы, что у суммы платежа (ItemCreate.amount)
                    db.add(
                        models.Payment(
                            item_id=item.id,
                            amount=amount,
                            currency=str(p.get("currency", item.currency)).upper()[:3],
                            period_due=date.fromisoformat(p["period_due"]),
                            paid_on=date.fromisoformat(p["paid_on"]),
                        )
                    )
                    restored_payments += 1
                except (KeyError, ValueError, TypeError):
                    continue  # битую запись истории пропускаем, сам платёж сохраняем
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(500, "импорт не выполнен — данные не изменены")

    return {"ok": True, "imported": len(entries), "payments": restored_payments, "replaced": replace}
