"""Интеграционные тесты API."""
from datetime import date, timedelta


def _item(**over):
    base = {
        "name": "VPS",
        "amount": 5.0,
        "currency": "eur",  # проверяем апперкейс
        "cycle": "monthly",
        "next_due": date.today().isoformat(),
    }
    base.update(over)
    return base


def test_requires_auth(anon):
    assert anon.get("/api/items").status_code == 401
    assert anon.post("/api/items", json=_item()).status_code == 401


def test_login_wrong_password(anon):
    assert anon.post("/api/login", json={"password": "nope"}).status_code == 401


def test_create_and_list(client):
    r = client.post("/api/items", json=_item())
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["currency"] == "EUR"  # апперкейс сработал
    assert body["monthly_equiv"] == 5.0
    assert "days_until" in body

    lst = client.get("/api/items").json()
    assert len(lst) == 1


def test_update_and_delete(client):
    iid = client.post("/api/items", json=_item()).json()["id"]
    r = client.put(f"/api/items/{iid}", json=_item(name="VPS-2", amount=9.0))
    assert r.status_code == 200
    assert r.json()["name"] == "VPS-2"
    assert r.json()["amount"] == 9.0

    assert client.delete(f"/api/items/{iid}").status_code == 204
    assert client.get(f"/api/items/{iid}").status_code == 404


def test_pay_advances_and_logs_history(client):
    due = (date.today() - timedelta(days=2)).isoformat()
    iid = client.post("/api/items", json=_item(cycle="monthly", next_due=due)).json()["id"]

    paid = client.post(f"/api/items/{iid}/pay")
    assert paid.status_code == 200
    assert paid.json()["next_due"] > date.today().isoformat()

    history = client.get(f"/api/items/{iid}/payments").json()
    assert len(history) == 1
    assert history[0]["period_due"] == due


def test_summary_groups_by_currency(client):
    client.post("/api/items", json=_item(amount=10, currency="USD", cycle="monthly"))
    client.post("/api/items", json=_item(amount=120, currency="USD", cycle="yearly"))  # =10/мес
    client.post("/api/items", json=_item(amount=5, currency="EUR", cycle="monthly"))
    client.post("/api/items", json=_item(amount=5, currency="EUR", cycle="monthly", active=False))  # не считается

    s = client.get("/api/summary").json()
    assert s["monthly"]["USD"] == 20.0
    assert s["monthly"]["EUR"] == 5.0
    assert s["annual"]["USD"] == 240.0
    assert s["active_count"] == 3
    assert s["total_count"] == 4


def test_export_import_roundtrip(client):
    client.post("/api/items", json=_item(name="A"))
    client.post("/api/items", json=_item(name="B", currency="USD"))
    dump = client.get("/api/export").json()
    assert len(dump["items"]) == 2

    res = client.post("/api/import?replace=true", json=dump)
    assert res.status_code == 200
    assert res.json()["imported"] == 2
    assert len(client.get("/api/items").json()) == 2  # заменили, не задвоили


def test_validation_rejects_bad_input(client):
    assert client.post("/api/items", json=_item(name="")).status_code == 422
    assert client.post("/api/items", json=_item(cycle="weird")).status_code == 422
    assert client.post("/api/items", json=_item(amount=-1)).status_code == 422
    assert client.post("/api/items", json=_item(url="javascript:alert(1)")).status_code == 422


def test_custom_cycle_defaults_days(client):
    body = client.post("/api/items", json=_item(cycle="custom")).json()
    assert body["custom_days"] == 30


def test_verify_password_handles_non_ascii():
    # Регресс на находку аудита: кириллический пароль не должен ронять сравнение в TypeError.
    from app import auth
    from app.config import settings

    old = settings.password
    settings.password = "пароль-Ω"
    try:
        assert auth.verify_password("пароль-Ω") is True
        assert auth.verify_password("wrong") is False
    finally:
        settings.password = old


def test_export_import_preserves_payment_history(client):
    from datetime import date, timedelta

    due = (date.today() - timedelta(days=1)).isoformat()
    iid = client.post("/api/items", json=_item(next_due=due)).json()["id"]
    client.post(f"/api/items/{iid}/pay")  # создаёт запись истории

    dump = client.get("/api/export").json()
    assert dump["items"][0]["payments"], "история оплат должна попадать в экспорт"

    res = client.post("/api/import?replace=true", json=dump)
    assert res.status_code == 200
    assert res.json()["payments"] == 1

    new_id = client.get("/api/items").json()[0]["id"]
    history = client.get(f"/api/items/{new_id}/payments").json()
    assert len(history) == 1  # история пережила бэкап/восстановление


def test_delete_item_cascades_payment_history(client):
    # Регресс: удаление платежа должно удалять и его историю оплат (FK CASCADE в SQLite).
    from datetime import date, timedelta

    from app import models
    from app.database import SessionLocal

    due = (date.today() - timedelta(days=1)).isoformat()
    iid = client.post("/api/items", json=_item(next_due=due)).json()["id"]
    client.post(f"/api/items/{iid}/pay")

    db = SessionLocal()
    assert db.query(models.Payment).count() == 1
    db.close()

    assert client.delete(f"/api/items/{iid}").status_code == 204

    db = SessionLocal()
    assert db.query(models.Payment).count() == 0  # осиротевшей истории не осталось
    db.close()


def test_health_is_public(anon):
    r = anon.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_oversized_body_rejected(client):
    # > 5 МБ тело отбивается на middleware (413) ещё до парсинга — анти-DoS.
    r = client.post("/api/items", json=_item(name="x" * (6 * 1024 * 1024)))
    assert r.status_code == 413


def test_non_finite_amount_rejected_cleanly(client):
    # NaN раньше ронял сериализацию 422 в 500; Infinity молча принимался. Теперь оба — чистый 422.
    # Шлём СЫРОЕ тело: httpx сам не закодирует nan/inf через json=, а клиент на проде может.
    from datetime import date

    hdr = {"content-type": "application/json"}
    today = date.today().isoformat()
    nan_body = f'{{"name":"X","amount":NaN,"currency":"USD","cycle":"monthly","next_due":"{today}"}}'
    inf_body = f'{{"name":"X","amount":Infinity,"currency":"USD","cycle":"monthly","next_due":"{today}"}}'
    assert client.post("/api/items", content=nan_body, headers=hdr).status_code == 422
    assert client.post("/api/items", content=inf_body, headers=hdr).status_code == 422


def test_import_bad_payload_keeps_existing_data(client):
    from datetime import date

    client.post("/api/items", json=_item(name="Keep-1"))
    client.post("/api/items", json=_item(name="Keep-2"))
    bad = {"items": [
        {"name": "ok", "amount": 1, "currency": "USD", "cycle": "monthly", "next_due": date.today().isoformat()},
        {"name": "", "amount": 1, "currency": "USD", "cycle": "monthly", "next_due": date.today().isoformat()},
    ]}
    r = client.post("/api/import?replace=true", json=bad)
    assert r.status_code in (400, 422)
    assert len(client.get("/api/items").json()) == 2  # битый импорт ничего не стёр


def test_import_default_is_non_destructive(client):
    client.post("/api/items", json=_item(name="Existing"))
    # без ?replace — добавляет, а не стирает
    r = client.post("/api/import", json={"items": [_item(name="Added")]})
    assert r.status_code == 200
    assert r.json()["replaced"] is False
    assert len(client.get("/api/items").json()) == 2


def test_import_skips_out_of_range_payment_amounts(client):
    from datetime import date

    today = date.today().isoformat()
    payload = {"items": [{
        "name": "X", "amount": 5, "currency": "USD", "cycle": "monthly", "next_due": today,
        "payments": [
            {"amount": -999, "currency": "USD", "period_due": today, "paid_on": today},   # отриц.
            {"amount": 1e13, "currency": "USD", "period_due": today, "paid_on": today},    # переполнение
            {"amount": 5, "currency": "USD", "period_due": today, "paid_on": today},       # валидный
        ],
    }]}
    r = client.post("/api/import?replace=true", json=payload)
    assert r.status_code == 200
    assert r.json()["payments"] == 1  # сохранён только валидный платёж
    new_id = client.get("/api/items").json()[0]["id"]
    assert len(client.get(f"/api/items/{new_id}/payments").json()) == 1


def test_summary_annual_no_rounding_drift(client):
    for _ in range(3):
        client.post("/api/items", json=_item(amount=100, currency="USD", cycle="yearly"))
    s = client.get("/api/summary").json()
    assert s["annual"]["USD"] == 300.00  # раньше дрейфовало до 299.88
