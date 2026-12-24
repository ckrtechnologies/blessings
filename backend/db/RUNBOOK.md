# Blessings Database Runbook (`ckr-database`)

Tier: **Tier 1** (schema `blessings`, role `blessings_user` on shared CKR Postgres).
Migrations and seeds are **run by hand** via `psql`, Supabase Studio SQL editor, or pgAdmin — never by app code.

---

## 1. Provision (once, as superuser)

1. Check existing schemas on the server:
   ```sql
   SELECT schema_name
   FROM information_schema.schemata
   WHERE schema_name NOT IN ('public','auth','storage','realtime','extensions','graphql','graphql_public',
     'pgbouncer','pgsodium','pgsodium_masks','vault','net','pgtle','cron','information_schema',
     '_realtime','supabase_functions')
     AND schema_name NOT LIKE 'pg\_%'
   ORDER BY schema_name;
   ```
2. Copy `apps/api/db/provision/blessings_provision.sql`, replace `__APP_PASSWORD__` with a generated secret (`openssl rand -base64 30`), run it as superuser, save the password in the CKR vault, and delete the filled copy.
3. Run the isolation test as `blessings_user`:
   ```sql
   SELECT current_user, current_setting('search_path');
   SELECT schema_name FROM information_schema.schemata;
   ```

---

## 2. Pre-Go-Live Baseline Migration (run by hand)

```bash
psql -v ON_ERROR_STOP=1 "$DATABASE_URL" -f apps/api/db/migrations/0001_baseline.sql
```

- Self-guarding: switches to `SET LOCAL ROLE blessings_user` and `SET LOCAL search_path = blessings, extensions`.
- Refuses to run twice (records `'0001'` in `schema_migrations`).
- Before go-live, if the schema changes, recreate the dev schema (`DROP SCHEMA blessings CASCADE` -> re-run provision -> re-run `0001_baseline.sql`).
- **After go-live**, `0001_baseline.sql` is frozen; add numbered `0002_<name>.sql` files only.

---

## 3. Seed Data (dev/demo only, run by hand)

```bash
psql -v ON_ERROR_STOP=1 "$DATABASE_URL" -f apps/api/db/seed/001_demo.sql
```

- Aborts automatically if `settings` has `environment = 'production'`.

---

## 4. Verify Applied Migrations

```sql
SELECT version, name, applied_by, applied_at
FROM blessings.schema_migrations
ORDER BY version;
```
