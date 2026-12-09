# PopWoodApp

PopWoodApp is an Expo SDK 54 / React Native application for farmers,
contractors, aadti traders, nurseries, and transporters.

## Backend

- MSG91 delivers and verifies phone OTP; Firebase Authentication keeps the
  existing account identities and sessions via a server-verified custom token.
- Cloud Firestore stores user profiles and role-specific business data.
- WordPress at `https://ridhisidhiwood.com` provides dashboard content.
- Listing images and videos are stored as WordPress Media Library items in
  `wp-content/uploads`; Firestore stores their public URL and attachment key.
- AWS S3 and the former EC2 WordPress API are not used.

## Configuration

The public WordPress origin can be overridden at build time:

```text
EXPO_PUBLIC_POPWOOD_API_BASE_URL=https://ridhisidhiwood.com
```

Use a local `.env.local` when an override is needed. Do not put WordPress
administrator credentials or other secrets in an `EXPO_PUBLIC_` variable;
those values are embedded in the mobile bundle.

## WordPress Plugin

Plugin source:

```text
wordpress/popwood-wp-api
```

Installable package (version 2.6.0):

```text
wordpress/UPLOAD-THIS-popwood-wp-api-2.6.0.zip
```

Plugin version 2.6.0 provides encrypted WordPress-admin credential settings, public dashboard APIs, the MSG91-to-Firebase
phone-auth bridge, and the Firebase-authenticated media API. App uploads are
visible and manageable in WordPress Media Library. See
`docs/MSG91_AUTH_SETUP.md` for required server-side secrets before installing.

Key endpoints:

```text
GET    /wp-json/popwood/v1/health
GET    /wp-json/popwood/v1/dashboard
GET    /wp-json/popwood/v1/media/status
POST   /wp-json/popwood/v1/auth/msg91
POST   /wp-json/popwood/v1/media
DELETE /wp-json/popwood/v1/media/{attachmentId}
```

## Development

```bash
npm install
npx expo start
```

The project uses native React Native Firebase and MSG91 modules, so phone OTP
testing requires a development build or installed APK rather than Expo Go.
See [MSG91 phone OTP setup](docs/MSG91_AUTH_SETUP.md) for the required widget
token and Firebase Functions secret.

## Validation

```bash
npx expo-doctor
npx expo export --platform android
```

Build the working, non-demo internal APK with the `internal-apk` profile:

```bash
eas build --platform android --profile internal-apk
```

Before a cloud build, set `EXPO_PUBLIC_MSG91_TOKEN_AUTH` in the Expo production
environment; `.env.local` is deliberately excluded from EAS uploads. The token is
client-side and will be embedded in the APK. Use Expo EAS account access for the
project to configure it.
