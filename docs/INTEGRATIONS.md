# Blessings — Integrations v1.0

Every third party sits behind one adapter in `apps/api/src/integrations/<name>/` so the vendor can change without touching domains. Secrets come only from `src/config/secrets.js` (AGENTS.md §6).

## 1. Payment gateway — `PaymentProvider` (D2; Razorpay first)

Interface (JSDoc in `integrations/payments/index.js`):
```js
/** @returns {Promise<{providerOrderId:string, keyId:string}>} */ createOrder({ amountPaise, receipt, notes })
/** @returns {boolean} */                                         verifyWebhook(rawBody, signatureHeader)
/** @returns {{eventId, type, providerOrderId, providerPaymentId, amountPaise, status, failureReason}} */ parseEvent(rawBody)
/** @returns {Promise<Array<…same shape…>>} */                     listPayments({ fromUtc, toUtc })   // nightly re-check
```

**Razorpay mapping:** Orders API `POST /v1/orders` (amount in paise, `receipt` = our order UUID, `notes.feeId`); webhook events `payment.captured`, `payment.failed`, `order.paid`; signature header `X-Razorpay-Signature` = HMAC-SHA256(raw body, `RAZORPAY_WEBHOOK_SECRET`). Checkout via `react-native-razorpay` in the parent app with `order_id`.
**Cashfree mapping (only if chosen):** `POST /pg/orders`, webhook signature `x-webhook-signature` (HMAC-SHA256 of timestamp + raw body), SDK `react-native-cashfree-pg-sdk`.

**Webhook pipeline (Blueprint §15)** — `POST /api/v1/webhooks/payments/:provider`, mounted with `express.raw()`:
1. Verify signature → 400 on mismatch (log, no DB write).
2. `INSERT INTO webhook_events (provider, event_id, …) ON CONFLICT DO NOTHING`.
3. Respond **200 within 2 s**.
4. Enqueue `payments.webhook` job with the event id.
5. Job: map to `payment_orders` by provider order id; on captured → `settleFee({ feeId, source:'gateway', ref: providerPaymentId, amountPaise })` (idempotent on `(source, ref)`); on failed → order `failed` + reason. Mark event processed.
6. Retries: 5 attempts with exponential back-off (1 min → 30 min), then dead-letter queue `payments.dlq` (alert to CKR).
7. Nightly 02:30 IST `payments.recheck`: `listPayments(last 48 h)` and settle anything missing.

Merchant account, keys and settlement bank are in the **centre's name** (SA4). Live keys are entered on the server `.env`, never in the apps or repo.

## 2. UPI QR

No API. Settings hold `upi.vpa`, `upi.payee`, optional uploaded bank QR image. If no image, apps render a QR from `upi://pay?pa=<vpa>&pn=<payee>&am=<rupees>&cu=INR&tn=<admissionNo> <month>` (`react-native-qrcode-svg`). Verification is manual by the owner against the bank statement (A-18).

## 3. SMS — `SmsProvider` (D8)

Interface: `send({ to, templateId, vars })`. Drivers: `console` (dev, logs), `msg91` or the provider chosen in D8. DLT-registered templates (sender ID e.g. `BLSKNL`, to register in the centre's name):

| Template | Text (draft for DLT) |
|---|---|
| `temp_password` | Blessings: your login for the {#app#} app is {#mobile#}, temporary password {#pwd#}. Please change it after login. |
| `intake_link` | Blessings: please fill the questionnaire for {#child#} before your meeting: {#url#} (valid 7 days). |
| `appt_booked` | Blessings: meeting with {#owner#} on {#date#} at {#time#}. 251-R Model Town, Karnal. Ph 7206202044. |
| `appt_changed` | Blessings: your meeting is moved to {#date#} at {#time#}. Ph 7206202044. |
| `fee_reminder` | Blessings: {#month#} fee of Rs {#amount#} for {#child#} is due on {#date#}. Pay in the Blessings app. |
| `fee_overdue` | Blessings: {#month#} fee of Rs {#amount#} for {#child#} is overdue. Please pay in the app or at the centre. |

## 4. Push — Firebase Cloud Messaging

`@react-native-firebase/messaging` in both apps; server uses `firebase-admin` with a service account (centre's Firebase project). Data payload `{ kind, link }` routes to the screen (`qr-payments`, `fees`, `learn`, `leave`). Invalid tokens are deleted on `messaging/registration-token-not-registered`.

## 5. YouTube Data API v3

`settings.youtube.channel_id` → resolve `uploads_playlist_id` once (`channels.list part=contentDetails`). Sync job every 6 hours: `playlistItems.list part=snippet,contentDetails maxResults=50` paging until a known `youtube_id`; then `videos.list part=contentDetails` for durations. Quota use ≈ 3–5 units per run. Apps play with `react-native-youtube-iframe` (no download, no separate app). Key: `YOUTUBE_API_KEY` (server only). Open question 7: whole channel or selected playlists — default whole channel.

## 6. Cloudflare R2 (files)

Bucket per environment (`blessings-prod`, `blessings-staging`), private. `POST /uploads/presign` returns a PUT URL (10 min) for key `<purpose>/<yyyy>/<mm>/<uuid>.<ext>`; after upload the client sends the `fileId`, and the API does a `HEAD` to confirm size/type before linking (`files.confirmed = true`). Downloads are signed GET URLs (10 min). Allowed: `image/jpeg`, `image/png`, `application/pdf`, ≤ 10 MB. Receipt PDFs are generated server-side (`pdfkit`) and stored under `receipt_pdf/`. Bucket versioning on.

## 7. Excel export

`exceljs` on the server for students, collections, attendance and staff reports (`?export=xlsx`), streamed with `Content-Disposition: attachment; filename="Blessings-Collections-2026-12.xlsx"`. Amounts in ₹ (rupees) with Indian number format in the sheet.
