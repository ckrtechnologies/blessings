# Blessings — Front Desk Panel Features

- **Surface:** Front Desk Panel (`/front-desk`, Web / Tablet)
- **Role:** `front_desk`
- **Scope Summary:** Front Desk handles enquiries, interaction timelines, paper intake questionnaires, student admissions, Manpreet Ma'am's OPD & Parent-Teacher Meeting (PTM) calendar, and therapy session scheduling. **Fees and financial records are completely excluded from Front Desk** (managed solely by Super Admin).

---

## 1. Access (`FD-01`)
- Staff email + password login for Front Desk accounts created by Super Admin.

## 2. Enquiries & Interaction Timeline (`FD-03`)
- **Log New Enquiry:** Capture child name, age, parent name, mobile (`+91`), concern, source (`Walk-in`, `Phone call`, `YouTube`, `Instagram`, `Referral`), and initial note.
- **Pipeline Stages:** Filter and inline-edit each enquiry's stage:
  - `Working` · `Won` · `Lost` · `All`
- **Interaction Timeline (Descending Order):**
  - Chronological log (newest first) per enquiry with channel (`Call`, `Walk-in`, `WhatsApp`, `Note`, `OPD`, `Admission`, `Questionnaire`, `Stage`), timestamp, staff name, and note.
  - Auto-logs stage changes, OPD bookings, questionnaire saves, and admissions.
- **Search, Date Filter & Export:**
  - Search by child name, parent name, or mobile.
  - Filter by `From` – `To` date picker.
  - Export filtered enquiries to **Excel (`.csv`)** or **PDF**.
- **Direct Actions:**
  - Open **Intake Questionnaire** (`FD-12`).
  - Book **OPD** on Manpreet Ma'am's Calendar (`FD-07`).
  - **Admit** child directly as a student (`Won` / `Converted`).

## 3. Paper Intake Questionnaire (`FD-12`)
- **Paper-First Entry:** Enter details from the physical parent questionnaire form (no parent SMS/link sending).
- **Sections:**
  - Child information (name, age, gender, place, weight, height, diagnosis, last 4 digits of Aadhaar).
  - 16-condition checklist (including alert flags).
  - On-going treatment / medicines.
  - Parents' details (father & mother name, age/occupation, contact, last 4 digits of Aadhaar).
  - Attachment upload (diagnosis report photo/PDF) and signed parent declaration checkbox.

## 4. Manpreet Ma'am's Calendar (`FD-07`)
- **Full Calendar Views:**
  - **Week Timetable Grid:** Time axis × `Mon`–`Sat` columns with `< Today >` navigation.
  - **Month Calendar View:** 7-column overview; clicking any date jumps to that week's timetable.
- **Meeting Types:**
  - **OPD:** New enquiry consultations (searchable `SearchSelect` across open enquiries).
  - **PTM (Parent-Teacher Meeting):** Meetings with existing students & parents (searchable `SearchSelect` across admitted students).
- **Custom Slot Booking:** Click any `+ Free` cell (or **+ Book OPD / PTM**) with date, custom **Start time**, custom **End time**, and optional meeting note.
- **Appointment Actions:** Click any booked slot to mark **Arrived**, **Reschedule** (via visual timetable slot picker), **No-show**, or **Cancel**.

## 5. Student Admissions & Student 360 (`FD-02`, `FD-04`)
- **Front Desk Admissions (`FD-02` & `FD-03`):**
  - Front Desk solely handles admitting students (from an enquiry or via **+ Admit student** on Students).
  - Assigns admission number (`BLS-2026-XXX`), primary therapy, assigned therapist/teacher, hours/day (`1–6 hrs`), and parent login mobile.
- **Students List (`FD-02`):**
  - Search by student name, mobile, or admission number.
  - Filter by status (`Active`, `Paused`, `All`) and admission date range (`From` – `To`).
  - Export filtered students to **Excel (`.csv`)** or **PDF**.
- **Student 360 (`FD-04`):**
  - **Overview:** Therapy plan, assigned therapist, parent contact, and attendance hours summary (no fees, health/intake locked to Owner & Therapists).
  - **Schedule:** Live weekly therapy timetable.
  - **Attendance & Hours:** Monthly session logs and hours completed.
  - **Lifecycle:** Enquiry → Manpreet Ma'am meeting → Admitted → Sessions scheduled → Active status.

## 6. Teacher–Student Allocation (`FD-13`)
- **Dedicated Allocation Screen:** View all admitted students with their assigned therapies, teachers, daily hours, and weekly booked session counts.
- **Filter & Export:** Filter by teacher/therapist or search by student/parent; export allocations to **Excel (`.csv`)** or **PDF**.
- **Multi-Therapy Allocation:** Assign or update multiple therapy + teacher pairs and daily hours (`1–6 hrs`) per student.

## 7. Sessions Calendar (`FD-09`)
- **Full Calendar Views:**
  - **Week Timetable Grid** (`TIME` × `Mon`–`Sat`) and **Month View** with `< Today >` navigation.
  - Filter by **All therapists** or individual therapist/teacher.
- **Book & Manage Sessions:**
  - Click any `+ Free` cell (or **+ Book session**) to schedule a student (`SearchSelect`), therapy type, therapist/teacher, days (`Mon`–`Sat`), custom **Start time** & **End time**, room, and **Class / Assignment note**.
  - Live therapist double-booking **clash detection**.
  - Click any booked session to view details, **Edit / Reschedule**, or **Cancel session**.
- **Cross-Surface Sync:** Scheduled sessions and assignments sync to the **Parent App** and **Teacher App**.
