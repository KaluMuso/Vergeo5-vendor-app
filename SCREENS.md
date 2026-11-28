# Screens and ownership

One owner per screen. Claim a screen by changing `free` to your name in a PR that touches only this file, or just take a `free` screen and push to your own branch (one branch per screen, one PR per screen). **Do not edit a screen someone else owns.**

Rules for everyone: money only through `formatK()` (integer ngwee, no `parseFloat`); every string through `t("key")`; say "Mobile Money", never "MoMo"; run `npm run lint && npm run typecheck && npm test` before every push; no force-push.

## Collision rules (already set up for you)
- **Strings:** each screen owns `src/i18n/screens/<name>.json` (its own top-level key). Never edit `en.json` or another screen's file. The files are already registered in `src/i18n/index.ts`.
- **Routes/tabs:** `app/(tabs)/_layout.tsx` already registers every route below. Replace the stub file for your screen; do not edit `_layout.tsx`.
- **API calls:** `src/lib/api.ts` and `src/lib/types.ts` already hold every endpoint listed below. Need a new one? Add it at the end of the `api` object in its own commit and keep it minimal.
- **Writes that must work offline** (order actions, stock changes, pause/resume) go through `offlineQueue.enqueueOp(...)` (`src/lib/offline-queue.ts`). Do not add a second queue.

## Status

| Screen | Route file | API | Owner | State |
|---|---|---|---|---|
| Sign in | `app/(auth)/sign-in.tsx` | Supabase auth | done | done |
| Today (dashboard) | `app/(tabs)/index.tsx` | `GET /vendor/orders/dashboard` | Claude | in progress |
| Orders list + status filter | `app/(tabs)/orders.tsx` | `GET /vendor/orders/queue?status=` | Claude | in progress |
| Order detail + actions | `app/order/[id].tsx` | `GET /vendor/orders/{id}`, `POST .../{action}` | Claude | in progress |
| Pending actions (offline queue) | `app/(tabs)/pending.tsx` | none (local queue) | Claude | in progress |
| More (menu) | `app/(tabs)/more.tsx` | none | Claude | in progress |
| Scanner + pickup check | `app/(tabs)/scan.tsx` | `POST /vendor/pickup/verify` (online only) | Claude | done |
| Settings | `app/(tabs)/settings.tsx` | none | done (v1) | done |
| Products list + pause/resume | `app/(tabs)/listings.tsx` | `GET /vendor/listings`, `POST /vendor/listings/{id}/pause\|unpause` (queue op `listing`) | Cursor | done |
| Stock adjust | `app/listing/[id]/stock.tsx` (create) | `GET/PATCH /vendor/listings/{id}/stock` (queue op `stock`; `operation_id` = queue id) | Cursor | done |
| Money / payouts | `app/(tabs)/payouts.tsx` | `GET /vendor/payouts`, `GET /vendor/payouts/history` | Cursor | done |
| Shop profile | `app/(tabs)/profile.tsx` | `GET /vendor/profile` (edit later) | Cursor | done |
| Performance | `app/(tabs)/analytics.tsx` | `GET /vendor/analytics/summary` | Cursor | done |

## Order of dependencies
Stock adjust links from a product row, so build Products first or agree the route (`/listing/<id>/stock`) and ship both.
