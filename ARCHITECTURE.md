# Architecture and business rules

## Data model (Firestore)

| Collection | Doc ID | Key fields | Who writes |
|---|---|---|---|
| `users` | auth uid | name, role, org | owner (student/restaurant only); staff roles by admin |
| `clusters` | category slug | food, icon, count | students (±1 paired with own craving), business |
| `cravings` | `{uid}_{slug}` | budget, time, diet, pickup, quantity | owning student (private) |
| `offers` | auto | restaurantId, tierQty[], tierPrices[], capacity, count, simulated, expiresAt, status | owning restaurant; students change `count` ±1 only when joining/leaving |
| `commitments` | `{offerId}_{uid}` | budget, status (active/cancelled/confirmed) | owning student |
| `orders` | same as commitment | price, tierIndex, pickupCode, status, batchId | student creates; restaurant & ops advance status |
| `batches` | auto | code, status, partner, orderIds | operations |

## Pricing & budget lock

Effective commitments = `count` (real) + `simulated` (demo). A tier *i* is unlocked when `tierQty[i] ≤ effective`. At checkout the client picks the cheapest unlocked tier within the student's budget; **the rules independently verify** that the tier is unlocked, that `price == tierPrices[i]`, and that `price ≤ commitment.budget`. A forged or over-budget price is rejected.

## Integrity guarantees (all enforced in `firestore.rules`)

- Counters (`clusters.count`, `offers.count`) can only move by ±1 in the same transaction that creates/removes the caller's own craving or commitment (`getAfter`/`existsAfter`).
- One live commitment and one order per student per offer (deterministic document IDs).
- Order status transitions: `Confirmed → Preparing → Ready for pickup` (restaurant), `→ Scheduled → … → Arrived at campus` (ops, batch-linked), `→ Collected` (ops, only after arrival).
- Restaurants see aggregate demand only — never individual cravings or student identities.
- Users cannot escalate their own role.

## Client

`public/app.js` subscribes with `onSnapshot` to the collections the signed-in role may read, and re-renders on change (deferred while a form or modal is in use). All multi-document writes use transactions or batched writes so they satisfy the paired-write rules.
