import importlib
import os
from pathlib import Path
import sys
import tempfile
import unittest

from fastapi import HTTPException


class ApiIntegrationTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp_dir = tempfile.TemporaryDirectory()
        backend_dir = Path(__file__).resolve().parents[1]
        sys.path.insert(0, str(backend_dir))
        db_path = (Path(cls.temp_dir.name) / "test.db").as_posix()
        os.environ["HEALMATE_DATABASE_URL"] = f"sqlite:///{db_path}"
        os.environ["HEALMATE_SECRET_KEY"] = "test-secret"
        cls.main = importlib.import_module("main")
        cls.auth = importlib.import_module("auth")
        cls.database = importlib.import_module("database")
        cls.schemas = importlib.import_module("schemas")

    @classmethod
    def tearDownClass(cls):
        cls.database.engine.dispose()
        cls.temp_dir.cleanup()

    def setUp(self):
        self.db = self.database.SessionLocal()

    def tearDown(self):
        self.db.close()

    def test_register_login_and_trackers(self):
        unique = "tester"
        user = self.schemas.UserCreate(
            username=unique,
            email=f"{unique}@example.com",
            password="password123",
        )

        register = self.main.register(user, self.db)
        self.assertEqual(register["message"], "User created successfully")

        login = self.main.login(
            self.schemas.UserLogin(email=user.email, password=user.password),
            self.db,
        )
        self.assertIn("access_token", login)

        current_user = self.db.query(self.main.User).filter(self.main.User.id == login["user_id"]).first()

        water = self.main.add_water(
            self.schemas.WaterCreate(user_id=current_user.id, amount=500),
            current_user,
            self.db,
        )
        self.assertEqual(water["entry"]["amount"], 500)

        sleep = self.main.add_sleep(
            self.schemas.SleepCreate(user_id=current_user.id, hours=7.5, quality=82),
            current_user,
            self.db,
        )
        self.assertEqual(sleep["entry"]["quality"], 82)

        activity = self.main.add_activity(
            self.schemas.ActivityCreate(
                user_id=current_user.id,
                steps=6500,
                workout_minutes=25,
                calories=320,
            ),
            current_user,
            self.db,
        )
        self.assertEqual(activity["entry"]["steps"], 6500)

        summary = self.main.summary(current_user, self.db)
        self.assertEqual(summary["water"]["total_water"], 500)
        self.assertEqual(summary["sleep"]["quality"], 82)
        self.assertEqual(summary["activity"]["steps"], 6500)
        self.assertGreaterEqual(summary["health"]["score"], 0)

    def test_protected_dependency_requires_token(self):
        with self.assertRaises(HTTPException) as context:
            self.auth.get_current_user(None, self.db)
        self.assertEqual(context.exception.status_code, 401)


if __name__ == "__main__":
    unittest.main()
