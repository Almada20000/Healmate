from pydantic import BaseModel, EmailStr, Field, field_validator


def clean_text(value: str) -> str:
    return " ".join(value.strip().split())


class UserCreate(BaseModel):
    username: str = Field(min_length=2, max_length=40)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

    @field_validator("username")
    @classmethod
    def sanitize_username(cls, value: str) -> str:
        return clean_text(value)


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class WaterCreate(BaseModel):
    user_id: int | None = None
    amount: int = Field(gt=0, le=2000)


class SleepCreate(BaseModel):
    user_id: int | None = None
    hours: float = Field(ge=0, le=24)
    quality: int = Field(default=75, ge=0, le=100)


class GoalUpdate(BaseModel):
    water_goal: int = Field(ge=500, le=6000)
    sleep_goal: float = Field(ge=4, le=12)
    steps_goal: int = Field(ge=1000, le=30000)
    workout_goal: int = Field(ge=0, le=240)


class ReminderUpdate(BaseModel):
    water_interval_minutes: int = Field(ge=0, le=480)
    sleep_time: str = Field(pattern=r"^\d{2}:\d{2}$")
    activity_interval_minutes: int = Field(ge=0, le=480)
    goal_check_time: str = Field(pattern=r"^\d{2}:\d{2}$")


class ActivityCreate(BaseModel):
    user_id: int | None = None
    steps: int = Field(ge=0, le=100000)
    workout_minutes: int = Field(ge=0, le=1440)
    calories: int = Field(ge=0, le=10000)
