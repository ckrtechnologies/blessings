# Blessings — Change Requests

Rule: any change to signed scope (BLUEPRINT v1.0 + prototype v1.5 + PRD/Screen Map v1.0 once signed) is logged here **before** any doc or code changes, then docs are updated in dependency order (Blueprint addendum → PRD → Screen Map → DESIGN/API/SCHEMA → code). Price by blast radius (docs, tables, screens touched).

## Log

| CR | Date | Requested by | Change | Docs / tables / screens touched | Price | Status |
|---|---|---|---|---|---|---|
| CR-01 | 25 Dec 2026 | Client / CTO | Guest user quick sign-up (name + phone), Guest walkthrough home, Guest Users Master, and direct Guest OPD booking | `PRD`, `SCREEN-MAP`, `AUTH-MATRIX`, `SCHEMA` (`guest_users`), `API`, `P-27`, `P-29`, `FD-24`, `A-34` | Included (prototype sync) | Approved |
| CR-02 | 25 Dec 2026 | Client / CTO | Registered parent direct PTM booking from Parent App | `PRD`, `SCREEN-MAP`, `AUTH-MATRIX`, `API`, `P-30` | Included (prototype sync) | Approved |
| CR-03 | 25 Dec 2026 | Client / CTO | Separate dynamic OPD & PTM availability controls (9 AM–6 PM default, custom duration/slots) as single source of truth | `PRD`, `SCHEMA` (`owner_availability`), `API`, `A-23`, `FD-07`, `P-29`, `P-30` | Included (prototype sync) | Approved |
| CR-04 | 25 Dec 2026 | Client / CTO | Super Admin Holiday Calendar integrated with OPD & PTM slot availability | `PRD`, `SCREEN-MAP`, `SCHEMA` (`holidays`), `API`, `A-32` | Included (prototype sync) | Approved |
| CR-05 | 25 Dec 2026 | Client / CTO | Pro-rata first-month fee on admission date; monthly fees due on 1st of every month | `PRD` (BR-07), `SCHEMA`, `API` | Included (prototype sync) | Approved |
| CR-06 | 25 Dec 2026 | Client / CTO | Expanded Front Desk panel (Overview, My Shifts, Teachers, Rooms, Specialities, Allocations, Attendance monitor, Edit Student/Teacher); removed FD fee ledger/dues sidebar | `PRD`, `SCREEN-MAP`, `AUTH-MATRIX`, `SCHEMA`, `API`, `FD-00`, `FD-13`–`FD-24` | Included (prototype sync) | Approved |
| CR-07 | 25 Dec 2026 | Client / CTO | Admin Teachers Master, Staff & Teacher 360, Edit Student (Admin-only discount), custom Leave Policy categories, Receipt PDF download | `PRD`, `SCREEN-MAP`, `API`, `A-28`–`A-33` | Included (prototype sync) | Approved |
| CR-08 | 25 Dec 2026 | Client / CTO | Parent & Teacher Learn YouTube API v3 (Videos/Shorts/Playlists/Courses) + `T-17` player; Child 360 (`P-13`); Month/Year/Custom filters (`P-05`, `P-12`, `P-22`); removed `P-26`, correction request, and video recommendations | `PRD`, `SCREEN-MAP`, `AUTH-MATRIX`, `SCHEMA`, `API` | Included (prototype sync) | Approved |
| CR-09 | 25 Dec 2026 | Client / CTO | Front Desk can record per-student Cash & UPI-QR payments, generate receipt PDFs, and share with parents from Student 360 (`FD-04`); no collated fee/collection reporting in Front Desk (total collections remain Super Admin only) | `AUTH-MATRIX`, `API`, `AGENTS.md`, `payments`, `receipts`, `FD-04` | Included | Approved |

## Pre-sign-off scope history (not CRs — revision rounds before the Day-15 signature)

| Version | Date | Change |
|---|---|---|
| Stories v1.0–v1.6 | Nov 2026 | Scope iterations; reset to a basic version 1 surface by surface |
| Stories v1.7 / prototype v1.2 | 01 Dec 2026 | Therapist self-attendance and leave; owner leave approval and policy |
| Prototype v1.3 | 01 Dec 2026 | Enquiry logging at the front desk, visible to the super admin (client comment) |
| Stories v1.8 / prototype v1.4 | 01 Dec 2026 | Client call: appointments only with the owner, booked by the front desk; UPI QR with proof and owner verification; front desk fees view-only, cash entered by the admin; front desk session scheduling; Student 360; user management for all roles |
| Stories v1.9 / prototype v1.5 | 01 Dec 2026 | Parent questionnaire as digital intake (paper or link), consent, health alerts; centre details from the letterhead |
| Blueprint v1.0 | 01 Dec 2026 | Doc 0 issued (CKR-BLS-SAD-P1) |
| PRD v1.0 | 11 Dec 2026 | LD-07 clarification: no front desk pre-entry of cash ("To enter" queue in prototype is illustrative) |
