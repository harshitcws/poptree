# PopTree Demo Access and Account Deletion

## Release Status

Implemented in source on 2026-10-29. **Not deployed or approved for live deletion yet.**
No real user account, business record, Firebase rule deployment, or live WordPress installation was modified during implementation/testing.

The existing website URL is `https://popwood-ai-sudhanshu.vercel.app`. The local Vercel CLI confirms that alias belongs to project `dist` (`prj_HOVHiRNGCMUnA3TqK0PSaSymj9Ra`) in `sudhanshu-kumars-projects-7e9aab97`. Its `/delete-account` route is NOT yet a verified deletion URL. Do not enter an unverified URL in Play Console. Production deployment is held until the deletion backend and approved policy are configured.

The following must be supplied/approved before production activation:

- Use the existing Vercel `dist` project identified above; do not create or overwrite a different project.
- A verified support email.
- Approved processing deadline, business-record retention, receipt retention, and backup retention in days. No legal retention period has been invented in this implementation.
- Firebase Cloud Functions deployment access and billing approval for scheduled/server functions.
- WordPress plugin deployment access and a server-only shared secret.
- A disposable, explicitly authorized test account for live SMS/deletion verification. Never test deletion on a real customer's account.

## Demo Access

The exact mobile number is `9999999999` (`+919999999999`) and the exact OTP is `123456`.

Set `EXPO_PUBLIC_DEMO_MODE=read-only` to explicitly enable. The default is disabled. `eas.json` enables it for `development` and `preview` only, and explicitly disables it for `production`. Public build flags are not secrets or an authorization boundary: isolation is enforced by having no Firebase identity/token and no writable data source.

- Login/OTP screens disclose the credentials and offer "Use demo number".
- Role selection and the existing role-specific navigation are reused for all five roles.
- Demo state is held only in memory and cleared on logout/reload.
- Profiles are clearly labeled demo profiles; private collections return empty demo results.
- No SMS, Firebase Auth user, Firestore profile, ID token, or WordPress upload is created.
- Writes, uploads, bids, orders, profile changes and account deletion are rejected in demo mode.
- Public market/weather reads remain real API reads and may show an offline error if unavailable.
- Five incorrect attempts invalidate the demo request for one minute. Requests expire after five minutes.
- The website exposes `/demo` only in an explicitly enabled preview export.

After changing public build flags use `expo export --clear` (or restart Metro with its cache cleared), then verify the output. Tests found Metro could otherwise reuse old inlined environment values.

## Account Deletion Flow

`/delete-account` is a public React page. App entries are in Farmer, Contractor, Nursery and Transporter Settings, plus the Aadti Profile account menu. All entries use the same screen.

1. Read the server-approved policy. If the API/policy is not configured, show an unavailable state and do not offer a misleading working request form.
2. Native: reauthenticate the currently signed-in UID with Firebase phone verification. Android instant verification is supported. Web: use Firebase JS Auth with a visible reCAPTCHA challenge in the **same `popwood-cws` project as Android**, not the old website preview Firebase project.
3. Confirm deletion explicitly after reading the retention details.
4. `POST /requests` sends the real Firebase ID token, `confirmation: DELETE`, and current policy version. No client-selected UID is accepted.
5. Server verifies signature/project/revocation through Firebase Admin, requires the phone provider and authentication within five minutes, and rejects demo credentials.
6. A transaction creates one `accountDeletionRequests/{uid}` job and marks the profile inactive. Repeat submissions reuse the same job. The client receives a reference and secret status receipt, then signs out. Acknowledgment is distinguished from completed deletion.
7. A trusted worker disables Auth, revokes sessions, redacts participant identities in shared records, removes owned WordPress uploads and listings, recursively deletes the user profile/subcollections, then deletes Firebase Auth.
8. Failures leave a retryable job, not a false completion. Scheduled retries run every 15 minutes; leases prevent overlapping workers. Status checking uses an unguessable receipt, not a public UID lookup.
9. A daily job removes expired restricted archives and completed receipts, except records with an operator-set legal hold.

### Collection Handling

| Data | Handling |
| --- | --- |
| `users/{uid}` and nested documents | Recursively delete after dependent cleanup succeeds |
| `treeListings` / `nurseryListings` owned by UID | Delete owned documents and nested records |
| `bids` (`contractorId`, `listingOwnerId`) | Replace deleted participant UID with a tombstone; redact that party's name; reject pending bids |
| `deals` (`farmerId`, `contractorId`) | Preserve deal IDs, amounts and other party; redact departing participant/name/location as applicable |
| `nurseryOrders` (`buyerId`, `nurseryId`) | Preserve business facts and other party; redact departing party's name/phone and owner-supplied location/description; cancel pending bookings |
| `aadtiBills` (`aadtiId`, plus exact verified `farmerPhone`) | Preserve bill; redact departing Aadti identity or exact verified farmer contact fields |
| `transporterTrips` (`transporterId`) | Preserve business amounts; redact operator, vehicle and route location fields; cancel active trips |
| WordPress attachments | Delete only attachments bearing the matching `_popwood_firebase_uid`, including generated attachment files |
| Firebase Authentication | Disable/revoke first; delete only after dependent cleanup succeeds |
| `accountDeletionRequests/{uid}` (new) | Admin-only job/status/receipt hash/policy snapshot; expire completed requests on the approved schedule |
| `accountDeletionArchives/{uid}/records/*` (new) | Restricted originals of affected shared business records; expires according to approved retention; legal holds are operator-only |

Firebase Storage/S3 are not used by the current media upload path. External/legacy files and backups are not automatically discoverable through this worker. Confirm any historical storage obligations before approving the retention policy. Backend backups must actually be configured to expire on the published schedule; this code does not change provider backup settings.

Shared records are never wholesale deleted by this feature. Restricted original business records may contain identities of both parties; access must remain limited to authorized backend/legal operations. Review the collection inventory whenever future modules add new personal-data stores.

## Server Deployment Checklist

1. Review the local `firestore.rules` changes. Profile updates now require an active profile and no deletion request; profile creation is blocked for a queued/deleted UID. New internal collections remain denied by default. **Deploy these safeguards before enabling the backend** so old tokens cannot recreate/reactivate a deleted profile.
2. Install dependencies with `npm --prefix functions ci`. The account backend is isolated from mobile dependencies.
3. Fill the approved non-secret settings from `functions/.env.example` in Firebase's function environment. Keep `ACCOUNT_DELETION_ENABLED=false` until all prerequisites are ready. `ACCOUNT_WEB_ORIGINS` is a comma-separated exact HTTPS origin allowlist, with no wildcard.
4. Generate a strong random server-only secret (at least 32 bytes). Set `POPTREE_DELETION_MEDIA_SECRET` through Firebase Secret Manager and the same secret in WordPress host environment or a protected `wp-config.php` constant. Never put it in `EXPO_PUBLIC_*`, source control, browser code, or command arguments/logs.
5. Upload the updated existing `popwood-wp-api` plugin (version 2.4.0), preserving its existing settings. It adds an HMAC-protected, timestamp-bound `/wp-json/popwood/v1/account-media-delete` endpoint. Unsigned requests must return 403. It blocks old-token/racing uploads during cleanup. No public user-supplied UID deletion endpoint is exposed.
6. Deploy only after owner approval:

```powershell
npx firebase-tools@15.28.1 deploy --only firestore:rules --project popwood-cws
npx firebase-tools@15.28.1 functions:secrets:set POPTREE_DELETION_MEDIA_SECRET --project popwood-cws
npx firebase-tools@15.28.1 deploy --config firebase.accounts.json --only functions:accounts --project popwood-cws
```

7. Use the **actual URL returned by Firebase** for `EXPO_PUBLIC_ACCOUNT_API_URL`. Do not guess it. The service exposes `GET /policy`, `POST /requests`, and `GET /status/{requestId}`. Configure approved policy values and activate after testing.
8. Add the actual website hostname to Firebase Authentication's authorized domains. A browser-compatible Firebase API key from the **same project** may be provided as `EXPO_PUBLIC_FIREBASE_WEB_API_KEY` if the existing key is Android-restricted. Public Firebase client configuration is not an Admin credential. Keep native Firebase configuration and package ID unchanged.
9. Verify WordPress HTTPS access, Firebase phone sign-in/billing/SMS regions, and Android signing fingerprints. Do not disable reCAPTCHA or Firebase verification to make tests pass.
10. Deploy the website to the confirmed existing project. `npm run export:web` creates `dist/delete-account/index.html` for direct public visits. The Vercel deployment artifact should contain only `dist`, never backend secrets or the repository's private notes.
11. Open the deployed route without cookies/login, complete a disposable-account request, check Firebase + WordPress cleanup, verify both counterparties' remaining shared orders, and confirm completion/retention before entering the exact URL into Play Console.

## Verification

Local verification completed on 2026-10-29:

- Expo Doctor: 21/21 checks passed; no Expo/React Native upgrade was performed.
- Android JavaScript/Hermes export and production website export completed successfully. These exports are not a new APK/AAB or physical-device test.
- Application regression tests: 87 passed. Isolated deletion-backend tests: 6 passed.
- Browser checks passed for all five demo roles, including wrong OTP and zero Firebase Auth/Firestore requests during demo login.
- Public deletion-page browser checks passed at 390px and 1440px, including invalid phone, rejected demo credentials, logo rendering and no horizontal overflow. Policy values were test fixtures only.
- The final production export was checked without a configured API: the public page renders, reports the unavailable service and offers no deletion submission form.
- The updated WordPress plugin archive is `output/account-checks-2026-10-29/UPLOAD-poptree-wp-api-2.4.0.zip`. It has not been installed on the live host.

```powershell
npm run test:auth
npm run test:accounts
npm run export:web
```

`tests/accounts-browser.cjs` tests an explicitly isolated preview export with a mock-only policy endpoint; it does not send SMS or delete production data. Its support email and periods are **test fixtures only**, not a published policy. React Native component tests execute Android branches but are not physical-device certification.

Still required before release: real Android OTP on a signed build, browser reCAPTCHA on the actual authorized host, Firestore Emulator validation of the new rules, PHP/WordPress-host verification, production deployment and one authorized disposable-account deletion smoke test.

### Relevant Sources

- [Firebase account management](https://firebase.google.com/docs/auth/admin/manage-users)
- [Google Play account-deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111)
- [Expo SDK 57 reference](https://docs.expo.dev/versions/v57.0.0/)
