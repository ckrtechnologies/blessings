# Blessings — User Stories (v1.9)

- **Client:** Blessings — Center for Special Education, 251-R, Model Town, Karnal 132001 (Ms Maninder Kaur)
- **Prepared by:** CKR Technologies · first issue 01 Dec 2026 · this copy 11 Dec 2026
- **Companions:** BLUEPRINT.md v1.0 (CKR-BLS-SAD-P1) · PRD.md v1.0 · SCREEN-MAP.md v1.0 · prototype v1.5
- **Model:** therapy centre with monthly fees by hours per day; new families come via the front desk and meet the owner.

> All 97 stories are version 1 (P1). IDs are permanent and match the client Excel (User Stories v1.9). Acceptance criteria for each story are in PRD.md §9.

**How to read**
- **Type:** Common = login, users, settings · Enquiries = new-family enquiries · Students · Sessions · Fees · Appointments = owner's calendar for new parents · Learn = Blessings YouTube videos · Staff = therapist self-attendance and leave
- **Priority:** P1 = version 1 (launch)

## Summary

| Role | P1 | P2 | P3 | Total |
|---|---|---|---|---|
| Parent app | 23 | 0 | 0 | 23 |
| Therapist app | 15 | 0 | 0 | 15 |
| Front desk panel | 17 | 0 | 0 | 17 |
| Super admin panel | 42 | 0 | 0 | 42 |
| **Total** | **97** | **0** | **0** | **97** |

---

## 1. Parent app

| ID | User story | Type | Pri |
|---|---|---|---|
| S1 | As a parent, I want to log in with my mobile number and password so that only I can see my child's account. | Common | P1 |
| S14 | As a parent, I want to change my password after first login so that my account stays secure. | Common | P1 |
| S25 | As a parent, I want a home screen showing my child's fee due, today's sessions and newest videos so that I see what needs attention at a glance. | Common | P1 |
| S32 | As a parent, I want to fill the centre's General Questionnaire for Parents from a link sent by the front desk (child details, health checklist, medicines, parents' details, declaration and diagnosis report) before my meeting so that I don't have to fill a paper form at the centre. | Enquiries | P1 |
| S2 | As a parent, I want to see my child's profile and admission details so that I know the centre has correct information. | Students | P1 |
| S33 | As a parent, I want to see my child's intake and health details (conditions, medicines, allergies) and ask the centre to correct anything wrong so that therapists work with correct information. | Students | P1 |
| S10 | As a parent, I want to see my child's weekly session schedule (set by the centre's front desk) and the therapist for each session so that I can plan our visits. | Sessions | P1 |
| S11 | As a parent, I want to see my child's daily attendance and a monthly summary of hours attended against plan hours so that I can match it with the fee billed. | Sessions | P1 |
| S3 | As a parent, I want to see my child's fee plan (hours per day and monthly fee) so that I know what I am paying for. | Fees | P1 |
| S4 | As a parent, I want to see pending fees with due dates and choose how to pay (online or by QR) so that I can pay on time. | Fees | P1 |
| S9 | As a parent, I want a reminder before every fee due date, and again if it becomes overdue, so that I don't miss a payment. | Fees | P1 |
| S5 | As a parent, I want to pay online by UPI, card or net banking through the payment gateway, with the money going straight to the centre's account, so that I don't have to visit the centre to pay. | Fees | P1 |
| S6 | As a parent, I want a receipt immediately after paying online so that I have proof of payment. | Fees | P1 |
| S28 | As a parent, I want to see the centre's UPI QR code and UPI ID with the amount due, so that I can pay from any UPI app. | Fees | P1 |
| S29 | As a parent, I want to upload a screenshot or photo of my QR payment with the UTR / reference number, amount and date so that the centre can verify it. | Fees | P1 |
| S30 | As a parent, I want to see whether my QR payment is pending verification, verified or rejected (with the reason), and upload again if rejected, so that I know it has been accepted. | Fees | P1 |
| S31 | As a parent, I want a notification when my QR payment is verified or rejected so that I don't have to keep checking. | Fees | P1 |
| S7 | As a parent, I want to view and download all my receipts, including cash paid at the centre and verified QR payments, so that I can keep records or claim reimbursement. | Fees | P1 |
| S26 | As a parent, I want a clear message when an online payment fails or is pending so that I don't pay twice. | Fees | P1 |
| S18 | As a parent, I want a Learn section that shows the latest videos from the Blessings YouTube channel automatically so that I never miss new guidance. | Learn | P1 |
| S19 | As a parent, I want to filter videos by topic and search them so that I find what is relevant. | Learn | P1 |
| S20 | As a parent, I want to see videos the centre or my child's therapist has recommended for my child so that I can practise the right activities at home. | Learn | P1 |
| S21 | As a parent, I want to watch the videos inside the app so that I don't have to switch to another app. | Learn | P1 |

---

## 2. Therapist app

| ID | User story | Type | Pri |
|---|---|---|---|
| T1 | As a therapist, I want to log in with my mobile number and password so that I only see my own students. | Common | P1 |
| T9 | As a therapist, I want to change my password after first login so that my account stays secure. | Common | P1 |
| T17 | As a therapist, I want to see my profile details and log out so that I can manage my account. | Common | P1 |
| T2 | As a therapist, I want to see the list of children assigned to me so that I know whom I am working with. | Students | P1 |
| T3 | As a therapist, I want to see each child's therapy type and plan hours so that I deliver the right number of hours. | Students | P1 |
| T21 | As a therapist, I want to see each of my children's intake and health details, with alerts for seizures or fits, allergies and current medicines shown on the student and session screens, so that I can keep the child safe during sessions. | Students | P1 |
| T6 | As a therapist, I want to see today's sessions from the timetable scheduled by the front desk so that I can plan my day. | Sessions | P1 |
| T4 | As a therapist, I want to mark each session as attended, absent or cancelled with its hours so that the centre and the parent have an accurate record. | Sessions | P1 |
| T5 | As a therapist, I want to see the sessions and hours I have marked this month so that I can check my own records. | Sessions | P1 |
| T14 | As a therapist, I want to watch the Blessings YouTube videos in the app, with topic filter and search, so that I can use them in my work. | Learn | P1 |
| T15 | As a therapist, I want to recommend a video to a child's parent as a home activity so that practice continues at home. | Learn | P1 |
| T18 | As a therapist, I want to check in when I arrive and check out when I leave, with the time saved automatically, so that my own attendance is recorded. | Staff | P1 |
| T19 | As a therapist, I want to see my own attendance for the month (present, absent, on leave, hours) so that I can check my record. | Staff | P1 |
| T8 | As a therapist, I want to apply for leave with dates, leave type and a reason, and see whether it is pending, approved or rejected, so that the centre can plan around my absence. | Staff | P1 |
| T20 | As a therapist, I want to see my leave balance for each leave type as per the centre's leave policy so that I know how many days I have left. | Staff | P1 |

---

## 3. Front desk panel

| ID | User story | Type | Pri |
|---|---|---|---|
| FD1 | As a receptionist, I want to log in to the Front Desk Panel with my own account so that my work is recorded under my name. | Common | P1 |
| FD21 | As a receptionist, I want to change my password after first login so that my account stays secure. | Common | P1 |
| FD6 | As a receptionist, I want to search any child or parent by name, mobile number or admission number so that I can help them quickly. | Common | P1 |
| FD7 | As a receptionist, I want to log every call or walk-in enquiry with the parent's and child's details, age, concern and source so that no new family is missed. | Enquiries | P1 |
| FD38 | As a receptionist, I want to fill the General Questionnaire for Parents on screen from the paper copy, or send it to the parent as a link, and attach the diagnosis report, so that the owner has the child's details before the meeting. | Enquiries | P1 |
| FD8 | As a receptionist, I want to see all enquiries with a follow-up date and update their status (follow-up, appointment booked, not interested) so that every family gets a reply. | Enquiries | P1 |
| FD31 | As a receptionist, I want a Student 360 view of each child (profile, parents, therapy plan, schedule, attendance and hours, enquiry and appointment history, and status from enquiry to active, paused or left), without fee or health details, so that I can answer any everyday question. | Students | P1 |
| FD32 | As a receptionist, I want to schedule a child's therapy sessions by choosing the therapy, therapist, days and time slot, with a warning if the therapist is already booked, so that each child has a fixed timetable. | Sessions | P1 |
| FD33 | As a receptionist, I want to change or cancel a child's session slots from a given date so that the timetable stays up to date. | Sessions | P1 |
| FD34 | As a receptionist, I want a daily and weekly session board by therapist so that I can see free slots before booking. | Sessions | P1 |
| FD35 | As a receptionist, I want to see the fee structure (fee slabs by hours) so that I can answer fee questions from new parents. | Fees | P1 |
| FD36 | As a receptionist, I want to see a child's fee ledger (raised, paid by mode, balance) in read-only form so that I can tell a parent what is due. | Fees | P1 |
| FD14 | As a receptionist, I want to see the list of due and overdue fees in read-only form so that I know whom to remind. | Fees | P1 |
| FD37 | As a receptionist, I want to accept cash at the counter and note it in the physical cash register for the super admin, without recording it in the system myself, so that only the admin enters money. | Fees | P1 |
| FD30 | As a receptionist, I want to book an enquiry onto Ms Maninder Kaur's calendar by choosing a free slot, in the same step as logging the enquiry, so that new parents can meet the owner. | Appointments | P1 |
| FD22 | As a receptionist, I want to see the owner's appointment calendar by day and week so that bookings never clash. | Appointments | P1 |
| FD29 | As a receptionist, I want to reschedule or cancel an owner appointment and mark the parent as arrived or no-show so that the owner's calendar stays correct. | Appointments | P1 |

---

## 4. Super admin panel

| ID | User story | Type | Pri |
|---|---|---|---|
| A1 | As the super admin, I want to log in to the Super Admin Panel with full access to every module so that I can run the whole centre. | Common | P1 |
| SA1 | As the super admin, I want a dashboard of today's and this month's collections, pending dues, QR payments awaiting verification, active students and today's enquiry appointments so that I know the centre's position at a glance. | Common | P1 |
| SA2 | As the super admin, I want to add, edit and deactivate users of every type (therapists, front desk staff and admins) and create their logins so that only current staff can log in. | Common | P1 |
| SA8 | As the super admin, I want each role to see only its own modules, with the front desk limited to read-only fee screens and no way to record payments, so that money controls stay with me. | Common | P1 |
| A31 | As the super admin, I want to reset any parent's, therapist's, front desk or admin user's password so that anyone who forgets it can log in again. | Common | P1 |
| SA3 | As the super admin, I want to set the centre name, logo, address, receipt prefix, footer and UPI QR code / UPI ID so that receipts, apps and QR payments carry the centre's identity. | Common | P1 |
| A2 | As the super admin, I want to see every enquiry logged by the front desk, with who logged it, its status and follow-up date, so that I know how many new families are coming in. | Enquiries | P1 |
| A32 | As the super admin, I want to read the filled questionnaire and diagnosis report from each enquiry before the appointment so that I am prepared for the family. | Enquiries | P1 |
| A3 | As the super admin, I want to convert an enquiry into a student in one click, with the child's and parents' details already filled in from the questionnaire, so that nothing is typed twice. | Enquiries | P1 |
| A29 | As the super admin, I want the parent's declaration and consent (name, date, time and how it was given: link or paper) to be saved with the child's record so that the centre has proof of consent for storing the child's details. | Students | P1 |
| A33 | As the super admin, I want each child's intake and health details (conditions checklist, medicines, diagnosis, report) on the student record, visible only to me and the child's assigned therapists, so that sensitive information stays private. | Students | P1 |
| SA18 | As the super admin, I want to add a child with parent details, from an enquiry or directly, so that the child is registered at the centre. | Students | P1 |
| A4 | As the super admin, I want each child to get an automatic admission number so that every student has a unique ID. | Students | P1 |
| A8 | As the super admin, I want the parent's app login to be created automatically when I add a child so that the parent can start using the app right away. | Students | P1 |
| A9 | As the super admin, I want to set a child as active, paused or discharged so that fees are raised only for active children. | Students | P1 |
| A10 | As the super admin, I want to search and filter children by name, admission number, therapist or status so that I find records quickly. | Students | P1 |
| A28 | As the super admin, I want to manage the list of therapy types the centre offers so that new therapies can be added without a developer. | Students | P1 |
| A6 | As the super admin, I want to assign one or more therapy types, each with its therapist, to a child so that the front desk can schedule the sessions. | Sessions | P1 |
| A27 | As the super admin, I want to see and, if needed, edit the weekly session timetable scheduled by the front desk so that I stay in control of the schedule. | Sessions | P1 |
| A30 | As the super admin, I want a monthly attendance report per child (hours attended against plan hours, as marked by therapists) so that fee queries are easy to settle. | Sessions | P1 |
| A13 | As the super admin, I want to manage the fee slabs (1 hr to 6 hrs, in half-hour steps) so that prices can be updated without a developer. | Fees | P1 |
| A7 | As the super admin, I want to assign a fee slab and an optional discount to each child so that the correct fee is charged. | Fees | P1 |
| A14 | As the super admin, I want fees to be raised automatically for every active child each billing cycle so that dues are never missed. | Fees | P1 |
| A18 | As the super admin, I want online gateway payments to be marked paid automatically so that I don't have to reconcile them by hand. | Fees | P1 |
| SA4 | As the super admin, I want online payments to settle directly into the centre's bank account so that money never passes through a third party. | Fees | P1 |
| A15 | As the super admin, I want to enter cash payments from the front desk's cash register (child, amount, date, register page no.) and other offline payments so that all collections are in one system and the parent sees them in the app. | Fees | P1 |
| SA26 | As the super admin, I want a queue of QR payment proofs uploaded by parents (screenshot, UTR, amount, date, child) so that I can check each one against the bank. | Fees | P1 |
| SA27 | As the super admin, I want to verify a QR payment, which marks the fee paid and creates a receipt, or reject it with a reason the parent can see, so that only real payments are counted. | Fees | P1 |
| A16 | As the super admin, I want every payment (online, verified QR or cash) to create a numbered receipt so that receipts are consistent and traceable. | Fees | P1 |
| A17 | As the super admin, I want to see, download or reprint any receipt so that I can give a parent a copy. | Fees | P1 |
| A21 | As the super admin, I want to see a child's full fee ledger (raised, paid, balance) so that I can answer parent queries. | Fees | P1 |
| A19 | As the super admin, I want a list of pending and overdue fees, showing payments awaiting QR verification separately, so that I follow up with the right parents. | Fees | P1 |
| A24 | As the super admin, I want fee reminders to go to parents before the due date and when overdue so that collections improve. | Fees | P1 |
| A20 | As the super admin, I want a daily and monthly collection report by payment mode (online, UPI QR, cash, other), exportable to Excel, so that accounts can be closed easily. | Fees | P1 |
| SA16 | As the super admin, I want to set my availability for new-parent appointments (days, time slots, slot length, blocked dates) so that the front desk can only book real free slots. | Appointments | P1 |
| SA17 | As the super admin, I want to see the enquiry appointments booked on my calendar with the parent's and child's details, and mark each as attended, joined or not interested, so that I can prepare and track conversions. | Appointments | P1 |
| SA14 | As the super admin, I want new videos from the Blessings YouTube channel to appear in the app automatically, and to tag by topic, pin or hide any video, so that parents and therapists see the right content. | Learn | P1 |
| SA15 | As the super admin, I want to recommend a video to a specific child's parent as a home activity so that practice continues at home. | Learn | P1 |
| SA19 | As the super admin, I want a daily staff attendance board showing who has checked in, who is late and who is absent so that I know who is at the centre. | Staff | P1 |
| SA20 | As the super admin, I want a monthly staff attendance report with Excel export so that salaries can be worked out correctly. | Staff | P1 |
| SA21 | As the super admin, I want to approve or reject leave requests from therapists, with an optional note, so that leave is always my decision. | Staff | P1 |
| SA22 | As the super admin, I want to set the leave policy (leave types, days allowed per year and rules such as notice needed) so that leave balances are worked out automatically. | Staff | P1 |

## 5. Not included in this phase

- Parent app: booking appointments from the app (S22–S24, S27) · multiple children per login (S8) · admission enquiry from the app (S12) · progress, session notes and monthly reports (S13, S15–S17) · OTP login.
- Therapist app: parent meetings (T13) · session notes (T7) · progress goals and ratings.
- Front desk: logging fees, receipts and day book (FD11, FD12, FD16) · check-in/check-out of children · parent help desk (FD18, FD19) · visitor log · cash closing · WhatsApp receipts.
- Super admin: separate therapist accounts story (A12, merged into SA2) · documents vault · refunds and receipt cancellation · GST invoices and Tally · multi-branch.

<!-- signoff: client=Blessings — Center for Special Education; name=Ms Maninder Kaur; role=Owner; ckr_name=Chandan Mallik; ckr_role=Co-Founder & CTO; date=11 Dec 2026 -->
