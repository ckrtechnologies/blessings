# GEMINI.md — Blessings (for Antigravity)

You are the coding agent for **Blessings — Therapy Centre Management Platform v1**, built by CKR Technologies for Blessings — Center for Special Education, Karnal.

## Read first, every session

1. `AGENTS.md` — the rulebook (stack, structure, rules, never-do list). It overrides your defaults.
2. The doc for the task:

| Task | Read |
|---|---|
| What to build, business rules, decisions | `docs/PRD.md` (§6 rules, §7 locked decisions, §8 defaults, §9 stories + ACs) |
| Which screens exist, entry points, data | `docs/SCREEN-MAP.md` |
| Look and feel, tokens, components | `docs/DESIGN.md` + matching screen in `prototype/` |
| Endpoints and payloads | `docs/API.md` |
| Tables, constraints, SQL | `docs/SCHEMA.md` |
| Who may do what | `docs/AUTH-MATRIX.md` |
| Gateway, SMS, push, YouTube, R2 | `docs/INTEGRATIONS.md` |
| Scheduled / queued work | `docs/JOBS.md` |
| Servers, env, nginx, release | `docs/DEPLOYMENT.md` |
| Definition of done | `docs/TEST-CASES.md` (one test per AC) |
| Scope boundary (signed) | `docs/BLUEPRINT.md` / `docs/BLUEPRINT.pdf` |
| Changes after sign-off | `docs/CHANGE-REQUESTS.md` |

## Working rules for Antigravity

- Work in the build order of `AGENTS.md` §8. One domain or one screen per task; finish its ACs and tests before moving on.
- Before coding a screen: open its row in SCREEN-MAP, its stories and ACs in PRD §9, its endpoints in API.md, and the prototype file with the same ID. State which ACs you will satisfy.
- After coding: run lint + tests, then report: files changed, ACs passed (by ID), anything you could not do, and questions.
- JavaScript only, no TypeScript. RN bare CLI, no Expo. Redux Toolkit + RTK Query. Express DDD. Plain SQL migrations. Tabler icons. Each app has its own `src/theme/`.
- Never invent scope, fields or endpoints. If the docs disagree, PRD wins over the prototype; BLUEPRINT bounds everything; ask when still unclear.
- Keep docs in sync: if a decision changes, update the doc first (in dependency order PRD → SCREEN-MAP → DESIGN/API/SCHEMA → code) and note it in `docs/CHANGE-REQUESTS.md` if it changes scope.
- Use the CKR skills when available: `ckr-mobile-project-process` (process), `ckr-frontend-native` (RN screens, Screen shell, native gate), `ckr-saas-architecture` patterns only where they fit a single-tenant build.

## Quick facts

- Money in paise; ₹ with Indian grouping; dates `12 Mar 2026`; IST for business days, UTC in DB.
- Receipt numbers `BLS/2026-27/0001`; admission numbers `BLS-2026-001`; enquiry `E-121`; appointment `OA-059`; QR proof `QR-0047`; leave `LV-032`.
- Fee = slab(hours/day) − discount, raised on the 1st, due on the 10th. Slabs ₹11,000 (1 h) … ₹62,000 (6 h).
- Paid only via `settleFee()` from: gateway webhook, QR verify, offline entry by super admin.
- Health alerts: Fits, Seizures, Food Allergy. Health visible to owner, Full admin, assigned therapists, the parent.
- Owner appointments only for new families, booked by the front desk from an enquiry.
