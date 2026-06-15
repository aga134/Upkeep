"""Юнит-тесты чистой логики дат и сумм."""
from datetime import date

import pytest

from app import logic


def test_add_months_basic():
    assert logic.add_months(date(2026, 1, 15), 1) == date(2026, 2, 15)
    assert logic.add_months(date(2026, 1, 15), 12) == date(2027, 1, 15)


def test_add_months_clamps_month_end():
    # 31 января + 1 месяц -> 28 февраля (2026 не високосный)
    assert logic.add_months(date(2026, 1, 31), 1) == date(2026, 2, 28)
    # високосный
    assert logic.add_months(date(2024, 1, 31), 1) == date(2024, 2, 29)


@pytest.mark.parametrize(
    "cycle,expected",
    [
        ("weekly", date(2026, 1, 8)),
        ("monthly", date(2026, 2, 1)),
        ("quarterly", date(2026, 4, 1)),
        ("yearly", date(2027, 1, 1)),
    ],
)
def test_advance_due(cycle, expected):
    assert logic.advance_due(date(2026, 1, 1), cycle, None) == expected


def test_advance_due_custom():
    assert logic.advance_due(date(2026, 1, 1), "custom", 10) == date(2026, 1, 11)


def test_advance_to_future_skips_overdue():
    # платёж был месячный 3 месяца назад -> уедет в будущее
    today = date(2026, 6, 15)
    start = date(2026, 3, 10)
    nd = logic.advance_to_future(start, "monthly", None, today)
    assert nd >= today
    assert nd == date(2026, 7, 10)


def test_advance_to_future_one_step_when_future():
    today = date(2026, 6, 15)
    nd = logic.advance_to_future(date(2026, 6, 20), "monthly", None, today)
    assert nd == date(2026, 7, 20)


def test_monthly_equiv():
    assert logic.monthly_equiv(12, "yearly", None) == pytest.approx(1.0)
    assert logic.monthly_equiv(30, "quarterly", None) == pytest.approx(10.0)
    assert logic.monthly_equiv(10, "monthly", None) == 10
    assert logic.monthly_equiv(7, "weekly", None) == pytest.approx(7 * 52 / 12)
    assert logic.monthly_equiv(30, "custom", 30) == pytest.approx(30 * (365.25 / 12) / 30)


def test_advance_to_future_never_returns_past():
    today = date(2026, 6, 15)
    # custom_days=1, забытый на 26 лет — раньше упирался в лимит и возвращал прошлое
    nd = logic.advance_to_future(date(2000, 1, 1), "custom", 1, today)
    assert nd >= today
    # weekly за десятилетия
    assert logic.advance_to_future(date(1990, 1, 1), "weekly", None, today) >= today
    # monthly
    assert logic.advance_to_future(date(2010, 3, 31), "monthly", None, today) >= today
    # экстремальная просрочка месячного (>1000 лет) — потолок не должен вернуть прошлое
    assert logic.advance_to_future(date(900, 1, 15), "monthly", None, today) >= today
    assert logic.advance_to_future(date(900, 1, 15), "quarterly", None, today) >= today


def test_unknown_cycle_raises():
    with pytest.raises(ValueError):
        logic.advance_due(date(2026, 1, 1), "nope", None)
    with pytest.raises(ValueError):
        logic.monthly_equiv(1, "nope", None)
