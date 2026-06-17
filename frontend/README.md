# HealMate Frontend

HealMate is a local-first wellness Mate for hydration, sleep, activity, reminders, reports, and friendly progress celebrations.

## Commands

- `npm install`
- `npm run dev`
- `npm run lint`
- `npm run test`
- `npm run build`
- `npm run preview`

## Native Build Flow

From the repository root:

- `npm install`
- `npm --prefix frontend install`
- `npm --prefix frontend run build`
- `npx cap sync`
- Android: `npx cap open android`
- iOS: `npx cap open ios`

## Android APK

1. Install Android Studio and the Android SDK.
2. Run `npm --prefix frontend run build`.
3. Run `npx cap sync android`.
4. Run `npx cap open android`.
5. In Android Studio, choose `Build > Build Bundle(s) / APK(s) > Build APK(s)`.
6. Install the generated APK on a phone with `adb install path/to/app-debug.apk`.

For release builds, create a signing key in Android Studio, configure the release build variant, and generate a signed APK or AAB.

## iPhone And iPad

1. Use macOS with Xcode installed.
2. Run `npm --prefix frontend run build`.
3. Run `npx cap sync ios`.
4. Run `npx cap open ios`.
5. In Xcode, set the team, bundle identifier, signing profile, icons, splash assets, and notification capability.
6. Connect an iPhone or iPad and press Run, or archive for TestFlight/App Store distribution.

## Permissions

HealMate asks only when needed:

- Notifications for encouraging reminders and milestone celebrations.
- Motion sensors when supported for activity cues.
- Optional pedometer, activity recognition, Health Connect, or HealthKit plugins when installed and permitted.

HealMate provides general wellness support only. It is not medical advice and does not replace a doctor or qualified healthcare professional.
