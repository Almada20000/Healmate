from sqlalchemy import Column, Integer, String, Float
from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True)
    email = Column(String, unique=True)
    password = Column(String)


class WaterLog(Base):
    __tablename__ = "water_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer)
    amount = Column(Integer)
    date = Column(String)


class SleepLog(Base):
    __tablename__ = "sleep_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer)
    hours = Column(Float)
    quality = Column(Integer, default=75)
    date = Column(String)


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer)
    steps = Column(Integer)
    workout_minutes = Column(Integer)
    calories = Column(Integer)
    date = Column(String)


class GoalSetting(Base):
    __tablename__ = "goal_settings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, unique=True, index=True)
    water_goal = Column(Integer, default=3000)
    sleep_goal = Column(Float, default=8)
    steps_goal = Column(Integer, default=10000)
    workout_goal = Column(Integer, default=30)


class ReminderSetting(Base):
    __tablename__ = "reminder_settings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, unique=True, index=True)
    water_interval_minutes = Column(Integer, default=120)
    sleep_time = Column(String, default="22:30")
    activity_interval_minutes = Column(Integer, default=180)
    goal_check_time = Column(String, default="20:00")
