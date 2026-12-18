# Blessings — Deployment v1.0

- **Tier:** 1 (CKR standard) — shared Postgres on CKR's office server, own schema + role. Final hosting/domain = D9; nothing in code depends on the tier.
- **Production = CKR office server** (Greater Noida). Docker only for Supabase (Postgres) and open-source utilities (Redis); Node apps under **PM2**; **nginx + Certbot** SSL; one domain split into sub-paths.

## 1. Layout on the server

| Path (URL) | Serves | Process / folder |
|---|---|---|
| `/` | Public page (centre name, links to app stores) | static `apps/public-web/dist` |
| `/q/:token` | Parent questionnaire | same static app (SPA route) |
| `/admin/` | Super admin panel | static `apps/admin-web/dist` (Vite `base: '/admin/'`) |
| `/frontdesk/` | Front desk panel | static `apps/frontdesk-web/dist` (`base: '/frontdesk/'`) |
| `/api/` | Express API | PM2 `blessings-api` (cluster ×2) on 127.0.0.1:4310 |
| — | BullMQ worker | PM2 `blessings-worker` (fork ×1) |
| `/prototype/` | Signed prototype v1.5 (basic auth, noindex) | static |
| `/staging/…` | Same layout with staging builds/env | PM2 `blessings-api-staging` :4311 |

Redis: Docker `redis:7-alpine`, bound to 127.0.0.1, password set, `appendonly yes`.

## 2. Provision the client schema (once per environment)

Run CKR's `new-client.sh blessings` (never by hand). Equivalent SQL, as superuser:
```sql
CREATE ROLE blessings_user LOGIN PASSWORD '<generated>';
CREATE SCHEMA blessings AUTHORIZATION blessings_user;
GRANT USAGE ON SCHEMA extensions TO blessings_user;
REVOKE ALL ON SCHEMA public FROM blessings_user;
ALTER ROLE blessings_user SET search_path = blessings, extensions;
-- staging: blessings_staging schema + blessings_staging_user
```
Then `npm run migrate` (node-pg-migrate or plain ordered SQL runner) and `npm run seed` from `apps/api`.

## 3. Backend `.env` (read only by `src/config/secrets.js`)

```
NODE_ENV=production
PORT=4310
PUBLIC_BASE_URL=https://blessings.ckrtechnologies.in
DATABASE_URL=postgres://blessings_user:<pwd>@127.0.0.1:5432/postgres
REDIS_URL=redis://:<pwd>@127.0.0.1:6379/3
JWT_SECRET=<64 random bytes>
JWT_ACCESS_TTL=900
REFRESH_TTL_DAYS=30
PAYMENT_PROVIDER=razorpay
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
SMS_DRIVER=console            # msg91 | … (D8)
SMS_API_KEY=
SMS_SENDER_ID=BLSKNL
FIREBASE_SERVICE_ACCOUNT_JSON=/etc/blessings/firebase.json
YOUTUBE_API_KEY=
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET=blessings-prod
SEED_OWNER_MOBILE=
TZ=Asia/Kolkata
```
Mobile and web apps get only `API_BASE_URL` (and the gateway `keyId` comes from the order response).

## 4. nginx (excerpt)

```nginx
server {
  server_name blessings.ckrtechnologies.in;
  client_max_body_size 2m;                       # uploads go straight to R2
  location /api/   { proxy_pass http://127.0.0.1:4310/api/; proxy_set_header X-Forwarded-For $remote_addr;
                     limit_req zone=api burst=40 nodelay; }
  location /admin/     { alias /var/www/blessings/admin/;     try_files $uri $uri/ /admin/index.html; }
  location /frontdesk/ { alias /var/www/blessings/frontdesk/; try_files $uri $uri/ /frontdesk/index.html; }
  location /prototype/ { alias /var/www/blessings/prototype/; try_files $uri $uri/ /prototype/index.html;
                         auth_basic "Prototype"; auth_basic_user_file /etc/nginx/.htpasswd-blessings;
                         add_header X-Robots-Tag "noindex, nofollow" always; }
  location / { root /var/www/blessings/public; try_files $uri /index.html; }
  # listen 443 ssl; certbot-managed
}
```
Webhook path `/api/v1/webhooks/payments/razorpay` must not be rate-limited below 60/min and must reach Express with the raw body.

## 5. Mobile release

| Item | Parent app | Therapist app |
|---|---|---|
| Name on store | Blessings Parent | Blessings Therapist |
| Android package / iOS bundle | `in.blessingskarnal.parent` | `in.blessingskarnal.therapist` |
| Accounts | Google Play + Apple Developer **in the centre's name**, CKR added as developer (by D30) | same |
| Builds | Play internal testing track + TestFlight during sprints 4–5; submission D47 | same |
| Signing | Release keystore + iOS certificates stored in CKR vault and handed over at Production | same |
| Store listing | Privacy policy URL (`/privacy`), data-safety form: health data collected for the child, not shared, encrypted in transit | same |

## 6. Backups & restore

- 02:00 IST system cron: `pg_dump -n blessings | gzip | age -r <key> > /backups/blessings/$(date +%F).sql.gz.age`, then `rclone copy` to off-site; keep 30 days. R2 bucket versioning on.
- Restore test before go-live and quarterly: restore into `blessings_restore` schema on staging, run row-count checks, record time (target RTO 4 h).
- Exit kit (on final payment): dump renamed to `public`, R2 export, `.env` template, this document.

## 7. Go-live checklist

1. Migrations applied, seed run, owner logged in and changed password.
2. Live gateway keys, webhook URL registered and a ₹1 live test payment settled + receipt generated.
3. SMS templates approved on DLT; test SMS received.
4. FCM push received on both apps (Android + iOS).
5. YouTube sync returned videos.
6. Backups ran and restore tested.
7. `/prototype` still password-protected and noindex.
8. UAT signed (TEST-CASES.md).
