# Blessings — Unified Prototype (v1.2 · 01 Dec 2026)

Clickable React prototype for Blessings Special Education School, Karnal. Scope = User Stories v1.7 (version 1); Phase 2 and Phase 3 items are visible but locked ("Coming soon").

## Run
```
npm install
npm run dev        # tokens + Vite dev server
npm run build      # tokens + Vite build (base /prototype/) → dist/
SINGLE=1 VITE_SINGLE=1 npx vite build --outDir dist-single   # single-file preview build
```
Demo access: `demo@blessings.ckr` / `Blessings@Proto26` (prototype only).

## Domains
| Folder | Prefix | Screens | Frame |
|---|---|---|---|
| parent-app/ | P | P-01 – P-23 (21 screens) | Phone 375×812 |
| teacher-app/ | T | T-01 – T-16 (14 screens) | Phone 375×812 |
| front-desk/ | FD | FD-01, FD-05 – FD-08 (5 screens) | Browser (receptionist) |
| admin-panel/ | A | A-01 – A-28 (23 screens) | Browser (Super Admin, single owner role) |

## Structure
- `brand/brand.json` — draft brand (CKR-proposed logo, teal + sunrise amber, tagline "A ray of hope for every child")
- `<domain>/theme/source/*.json` → `npm run tokens` → scoped `theme/css/index.css` (`[data-domain]`)
- `shared/` design system (ui, layout/AppShell, layout/PanelLayout, web/ tables & forms, hooks, mocks/seed.js), `workbench/` gate, launcher, page layout, sign-off
- One screen per file: `features/<feature>/screens/P04Home.jsx` with `meta`
- Locked items: `phase: 2 | 3` in manifests/nav data → `useComingSoon()`

## Notes
- Avatars are generated illustrations (DiceBear, offline) — swap for real photos in `shared/assets/avatars.js`.
- Gaps marked `[TO BE PROVIDED]`: centre phone, email, hours, GSTIN, merchant ID, full therapy list.
- Fee slab 5 hrs = ₹51,000 flagged to confirm.
