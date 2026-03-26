from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import date
from database import get_db
from models import Habit, Checkin

router = APIRouter(prefix="/checkins", tags=["checkins"])

@router.post("/{habit_id}")
def toggle_checkin(habit_id: int, db: Session = Depends(get_db)):
    habit = db.query(Habit).filter(Habit.id == habit_id).first()
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    today = date.today()
    existing = db.query(Checkin).filter(
        Checkin.habit_id == habit_id,
        Checkin.date == today
    ).first()
    if existing:
        db.delete(existing)
        db.commit()
        return {"done": False}
    checkin = Checkin(habit_id=habit_id, date=today, done=True)
    db.add(checkin)
    db.commit()
    return {"done": True}

@router.get("/{habit_id}/history")
def get_history(habit_id: int, db: Session = Depends(get_db)):
    checkins = db.query(Checkin).filter(Checkin.habit_id == habit_id).all()
    return [{"date": str(c.date), "done": c.done} for c in checkins]
