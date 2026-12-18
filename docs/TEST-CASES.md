# Blessings — Test Cases (UAT) v1.0

- **Prepared by:** CKR Technologies · 11 Dec 2026
- **Source:** generated from the acceptance criteria in `PRD.md` §9 (one test case per AC — never edited independently; change the AC first)
- **Use:** this is the UAT instrument. The client signs it at UAT; the Production milestone (10%) is released against it.
- **Environment:** staging (`/staging`), gateway in test mode, SMS to the client's test numbers.

**Test data to prepare before UAT**
1. Owner, one admin (Fees & reports), two front desk users, three therapists, ten students across slabs, two paused students.
2. Owner availability for the UAT week; two blocked dates.
3. Gateway test keys; a test UPI screenshot set with valid and invalid UTRs.
4. Three enquiries in each status; one questionnaire link already used.

**Layer** — API: automated in CI (Jest + Supertest) and also checked manually here · Flow: automated end-to-end (Maestro for apps, Playwright for web) and checked here · Manual: checked here only.


## 1. Parent app

| TC | Story | Screen | Precondition | Steps | Expected result | Layer | Result |
|---|---|---|---|---|---|---|---|
| TC-S1-1 | S1 | P-02 | A parent account exists | The parent enters the registered mobile number and correct password | The Home screen opens for their child | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-S1-2 | S1 | P-02 | A wrong password | The parent taps Log in | "Mobile number or password is incorrect" shows under the form and no session is created | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-S1-3 | S1 | P-02 | 5 failed attempts in 15 minutes | The parent tries again | Login is blocked for 15 minutes with that message shown | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-S1-4 | S1 | P-02 | A valid session | The app is reopened | The Splash screen routes straight to Home without asking for the password | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-S14-1 | S14 | P-03 | A parent logs in with the temporary password sent by SMS | Login succeeds | Set New Password opens and Home cannot be reached until a new password is saved | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-S14-2 | S14 | P-03 | The new password has fewer than 8 characters or does not match the confirmation | Save is tapped | The field shows the error and nothing is saved | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-S14-3 | S14 | P-03 | A logged-in parent | They change their password from the drawer with the correct current password | The change is confirmed and other sessions are signed out | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-S25-1 | S25 | P-04 | A fee is due | Home opens | A card shows the total due in ₹ with the due date and a Pay now button | Manual | ☐ Pass ☐ Fail |
| TC-S25-2 | S25 | P-04 | No fee is due | Home opens | The fee card shows "All fees paid" and no Pay button | Manual | ☐ Pass ☐ Fail |
| TC-S25-3 | S25 | P-04 | Sessions are scheduled today | Open the screen | Home lists them with time, therapy and therapist; given none, it shows "No sessions today" | Manual | ☐ Pass ☐ Fail |
| TC-S25-4 | S25 | P-04 | New videos were synced | Open the screen | Home shows the newest Learn videos in a row that opens the player | Manual | ☐ Pass ☐ Fail |
| TC-S32-1 | S32 | P-26 | The front desk sent a questionnaire link | The parent opens it within 7 days | The questionnaire opens without login, showing the centre name and the child's name pre-filled | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-S32-2 | S32 | P-26 | The declaration box is not ticked | Submit is tapped | Submission is blocked with "Please tick the declaration" | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-S32-3 | S32 | P-26 | All required fields are filled and the declaration is ticked | Submit is tapped | A thank-you screen shows the meeting date and time, and the enquiry's questionnaire status becomes "Filled · link" | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-S32-4 | S32 | P-26 | The link was already used or is older than 7 days | It is opened | A "This link has expired" page shows the centre's phone numbers | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-S2-1 | S2 | P-13 | A logged-in parent | Child profile opens | It shows the child's name, admission number, age, therapy types with therapists, hours per day and date of joining | Manual | ☐ Pass ☐ Fail |
| TC-S33-1 | S33 | P-13 | The child has an intake record | Child profile opens | It shows diagnosis, weight and height, the "yes" issues, medicines and any health alerts | Manual | ☐ Pass ☐ Fail |
| TC-S33-2 | S33 | P-13 | The parent taps Request a correction and sends a note | Open the screen | The note reaches the super admin and the parent sees "Correction request sent" | Manual | ☐ Pass ☐ Fail |
| TC-S10-1 | S10 | P-22 | The front desk has scheduled slots | Sessions opens | The week shows each day's sessions with time, therapy, therapist and room | Manual | ☐ Pass ☐ Fail |
| TC-S10-2 | S10 | P-22 | The timetable changes from a date | Sessions is opened after that date | The new slots are shown | Manual | ☐ Pass ☐ Fail |
| TC-S11-1 | S11 | P-12 | Therapists have marked sessions | Attendance opens | Each day shows Attended, Absent or Cancelled with hours | Manual | ☐ Pass ☐ Fail |
| TC-S11-2 | S11 | P-12 | A month is selected | Open the screen | A summary shows hours attended against plan hours (working days × hours per day) for that month | Manual | ☐ Pass ☐ Fail |
| TC-S3-1 | S3 | P-05 | A child on a fee slab | Fees opens | It shows hours per day, slab fee, discount and the net monthly fee | Manual | ☐ Pass ☐ Fail |
| TC-S4-1 | S4 | P-05 | Unpaid fees exist | Fees opens | Each shows month, amount, due date and status (Due, Overdue, Part paid, Pending verification) | Manual | ☐ Pass ☐ Fail |
| TC-S4-2 | S4 | P-05 | A fee is due | Open the screen | Two actions are shown: Pay online and Pay by QR | Manual | ☐ Pass ☐ Fail |
| TC-S4-3 | S4 | P-05 | A fee is pending QR verification | Open the screen | No Pay buttons show for that fee and the status reads "Pending verification" | Manual | ☐ Pass ☐ Fail |
| TC-S9-1 | S9 | P-23 | A fee due on the 10th | The reminder job runs 3 days before and on the due date | The parent receives a push notification and an SMS with the amount | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-S9-2 | S9 | P-23 | The fee is still unpaid after the due date | Open the screen | An overdue reminder is sent every 7 days until it is paid | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-S9-3 | S9 | P-23 | The fee is paid | Open the screen | No further reminders are sent for it | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-S5-1 | S5 | P-06 | A due fee | The parent taps Pay online | A gateway checkout opens for the exact amount set by the server (the app never sends an amount) | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-S5-2 | S5 | P-06 | The gateway confirms the payment and the webhook is verified | Open the screen | The fee shows Paid within 1 minute and Payment Successful shows the receipt number | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-S5-3 | S5 | P-06 | The payment succeeds | Open the screen | The money is settled to the centre's own merchant account (no CKR account in the flow) | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-S6-1 | S6 | P-07 | An online payment is captured | Open the screen | A numbered receipt (BLS/2026-27/NNNN) is created and can be opened as a PDF from Payment Successful | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-S28-1 | S28 | P-24 | A due fee | Pay by QR opens | The centre's UPI QR code is shown with the exact amount, the payee name and the UPI ID | Manual | ☐ Pass ☐ Fail |
| TC-S28-2 | S28 | P-24 | The parent taps the UPI ID | Open the screen | It is copied and "UPI ID copied" shows | Manual | ☐ Pass ☐ Fail |
| TC-S29-1 | S29 | P-24 | No screenshot is attached | Submit for verification is tapped | "Add the payment screenshot" shows and nothing is sent | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-S29-2 | S29 | P-24 | The UTR is not 12 digits | Open the screen | "UTR / reference number has 12 digits" shows | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-S29-3 | S29 | P-24 | A UTR already used on another payment | Submitted | The server refuses it with "This UTR has already been used" | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-S29-4 | S29 | P-24 | A valid screenshot and UTR | Submitted | The fee status becomes "Pending verification" and the QR status screen opens | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-S30-1 | S30 | P-25 | QR proofs were uploaded | QR payments opens | Each shows month, amount, UTR, upload time and status (Pending, Verified, Rejected) | Manual | ☐ Pass ☐ Fail |
| TC-S30-2 | S30 | P-25 | A proof was rejected | Open the screen | The reason is shown with an Upload again button that opens Pay by QR for the same fee | Manual | ☐ Pass ☐ Fail |
| TC-S31-1 | S31 | P-23 | The super admin verifies or rejects a proof | Open the screen | The parent gets a push notification within 1 minute saying which, with the reason when rejected | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-S7-1 | S7 | P-10 | Payments in any mode | Receipts opens | Every receipt is listed with number, date, month, amount and mode (Online, UPI QR, Cash, Cheque, Transfer) | Manual | ☐ Pass ☐ Fail |
| TC-S7-2 | S7 | P-10 | The parent opens a receipt | Open the screen | The PDF can be viewed and shared or downloaded | Manual | ☐ Pass ☐ Fail |
| TC-S26-1 | S26 | P-08 | The gateway reports a failure | Open the screen | Payment Failed shows the reason, the fee stays Due and a Try again button is shown | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-S26-2 | S26 | P-08 | The gateway reports pending | Open the screen | Payment Pending says "Do not pay again" and the status updates when the webhook or nightly re-check confirms | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-S18-1 | S18 | P-18 | The video sync has run | Learn opens | The latest channel videos appear newest first, with pinned videos at the top and hidden videos excluded | Manual | ☐ Pass ☐ Fail |
| TC-S19-1 | S19 | P-18 | Topic chips and a search box | A topic is chosen or text is typed | The list shows only matching videos; with no match, "No videos found" shows | Manual | ☐ Pass ☐ Fail |
| TC-S20-1 | S20 | P-18 | The centre or a therapist recommended videos for the child | Open the screen | A "Recommended for <child>" row shows them with who recommended each | Manual | ☐ Pass ☐ Fail |
| TC-S21-1 | S21 | P-19 | A video is tapped | Open the screen | It plays inside the app (YouTube player) with title and description, without opening another app | Manual | ☐ Pass ☐ Fail |

## 2. Therapist app

| TC | Story | Screen | Precondition | Steps | Expected result | Layer | Result |
|---|---|---|---|---|---|---|---|
| TC-T1-1 | T1 | T-02 | A therapist account is active | The therapist logs in with mobile and password | Today opens | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-T1-2 | T1 | T-02 | The account is deactivated | Login is attempted | "Your account is inactive. Contact the centre" shows | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-T9-1 | T9 | T-03 | A first login with the temporary password | Open the screen | Set New Password must be completed before Today opens | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-T9-2 | T9 | T-03 | The correct current password | A new password is saved from Profile | The change is confirmed | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-T17-1 | T17 | T-09 | A logged-in therapist | Profile opens | It shows name, mobile, speciality and app version, and Log out ends the session after confirmation | Manual | ☐ Pass ☐ Fail |
| TC-T2-1 | T2 | T-04 | Children are assigned to the therapist | Students opens | Only those children are listed; another therapist's children are never returned by the API | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-T3-1 | T3 | T-04 | A child in the list | Open the screen | Each row shows the therapy types assigned to this therapist and the child's hours per day | Manual | ☐ Pass ☐ Fail |
| TC-T21-1 | T21 | T-05 | A child with Fits, Seizures or Food Allergy marked Yes | Open the screen | A red health alert shows on the child's row in Today and at the top of Student detail | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-T21-2 | T21 | T-05 | A child assigned to the therapist | Student detail opens | Diagnosis, "yes" issues, medicines and the diagnosis report are shown | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-T21-3 | T21 | T-05 | A child not assigned to the therapist | Their health record is requested | The API returns 403 | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-T6-1 | T6 | T-14 | The timetable has sessions for today | Today opens | Sessions are listed in time order with child, therapy and room; given none, "No sessions today" shows | Manual | ☐ Pass ☐ Fail |
| TC-T4-1 | T4 | T-06 | A session today | The therapist marks Attended | Hours default to the slot length and can be changed in 0.5-hour steps before saving | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-T4-2 | T4 | T-06 | Absent or Cancelled is chosen | Open the screen | Hours are saved as 0 | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-T4-3 | T4 | T-06 | A session already marked | It is opened again the same day | The mark can be edited; after the day ends it is read-only for the therapist | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-T5-1 | T5 | T-07 | Marked sessions this month | My log opens | It lists each day with sessions and hours, and the month total | Manual | ☐ Pass ☐ Fail |
| TC-T14-1 | T14 | T-16 | Synced videos | Learn opens | Videos can be filtered by topic and searched, and play inside the app | Manual | ☐ Pass ☐ Fail |
| TC-T15-1 | T15 | T-16 | A video | The therapist taps Recommend and picks one of their children | The recommendation is saved and the parent sees it in Learn with a push notification | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-T18-1 | T18 | T-14 | The therapist has not checked in today | Check in is tapped | The server time is saved and shown; after the policy late time it is marked Late | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-T18-2 | T18 | T-14 | Checked in | Check out is tapped | The check-out time and total hours are saved; a second check-in the same day is not allowed | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-T19-1 | T19 | T-15 | A month | My attendance opens | Each day shows Present, Late, Absent or On leave with check-in and check-out times, and monthly totals | Manual | ☐ Pass ☐ Fail |
| TC-T8-1 | T8 | T-08 | Leave types from the policy | The therapist submits dates, type and reason | A request is created as Pending and the owner is notified | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-T8-2 | T8 | T-08 | The requested days exceed the balance or break the notice rule | Open the screen | The form shows the error and does not submit | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-T8-3 | T8 | T-08 | The owner decides | Open the screen | The request shows Approved or Rejected with the note, and the therapist gets a push notification | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-T20-1 | T20 | T-08 | A leave policy | Open the screen | The Leave screen shows remaining days per leave type for the current year (allowed − approved) | Manual | ☐ Pass ☐ Fail |

## 3. Front desk panel

| TC | Story | Screen | Precondition | Steps | Expected result | Layer | Result |
|---|---|---|---|---|---|---|---|
| TC-FD1-1 | FD1 | FD-01 | A front desk account | It logs in | The panel opens on Enquiries with only front desk menus visible | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-FD1-2 | FD1 | FD-01 | A therapist or parent account | It tries to log in to the panel | Access is refused | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-FD21-1 | FD21 | FD-01 | A first login with a temporary password | Open the screen | A Set new password form must be completed before any panel page opens | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-FD6-1 | FD6 | FD-02 | The search box | A name, mobile number or admission number is typed | Matching children and parents appear as they type (minimum 2 characters) | Manual | ☐ Pass ☐ Fail |
| TC-FD7-1 | FD7 | FD-03 | The New enquiry form | Child name, age, parent name and mobile are filled | Save creates an enquiry with status New, source, concern and "logged by" the receptionist | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-FD7-2 | FD7 | FD-03 | A required field is missing or the mobile is not 10 digits | Open the screen | Save is blocked with the field error | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-FD7-3 | FD7 | FD-03 | A mobile number that already has an open enquiry | Open the screen | A warning shows the existing enquiry before saving | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-FD38-1 | FD38 | FD-12 | An enquiry | The receptionist chooses Type from the paper form, fills it and ticks the declaration | The questionnaire is saved with consent method "paper" and status "Filled · paper" | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-FD38-2 | FD38 | FD-12 | Send link to parent | Send link is tapped | An SMS with a one-time link (valid 7 days) goes to the parent and the status becomes "Link sent" | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-FD38-3 | FD38 | FD-12 | The questionnaire is saved | Open the screen | The receptionist can no longer open its health details (status only) | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-FD38-4 | FD38 | FD-12 | A diagnosis report up to 10 MB (PDF or image) | Open the screen | It is attached; larger files are refused with a message | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-FD8-1 | FD8 | FD-03 | Enquiries exist | Open the screen | The list can be filtered by To follow up, Appointment booked and All, and searched by child, parent or phone | Manual | ☐ Pass ☐ Fail |
| TC-FD8-2 | FD8 | FD-03 | An open enquiry | It is marked Follow-up (with a date) or Not interested | The status and follow-up date update | Manual | ☐ Pass ☐ Fail |
| TC-FD31-1 | FD31 | FD-04 | A student | Student 360 opens | It shows overview, schedule, attendance and hours, and the lifecycle (enquiry → appointment → admitted → active/paused/left) | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-FD31-2 | FD31 | FD-04 | The front desk role | Open the screen | The API response for Student 360 contains no fee amounts and no health fields | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-FD32-1 | FD32 | FD-09 | A child, therapy, therapist, days and start time | The slot does not overlap any of the therapist's slots | Save creates the weekly slots and they appear in the therapist and parent apps | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-FD32-2 | FD32 | FD-09 | The slot overlaps | Open the screen | The clash message names the other child and time and Save is disabled; the API also returns 409 if called directly | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-FD33-1 | FD33 | FD-09 | An existing slot | It is changed or cancelled from a chosen date | Earlier dates keep the old slot and later dates show the change | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-FD34-1 | FD34 | FD-09 | A weekday | The session board opens | Each therapist's sessions for that day are shown with booked hours and free time | Manual | ☐ Pass ☐ Fail |
| TC-FD35-1 | FD35 | FD-10 | Fee slabs are set | Fee structure opens | All slabs are listed read-only with a "View only" label | Manual | ☐ Pass ☐ Fail |
| TC-FD36-1 | FD36 | FD-11 | A child | Fee ledger opens | Fees raised, payments by mode and balance are shown read-only; cash payments show their register reference and receipt number | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-FD36-2 | FD36 | FD-11 | The front desk role | Any payment-recording endpoint is called | The API returns 403 | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-FD14-1 | FD14 | FD-06 | Unpaid fees | Dues opens | Children with dues are listed with amount, status and days overdue, filterable by Due and Overdue, with no payment actions | Manual | ☐ Pass ☐ Fail |
| TC-FD37-1 | FD37 | FD-11 | Cash is accepted at the counter and written in the register | The super admin enters that line | The child's ledger shows that cash payment with its register reference and receipt number; until then nothing is shown in the system | Manual | ☐ Pass ☐ Fail |
| TC-FD30-1 | FD30 | FD-03 | The owner's availability | Booking from an enquiry | Only free slots on the owner's available days are offered; booked and blocked slots are hidden | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-FD30-2 | FD30 | FD-03 | A slot is booked | Open the screen | The enquiry status becomes Appointment booked and the parent gets an SMS with the date and time | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-FD30-3 | FD30 | FD-03 | Two users book the same slot at the same moment | Open the screen | Only the first succeeds and the second gets "This slot was just taken" | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-FD22-1 | FD22 | FD-07 | Owner appointments | The calendar opens | The week view shows each day's appointments with time, child and status, and days the owner is unavailable are marked | Manual | ☐ Pass ☐ Fail |
| TC-FD29-1 | FD29 | FD-07 | A booked appointment | Reschedule picks a new free slot | The appointment moves and the parent gets an SMS | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-FD29-2 | FD29 | FD-07 | A booked appointment | Cancel, Arrived or No-show is chosen | The status updates and a cancelled slot becomes free again | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |

## 4. Super admin panel

| TC | Story | Screen | Precondition | Steps | Expected result | Layer | Result |
|---|---|---|---|---|---|---|---|
| TC-A1-1 | A1 | A-01 | The owner account | It logs in | The Dashboard opens with every module in the sidebar | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A1-2 | A1 | A-01 | The access token expires and refresh fails | Open the screen | Session Expired shows and the user returns to login without losing the page they were on | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-SA1-1 | SA1 | A-02 | Today's data | The Dashboard opens | It shows collections today and this month (by mode), pending dues, QR proofs waiting with total, today's offline (cash/cheque/transfer) entries with total, active students and today's appointments | Manual | ☐ Pass ☐ Fail |
| TC-SA2-1 | SA2 | A-15 | Add user with role Admin, Front desk or Therapist and a 10-digit mobile | Open the screen | The login is created with a temporary password sent by SMS | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-SA2-2 | SA2 | A-15 | A user is deactivated | Open the screen | Their next request is refused and they cannot log in; their past records stay | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-SA8-1 | SA8 | A-15 | Each role | Open the screen | The API enforces the access matrix in AUTH-MATRIX.md on every endpoint, not only by hiding menus | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-SA8-2 | SA8 | A-15 | The front desk role | Open the screen | No endpoint that records, verifies or edits money accepts its token (403) | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A31-1 | A31 | A-15 | Any user | Reset password is chosen | A new temporary password is sent by SMS and the user must change it at next login | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-SA3-1 | SA3 | A-16 | Settings | The centre name, logo, address, receipt prefix, footer, UPI ID and QR image are saved | New receipts and the parent app QR screen use them | Manual | ☐ Pass ☐ Fail |
| TC-A2-1 | A2 | A-03 | Enquiries from any user | Enquiries opens | Each shows child, parent, concern, source, logged by, date, status and questionnaire status, filterable by status | Manual | ☐ Pass ☐ Fail |
| TC-A32-1 | A32 | A-19 | An enquiry with a filled questionnaire | The owner opens it | All questionnaire sections, the report and the consent record are shown | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A32-2 | A32 | A-19 | The owner opens a questionnaire | Open the screen | The read is written to the audit log | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A3-1 | A3 | A-03 | An enquiry marked Joined | Convert is chosen | Add student opens with child, issues, medicines, father, mother and consent pre-filled from the questionnaire | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-A3-2 | A3 | A-03 | The admission is saved | Open the screen | The enquiry status becomes Converted and links to the new student | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-A29-1 | A29 | A-04 | A questionnaire saved by link or paper | Open the screen | A consent record stores who gave it, date, time, method and the declaration text version | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A29-2 | A29 | A-04 | No consent record | Open the screen | The API refuses to save health fields for that child | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A33-1 | A33 | A-06 | A student | The Intake & health tab opens | The conditions checklist, medicines, diagnosis and report are shown | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A33-2 | A33 | A-06 | The admin (limited), front desk or an unassigned therapist role | Open the screen | Health fields are not returned by the API | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-SA18-1 | SA18 | A-04 | The Add student form | Required fields (child name, date of birth, gender, login mobile, at least one therapy, fee slab) are filled | The student is created as Active | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-SA18-2 | SA18 | A-04 | A required field is missing | Open the screen | Save is blocked with the field error | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A4-1 | A4 | A-04 | A new student | Open the screen | An admission number BLS-YYYY-NNN is generated in sequence and never reused | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A8-1 | A8 | A-04 | A student is saved | Open the screen | A parent login is created on the login mobile and a temporary password is sent by SMS; if that mobile already has a parent login, the save is refused (one child per login in version 1) | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A9-1 | A9 | A-06 | A student | Status is changed to Paused or Discharged | No new monthly fee is raised for them from the next cycle; Active resumes fees | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A10-1 | A10 | A-05 | Students | Open the screen | The list can be searched by name or admission number and filtered by therapist and status, with an Excel export | Manual | ☐ Pass ☐ Fail |
| TC-A28-1 | A28 | A-13 | Therapy types | One is added, renamed or deactivated | It appears or disappears in assignment and scheduling lists; deactivated types stay on past records | Manual | ☐ Pass ☐ Fail |
| TC-A6-1 | A6 | A-04 | A student | Therapies are assigned each with a therapist | Those therapists see the child in their app and the front desk can schedule only those therapy-therapist pairs | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A27-1 | A27 | A-25 | The weekly timetable | The owner edits a slot | The same clash rule as the front desk applies and the change is logged with who made it | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A30-1 | A30 | A-12 | A month | The attendance report opens | Each child shows hours attended, plan hours and the gap, exportable to Excel | Manual | ☐ Pass ☐ Fail |
| TC-A13-1 | A13 | A-07 | Fee slabs from 1 to 6 hours in 0.5-hour steps | A slab fee is changed with an effective month | Fees raised from that month use the new amount; earlier fees are unchanged | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A7-1 | A7 | A-04 | A student | A slab and a monthly discount are set | The next fee raised = slab fee − discount; the discount cannot exceed the slab fee | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A14-1 | A14 | A-08 | Active students | The monthly job runs on the 1st at 6:00 am IST | Exactly one fee per active student is raised with due date the 10th (configurable) | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A14-2 | A14 | A-08 | The job runs twice for the same month | Open the screen | No duplicate fees are created | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A18-1 | A18 | A-10 | A verified gateway webhook for payment.captured | Open the screen | The matching fee becomes Paid (or Part paid), a payment row and a receipt are created, and a repeated webhook creates nothing new | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A18-2 | A18 | A-10 | A webhook with a bad signature | Open the screen | It is rejected with 400 and nothing changes | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A18-3 | A18 | A-10 | A missed webhook | The nightly re-check runs | Captured payments from the last 48 hours are settled | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-SA4-1 | SA4 | A-16 | The gateway keys in Settings belong to the centre's merchant account | Open the screen | Every order is created on that account and settles to the centre's bank | Manual | ☐ Pass ☐ Fail |
| TC-A15-1 | A15 | A-09 | Cash register lines | The owner selects a line and saves with mode, amount, date and register reference | A payment and receipt are created and the line shows Entered | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-A15-2 | A15 | A-09 | The amount is less than the balance | Open the screen | The fee becomes Part paid and the remaining balance stays due | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-A15-3 | A15 | A-09 | The same register reference is entered twice | Open the screen | The second save is refused | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-A15-4 | A15 | A-09 | Mode Cheque or Bank transfer | Open the screen | A reference number is required | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-SA26-1 | SA26 | A-18 | Uploaded QR proofs | QR verification opens | Pending proofs are listed with child, month, amount, UTR, app, paid-on date and the screenshot | Manual | ☐ Pass ☐ Fail |
| TC-SA27-1 | SA27 | A-18 | A pending proof | Verify is chosen | The fee is settled, a receipt is created and the parent is notified | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-SA27-2 | SA27 | A-18 | A pending proof | Reject is chosen | A reason is required, the fee returns to Due and the parent sees the reason | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-SA27-3 | SA27 | A-18 | A proof was already decided | Open the screen | It cannot be verified or rejected again | Maestro / Playwright flow + manual | ☐ Pass ☐ Fail |
| TC-A16-1 | A16 | A-10 | Any payment is recorded (gateway, verified QR, cash, cheque, transfer) | Open the screen | Exactly one receipt with the next number in the financial-year series is created; numbers are never reused | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A17-1 | A17 | A-10 | Receipts | Open the screen | The list can be searched and filtered by mode and date, and any receipt can be viewed, downloaded as PDF or printed | Manual | ☐ Pass ☐ Fail |
| TC-A21-1 | A21 | A-06 | A student | The Fees tab opens | All fees raised, payments by mode with receipt numbers and the running balance are shown | Manual | ☐ Pass ☐ Fail |
| TC-A19-1 | A19 | A-08 | Unpaid fees | Open the screen | Dues lists due and overdue amounts, with fees awaiting QR verification in a separate group not counted as overdue | Manual | ☐ Pass ☐ Fail |
| TC-A24-1 | A24 | A-08 | Reminder settings | Open the screen | Reminders go 3 days before due, on the due date and every 7 days overdue; the owner can send a manual reminder to one parent from Dues | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-A20-1 | A20 | A-11 | A date range | The collection report opens | Totals by mode (Online, UPI QR, Cash, Other) and by day are shown and can be exported to Excel; totals match the receipts | Manual | ☐ Pass ☐ Fail |
| TC-SA16-1 | SA16 | A-23 | Availability days, slots, slot length and blocked dates are saved | Open the screen | The front desk booking only offers those slots; a blocked date offers none | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-SA17-1 | SA17 | A-24 | Appointments on the owner's calendar | Open the screen | The list shows date, time, child, parent, enquiry source and questionnaire status, and each can be marked Attended, Joined or Not interested | Manual | ☐ Pass ☐ Fail |
| TC-SA17-2 | SA17 | A-24 | Joined is chosen | Open the screen | Add student opens pre-filled from that enquiry | Manual | ☐ Pass ☐ Fail |
| TC-SA14-1 | SA14 | A-22 | The channel ID in Settings | The sync job runs every 6 hours | New channel videos are added with title, thumbnail and date | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-SA14-2 | SA14 | A-22 | The owner tags a topic, pins or hides a video | Open the screen | Both apps reflect it on the next load | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-SA15-1 | SA15 | A-22 | A video | The owner recommends it to a child | The parent sees it under Recommended with "Recommended by the centre" | Manual | ☐ Pass ☐ Fail |
| TC-SA19-1 | SA19 | A-26 | Today | Staff attendance opens | Each therapist shows Checked in (time), Late, Absent or On leave | Manual | ☐ Pass ☐ Fail |
| TC-SA20-1 | SA20 | A-26 | A month | Open the screen | The staff report shows present, late, absent and leave days and hours per therapist, exportable to Excel | Manual | ☐ Pass ☐ Fail |
| TC-SA21-1 | SA21 | A-27 | A pending leave request | The owner approves or rejects with an optional note | The balance updates on approval and the therapist is notified | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |
| TC-SA22-1 | SA22 | A-28 | Leave types with days per year, notice days and late-after time are saved | Open the screen | Therapist balances and late marks use the new values from the next request or check-in | API (Jest + Supertest) + manual | ☐ Pass ☐ Fail |

## 5. Cross-cutting checks (every release)

| TC | Check | Expected | Result |
|---|---|---|---|
| X-01 | Duplicate gateway webhook replayed 3 times | One payment, one receipt | ☐ Pass ☐ Fail |
| X-02 | Front desk token on every money endpoint (offline payment, verify, reject, fee slab, discount) | 403 on all | ☐ Pass ☐ Fail |
| X-03 | Therapist token on another therapist's child (detail, health, attendance) | 403 | ☐ Pass ☐ Fail |
| X-04 | Parent token on another child's fees/receipts | 403 | ☐ Pass ☐ Fail |
| X-05 | Health record read by owner | Row written in audit log with user and time | ☐ Pass ☐ Fail |
| X-06 | Every app form on a 360 dp Android (3-button nav) with the last field focused | Field and CTA visible above the keyboard | ☐ Pass ☐ Fail |
| X-07 | Every app screen on notched iPhone and 360 dp Android | Nothing under system bars, no double gap | ☐ Pass ☐ Fail |
| X-08 | Airplane mode on each app tab | Offline state with retry, no crash | ☐ Pass ☐ Fail |
| X-09 | Amounts and dates across apps and panels | ₹1,29,999 format; 12 Mar 2026 dates | ☐ Pass ☐ Fail |
| X-10 | Restore last night's backup to staging | Complete within 4 hours, data matches | ☐ Pass ☐ Fail |

**Total: 164 test cases from acceptance criteria + 10 cross-cutting checks.**

## 6. UAT sign-off

UAT is passed when every test case above is marked Pass, or open items are only cosmetic and listed below with a fix date. Defects found are logged with the TC number.

| Open item | TC | Severity | Fix by |
|---|---|---|---|
| | | | |
