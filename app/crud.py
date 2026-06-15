"""Доступ к данным + сборка вычисляемых полей. Тонкий слой над ORM."""
from __future__ import annotations

from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from . import logic, models, schemas


def list_items(db: Session) -> list[models.Item]:
    return list(db.scalars(select(models.Item)).all())


def get_item(db: Session, item_id: int) -> models.Item | None:
    return db.get(models.Item, item_id)


def create_item(db: Session, data: schemas.ItemCreate) -> models.Item:
    item = models.Item(**data.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


def update_item(db: Session, item: models.Item, data: schemas.ItemUpdate) -> models.Item:
    for key, value in data.model_dump().items():
        setattr(item, key, value)
    db.commit()
    db.refresh(item)
    return item


def delete_item(db: Session, item: models.Item) -> None:
    db.delete(item)
    db.commit()


def pay_item(db: Session, item: models.Item, today: date | None = None) -> models.Item:
    """Записать факт оплаты в историю и сдвинуть платёж на следующий период."""
    today = today or date.today()
    db.add(
        models.Payment(
            item_id=item.id,
            amount=item.amount,
            currency=item.currency,
            period_due=item.next_due,
            paid_on=today,
        )
    )
    item.next_due = logic.advance_to_future(item.next_due, item.cycle, item.custom_days, today)
    db.commit()
    db.refresh(item)
    return item


def to_read(item: models.Item, today: date | None = None) -> schemas.ItemRead:
    today = today or date.today()
    amount = float(item.amount)
    return schemas.ItemRead(
        id=item.id,
        name=item.name,
        amount=amount,
        currency=item.currency,
        cycle=item.cycle,
        custom_days=item.custom_days,
        next_due=item.next_due,
        provider=item.provider,
        category=item.category,
        url=item.url,
        notes=item.notes,
        active=item.active,
        days_until=logic.days_until(item.next_due, today),
        monthly_equiv=round(logic.monthly_equiv(amount, item.cycle, item.custom_days), 2),
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


def summary(db: Session, today: date | None = None) -> schemas.Summary:
    today = today or date.today()
    items = list_items(db)
    active = [it for it in items if it.active]

    # Суммируем неокруглённое, округляем ОДИН раз в конце; годовой — от той же
    # неокруглённой месячной суммы (а не от уже округлённой ×12), иначе копится дрейф.
    raw: dict[str, float] = {}
    for it in active:
        m = logic.monthly_equiv(float(it.amount), it.cycle, it.custom_days)
        raw[it.currency] = raw.get(it.currency, 0.0) + m
    monthly = {cur: round(val, 2) for cur, val in raw.items()}
    annual = {cur: round(val * 12, 2) for cur, val in raw.items()}

    nxt = min(active, key=lambda i: i.next_due) if active else None
    return schemas.Summary(
        monthly=monthly,
        annual=annual,
        active_count=len(active),
        total_count=len(items),
        next=to_read(nxt, today) if nxt else None,
    )
