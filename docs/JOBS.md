# Blessings — Background Jobs v1.0

BullMQ + Redis, run by a separate PM2 process `blessings-worker` (`apps/api/src/worker.js`). Repeatable jobs use **Asia/Kolkata** cron. Every run writes a row to `jobs_log (name, started_at, finished_at, ok, summary)`. All jobs are idempotent: running twice never duplicates fees, reminders or receipts.

| Job | Schedule (IST) | What it does | Idempotency | Stories |
|---|---|---|---|---|
| `fees.monthly` | 1st of month 06:00 | Raise one fee per active student: slab (latest `effective_from ≤ month`) − discount − available credit; `due_on` = day `settings.fees.due_day` | `UNIQUE (student_id, month)` + `ON CONFLICT DO NOTHING` | A14, BR-01 |
| `fees.overdue` | daily 00:15 | `due → overdue` where `due_on < today` (skips `awaiting_verification`) | status-guarded update | BR-04 |
| `fees.reminders` | daily 09:30 | Push + SMS: 3 days before due, on due date, every 7 days overdue; skip paid / awaiting verification | `notifications` row per (fee, kind, date) checked first | S9, A24 |
| `payments.webhook` | on event | Process a stored webhook event (INTEGRATIONS §1) | `UNIQUE (source, ref)` on payments | A18 |
| `payments.recheck` | daily 02:30 | Fetch last 48 h of gateway payments, settle missing ones, mark stale `created` orders older than 24 h as `failed` | same as above | A18, S26 |
| `receipts.pdf` | on receipt created | Render receipt PDF (centre letterhead from settings, receipt no., child, admission no., month, mode, ref, amount in figures and words, "Entered by" / "Paid online") → R2 | `receipts.pdf_file_id` null check | A16, S6 |
| `notify.push` | on demand | Send FCM to user's devices; prune dead tokens | job id = notification id | S31, T15 |
| `notify.sms` | on demand | Send templated SMS via `SmsProvider` | job id = (template, entity, date) | INTEGRATIONS §3 |
| `videos.sync` | every 6 h (00:10, 06:10, 12:10, 18:10) + manual | YouTube uploads → `videos` (insert new, update titles) | `UNIQUE (youtube_id)` | SA14, S18 |
| `intake.expire` | daily 00:30 | Mark intake links past `expires_at` (no data change; status stays `link_sent` until FD resends) | — | BR-11 |
| `staff.absent` | daily 20:30 | For each active therapist with no check-in and no approved leave today → nothing stored; the board derives Absent. (Job only sends the owner a daily summary push.) | — | SA19 |
| `backup.db` | daily 02:00 | System cron (not BullMQ): `pg_dump -n blessings` → gzip → encrypt → rclone to off-site; prune > 30 days | file per date | NFR |

**Failure handling:** 3 retries (5 attempts for webhooks) with exponential back-off; failed jobs stay in the failed set for 14 days; the worker posts a daily summary of failures to the CKR ops channel (log + email to chandan@ckrtechnologies.in).

**Time rule:** compute "today", due dates and the 1st of the month in Asia/Kolkata; store timestamps in UTC.
