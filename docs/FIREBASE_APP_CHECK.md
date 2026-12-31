# Firebase App Check — staged activation

## Purpose

Firebase App Check can help Firebase services distinguish requests from the genuine ALIFLY web app from requests made by unauthorized clients. It is an additional abuse-resistance layer, not a replacement for Firebase Authentication or Firestore Security Rules.

## Code status

The client initializes the Firebase App Check SDK only when the public Vite build variable `VITE_FIREBASE_APPCHECK_SITE_KEY` is present. If the variable is absent, current Firebase Auth and Firestore initialization remains unchanged.

The key is a public reCAPTCHA v3 site key, not a secret. Never put a reCAPTCHA secret key or Firebase service-account JSON in a `VITE_*` variable or browser bundle.

## Required manual setup

1. In Google reCAPTCHA Admin, create a reCAPTCHA v3 site key for the exact production hostname `iamaldamov.github.io`. Confirm the allowed domain and product terms.
2. In Firebase Console → App Check, register the ALIFLY web app with the reCAPTCHA v3 provider and use the matching site key.
3. Add repository Actions variable `VITE_FIREBASE_APPCHECK_SITE_KEY` with that public site key. Do not add a secret key.
4. Deploy this change to a preview/staging environment first, then inspect App Check metrics for valid and unverified requests.
5. Verify sign-in, anonymous sign-in, lesson progress, feedback submission, and Firestore reads/writes on real iPhone and Android browsers.
6. Only after a stable monitoring period, consider enabling enforcement for the specific Firebase products. Enforcement is a separate Firebase Console action and must not be enabled blindly.

## Rollback

Remove the `VITE_FIREBASE_APPCHECK_SITE_KEY` Actions variable and redeploy. The code will skip App Check initialization while keeping the existing Firebase Auth and Firestore behavior.

## Important limits

- This code change does not register the provider in Firebase Console.
- This code change does not enable enforcement.
- Do not claim production is protected until the provider is configured, metrics are reviewed, and enforcement status is deliberately confirmed.
- App Check does not make permissive Firestore rules safe; rules remain the authorization boundary.
