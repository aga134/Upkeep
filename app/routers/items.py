"""CRUD по платежам + отметка оплаты + история. Все маршруты под авторизацией."""
from __future__ import annotations

from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import auth, crud, schemas
from ..database import get_db

router = APIRouter(
    prefix="/api/items",
    tags=["items"],
    dependencies=[Depends(auth.require_auth)],
)


@router.get("", response_model=list[schemas.ItemRead])
def list_items(db: Session = Depends(get_db)):
    today = date.today()
    return [crud.to_read(i, today) for i in crud.list_items(db)]


@router.post("", response_model=schemas.ItemRead, status_code=201)
def create_item(data: schemas.ItemCreate, db: Session = Depends(get_db)):
    return crud.to_read(crud.create_item(db, data))


@router.get("/{item_id}", response_model=schemas.ItemRead)
def get_item(item_id: int, db: Session = Depends(get_db)):
    item = crud.get_item(db, item_id)
    if item is None:
        raise HTTPException(404, "item not found")
    return crud.to_read(item)


@router.put("/{item_id}", response_model=schemas.ItemRead)
def update_item(item_id: int, data: schemas.ItemUpdate, db: Session = Depends(get_db)):
    item = crud.get_item(db, item_id)
    if item is None:
        raise HTTPException(404, "item not found")
    return crud.to_read(crud.update_item(db, item, data))


@router.delete("/{item_id}", status_code=204)
def delete_item(item_id: int, db: Session = Depends(get_db)):
    item = crud.get_item(db, item_id)
    if item is None:
        raise HTTPException(404, "item not found")
    crud.delete_item(db, item)


@router.post("/{item_id}/pay", response_model=schemas.ItemRead)
def pay_item(item_id: int, db: Session = Depends(get_db)):
    item = crud.get_item(db, item_id)
    if item is None:
        raise HTTPException(404, "item not found")
    return crud.to_read(crud.pay_item(db, item))


@router.get("/{item_id}/payments", response_model=list[schemas.PaymentRead])
def item_payments(item_id: int, db: Session = Depends(get_db)):
    item = crud.get_item(db, item_id)
    if item is None:
        raise HTTPException(404, "item not found")
    return sorted(item.payments, key=lambda p: (p.paid_on, p.id), reverse=True)
