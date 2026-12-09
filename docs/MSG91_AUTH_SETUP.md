# MSG91 phone OTP with Firebase Spark

The app sends and verifies OTPs through the MSG91 native widget. It posts the
MSG91 access token to `POST /wp-json/popwood/v1/auth/msg91`. The existing
WordPress API verifies that token with MSG91, looks up or creates the Firebase
Auth user by the verified Indian phone number, and signs a Firebase custom
token. The app signs in to Firebase with that token. Firestore stays on the
Firebase Spark plan; this path does not deploy Cloud Functions.

## MSG91 dashboard

- Use the existing PopTree widget, with Mobile Integration enabled and SMS as
  the primary channel.
- Configure India and the existing four-digit OTP length.
- Disable Google reCAPTCHA/invisible OTP for native integration.
- Put the widget client token in the ignored `.env.local` file as
  `EXPO_PUBLIC_MSG91_TOKEN_AUTH`. This is the mobile widget token, never the
  MSG91 account AuthKey.
- Add the billing card to MSG91 and confirm the widget/template is active before
  expecting real SMS delivery.

## WordPress server secrets

The WordPress server must have PHP OpenSSL enabled and outbound HTTPS access to
MSG91 and Google Identity Toolkit. The PopTree API admin page now has a **Phone
OTP Authentication** section. Enter the MSG91 account AuthKey and upload the
Firebase service-account JSON for project `popwood-cws` there. The page checks
the project ID and private-key format, then encrypts both values with AES-256-GCM
using the WordPress salts. It never displays saved secrets again. Keep the
WordPress salts private; rotating them requires entering the two secrets again.
The credential option is non-autoloaded and is only writable by WordPress
administrators with `manage_options`.

The key is used only by the WordPress OTP bridge to look up/create Firebase Auth
users and issue custom tokens. Do not paste it into chat, commit it, or put it
in the Android app. MSG91 AuthKey remains server-side; the mobile widget token
belongs in the ignored app `.env.local` file.

Install `wordpress/UPLOAD-THIS-popwood-wp-api-2.6.0.zip` over the existing
PopTree WP API plugin, preserving its WordPress options. Then set the two
secrets in that same admin page. The route is independent of listing, media,
market rate, and account-deletion routes. The media verifier accepts Firebase
phone sessions and custom sessions carrying the server-issued
`phone_auth_provider=msg91` claim, so WordPress photo/video uploads remain
available.

## App and Firestore

The app's default bridge URL is `https://ridhisidhiwood.com/wp-json/popwood/v1/auth/msg91`.
The MSG91 widget ID and OTP length are in `.env.example`; copy the client widget
token into `.env.local` before creating the Android build. Keep Google sign-in
and Firestore usage as configured.

Review the `firestore.rules` changes before deploying. They preserve existing
phone-auth access and allow only the MSG91 custom claim from the bridge. Deploy
the complete reviewed ruleset to `popwood-cws` using Firebase Console or the
Firebase CLI; no billing-plan upgrade is needed for Firestore rules deployment.

## Verification and remaining external setup

Real OTP delivery cannot be confirmed until the MSG91 wallet can pay the
configured SMS tariff, WordPress secrets are configured, the updated plugin is
installed, and an Android build containing the widget token is tried with a
real number. The client and backend never write OTPs or MSG91 access tokens to
logs or Firestore.
