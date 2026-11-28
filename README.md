# vergeo5-vendor-app

Native vendor app for Vergeo5 (a product of Convergeo), built with Expo (React Native), TypeScript strict. Separate repo from KaluMuso/Convergeo; it talks to the same FastAPI backend.

## v1 scope
Sign-in (email and password; phone OTP stays off while SMS OTP is fail-closed), new-orders list with a loud Android alert channel, order detail with accept/decline/pack/dispatch, barcode scanner, offline action queue with idempotency keys, settings (alerts, sign out). Bluetooth receipt printing is v2.

## Rules (same as the main repo)
- Money is integer ngwee. Show it only through `formatK()` (`src/lib/money.ts`). No `parseFloat`.
- No hardcoded user-facing text: every string is `t("key")` from `src/i18n/en.json`. ESLint blocks raw JSX text; a test fails if a used key is missing.
- Offline actions use `OfflineQueue`; the queued id is sent as `Idempotency-Key`.
- CI is lint + typecheck + tests only (`.github/workflows/ci.yml`).

## Commands
`npm i` · `npm run lint` · `npm run typecheck` · `npm test` · `npx expo start`

Push and the scanner need a development build, not Expo Go: `npx eas-cli build --profile development --platform android` (after King's Expo setup, see `docs/KING-SETUP.md`).

## Config
Set in `app.json` under `expo.extra`: `apiBaseUrl`, `supabaseUrl`, `supabaseAnonKey` (public anon key only; never the service-role key).

## Not done yet (next steps)
1. API: `device_tokens` table and push sender, plus `POST /vendor/devices` (waits until Convergeo open PRs are under 20). Until then `registerForPush()` returns a token that is not stored.
2. Publish `@vergeo/types` and `@vergeo/i18n` from the main repo and replace `src/lib/types.ts` and `src/i18n`.
3. Scanner: hook scanned codes to listing lookup and pickup-code verification (web logic in `apps/vendor/app/[locale]/scan/_lib`).
4. App icons (needs a design) and `google-services.json` wired via `android.googleServicesFile` once King's Firebase step is done. `eas.json` is in place: `development` (dev client APK), `preview` (internal APK), `production` (AAB for Play).
5. Order polling or Realtime refresh while the app is open.
