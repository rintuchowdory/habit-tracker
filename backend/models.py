from sqlalchemy import Column, Integer, String, Boolean, Date, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class Habit(Base):
    __tablename__ = "habits"
    id          = Column(Integer, primary_key=True, index=True)
    name        = Column(String, nullable=False)
    icon        = Column(String, default="⭐")
    color       = Column(String, default="#D4A843")
    frequency   = Column(String, default="daily")
    created_at  = Column(DateTime, default=datetime.utcnow)
    checkins    = relationship("Checkin", back_populates="habit", cascade="all, delete")

class Checkin(Base):
    __tablename__ = "checkins"
    id         = Column(Integer, primary_key=True, index=True)
    habit_id   = Column(Integer, ForeignKey("habits.id"), nullable=False)
    date       = Column(Date, nullable=False)
    done       = Column(Boolean, default=True)
    habit      = relationship("Habit", back_populates="checkins")
