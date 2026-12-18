# Changelog

## v1.5 · 01 Dec 2026 (matches User Stories v1.9)
- The centre's General Questionnaire for Parents is now the digital intake form.
- Front desk: FD-12 questionnaire, typed from the paper form or sent to the parent as a link; status shown on Enquiries and the owner's calendar. Student 360 hides health details.
- Parent: P-26 questionnaire link (no login) for new parents; child profile shows health & intake with "Request a correction".
- Teacher: health alerts (fits, seizures, food allergy) on Today and Student detail, plus intake & medicines.
- Super admin: A-19 questionnaire view before the meeting, "Intake & health" tab on Student detail with consent record, Add student pre-filled from the questionnaire.
- Add student (A-04) now shows every questionnaire field in 8 sections, pre-filled.
- Centre details updated from the form: 251-R, Model Town, Karnal 132001 · 72062 02044, 86070 41609 · blessingskarnal@gmail.com. Aadhaar stored as last 4 digits only.

## v1.4 · 01 Dec 2026 (client call, matches User Stories v1.8)
- Appointments are only with Ms Maninder Kaur, for new families, booked by the front desk from an enquiry. Removed parent booking (P-20, P-21, Appointments tab) and teacher parent meetings (T-13).
- Front desk: Enquiries + book owner appointment in one step (FD-03), owner calendar with arrived / no-show / reschedule (FD-07), Students and Student 360 without fees (FD-02, FD-04), session scheduling with clash check (FD-09), fees view-only: structure, ledger, dues (FD-10, FD-11, FD-06). Fee counter and day book removed; cash goes into the physical register.
- Parent: Pay by UPI QR with proof upload (P-24) and QR status with re-upload on rejection (P-25).
- Super admin: QR verification (A-18), Enter cash from register (A-09), My appointments with outcome and Joined → Add student (A-24), My availability (A-23), Users for all roles (A-15, replaces Therapists A-14), UPI QR in Settings, dashboard to-dos.

## v1.3 · 01 Dec 2026
- Comment on Fee counter: added enquiry logging for the front desk (FD-03 Enquiries: log a call or walk-in, follow-up date, update outcome). Every enquiry also shows in the Super Admin panel (A-03 Enquiries, with a 'Logged by' column and Convert to student).

## v1.2 · 01 Dec 2026
- Scope = User Stories v1.7 (basic version 1). Later-phase items stay visible but locked.
- Parent App: tabs Home · Fees · Sessions · Appointments · Learn. New P-22 Sessions (weekly schedule), P-23 Notifications (fee reminders, appointment updates). Home shows today's sessions, next appointment and new videos. Progress screens removed (Phase 2).
- Teacher App: tabs Today · Students · My log · Learn · Profile. New T-14 Today (self check-in/out, today's sessions, parent meetings), T-15 My attendance, T-16 Learn with Recommend to parent; T-08 Leave now shows balance by leave type and applies against the policy. Goals and session notes removed (Phase 2).
- Front Desk: fees and appointments only (FD-01 login, FD-05 fee counter, FD-06 dues list, FD-08 day book, FD-07 appointments). Check-in, enquiries, admission, help desk, visitor log and cash closing locked.
- Super Admin: added A-25 Weekly timetable, A-26 Staff attendance, A-27 Leave requests, A-28 Leave policy. Removed enquiries, discount approvals, cash closings, goal library and progress reports (locked). Add student no longer collects documents or consent.

## v1.1 · 30 Nov 2026
- Scope = User Stories v1.5.
- Admin Panel → **Super Admin Panel** (single owner role, full access). Added A-18 Discount approvals, A-19 Cash closings, A-20 Goal library, A-21 Progress reports, A-22 Learn videos, A-23 Booking settings, A-24 Appointments; A-12 now shows today's check-in/out; A-15 is Front desk users & access; A-17 is now Session expired.
- New **Front Desk Panel** (FD-01 – FD-10): today board with check-in/out, visitor log, enquiries & follow-ups, admission with discount request, appointments calendar, parent help desk, fee counter, dues call log, day book & cash closing.
- Parent App: P-16 Progress, P-17 Monthly report, P-18 Learn, P-19 Video player, P-20 Appointments, P-21 Book appointment. Tabs now Home · Fees · Progress · Learn · Profile.
- Teacher App: T-11 Goals & monthly rating, T-12 Session note, T-13 Parent meetings (new Meetings tab).
- Shared: web panel layout, tables, forms and page styles moved to `shared/` (used by two web domains); icon registry generated from data.

## v1.0 · 30 Nov 2026
- First prototype: Parent App (P-01–P-15), Teacher App (T-01–T-10), Admin Panel (A-01–A-17).
- Scope = User Stories v1.3 Phase 1. Phase 2 and Phase 3 items are visible but locked ("Coming soon").
- Draft brand: CKR-proposed logo, teal + sunrise amber palette, tagline "A ray of hope for every child".
