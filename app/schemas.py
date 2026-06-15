"""Pydantic-схемы (валидация запросов и форма ответов API)."""
from __future__ import annotations

from datetime import date, datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

Cycle = Literal["weekly", "monthly", "quarterly", "yearly", "custom"]


class ItemBase(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    # allow_inf_nan=False отвергает NaN/Infinity; le держит сумму в пределах Numeric(14,2).
    amount: float = Field(ge=0, le=1e11, allow_inf_nan=False)
    currency: str = Field(default="USD", min_length=1, max_length=3)
    cycle: Cycle = "monthly"
    custom_days: Optional[int] = Field(default=None, ge=1, le=3650)
    next_due: date
    provider: str = Field(default="", max_length=120)
    category: str = Field(default="", max_length=60)
    url: str = Field(default="", max_length=500)
    notes: str = Field(default="", max_length=2000)
    active: bool = True

    @field_validator("currency")
    @classmethod
    def _upper(cls, v: str) -> str:
        return v.strip().upper()

    @field_validator("name", "provider", "category", "url", "notes")
    @classmethod
    def _strip(cls, v: str) -> str:
        return v.strip()

    @field_validator("url")
    @classmethod
    def _safe_url(cls, v: str) -> str:
        # Пускаем только http(s) — чтобы во фронте нельзя было воткнуть javascript:-ссылку.
        if v and not (v.startswith("http://") or v.startswith("https://")):
            raise ValueError("ссылка должна начинаться с http:// или https://")
        return v

    @model_validator(mode="after")
    def _custom_days_rule(self) -> "ItemBase":
        if self.cycle == "custom":
            if not self.custom_days:
                self.custom_days = 30
        else:
            self.custom_days = None
        return self


class ItemCreate(ItemBase):
    pass


class ItemUpdate(ItemBase):
    pass


class ItemRead(ItemBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    days_until: int
    monthly_equiv: float
    created_at: datetime
    updated_at: datetime


class PaymentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    item_id: int
    amount: float
    currency: str
    period_due: date
    paid_on: date
    created_at: datetime


class Summary(BaseModel):
    monthly: dict[str, float]
    annual: dict[str, float]
    active_count: int
    total_count: int
    next: Optional[ItemRead]


class LoginIn(BaseModel):
    # Верхняя граница только чтобы отсечь абсурдные тела; сравнение всё равно по compare_digest.
    # 500 было мало — длинный пароль резался бы до verify и давал тихий локаут.
    password: str = Field(min_length=1, max_length=4096)
