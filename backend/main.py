import os
from datetime import date, timedelta

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from auth import create_access_token, get_current_user, hash_password, sanitize_text, verify_password
from database import Base, engine, get_db
from models import ActivityLog, GoalSetting, ReminderSetting, SleepLog, User, WaterLog
from schemas import (
    ActivityCreate,
    GoalUpdate,
    ReminderUpdate,
    SleepCreate,
    UserCreate,
    UserLogin,
    WaterCreate,
)

Base.metadata.create_all(bind=engine)

app = FastAPI(title="HealMate API", version="1.0.0")


def run_startup_migrations():
    with engine.begin() as connection:
        columns = connection.exec_driver_sql("PRAGMA table_info(sleep_logs)").fetchall()
        column_names = {column[1] for column in columns}
        if "quality" not in column_names:
            connection.exec_driver_sql("ALTER TABLE sleep_logs ADD COLUMN quality INTEGER DEFAULT 75")


run_startup_migrations()

allowed_origins = [
    origin.strip()
    for origin in os.getenv("HEALMATE_CORS_ORIGINS", "http://localhost:5173").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def today_key() -> str:
    return date.today().isoformat()


def ensure_goals(db: Session, user_id: int) -> GoalSetting:
    goals = db.query(GoalSetting).filter(GoalSetting.user_id == user_id).first()
    if goals:
        return goals

    goals = GoalSetting(user_id=user_id)
    db.add(goals)
    db.commit()
    db.refresh(goals)
    return goals


def ensure_reminders(db: Session, user_id: int) -> ReminderSetting:
    reminders = db.query(ReminderSetting).filter(ReminderSetting.user_id == user_id).first()
    if reminders:
        return reminders

    reminders = ReminderSetting(user_id=user_id)
    db.add(reminders)
    db.commit()
    db.refresh(reminders)
    return reminders


def require_owner(payload_user_id: int | None, current_user: User) -> int:
    if payload_user_id is not None and payload_user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only update your own health data",
        )
    return current_user.id


def log_dict(log) -> dict:
    if isinstance(log, WaterLog):
        return {"date": log.date, "amount": log.amount}
    if isinstance(log, SleepLog):
        return {"date": log.date, "hours": log.hours, "quality": log.quality}
    return {
        "date": log.date,
        "steps": log.steps,
        "workout_minutes": log.workout_minutes,
        "calories": log.calories,
    }


def range_start(days: int) -> str:
    return (date.today() - timedelta(days=days - 1)).isoformat()


def history_for(db: Session, model, user_id: int, days: int = 30):
    return (
        db.query(model)
        .filter(model.user_id == user_id, model.date >= range_start(days))
        .order_by(model.date.asc(), model.id.asc())
        .all()
    )


def aggregate_daily(logs, fields: list[str]) -> dict:
    values = {}
    for log in logs:
        item = values.setdefault(log.date, {field: 0 for field in fields})
        for field in fields:
            item[field] += getattr(log, field, 0) or 0
    return values


def calculate_health_score(water_ml: int, sleep_hours: float, sleep_quality: int, steps: int, goals) -> dict:
    water_progress = min(water_ml / goals.water_goal, 1) if goals.water_goal else 0
    sleep_progress = min(sleep_hours / goals.sleep_goal, 1) if goals.sleep_goal else 0
    activity_progress = min(steps / goals.steps_goal, 1) if goals.steps_goal else 0
    goal_completion = (water_progress + sleep_progress + activity_progress) / 3

    score = round(
        water_progress * 30
        + sleep_progress * 20
        + (sleep_quality / 100) * 15
        + activity_progress * 25
        + goal_completion * 10
    )

    return {
        "score": max(0, min(score, 100)),
        "water_progress": round(water_progress * 100),
        "sleep_progress": round(sleep_progress * 100),
        "activity_progress": round(activity_progress * 100),
        "goal_completion": round(goal_completion * 100),
    }


def daily_snapshot(db: Session, user_id: int) -> dict:
    goals = ensure_goals(db, user_id)
    today = today_key()

    water_logs = db.query(WaterLog).filter(WaterLog.user_id == user_id, WaterLog.date == today).all()
    sleep_logs = db.query(SleepLog).filter(SleepLog.user_id == user_id, SleepLog.date == today).all()
    activity_logs = db.query(ActivityLog).filter(ActivityLog.user_id == user_id, ActivityLog.date == today).all()

    water_ml = sum(log.amount for log in water_logs)
    sleep_hours = sum(log.hours for log in sleep_logs)
    sleep_quality = round(sum(log.quality for log in sleep_logs) / len(sleep_logs)) if sleep_logs else 0
    steps = sum(log.steps for log in activity_logs)
    workout_minutes = sum(log.workout_minutes for log in activity_logs)
    calories = sum(log.calories for log in activity_logs)
    score = calculate_health_score(water_ml, sleep_hours, sleep_quality, steps, goals)

    return {
        "date": today,
        "goals": {
            "water_goal": goals.water_goal,
            "sleep_goal": goals.sleep_goal,
            "steps_goal": goals.steps_goal,
            "workout_goal": goals.workout_goal,
        },
        "water": {"total_water": water_ml, "goal": goals.water_goal},
        "sleep": {"hours": sleep_hours, "quality": sleep_quality, "goal": goals.sleep_goal},
        "activity": {
            "steps": steps,
            "workout_minutes": workout_minutes,
            "calories": calories,
            "steps_goal": goals.steps_goal,
        },
        "health": score,
    }


@app.get("/")
def root():
    return {"message": "HealMate Backend Running"}


@app.get("/health")
def health():
    return {"status": "ok", "service": "healmate-api"}


@app.post("/register", status_code=status.HTTP_201_CREATED)
def register(user: UserCreate, db: Session = Depends(get_db)):
    username = sanitize_text(user.username)
    email = user.email.lower()

    existing_user = db.query(User).filter((User.email == email) | (User.username == username)).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email or username already registered")

    new_user = User(username=username, email=email, password=hash_password(user.password))
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    ensure_goals(db, new_user.id)
    ensure_reminders(db, new_user.id)

    return {"message": "User created successfully", "id": new_user.id}


@app.post("/login")
def login(user: UserLogin, db: Session = Depends(get_db)):
    existing_user = db.query(User).filter(User.email == user.email.lower()).first()
    if not existing_user or not verify_password(user.password, existing_user.password):
        raise HTTPException(status_code=401, detail="Incorrect email or password")

    if not existing_user.password.startswith("$2"):
        existing_user.password = hash_password(user.password)
        db.commit()

    return {
        "message": "Login successful",
        "access_token": create_access_token(existing_user.id),
        "token_type": "bearer",
        "user_id": existing_user.id,
        "username": existing_user.username,
    }


@app.get("/me")
def me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    snapshot = daily_snapshot(db, current_user.id)
    return {
        "id": current_user.id,
        "username": current_user.username,
        "email": current_user.email,
        **snapshot,
    }


@app.post("/water/add")
def add_water(
    water: WaterCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user_id = require_owner(water.user_id, current_user)
    log = WaterLog(user_id=user_id, amount=water.amount, date=today_key())
    db.add(log)
    db.commit()
    return {"message": "Water added", "entry": log_dict(log)}


@app.get("/water/{user_id}")
def get_water(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_owner(user_id, current_user)
    snapshot = daily_snapshot(db, current_user.id)
    return snapshot["water"]


@app.get("/water/history/{user_id}")
def water_history(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_owner(user_id, current_user)
    return [log_dict(log) for log in history_for(db, WaterLog, user_id)]


@app.post("/sleep/add")
def add_sleep(
    sleep: SleepCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user_id = require_owner(sleep.user_id, current_user)
    log = SleepLog(user_id=user_id, hours=sleep.hours, quality=sleep.quality, date=today_key())
    db.add(log)
    db.commit()
    return {"message": "Sleep saved", "entry": log_dict(log)}


@app.get("/sleep/{user_id}")
def get_sleep(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_owner(user_id, current_user)
    snapshot = daily_snapshot(db, current_user.id)
    return snapshot["sleep"]


@app.get("/sleep/history/{user_id}")
def sleep_history(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_owner(user_id, current_user)
    return [log_dict(log) for log in history_for(db, SleepLog, user_id)]


@app.post("/activity/add")
def add_activity(
    activity: ActivityCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user_id = require_owner(activity.user_id, current_user)
    log = ActivityLog(
        user_id=user_id,
        steps=activity.steps,
        workout_minutes=activity.workout_minutes,
        calories=activity.calories,
        date=today_key(),
    )
    db.add(log)
    db.commit()
    return {"message": "Activity saved", "entry": log_dict(log)}


@app.get("/activity/{user_id}")
def get_activity(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_owner(user_id, current_user)
    snapshot = daily_snapshot(db, current_user.id)
    return snapshot["activity"]


@app.get("/activity/history/{user_id}")
def activity_history(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_owner(user_id, current_user)
    return [log_dict(log) for log in history_for(db, ActivityLog, user_id)]


@app.get("/summary")
def summary(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    water_logs = history_for(db, WaterLog, current_user.id, 30)
    sleep_logs = history_for(db, SleepLog, current_user.id, 30)
    activity_logs = history_for(db, ActivityLog, current_user.id, 30)

    daily_water = aggregate_daily(water_logs, ["amount"])
    daily_sleep = aggregate_daily(sleep_logs, ["hours", "quality"])
    daily_activity = aggregate_daily(activity_logs, ["steps", "workout_minutes", "calories"])
    days = [(date.today() - timedelta(days=offset)).isoformat() for offset in range(29, -1, -1)]

    trends = []
    for day in days:
        water = daily_water.get(day, {}).get("amount", 0)
        sleep = daily_sleep.get(day, {}).get("hours", 0)
        sleep_entries = [log for log in sleep_logs if log.date == day]
        quality = round(sum(log.quality for log in sleep_entries) / len(sleep_entries)) if sleep_entries else 0
        activity = daily_activity.get(day, {})
        goals = ensure_goals(db, current_user.id)
        score = calculate_health_score(water, sleep, quality, activity.get("steps", 0), goals)["score"]
        trends.append(
            {
                "date": day,
                "water": water,
                "sleep": sleep,
                "sleep_quality": quality,
                "steps": activity.get("steps", 0),
                "workout_minutes": activity.get("workout_minutes", 0),
                "calories": activity.get("calories", 0),
                "score": score,
            }
        )

    return {**daily_snapshot(db, current_user.id), "trends": trends}


@app.get("/goals")
def get_goals(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    goals = ensure_goals(db, current_user.id)
    return {
        "water_goal": goals.water_goal,
        "sleep_goal": goals.sleep_goal,
        "steps_goal": goals.steps_goal,
        "workout_goal": goals.workout_goal,
    }


@app.put("/goals")
def update_goals(
    payload: GoalUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    goals = ensure_goals(db, current_user.id)
    goals.water_goal = payload.water_goal
    goals.sleep_goal = payload.sleep_goal
    goals.steps_goal = payload.steps_goal
    goals.workout_goal = payload.workout_goal
    db.commit()
    return {"message": "Goals updated", "goals": payload.model_dump()}


@app.get("/reminders")
def get_reminders(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    reminders = ensure_reminders(db, current_user.id)
    return {
        "water_interval_minutes": reminders.water_interval_minutes,
        "sleep_time": reminders.sleep_time,
        "activity_interval_minutes": reminders.activity_interval_minutes,
        "goal_check_time": reminders.goal_check_time,
    }


@app.put("/reminders")
def update_reminders(
    payload: ReminderUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    reminders = ensure_reminders(db, current_user.id)
    reminders.water_interval_minutes = payload.water_interval_minutes
    reminders.sleep_time = payload.sleep_time
    reminders.activity_interval_minutes = payload.activity_interval_minutes
    reminders.goal_check_time = payload.goal_check_time
    db.commit()
    return {"message": "Reminders updated", "reminders": payload.model_dump()}
