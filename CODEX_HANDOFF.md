# Codex handoff — 10 December 2026

## Current state

This is the PopWoodApp React Native / Expo project. The UI work in this handoff is local and has not been published as a production app release.

Recent UX work in the working tree:

- Shared fixed bottom navigation for the main Farmer, Contractor, Nursery, Aadti, and Transporter sections. Removed the extra Aadti Bills/Reports bars where they duplicated the shared footer.
- Home screens keep their header and bottom navigation outside the scrolling content, with flex-sized scroll areas.
- Farmer and Nursery listing success returns to the appropriate home screen.
- Farmer listing inputs scroll above the keyboard. The Location field was checked on the Android emulator with the keyboard open at a compact 360 dp viewport and remained visible. OTP, account-deletion, booking quantity, bid, bill, and trip forms now also use keyboard-aware layouts.
- Android map directions now use the native navigation URI, after the previous web Maps URL was misrouted to Google Lens on the emulator.
- Help/About information is grouped into a single profile card for each role.
- Profile identity cards and account links now use a shared, compact visual treatment with clear icons and navigation affordances.

Main files to continue from:

- `App.js` — shared navigation shell and role footer routing.
- `components/RoleBottomNavigation.js` — fixed role tab bar.
- `components/HelpAboutCard.js` — shared profile help/about card.
- `screens/farmer/AddTreeListingScreen.js` — listing form, keyboard handling, location and publish flow.
- `screens/*/*HomeScreen.js` — role home layout and fixed-header/scroll-content structure.
- `screens/nursery/AddPlantScreen.js` — nursery listing creation flow.

## Local development

1. Install Node.js and Android Studio with an Android SDK/emulator.
2. Copy `.env.example` to `.env.local` and fill in the local MSG91 widget token as needed. Do not commit `.env.local` or server credentials.
3. Run `npm ci`.
4. Start the Android emulator, then run `npx expo run:android`.
5. Start Metro for an installed development client with `npx expo start --dev-client`.

The Android Gradle wrapper must be executable (`chmod +x android/gradlew`) before a local native build. The current local Android folder and build outputs are generated/ignored; use Expo prebuild/build workflow to recreate native output if needed.

## Verification performed

- Android debug build and install succeeded on the Pixel 9 Pro emulator (Android API 37.1).
- Farmer Home and Bids screens were inspected at the default viewport and a compact 360 dp viewport.
- Farmer Market, Profile, My Listings, Edit Profile, and Settings were also inspected. The profile inputs stayed visible with the keyboard open.
- Farmer Add Tree Listing was inspected at the compact viewport; focusing Location opened the keyboard while keeping the Location input visible above it.

## 10 December emulator follow-up

- Rebuilt and launched the Android debug app on the Pixel 9 Pro emulator. The active app is the signed-in Farmer account.
- Rechecked Farmer Home, Market (including the history chart), Bids, Profile, My Booking, Settings, and Add Tree Listing. The market chart loaded after its initial request; the Location field stayed visible when its keyboard opened at 360 dp.
- Screen titles now use the centered native-stack title slot, with Back remaining on the left. Verified Market, My Bids, Farmer Profile, and Add Tree Listing at the default viewport.
- Booking IDs now use a single compact line with middle ellipsis to avoid wrapping across the order card. The full text remains selectable.
- Expo development client shows its floating **Tools** button over the screen; it is a development overlay, not an app control in a release build.
- Push notification Expo modules are lazy-loaded so importing Firestore/dashboard code in Node does not eagerly load native Expo modules. The app keeps the same notification runtime setup.
- `npm run test:market` passes all 10 tests. `npm run test:dashboard` runs 27 tests: 23 pass and 4 fail on stale screen expectations (the hidden global Farmer Bids tab, and removed Weather text). These failures need test expectation updates if the suite is maintained.
- Contractor, Nursery, Aadti, and Transporter screens were not visually exercised because the emulator is signed into Farmer and no demo role mode is configured. Do not switch or sign out of this account without authorization; finish those role-specific visual checks with the appropriate accounts.

This is a focused Farmer-role visual pass plus shared source changes; other role screens and all backend workflows still need a visual pass with their respective accounts. Notifications, role-specific flows, additional device sizes, and release builds have not been end-to-end verified. Continue by opening every role's home, primary tabs, forms, and settings on emulator/device, fix remaining design issues, then create a release build only after that review.

## Build and release notes

- Local debug APK output: `android/app/build/outputs/apk/debug/app-debug.apk` (ignored by Git).
- A local release-variant build was attempted for a clean emulator preview, but failed because the host disk ran out of space while compiling Android native libraries. Generated `android/app/build/intermediates` was removed to reclaim space; the installed debug app and debug APK remain.
- Release build / EAS submission was not completed as part of this handoff.
- Keep backend credentials, `.env.local`, signing keys, and generated APK/AAB files out of source control.
