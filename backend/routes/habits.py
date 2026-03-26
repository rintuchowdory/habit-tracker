from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import date, timedelta
from database import get_db
from models import Habit, Checkin
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/habits", tags=["habits"])

class HabitCreate(BaseModel):
    name: str
    icon: Optional[str] = "⭐"
    color: Optional[str] = "#F5A623"
    frequency: Optional[str] = "daily"

class HabitUpdate(BaseModel):
    name: Optional[str]
    icon: Optional[str]
    color: Optional[str]
    frequency: Optional[str]

def calc_streak(checkins):
    if not checkins: return 0
    dates = sorted({c.date for c in checkins if c.done}, reverse=True)
    if not dates: return 0
    streak = 0
    expected = date.today()
    for d in dates:
        if d == expected:
            streak += 1
            expected -= timedelta(days=1)
        else:
            break
    return streak

def calc_best_streak(checkins):
    if not checkins: return 0
    dates = sorted({c.date for c in checkins if c.done})
    if not dates: return 0
    best = cur = 1
    for i in range(1, len(dates)):
        if (dates[i] - dates[i-1]).days == 1:
            cur += 1
            best = max(best, cur)
        else:
            cur = 1
    return best

@router.get("/")
def get_habits(db: Session = Depends(get_db)):
    habits = db.query(Habit).all()
    result = []
    for h in habits:
        streak      = calc_streak(h.checkins)
        best_streak = calc_best_streak(h.checkins)
        total_done  = len([c for c in h.checkins if c.done])
        today_done  = any(c.date == date.today() and c.done for c in h.checkins)
        # last 7 days
        week = []
        for i in range(6, -1, -1):
            d = date.today() - timedelta(days=i)
            done = any(c.date == d and c.done for c in h.checkins)
            week.append({"date": str(d), "done": done})
        result.append({
            "id": h.id, "name": h.name, "icon": h.icon,
            "color": h.color, "frequency": h.frequency,
            "streak": streak, "best_streak": best_streak,
            "total_done": total_done, "today_done": today_done,
            "week": week, "created_at": str(h.created_at)
        })
    return result

@router.post("/")
def create_habit(habit: HabitCreate, db: Session = Depends(get_db)):
    db_habit = Habit(**habit.dict())
    db.add(db_habit)
    db.commit()
    db.refresh(db_habit)
    return db_habit

@router.put("/{habit_id}")
def update_habit(habit_id: int, data: HabitUpdate, db: Session = Depends(get_db)):
    habit = db.query(Habit).filter(Habit.id == habit_id).first()
    if not habit: raise HTTPException(status_code=404, detail="Not found")
    for k, v in data.dict(exclude_none=True).items():
        setattr(habit, k, v)
    db.commit()
    db.refresh(habit)
    return habit

@router.delete("/{habit_id}")
def delete_habit(habit_id: int, db: Session = Depends(get_db)):
    habit = db.query(Habit).filter(Habit.id == habit_id).first()
    if not habit: raise HTTPException(status_code=404, detail="Not found")
    db.delete(habit)
    db.commit()
    return {"ok": True}

@router.get("/{habit_id}/heatmap")
def get_heatmap(habit_id: int, db: Session = Depends(get_db)):
    checkins = db.query(Checkin).filter(Checkin.habit_id == habit_id).all()
    return [{"date": str(c.date), "done": c.done} for c in checkins]
