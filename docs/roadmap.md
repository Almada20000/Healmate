# HealMate Deployment And Roadmap

## Local Development

1. Backend
   - Create and activate a Python virtual environment inside `backend`.
   - Install dependencies with `pip install -r backend/requirements.txt`.
   - Set `HEALMATE_SECRET_KEY` to a long random value.
   - Run `uvicorn main:app --reload` from the `backend` folder.

2. Frontend
   - Run `npm install` inside `frontend`.
   - Set `VITE_API_URL` if the API is not on `http://127.0.0.1:8000`.
   - Run `npm run dev`.

## Production Checklist

- Use HTTPS and a strong `HEALMATE_SECRET_KEY`.
- Set `HEALMATE_CORS_ORIGINS` to the deployed frontend origin only.
- Move production data off the checked-in local SQLite file when usage grows.
- Exclude `node_modules`, `backend/venv`, local DB files, and build output from commits.
- Run frontend lint, frontend tests, frontend build, and backend tests before release.

## Native Build Checklist

- Build the web assets with `npm --prefix frontend run build`.
- Sync Capacitor with `npx cap sync`.
- Android APK: `npx cap open android`, then build a debug or release APK from Android Studio.
- iOS readiness: `npx cap open ios`, then configure signing, capabilities, icons, splash, notifications, and HealthKit usage strings in Xcode.

## Roadmap

- HealMate Mate: keep expanding the local recommendation ruleset without presenting the app as medical care.
- Phone sensors: use optional motion, pedometer, activity recognition, Health Connect, and HealthKit integrations where supported, with explicit permission prompts.
- Voice support: add accessible transcript history and spoken reminder preferences.
- Wearables: add import connectors for Apple Health, Google Fit, Fitbit, and Garmin export files before direct integrations.
