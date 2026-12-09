# PopWood Phone Authentication

> Historical notes for the previous Firebase-delivered SMS flow. The current
> native app sends OTP through MSG91 and signs into the same Firebase user via
> a server-verified custom token. See [MSG91_AUTH_SETUP.md](MSG91_AUTH_SETUP.md)
> for current configuration and release steps. The live Firebase settings
> below were audited before MSG91 was enabled and should not be treated as the
> current SMS delivery configuration.

The historical Firebase SMS flow required Blaze for real SMS. The current
MSG91 flow keeps Firebase on Spark and uses the WordPress bridge described in
[MSG91_AUTH_SETUP.md](MSG91_AUTH_SETUP.md). Do not use the old Blaze setup steps
below for the current MSG91 flow.

## Live Firebase Audit (2026-09-16)

Android project: `popwood-cws`. Application package: `com.cws.popwoodai`.
Firebase Android app: `1:613810710124:android:cf2c8ce51cb60b592fda49`.
The audit was read-only; no billing, provider, test-number, key, or security-rule settings were changed.

| Check | Result |
| --- | --- |
| Phone sign-in provider | Enabled |
| SMS regions | India (`IN`) allowed; other regions not allowed |
| Billing | **Disabled. Real verification SMS requires an enabled billing account / Blaze plan.** |
| Firebase test numbers | Four configured; the screenshot's suffix 6563 matches a configured test number |
| Test-number SMS | Firebase does not deliver SMS to configured test numbers. Use the code stored in Firebase Console. No test codes are embedded in the app. |
| Authorized domains | Includes `popwood-cws.firebaseapp.com` and `popwood-cws.web.app` |
| Existing preview APK certificate | Its SHA-1 and SHA-256 match Firebase's registered certificates |
| API keys | Authentication and Secure Token services included; no populated application allowlists returned in the audit |
| Physical-device SMS, Play Integrity and reCAPTCHA return | **Not verified end to end on a device** |

The registered preview signing certificate is:

```text
SHA-1:   64:87:23:EA:BA:B1:CB:25:B4:E6:E4:E9:70:7D:B8:04:AA:9B:39:18
SHA-256: A5:69:F7:A3:79:3A:6E:B9:70:1C:F2:49:87:5E:FD:11:49:D4:3F:31:4D:08:2D:E7:14:68:99:22:53:CC:47:0E
```

These were extracted from the September 14 preview APK and compared with the live Firebase Management API. Do not assume a local debug build, EAS development build, or Google Play app-signing certificate is identical. Register both fingerprints for every certificate used to distribute the app.

## Why Expo Go Cannot Send This OTP

The project uses native `@react-native-firebase/app`, `auth`, and `firestore` (26.3.1), not a browser-based Firebase phone-login implementation. Expo Go does not contain those native modules. Changing JavaScript, reloading Metro, or installing an older Expo Go cannot add them.

Use a PopWood development build for development and an APK/AAB for release testing. Both use the same phone-auth implementation. The installed project is Expo SDK 57; do not downgrade it to SDK 54 to address this error. The website entry point (`App.web.js`) is separate and this change does not introduce browser phone authentication.

## Development and Release

From `E:\Native\PopWoodApp`, build and install the development APK once:

```powershell
npx eas-cli@latest build --platform android --profile development
```

Then start Metro and open the installed **PopWood development app**, not Expo Go:

```powershell
npm start -- --clear
```

`npm start` now explicitly uses `expo start --dev-client`. `expo-dev-client` was already installed; the EAS development profile now explicitly requests an APK. A new native build is required when native dependencies, Google services configuration, signing, or config plugins change. Routine JavaScript edits can use the development client and Metro.

For a standalone Android APK with the current source:

```powershell
npx eas-cli@latest build --platform android --profile preview
```

For the production Android app bundle, use the existing `production` profile. A prior APK is not updated merely by changing these local files; distribute a newly built artifact. Cloud builds can consume build credits.

## Firebase Console Actions Still Required

1. In project `popwood-cws`, enable billing / upgrade to Blaze before testing real SMS. Review SMS pricing and set appropriate billing alerts and quotas. This change was not made automatically.
2. For the configured test number, use its Firebase Console verification code. To receive a real SMS on that number, remove only that number from **Authentication > Sign-in method > Phone > Phone numbers for testing**, or use another authorized real number. Never publish test codes.
3. Under **Project settings > Your apps > Android**, confirm the package and register SHA-1 plus SHA-256 for the exact development/release signing certificate. Register Google Play's app-signing certificate separately before a Play release.
4. Download an updated `google-services.json` after changing app configuration and rebuild when necessary. Do not use configuration for the old `popwoodai` project for this native Android app.
5. Keep the phone provider enabled and India's SMS region permission enabled. This app currently validates Indian ten-digit mobile numbers and uses `+91`.
6. Keep Firebase's app verification enabled. SHA-256 is used by Play Integrity; SHA-1 and the authorized Firebase domain are important for the reCAPTCHA fallback. Sideloaded APKs can require a browser security check. Do not cancel that browser flow.
7. Do not weaken Firestore rules or add API secrets/service-account credentials to the mobile app. Firebase authentication is not bypassed by this implementation.

## App Flow and Implementation

1. Login validates the phone number, blocks repeated taps, and asks Firebase for verification. It remains on Login if the request fails or the runtime is Expo Go.
2. `utils/phoneOtpSession.js` holds a single phone-bound, in-memory verification session. It uses the installed RNFirebase `verifyPhoneNumber` listener API. The installed modular `signInWithPhoneNumber` API does not forward a force-resend flag, so it is not used for this workflow.
3. A native `sent` event opens the existing OTP screen. Android's `verified` event can instead supply an automatic or instant verification credential. Only a verified callback may use the SDK's native cached instant credential.
4. Manual verification accepts exactly six digits and signs in with the credential for the same phone request. Native user phone number and current UID are checked before completing login/profile writes.
5. Android auto-retrieval timeout does not invalidate the manually entered code. A separate two-minute pre-send watchdog handles stalled requests/security checks. Incorrect codes are retryable; expired sessions require another request.
6. Resend waits thirty seconds using a wall-clock deadline, including time spent in the background. It requests Firebase's native force-resend path. Firebase throttling and delivery policy still apply.
7. Cancelled/replaced requests ignore late native callbacks. Native credential operations are serialized; a cancelled in-flight sign-in is signed out before another request can sign in.
8. After successful verification, `completeVerifiedLogin` reads `users/{currentAuthUid}`. A complete existing profile receives the selected role and login timestamps; an incomplete profile opens the existing Profile Setup screen. Profile Setup writes to the same UID document only after validation.
9. Profile-service failures retain the verified session for **Continue**, without resending SMS or creating a second account. OTP values and verification IDs are not saved to navigation parameters, AsyncStorage, Firestore, or logs.
10. Logout clears the pending OTP state through the existing session helper. Screen layout, styling, Firestore rules, and profile schema are unchanged.

## Verification

Automated service and screen tests:

```powershell
npm run test:auth
node --test tests/dashboard-refresh.test.cjs tests/bids-ui.test.cjs tests/tree-listing-ui.test.cjs
npx expo export --platform android --output-dir output/otp-fix/android-export
```

Tests use mocks, not live SMS. They cover send-success gating, duplicate requests, wrong/expired codes, six-digit validation, native auto/instant verification, resend flags and cooldown, cancellation, phone/UID isolation, profile retry, role routing, and unsupported runtime errors.

Complete this physical-device checklist on both a development build and a new standalone preview/release build:

- Configured test number: enter its console code and verify existing/new profile navigation for each role.
- Real number after billing setup: receive SMS, enter six digits, and verify the same `users/{uid}` document and role dashboard.
- Wrong code, expired code, resend, background/foreground, network failure, Back, and logout: confirm recovery and no unintended navigation.
- Let Android auto-verify where supported; confirm exactly one profile/navigation completion.
- Complete the browser reCAPTCHA fallback on a sideloaded APK and verify return to PopWood.
- Reopen the app after login and verify persistence; log out and verify protected screens remain inaccessible.

iOS phone verification is **not configured/verified** in the current project: an iOS Firebase app, bundle identifier, GoogleService-Info.plist, APNs, and platform-specific verification setup are still needed before claiming iOS readiness.

## Official References

- [Expo: Firebase and React Native Firebase compatibility](https://docs.expo.dev/guides/using-firebase/)
- [Expo SDK 57 development client](https://docs.expo.dev/versions/v57.0.0/sdk/dev-client/)
- [Firebase Android phone authentication and test numbers](https://firebase.google.com/docs/auth/android/phone-auth)
- [Firebase Authentication SMS and billing limits](https://firebase.google.com/docs/auth/limits)
