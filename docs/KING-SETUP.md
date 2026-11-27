# Your setup steps (about 5 minutes each, no cost)

Everything below is free. Nothing here needs a card.

## 0. Create the private repo (2 min)
1. github.com/new, owner KaluMuso, name `vergeo5-vendor-app`, **Private**, no README.
2. In a terminal where you have the files: `git remote add origin https://github.com/KaluMuso/vergeo5-vendor-app.git && git push -u origin main`.
   (Or tell me when it exists and I will push the scaffold if the project can reach it.)

## 1. Expo account (5 min)
1. expo.dev, Sign up. Use the founder email and a strong password; turn on two-factor.
2. Create an organisation or keep personal. Create a project named `vergeo5-vendor-app`, slug `vergeo5-vendor-app`.
3. Account settings, Access tokens: create a token named `ci` only if we later add builds to CI. Do not paste it in chat.
4. Tell me "Expo done". The free plan is enough; do not choose a paid plan.

## 2. Firebase project for Android alerts (5 min)
1. console.firebase.google.com, Add project, name `vergeo5-vendor`. Turn Google Analytics off.
2. Project settings, Your apps, add an Android app: package name `com.vergeo5.vendor`. Download `google-services.json`. Keep it out of git (`.gitignore` already excludes it).
3. Project settings, Service accounts, Generate new private key. Keep the JSON file private.
4. In Expo (expo.dev, your project, Credentials, Android): upload the service-account JSON as the FCM V1 key, and upload `google-services.json` when asked.
5. Tell me "Firebase done". Do not paste either file in chat.

## Not yet (needs your yes later)
Google Play account ($25), Apple Developer ($99/yr), any paid Expo plan.
