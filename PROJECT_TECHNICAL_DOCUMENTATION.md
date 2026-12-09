# PopWood.ai Mobile Application

## Technical Project Documentation

**Audit date:** 09 September 2026  
**Application version:** 1.0.0  
**Android package:** com.cws.popwoodai  
**Primary native Firebase project:** popwood-cws  
**Audit basis:** Current source code and configuration in this repository.

> This document separates source-code implementation from deployed infrastructure. Anything that cannot be proven from the repository is marked **Not found / Not verified**.

# 1. Database, Firebase, and Backend

## 1.1 Data architecture at a glance

PopWood uses three backend/data services plus one local session cache:

| Layer | Purpose | System of record | Mobile connection |
|---|---|---|---|
| Firebase Authentication | Phone identity and session | Firebase Auth user keyed by UID | React Native Firebase Auth |
| Cloud Firestore | Users and business records | Eight top-level collections | React Native Firebase Firestore |
| WordPress | Public dashboard content and listing media | Option popwood_wp_api_data plus Media Library attachments | Public REST plus Firebase-authenticated media REST |
| AsyncStorage | Local route cache only | Selected role and role screen | React Native AsyncStorage |

Firebase Storage is **not used**. Media files are stored in the WordPress Media Library under wp-content/uploads; Firestore stores the public URL, attachment key, media type, and content type.

## 1.2 End-to-end data connection

1. The user selects a role on Role Selection.
2. Firebase Authentication verifies the Indian phone number by OTP.
3. Firebase returns an authenticated user containing a UID and verified phone.
4. The app reads or creates Firestore document users/{uid}.
5. The user document stores the selected role and role landing screen.
6. Role screens use the current Auth UID in Firestore queries/mutations.
7. Business documents reference users through ownerId, contractorId, buyerId, aadtiId, or transporterId.
8. Public dashboard content is fetched separately from WordPress.
9. Media upload sends a Firebase-authenticated multipart request to WordPress, which creates a Media Library attachment and returns metadata for Firestore.
10. AsyncStorage caches the selected role/route, but startup revalidates it against Auth and users/{uid}.

## 1.3 Firebase configuration

| Item | Verified value or status |
|---|---|
| Android package | com.cws.popwoodai |
| Native Firebase project ID | popwood-cws |
| Native Firebase project number | 613810710124 |
| Native Firebase mobile app ID | 1:613810710124:android:cf2c8ce51cb60b592fda49 |
| Default Firebase CLI project | popwood-cws |
| Auth provider used | Phone |
| Firestore rules source | firestore.rules |
| Firebase Storage | Not used |
| Cloud Functions | **Not found / Not verified** |
| Firestore indexes file | **Not found / Not verified** |
| Deployed rules | Compiled and released to popwood-cws on 09 September 2026 |
| Phone provider console state | **Not found / Not verified** |
| Android SHA fingerprints | **Not found / Not verified** |

### Important web configuration mismatch

Android, Firebase CLI, rules, and WordPress token verification use popwood-cws. The web configuration inside firebaseConfig.js points to a different project, popwoodai. Android and web therefore are not guaranteed to use the same users/data. Web runtime behavior is **Not verified**.

## 1.4 Authentication identity model

Firebase Auth UID is the application's primary user ID. No separate application user ID is generated.

    Firebase Auth user.uid
        -> users/{uid}
        -> selectedRole and roleScreen
        -> role-owned business documents

Rules require a signed-in phone-provider user, a matching token phone number, Indian E.164 format (+91 plus a valid mobile number), profileComplete=true, status=active, and a valid selectedRole/roleScreen pair.

## 1.5 Firestore collection inventory

No subcollections were found. All records use top-level collections.

| Collection | Document ID | Primary relationship |
|---|---|---|
| users | Firebase Auth UID | uid |
| treeListings | Auto-ID | ownerId -> users/{uid} |
| bids | Usually listingId_uid; legacy auto-IDs may remain | contractorId, listingOwnerId, listingId |
| deals | Accepted bid ID | bidId, farmerId, contractorId, listingId |
| nurseryListings | Auto-ID | ownerId -> users/{uid} |
| nurseryOrders | Auto-ID | nurseryId, buyerId, listingId |
| aadtiBills | Auto-ID | aadtiId; farmer denormalized by phone/name |
| transporterTrips | Auto-ID | transporterId -> users/{uid} |

## 1.6 users/{uid}

**Purpose:** One verified profile per Firebase Auth account. Separate role profile collections do not exist.

| Field | Type | Validation/use |
|---|---|---|
| uid | string | Document ID and Auth UID |
| phoneNumber | string | Auth token phone; +91 format |
| phoneVerified | boolean | Must be true |
| authProvider | string | Must be phone |
| selectedRole | string | Farmer, Aadti, Contractor, Nursery, Transporter |
| roleScreen | string | Must match role mapping |
| displayName | string | Required, 2-100 characters |
| organizationName | string | Max 120; min 2 except Farmer |
| locality | string | Required, 2-100 |
| district | string | Required, 2-100 |
| profileComplete | boolean | Must be true |
| status | string | Must be active |
| createdAt | timestamp | Server timestamp; immutable |
| updatedAt | timestamp | Server timestamp |
| lastLoginAt | timestamp | Server timestamp |

Role mapping:

| Role | roleScreen |
|---|---|
| Farmer | FarmerHome |
| Aadti | AadtiProfile |
| Contractor | ContractorHome |
| Nursery | NurseryHome |
| Transporter | TransporterHome |

CRUD/permissions:

- **Create:** Verified user completes Profile Setup; ID is Auth UID.
- **Read:** Same authenticated UID only.
- **Update:** Same UID; UID, phone identity, verification/provider, and createdAt are immutable.
- **Delete:** Denied.

Login can replace selectedRole/roleScreen on the same document. One phone account can therefore switch its active role; it is not modeled as multiple independent role profiles.

## 1.7 treeListings/{listingId}

**Purpose:** Farmer tree sale listings.

| Field | Type/constraint |
|---|---|
| ownerId | Farmer UID |
| ownerName | String, 2-120 |
| treeType | String, 2-100 |
| trees | Integer > 0 |
| ageYears | Number > 0 |
| diameterInches | Number > 0 |
| heightFeet | Number > 0 |
| expectedRate | Number > 0 |
| description | String, max 700 |
| imageUrl | String; equals mediaUrl for image, empty for video |
| imagePath | String; image WordPress attachment key |
| mediaUrl | Public WordPress uploads URL |
| mediaPath | WordPress attachment key in wp-media:{id} format |
| mediaType | image or video |
| mediaContentType | MIME type |
| location | String, 2-180 |
| latitude | Number or null |
| longitude | Number or null |
| status | active, pending, sold |
| createdAt | Timestamp |
| updatedAt | Timestamp |

CRUD/permissions:

- **Create:** Farmer only; owner is caller; initial status active.
- **Read:** Signed-in users can read active listings; owner can read own non-active listing.
- **Update:** Farmer owner; active content can change; active may become sold.
- **Delete:** Farmer owner; app attempts associated WordPress attachment deletion.

## 1.8 bids/{bidId}

**Purpose:** Contractor bids against tree listings.

| Field | Type/constraint |
|---|---|
| listingId | treeListings document ID |
| listingOwnerId | Farmer UID |
| contractorId | Contractor UID |
| contractorName | String, 2-120 |
| listingTitle | String, 2-100 |
| amount | Number > 0 |
| status | pending, accepted, rejected |
| createdAt | Timestamp |
| updatedAt | Timestamp |

CRUD/permissions:

- **Create:** Contractor; target listing must exist and be active.
- **Read:** Bidding Contractor or listing-owning Farmer.
- **Contractor update:** Own pending bid amount only.
- **Farmer update:** Own listing's pending bid to accepted/rejected.
- **Delete:** Denied.

placeTreeBid searches the current Contractor's bids for the listing. New records use deterministic ID listingId_uid to avoid duplicates in the current implementation.

## 1.9 deals/{acceptedBidId}

**Purpose:** Immutable won tree deal created when a Farmer accepts a bid.

| Field | Type/use |
|---|---|
| bidId | Accepted bid ID and document ID |
| listingId | Tree listing ID |
| farmerId | Farmer UID |
| contractorId | Contractor UID |
| treeType | Copied tree type |
| amount | Accepted amount > 0 |
| location | Copied listing location |
| status | Must be won |
| createdAt | Timestamp |
| updatedAt | Timestamp |

- **Create:** Farmer only inside the acceptance batch.
- **Read:** Participating Farmer or Contractor.
- **Update/Delete:** Denied.

The batch is intended to accept the selected bid, reject other pending bids, mark the listing sold, and create the deal.

## 1.10 nurseryListings/{listingId}

**Purpose:** Nursery plant inventory offered to Farmers/Contractors.

| Field | Type/constraint |
|---|---|
| ownerId | Nursery UID |
| nurseryName | String, 2-120 |
| phoneNumber | Verified +91 phone |
| plantType | String, 2-100 |
| variety | String, 2-100 |
| age | String, 1-60 |
| quantity | Integer > 0 |
| price | Number > 0 |
| location | String, 2-180 |
| description | String, max 700 |
| bookingStartDate | String, 4-40 |
| bookingEndDate | String, 4-40 |
| delivery | Boolean |
| imageUrl/imagePath | Image compatibility URL/key |
| mediaUrl/mediaPath | WordPress image/video URL and attachment key |
| mediaType | image or video |
| mediaContentType | MIME type |
| status | Must be active |
| createdAt/updatedAt | Timestamps |

- **Create:** Nursery through the four-step wizard; initial status active.
- **Read:** Signed-in users read active records; owner reads own.
- **Update:** Rules allow owner update, but no edit service/screen is implemented.
- **Delete:** Nursery owner.

Dates are free-form strings. Parsing, chronological validation, and start-before-end checks are **Not found / Not verified**.

## 1.11 nurseryOrders/{orderId}

**Purpose:** Plant booking placed by Farmer or Contractor.

| Field | Type/use |
|---|---|
| listingId | Nursery listing ID |
| nurseryId | Nursery UID |
| nurseryName | Copied name |
| buyerId | Farmer/Contractor UID |
| buyerName | Copied profile name |
| buyerRole | Farmer or Contractor |
| plantType/variety | Copied listing fields |
| quantity | Integer > 0; <= listing quantity at create |
| unitPrice | Number > 0 |
| totalAmount | quantity * unitPrice |
| status | pending, confirmed, completed, cancelled |
| createdAt/updatedAt | Timestamps |

- **Create:** Farmer/Contractor from Nursery Directory.
- **Read:** Buyer or Nursery.
- **Update:** Nursery; pending -> confirmed/cancelled; confirmed -> completed/cancelled.
- **Delete:** Denied.

Quantity is not decremented/reserved, so aggregate orders can exceed stock. A buyer-facing order-history screen is **Not found / Not verified**.

## 1.12 aadtiBills/{billId}

**Purpose:** Aadti billing and commission.

| Field | Type/use |
|---|---|
| aadtiId | Aadti UID |
| aadtiName | Current profile name |
| billNumber | App-generated PW- number |
| farmerName | String, 2-100 |
| farmerPhone | Indian E.164 phone |
| village | String, 2-100 |
| item | String, 2-100 |
| quantity | Number > 0 |
| rate | Number > 0 |
| totalAmount | quantity * rate |
| commission | Non-negative; app calculates 2.5% |
| gst | Non-negative; app calculates 2% |
| netAmount | App calculates total - commission - GST |
| status | pending or paid |
| createdAt/updatedAt | Timestamps |

- **Create/Read:** Same Aadti.
- **Update:** Same Aadti, pending -> paid.
- **Delete:** Denied.

Farmer identity is not linked to a Firebase UID. Farmer history is grouped by denormalized farmerPhone.

## 1.13 transporterTrips/{tripId}

**Purpose:** Transport job, cost, and delivery record.

| Field | Type/constraint |
|---|---|
| transporterId | Transporter UID |
| transporterName | Profile name |
| fromLocation | String, 2-150 |
| destination | String, 2-150 |
| loadType | String, 2-100 |
| vehicleNumber | String, 4-30 |
| freightAmount | Number > 0 |
| fuelCost | Number >= 0 |
| status | active, delivered, cancelled |
| createdAt/updatedAt | Timestamps |

- **Create/Read:** Same Transporter; initial status active.
- **Update:** Same Transporter; active -> delivered/cancelled.
- **Delete:** Denied.

The current UI exposes Mark Delivered. A cancellation control was **Not found / Not verified**.

## 1.14 UID/document relationships

| Source | Target |
|---|---|
| users document ID and users.uid | Firebase Auth UID |
| treeListings.ownerId | Farmer user UID |
| bids.listingId | treeListings/{listingId} |
| bids.listingOwnerId | Farmer user UID |
| bids.contractorId | Contractor user UID |
| deals.bidId/document ID | bids/{bidId} |
| deals.listingId | treeListings/{listingId} |
| deals.farmerId/contractorId | Participant UIDs |
| nurseryListings.ownerId | Nursery UID |
| nurseryOrders.listingId | nurseryListings/{listingId} |
| nurseryOrders.nurseryId/buyerId | User UIDs |
| aadtiBills.aadtiId | Aadti UID |
| transporterTrips.transporterId | Transporter UID |
| listing mediaPath | WordPress attachment key, wp-media:{attachmentId} |

There is no server-side cascade. Deleting a listing does not automatically remove related bids/orders.

## 1.15 Security rules and verified concerns

Rules use exact field allowlists, types, ownership, roles, timestamps, and status transitions. Unknown collections are denied by default.

| Area | Rule behavior |
|---|---|
| Profiles | Owner-only; verified phone; no delete |
| Tree listings | Active readable when signed in; Farmer owner writes |
| Bids | Contractor/Farmer participants only |
| Deals | Participants read; immutable |
| Nursery listings | Active readable when signed in; Nursery owner writes |
| Nursery orders | Buyer/Nursery reads; Nursery controls status |
| Aadti bills | Same Aadti only |
| Transporter trips | Same Transporter only |

Verified concerns:

1. **Critical: plaintext database credential.** A SQL file under screens/auth contains a database password. It is currently untracked, but screens is untracked and the file is not ignored. Rotate it, remove it from mobile source, and inspect Git history before sharing.
2. **High: web Firebase mismatch.** Web uses popwoodai while native/rules use popwood-cws.
3. **High: bid query/rule mismatch.** subscribeToListingBids and bid acceptance query by listingId only. Firestore rules allow only records whose listingOwnerId or contractorId matches the caller. Because rules are not filters, these queries can be denied.
4. **High: public media URLs.** WordPress uploads are publicly reachable; private-media access control is not implemented.
5. **Medium: upload authorization is not role-specific.** Any valid phone-auth user from popwood-cws can call the media API, although ownership controls deletion.
6. **Medium: route guard is not role-specific.** It verifies a valid session, not whether the current route belongs to the selected role.
7. **Medium: profile photo fields are read but are not allowed by the users schema and have no upload flow.**
8. **Medium: upload throttling/quotas are not implemented.** Valid users can create repeated Media Library attachments.

## 1.16 Profile/Edit Profile data flow

Profile read:

1. useCurrentUserProfile listens to Firebase Auth.
2. It listens in real time to users/{auth.uid}.
3. It verifies existence, completeness, active status, UID/phone match, and expected role.
4. Business roles display organizationName first; Farmer displays displayName.
5. useRoleProfileStats opens role-specific real-time queries and calculates overview rows.

States: loading, unauthenticated, missing, role mismatch, error, ready.

Edit update:

1. Role-specific Edit screens use EditFirestoreProfileForm.
2. Form values come from the live users/{uid} snapshot.
3. displayName, locality, district, and applicable organizationName are validated.
4. updateCurrentUserProfile confirms UID session and expected role.
5. Only changed fields are sent to updateDoc; omitted role data is preserved.
6. updatedAt/lastLoginAt use server timestamps.
7. The same UID document is read again.
8. Real-time listeners immediately propagate changes.

Edit Profile never intentionally creates a new user document.

## 1.17 WordPress backend

The plugin stores public app content in WordPress option popwood_wp_api_data. Source and live version are 2.0.0 at https://ridhisidhiwood.com.

Admin-editable values:

- Primary rate: title, market, wood type, price, currency, unit, updated label.
- Weather: title, temperature, description.
- Help/About intro: title and body.
- Support: phone, WhatsApp, email, hours.

Roles, Help/About cards, and announcements exist in defaults/payloads, but current admin controls do not edit them.

Users and business transactions are not saved to WordPress; they go directly to Firestore.

## 1.18 WordPress Media Library

| Item | Implementation |
|---|---|
| Storage | WordPress Media Library and wp-content/uploads |
| Public base URL | https://ridhisidhiwood.com/wp-content/uploads |
| Management | Standard WordPress Media Library admin UI |
| Authentication | Firebase phone-auth Bearer ID token |
| Images | JPEG/PNG/WebP, max 10 MB |
| Videos | MP4/MOV/WebM, max 100 MB |
| Firestore attachment key | wp-media:{attachmentId} |

Attachment metadata:

    _popwood_firebase_uid
    _popwood_listing_folder
    _popwood_document_id
    _popwood_uploaded_from_app

Flow:

1. Mobile obtains Firebase ID token.
2. WordPress receives Authorization: Bearer token.
3. Plugin verifies RS256 signature, issuer/audience for popwood-cws, timestamps, UID, and phone provider.
4. Mobile sends the image/video as multipart form data to POST /popwood/v1/media.
5. WordPress validates extension, MIME, file size, folder, and listing document ID.
6. WordPress creates an attachment in Media Library and returns its URL and ID.
7. Firestore stores URL/key/type metadata.
8. Delete validates attachment ownership from Firebase UID metadata before permanent deletion.

All release traffic uses HTTPS. The new domain is the code fallback and is pinned in every EAS build profile. Production cleartext permission has been removed.

# 2. Complete Project Overview

## 2.1 Purpose and architecture

PopWood.ai is a role-based timber/nursery operations app connecting Farmers, Contractors, Aadti traders, Nurseries, and Transporters around listings, bids, won deals, plant bookings, billing, and logistics.

    React Native UI
      -> React Navigation
      -> Firebase Auth (phone OTP)
      -> Firestore (profiles/business data)
      -> WordPress REST (public CMS data and authenticated media)
      -> WordPress Media Library (public listing media)

There is no application server for Firestore CRUD. Mobile writes directly to Firestore and relies on rules.

## 2.2 Technology stack

| Area | Technology |
|---|---|
| Framework | Expo SDK 54 |
| Runtime | React Native 0.81.5, React 19.1.0 |
| Navigation | React Navigation 7 native stack |
| Firebase | React Native Firebase app/auth/firestore 26.3.1 |
| Local cache | AsyncStorage 2.2.0 |
| HTTP | expo/fetch |
| Media | expo-image-picker, expo-video, expo-file-system |
| GPS | expo-location |
| Charts | react-native-chart-kit, react-native-svg |
| Icons | @expo/vector-icons/Ionicons |
| CMS/API | WordPress custom PHP plugin |
| Media storage | WordPress Media Library attachments |
| Android builds | EAS; preview profile outputs APK |

The Firebase JavaScript SDK and bottom-tabs package are installed, but active Firebase code uses React Native Firebase and active navigation uses one native stack plus custom dashboard bottom bars.

## 2.3 Main workflow

Role Selection is the public first screen. Role choice precedes login. OTP creates the Auth session. New users complete a common profile; existing users update selectedRole and continue. Role screens use Firestore directly. Public content and listing media use WordPress; media writes require a Firebase token.

# 3. User Roles and Features

## 3.1 Farmer

**Dashboard:** FarmerHome. **Owns:** treeListings; participates in deals.

Implemented: live profile name, WordPress rate/weather fallback, shared Market, live nursery slider, tree listing create/read/edit/delete, image/video, GPS/manual location, received bids, accept/reject, deal creation, nursery booking, live profile/stats, logout.

Partial/static: dashboard overview totals, messages, notifications, and most Settings rows. No dedicated Farmer deals screen was found.

## 3.2 Contractor

**Dashboard:** ContractorHome. **Owns:** bids; participates in deals.

Implemented: live profile name, browse active trees, listing details, place/update pending bid, view own bids/deals, nursery browse/booking, profile/stats, logout.

Partial/static: dashboard market/weather/overview, messages, notifications, Settings. No contract signing/payment/settlement workflow found.

## 3.3 Aadti

**Configured landing:** AadtiProfile. **Dashboard:** AadtiHome. **Owns:** aadtiBills.

Implemented: bill creation, financial calculation, live bills, mark paid, farmer history grouped by phone, reports, paid-bill settled-deal view, Market, profile/stats, logout.

Partial/static: AadtiHome balance/counters/chart. Won Deals is paid aadtiBills, not tree deals. Farmer records have no user UID. Login opens Profile rather than Home.

## 3.4 Nursery

**Dashboard:** NurseryHome. **Owns:** nurseryListings/nurseryOrders.

Implemented: four-step listing wizard, WordPress image/video upload, own listings/delete, inbound orders, confirm/cancel/complete, completed-order earnings, profile/stats, logout.

Partial/static: dashboard metrics, empty Messages, sample Notifications, Settings. Listing edit and transactional stock reduction are absent.

## 3.5 Transporter

**Dashboard:** TransporterHome. **Owns:** transporterTrips.

Implemented: create/list trips, mark delivered, delivered view, fuel report, completed-trip earnings, profile/stats, logout.

Partial/static: dashboard values, messages, notifications, Settings. Cancellation UI, driver management, assignment, and linked deal/order were not found.

## 3.6 Admin

Mobile Admin role, routes, user schema, and Firestore permissions: **Not found / Not verified**.

WordPress administrators with manage_options can edit limited CMS fields; this is not a mobile Admin role.

# 4. Authentication and User Management

## 4.1 Registration/login

1. Role Selection reconciles API roles with the local allowlist.
2. Role tap sends selectedRole to Login.
3. Login validates a 10-digit Indian phone.
4. Otp automatically calls signInWithPhoneNumber.
5. Six-digit confirmation returns Firebase user/UID.
6. users/{uid} is read.
7. Missing profile -> ProfileSetup -> verified profile write.
8. Existing profile -> selectedRole/roleScreen and timestamps update.
9. AsyncStorage caches role and route.
10. Navigation resets to role landing.

No profile is saved before OTP success.

## 4.2 OTP/session details

- E.164 normalization to +91.
- Six-digit OTP validation.
- 30-second resend timer.
- Mapped errors for wrong/expired code, disabled provider, missing app authorization/SHA, quota, rate limits, and network.
- Pending confirmation exists only in module memory; app restart requires resend.
- Startup listens to Auth, re-reads users/{uid}, and validates the cached route.

Public routes are Dashboard, Splash, Login, Otp, ProfileSetup, RoleSelection, Market. Other routes are session-protected but not route-to-role protected.

## 4.3 Logout

logoutAndRedirectToRoleSelection clears pending OTP, signs out Firebase Auth, removes both AsyncStorage role keys, and resets navigation to the existing RoleSelection screen.

## 4.4 Account features not found

Account deletion, phone change, disabled-account administration, simultaneous multi-role profiles, email/social login, biometrics, and admin user management are **Not found / Not verified**.

# 5. Screens and Navigation

App.js registers 63 routes in one native stack. Dashboards hide the stack header. Other active screens use a fixed Back plus existing page title header. Intended access is listed; Firestore rules are the stronger role boundary.

## 5.1 Public/shared (8)

| Route | Purpose/features | Data/status |
|---|---|---|
| Dashboard | Alias of Role Selection | Same WordPress/default data |
| Splash | Splash artwork; tap forward | Local; opens Login without role |
| RoleSelection | First screen; rate, weather, announcements, role picker, Help/About/support | WordPress dashboard plus defaults |
| Login | Role-bound phone input | Validation only |
| Otp | Send/resend/confirm OTP; branch to setup/home | Firebase Auth and users |
| ProfileSetup | Create verified user profile | users/{uid} |
| Market | Shared market view and refresh | WordPress primary rate; extra rows fallback unless API supplies market_rates |
| NurseryDirectory | Full active nursery list and booking modal | nurseryListings; creates nurseryOrders; protected |

## 5.2 Farmer (10)

| Route | Purpose | Data/status |
|---|---|---|
| FarmerHome | Dashboard, rate/weather, nursery, actions | Mixed live/static |
| AddTreeListing | Create/edit, media, GPS | treeListings + WordPress Media + device |
| MyListings | Own list, open/edit/delete | Live treeListings |
| ListingDetails | Listing/media/bids/actions | Live treeListings/bids |
| FarmerBids | Received bids; accept/reject | Live bids |
| FarmerProfile | Identity/overview/account/logout | Live users/treeListings/deals |
| EditProfile | Shared edit form | Updates users/{uid} |
| FarmerMessages | Conversation previews | Static, no backend |
| Notifications | Notification cards | Static |
| Settings | Settings menu/logout | Logout only functional |

## 5.3 Aadti (9)

| Route | Purpose | Data/status |
|---|---|---|
| AadtiProfile | Configured landing; identity/overview/routes/logout | Live users/aadtiBills |
| AadtiHome | Dashboard/chart/actions | Name live; metrics/chart static |
| AadtiEditProfile | Shared edit form | users/{uid} |
| CreateBill | Bill form/calculations | Creates aadtiBills |
| Bills | Metrics/list/mark paid | Live aadtiBills |
| Farmers | Group farmer history by phone | Derived live bills |
| WonDeals | Paid bills shown as settled deals | aadtiBills, not deals |
| Reports | Sales/commission/closed/dues | Derived live bills |
| BillSuccess | Confirmation/actions | Route params/local |

## 5.4 Contractor (11)

| Route | Purpose | Data/status |
|---|---|---|
| ContractorHome | Dashboard/nursery/actions | Profile/nursery live; other values static |
| ContractorBrowseListings | Browse active trees | Live treeListings |
| ContractorListingDetails | Tree details/media | Live treeListings |
| PlaceBid | Validate/submit amount | Creates/updates bids |
| ContractorBids | Own bid statuses | Live bids |
| ContractorDeals | Won deals | Live deals |
| ContractorProfile | Identity/overview/account/logout | Live users/bids/deals |
| ContractorEditProfile | Shared edit | users/{uid} |
| ContractorMessages | Conversation previews | Static |
| ContractorNotifications | Notification cards | Static |
| ContractorSettings | Settings/logout | Logout only functional |

## 5.5 Nursery (14)

| Route | Purpose | Data/status |
|---|---|---|
| NurseryHome | Dashboard/actions | Name live; totals static |
| AddPlant | Wizard step 1, plant details | Route draft |
| PlantLocation | Step 2, place/dates/description/delivery | Route draft |
| PlantPhotos | Step 3, choose/preview image/video | Device media |
| PlantReview | Step 4, review/publish | WordPress Media + nurseryListings |
| PlantPublished | Confirmation | Local |
| NurseryListings | Own list/delete | Live nurseryListings |
| NurseryOrders | Inbound orders/status transitions | Live nurseryOrders |
| NurseryEarnings | Completed-order totals | Live nurseryOrders |
| NurseryProfile | Identity/overview/routes/logout | Live users/listings/orders |
| NurseryEditProfile | Shared edit | users/{uid} |
| NurseryMessages | Empty container | No data source |
| NurseryNotifications | Notification cards | Static |
| NurserySettings | Settings/logout | Logout only functional |

## 5.6 Transporter (11)

| Route | Purpose | Data/status |
|---|---|---|
| TransporterHome | Dashboard/actions | Name live; totals static |
| AddTrip | Create trip form | Creates transporterTrips |
| TransporterTrips | List/mark delivered | Live transporterTrips |
| TransporterDeliveries | Delivered filter | Live trips |
| TransporterFuelReports | Fuel total/average/list | Live trips |
| TransporterEarnings | Gross/fuel/net | Live delivered trips |
| TransporterProfile | Identity/overview/routes/logout | Live users/trips |
| TransporterEditProfile | Shared edit | users/{uid} |
| TransporterMessages | Conversation previews | Static |
| TransporterNotifications | Notification cards | Static |
| TransporterSettings | Settings/logout | Logout only functional |

## 5.7 Legacy/unused

| File/area | Status |
|---|---|
| screens/HomeScreen.js, screens/ProfileScreen.js | Placeholder, not registered |
| navigation/AppNavigator.js | Empty |
| navigation/BottomTabs.js | Unused; imports missing screens/FarmerScreen |
| src and src/app_backup | Residual Expo Router/template code; active entry is index.js -> App.js |
| data/dummyData.js | Unused market sample |
| data/nurseries.js | Unused nursery sample |

# 6. Profile and Edit Profile

Profiles show business name for business roles (account name fallback), Farmer account name, verified phone, locality/district, initials/photo fallback, and role statistics.

| Role | Live overview |
|---|---|
| Farmer | Trees listed, deal earnings, active listings |
| Contractor | Pending bids, won deals, purchased lots, purchase total |
| Nursery | Active listings, total/pending orders, completed earnings |
| Aadti | Today's bills, commission, unique farmer phones, pending bills |
| Transporter | Active/delivered/total trips, delivered-trip net earnings |

The shared editor targets the current UID, performs partial updates, re-fetches, and synchronizes through listeners. Remaining issues:

- Profile photo storage/update is not implemented and conflicts with strict users fields.
- Extra role fields such as licenses, farm size, registration, fleet, or bank details were **Not found / Not verified**.
- Complete Profile link remains visible after completion and acts as Edit Profile.
- Changing selected role on one shared profile can temporarily hide role-restricted business screens until login with that role.

# 7. Market and Business Features

## 7.1 Market

MarketScreen is shared. Role Selection and Farmer fetch WordPress data; Contractor navigates to Market but its dashboard values are static. Current plugin returns primary_rate, not market_rates, so Poplar can be live while Eucalyptus/Mixed Timber are local fallback. Historical rates and a live weather provider were not found; weather is CMS text.

## 7.2 Tree trade

Farmer listing -> Contractor active-listing read -> pending bid -> Farmer accept/reject -> accepted deal + listing sold -> Contractor Deals. The documented bid query/rule issue currently threatens acceptance reliability.

## 7.3 Nursery booking

Nursery wizard -> active listing -> Farmer/Contractor Nursery Directory -> pending order -> Nursery confirm/cancel/complete -> completed-order earnings. No payment, inventory reservation, buyer history, refund, or delivery linkage was found.

## 7.4 Aadti business

Bills hold farmer contact and financial calculations. Farmers, Reports, and Aadti Won Deals are views derived from bills. Payment gateway, PDF invoice, configurable tax, accounting export, and server-generated numbering were **Not found / Not verified**.

## 7.5 Transport

Trips track route, vehicle, freight, fuel, and status. No verified connection to a tree deal or nursery order exists. Assignment, driver records, live tracking, map route, proof of delivery, and customer confirmation were not found.

## 7.6 Contracts/deals

A dedicated contracts collection, e-signature, escrow, settlement ledger, and dispute workflow were **Not found / Not verified**.

# 8. APIs and Integrations

## 8.1 WordPress public REST

Namespace popwood/v1; no auth for GET:

| Endpoint | Data |
|---|---|
| GET /health | Plugin/version/status |
| GET /dashboard | primary_rate, weather, roles, help_about, support, announcements, updated_at |
| GET /rates | primary_rate |
| GET /roles | Roles |
| GET /help-about | Help/About |
| GET /support | Support |

Mobile currently calls only /dashboard and tries /wp-json first, followed by query-route fallbacks. It sends Accept: application/json, validates success/data, and merges defaults. No explicit timeout/backoff exists; AbortController handles unmount.

## 8.2 WordPress media REST

**GET /media/status** is public and reports WordPress uploads URL, effective image/video limits, allowed MIME types, and upload endpoint.

**POST /media** requires a Firebase phone-auth Bearer token. Multipart fields are file, folder, document_id, and content_type. WordPress creates a Media Library attachment and returns attachment_id, media_url, media_type, content_type, and max_bytes.

**DELETE /media/{attachmentId}** requires a Firebase Bearer token and verifies attachment ownership from stored Firebase UID metadata.

## 8.3 Firebase/device APIs

| Integration | Operations/use |
|---|---|
| Firebase Auth | onAuthStateChanged, phone sign-in, OTP confirm, token, sign-out |
| Firestore | get/set/update/delete, where queries, onSnapshot, batch, server timestamps |
| Image Picker | Farmer/Nursery media-library selection |
| Location | Farmer foreground GPS |
| Video | Media preview/display |
| File System | Local file existence/type/size |

Business records do not pass through WordPress. Camera capture is **Not found / Not verified**.

## 8.4 Deployment status

The code fallback and all EAS profiles use https://ridhisidhiwood.com. Live health, dashboard, and media/status returned HTTP 200 on 09 September 2026. The live plugin reports version 2.0.0 and storage wordpress_media_library. Invalid Bearer authorization reaches Firebase token validation, and the retired /storage/presign route returns 404.

The matching deployment package is wordpress/UPLOAD-THIS-popwood-wp-api.zip. A release APK end-to-end upload with a real Firebase session remains **Not verified**.

# 9. UI and UX

- Core palette: green #14532d/#166534, timber brown #7A4E2D, Transporter teal #0f766e, light gray background, white cards, red destructive actions.
- Ionicons are used broadly; some dashboard quick actions use emoji.
- Typography uses system fonts and local font size/weight styles.
- Most screens use local StyleSheet definitions. A full design-token system is absent.
- Role dashboards hide the stack header and show the existing logo in Welcome Back.
- Other active screens use fixed Back + current page title. Hamburger menus are absent.
- Major screens use safe-area insets plus ScrollView/FlatList.
- App is portrait, Android edge-to-edge, light mode. iPad is enabled but tablet layouts are not verified.
- Dark Mode menu rows do not implement dark mode.
- Active reusable components: CurrentProfileName, EditFirestoreProfileForm, FirebaseProfileSections, ListingMedia, NurseryListingsSlider, AadtiShared.
- Header, CommonHeader, QuickActionCard, and BottomSafeContainer appear unused.

# 10. Project Structure

| Path | Purpose |
|---|---|
| index.js | Registers App |
| App.js | Active navigator/session guard/headers |
| firebaseConfig.js | Native/web Firebase loading |
| firestore.rules | Schemas and authorization |
| firebase.json, .firebaserc | Firebase CLI mapping/project |
| app.json, eas.json | Expo/native/build config |
| screens/auth | Role, phone, OTP, setup, splash |
| screens/farmer | Listings, bids, profile |
| screens/contractor | Browse, bid, deals, profile |
| screens/aadti | Bills, farmers, reports, profile |
| screens/nursery | Listing wizard, orders, earnings |
| screens/transporter | Trips, deliveries, reports |
| components | Shared profile/media/nursery UI |
| hooks | Live profile and role stats |
| utils/firebaseAuth.js | OTP/login/profile creation/errors |
| utils/firestoreData.js | CRUD/listeners/business validation |
| utils/userRoleSession.js | Logout and role cache |
| utils/popwoodApi.js | WordPress dashboard client/defaults |
| utils/wordpressMedia.js | Firebase-authenticated WordPress upload/delete client |
| data/roles.js | Local role allowlist |
| wordpress/popwood-wp-api | Current plugin source |
| wordpress/UPLOAD-THIS-popwood-wp-api.zip | Deployable version 2.0 plugin package |
| android | Generated native Android project |
| navigation, src, src/app_backup | Legacy/template code, not active |

During audit the worktree had extensive modified/deleted/untracked files; most current application code was untracked. No existing changes were reverted.

# 11. Current Status

## 11.1 Implemented in source

- Expo/React Native shell and 63 routes.
- Public Role Selection dashboard and five roles.
- Firebase phone OTP code path and UID profile creation.
- UID-based live Profile/Edit synchronization.
- Logout/session clearing/Role Selection redirect.
- Farmer listing CRUD and bid actions.
- Contractor browse/bid/deal views.
- Nursery listing creation/delete/order lifecycle.
- Aadti billing and reports.
- Transporter trips/reports.
- WordPress dashboard API.
- Firebase-authenticated WordPress Media Library upload/delete client.
- Shared Market and nursery slider.
- Live WordPress plugin 2.0 deployment and API verification.
- Firestore media-update rule compiled and released to popwood-cws.
- Expo Doctor on 09 September 2026: 18/18 checks passed.
- Android production bundle export completed successfully.

Implemented means present in source, not proven deployed.

## 11.2 Partial

- Only Role Selection and Farmer fetch WordPress dashboard data.
- Only primary market rate is currently managed by plugin.
- Messages/notifications are empty or sample-only.
- Settings except Logout are visual-only.
- Profile image display fallback exists without persistence.
- Nursery edit/buyer history/inventory reservation absent.
- Transporter cancellation UI absent.
- Aadti Won Deals is paid bills, not tree deals.
- Web points to a different Firebase project.

## 11.3 Known bugs/risks

| Priority | Issue | Impact |
|---|---|---|
| Critical | Plaintext DB password in source-tree SQL file | Credential exposure |
| High | Web/native Firebase project mismatch | Split or failed data/auth |
| High | listingId-only bid queries conflict with rules | Permission denied |
| High | WordPress media URLs are public | No private-media access control |
| High | Release APK media upload is not yet device-verified | Runtime integration risk |
| Medium | Route guard lacks per-role authorization | Cross-role UI exposure |
| Medium | Aadti opens Profile instead of Home | Unexpected entry |
| Medium | Login icon/Splash open Login without role | Broken/awkward path |
| Medium | Nursery stock not transactionally reserved | Overselling |
| Medium | Media API has no per-user upload quota/throttle | Storage abuse risk |
| Medium | Most implementation files are untracked | Handoff/build risk |
| Low | Contractor/Transporter notification function misnamed | Maintenance confusion |
| Low | Legacy BottomTabs imports missing FarmerScreen | Failure if reactivated |

## 11.4 Pending/required improvements

1. Rotate/remove the exposed DB credential and inspect Git history.
2. Align all Firebase platforms to one intended project.
3. Fix bid queries.
4. Add Firestore Emulator Suite rule tests.
5. Test image/video create/read/replace/delete from a release APK.
6. Decide whether listing media must remain public or use protected delivery.
7. Add upload throttling/quotas and orphan-media cleanup.
8. Replace dashboard sample values with live queries/API.
9. Implement or remove placeholder messaging, notifications, and settings.
10. Add Nursery edit, buyer orders, and transactional inventory.
11. Decide Aadti landing route and add route-level role authorization.
12. Remove confirmed legacy/dummy files.
13. Add lint, type-check, unit/integration tests, CI, and observability.
14. Use timestamps for booking dates and transactions for money/stock workflows.

## 11.5 Verification gaps

**Not found / Not verified:**

- Real production OTP delivery and Firebase provider/SHA setup.
- Production Firestore indexes.
- Release APK end-to-end behavior.
- Production monitoring, backup, privacy, retention, and incident processes.

# 12. Final Technical Summary

    User
      -> public Role Selection dashboard
      -> selected role
      -> Firebase phone OTP
      -> Firebase Auth UID
      -> users/{uid} profile and route
      -> role dashboard
      -> direct Firestore business operations
      -> live Profile/Edit synchronization
      -> WordPress public CMS data
      -> Firebase-token WordPress media upload
      -> WordPress Media Library + Firestore metadata
      -> Logout clears Firebase/local session
      -> existing Role Selection screen

Firebase is the identity and business-data backend. WordPress is the public content CMS and Media Library backend. The strongest implemented areas are UID-based profile synchronization, core role records, and the deployed HTTPS WordPress API. Main remaining risks are the exposed SQL credential, Firebase web mismatch, bid query/rule mismatch, public media access, and lack of release-APK upload verification.

# Appendix A. Primary Source Files

- App.js
- firebaseConfig.js
- firestore.rules
- utils/firebaseAuth.js
- utils/firestoreData.js
- utils/userRoleSession.js
- utils/popwoodApi.js
- utils/wordpressMedia.js
- hooks/useCurrentUserProfile.js
- hooks/useRoleProfileStats.js
- components/EditFirestoreProfileForm.js
- components/FirebaseProfileSections.js
- wordpress/popwood-wp-api/popwood-wp-api.php
- wordpress/popwood-wp-api/includes/popwood-media.php
- app.json
- eas.json
- package.json
