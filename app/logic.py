"""Чистая бизнес-логика дат и сумм — без БД, поэтому легко тестируется.

Единственный источник правды для расчётов; фронт ничего не пересчитывает,
а показывает то, что вернул сервер.
"""
from __future__ import annotations

import calendar
from datetime import date, timedelta

CYCLES = ("weekly", "monthly", "quarterly", "yearly", "custom")


def add_months(d: date, n: int) -> date:
    """Прибавить n месяцев с корректным переносом конца месяца (31 янв + 1 мес -> 28/29 фев)."""
    total = (d.month - 1) + n
    year = d.year + total // 12
    month = total % 12 + 1
    last_day = calendar.monthrange(year, month)[1]
    return date(year, month, min(d.day, last_day))


def advance_due(d: date, cycle: str, custom_days: int | None) -> date:
    """Следующая дата платежа на один период вперёд."""
    if cycle == "weekly":
        return d + timedelta(days=7)
    if cycle == "monthly":
        return add_months(d, 1)
    if cycle == "quarterly":
        return add_months(d, 3)
    if cycle == "yearly":
        return add_months(d, 12)
    if cycle == "custom":
        return d + timedelta(days=max(1, custom_days or 30))
    raise ValueError(f"unknown cycle: {cycle}")


def advance_to_future(d: date, cycle: str, custom_days: int | None, today: date) -> date:
    """Сдвинуть минимум на один период и далее, пока дата не окажется >= today.

    Так «оплачено» по сильно просроченному платежу приводит к ближайшей будущей дате.
    """
    nd = advance_due(d, cycle, custom_days)
    if nd >= today:
        return nd
    # Циклы с фиксированным шагом в днях (weekly/custom): считаем число периодов напрямую,
    # иначе при большой просрочке (например custom_days=1, забытый на годы) цикл упёрся бы
    # в лимит итераций и вернул дату в прошлом.
    step_days = {"weekly": 7, "custom": max(1, custom_days or 30)}.get(cycle)
    if step_days:
        deficit = (today - nd).days
        nd += timedelta(days=((deficit + step_days - 1) // step_days) * step_days)
        return nd
    # Месячные циклы: шагаем по календарю. Потолок 120000 шагов покрывает весь диапазон
    # представимых дат (date с года 1), так что прошлое вернуться не может.
    guard = 0
    while nd < today and guard < 120000:
        nd = advance_due(nd, cycle, custom_days)
        guard += 1
    return nd


def monthly_equiv(amount: float, cycle: str, custom_days: int | None) -> float:
    """Расход в пересчёте на месяц (для итогов)."""
    a = float(amount)
    if cycle == "weekly":
        return a * 52 / 12
    if cycle == "monthly":
        return a
    if cycle == "quarterly":
        return a / 3
    if cycle == "yearly":
        return a / 12
    if cycle == "custom":
        return a * (365.25 / 12) / max(1, custom_days or 30)
    raise ValueError(f"unknown cycle: {cycle}")


def days_until(d: date, today: date) -> int:
    return (d - today).days
