# Let's Connect

**Collective cravings. Smarter savings.** A demand-first campus food marketplace for Swiggy Food for Thought 2.0 — Pawan Rajput, Achal Pardeshi and Shibham Pardeshi, RIT Islampur.

Student craving → anonymous demand cluster → restaurant offer with quantity price tiers → conditional budget-locked commitment → explicit checkout → kitchen → batched campus delivery → verified pickup.

## Stack

| Layer | Technology |
|---|---|
| Frontend | Vanilla JS ES modules (`public/`), no build step |
| Auth | Firebase Authentication — **Email/password** (with email verification & password reset), **Google**, **Phone (SMS OTP)** |
| Database | Cloud Firestore with real-time listeners (changes appear instantly across all roles) |
| Security | `firestore.rules` — role-based access, ownership, tier/budget-lock pricing, atomic counters and status transitions are all enforced server-side |
| Hosting | Firebase Hosting (`firebase.json`) |

Firebase project: **`food-for-hackathon`** (web app `1:876733418965:web:301e693f6bba1c7e53815c`). Config lives in `public/firebase.js` — the web config is public by design; security comes from Auth + rules.

## One-time Firebase console setup

1. **Authentication → Sign-in method** → enable **Email/Password**, **Google** and **Phone**.
   - Phone auth sends real SMS; Firebase may require the Blaze (billing) plan for SMS. For demos, add **test phone numbers** (e.g. `+91 99999 00001` → `123456`) on the same page.
2. **Authentication → Settings → Authorized domains** — `localhost` and `food-for-hackathon.web.app` are present by default; add any other domain you host on.
3. **Firestore Database** → create the database (production mode, region of your choice, e.g. `asia-south1`).
4. Deploy the rules: `npm run deploy:rules`.

## Run locally

```powershell
npm install          # dev tooling only (Firebase CLI + rules test libs)
npm run dev          # http://localhost:5173
```

## Deploy

```powershell
npx firebase login
npm run deploy       # Firestore rules + Hosting → https://food-for-hackathon.web.app
```

## Roles & accounts

| Role | How to get it | Can do |
|---|---|---|
| Student | Self sign-up | Share cravings, join deals with a budget lock, check out, track orders & savings |
| Restaurant partner | Self sign-up (choose “Restaurant”) | See aggregate demand, publish tiered offers, run the kitchen board |
| Campus operations | **Admin-assigned** | Build delivery batches, advance delivery, verify pickup codes |
| Business intelligence | **Admin-assigned** | Live analytics, seed demo demand, reset marketplace data |

To create a staff account: sign up normally (as student), then in **Firestore → users → {uid}** change `role` to `fulfilment` or `business`. Rules deliberately prevent users from granting themselves these roles.

## Judge demo flow

1. **BI** → Demo data → *Seed demand* (optional baseline counts).
2. **Student** → share a craving (“veg biryani under ₹120 at 7 PM”).
3. **Restaurant** → Campus demand → *Respond* → publish an offer (or *Load sample offers*).
4. **Student** → Deals → *Join deal* with a budget. Restaurant uses **+5 demo** to simulate more commitments until a tier unlocks.
5. **Student** → Orders → *Confirm order* → gets a pickup code.
6. **Restaurant** → Kitchen → *Start preparing* → *Mark ready*.
7. **Operations** → *Build batches* → advance to *Arrived at campus* → Verify pickup with the student's code.
8. **BI** → Executive overview shows the funnel, GMV and savings.

Open roles in different browsers / incognito windows to watch updates sync live.

## Tests

```powershell
npm run test:rules   # runs tests/rules.test.mjs against the Firestore emulator (needs Java)
```

Covers sign-up role restrictions, demand-counter integrity, offer ownership, tier unlock + budget lock at checkout, forged-price rejection, the full order lifecycle and business-only resets.

## Disclosures

- Orders, payments and delivery are simulated; no money moves. Restaurants and demand seeds are fictional.
- “+5 demo” commitments are stored separately (`simulated`) from real commitments and are labelled in the UI.
- Economics, projections and pilot targets are illustrative, not Swiggy data.
- The craving assistant is a deterministic rule-based parser, not an LLM.
- `dist/` contains the earlier localStorage-only prototype and is no longer used.
