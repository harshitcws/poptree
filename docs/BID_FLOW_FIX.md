# Farmer Received Bids Fix

Verified on 2026-09-11. Android Firebase project: `popwood-cws`.

## Confirmed Causes

1. `subscribeToListingBids` queried only `listingId`. The deployed rules required a matching `listingOwnerId` or `contractorId`. Firestore evaluates the possible query results; it does not filter out unauthorized documents. The former acceptance batch repeated the same denied query.
2. The live listing titled `Poplar 10 variety` has legacy `imageUrl`/`imagePath` fields but no newer media fields. The previous full-listing validation required those missing fields when changing the listing to sold.
3. The former acceptance used earlier reads followed by a batch. It did not securely link every sale to exactly one winning bid and immutable deal.

The live listing's Farmer UID, selected role, profile-complete flag, and active status were verified. No bids were saved for that listing at inspection time. No customer bids, listings, or orders were changed during testing.

## Data and Permissions

- `users/{authUid}` remains the profile/role source. No user documents or roles are migrated.
- `bids/{listingId}_{contractorUid}` is the deterministic ID for new bids. Existing legacy bid IDs are retained when updating an existing bid.
- `listingOwnerId` must equal the real listing's `ownerId`; `contractorId` must equal the authenticated bidder UID.
- Received-bid queries include `listingOwnerId == auth.uid`; listing-specific queries additionally include `listingId`.
- A new bid and the listing's `bidRevision` increment are committed together. Existing listings default to revision zero without rewriting their stored data.
- Acceptance reads the current bid and listing inside a transaction. Client-supplied names, amounts, and bidder identities are not trusted.
- The winning bid becomes `accepted`, its listing becomes `sold` with `acceptedBidId`, and `deals/{bidId}` is created with status `won`. Rules require all three records to agree in the same commit.
- Up to 200 conflicting pending bids are rejected in that transaction. Additional conflicts are closed in bounded transactions. Interrupted cleanup is reported as an already-confirmed order with a safe Retry action; retry cannot create another deal.
- The revision check retries if new bids arrive during selection. A competing acceptance cannot overwrite a sold listing or existing deal.
- Confirmed deals remain immutable, and both participants' existing UID-filtered order listeners display the same deal as a confirmed tree order.
- Legacy photo fields remain unchanged. Rules interpret missing new media fields using the existing image fields rather than overwriting them with defaults.

## UI Behavior

Farmer My Bids, listing Received Bids, and Contractor My Bids use real-time, session-scoped listeners. Loading, failed requests, and genuinely empty results are separate states. Retry/focus refresh fetches server data. Save indicators and duplicate-tap guards protect Accept/Reject actions. Success refreshes the view and preserves the existing View Orders navigation.

No normal card styles, headers, or navigation routes were redesigned.

## Verification

- 15 Firestore emulator tests use the actual app services and deployed-rule source: denial reproduction, authorized reads, cross-user/role denial, acceptance/rejection, UID/price mapping, real-time orders for both parties, duplicate submissions, concurrent accepts, newly arriving bids, forged/partial commits, legacy schemas, 205 losing bids, interrupted cleanup, and logout.
- 6 rendered-screen tests cover loading, errors, retry, saving, duplicate taps, order navigation, and action failure.
- 22 existing dashboard regression tests pass.
- The complete Android JavaScript/Hermes bundle compiles successfully.
- The live rules were re-read after deployment and matched the tested local file.
- Physical-device OTP/login and two real customer accounts were not used for testing. The isolated emulator uses `demo-popwood-bids`; no test orders were created in production.

## Running Tests

Use Java 21 or later for the Firebase emulator, then run:

```powershell
npm run test:bids
npm run test:bids:ui
npm run test:dashboard
```

The emulator config uses `127.0.0.1:8085`. Tests refuse to run without that local emulator endpoint.

## Deployment

The corrected rules were deployed to `popwood-cws`. Ignored local artifacts under `output/bid-fix` contain the previous rules backup, deployment verification, sanitized live-data audit, and test logs.

Install the replacement APK containing these client changes. Older APKs do not include the owner-scoped query or transactional revision writes and cannot use the new bid workflow correctly. Rebuilding is required; changing rules alone does not update installed application code.
