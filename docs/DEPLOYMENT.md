# Deploying Vault (Vercel + Supabase)

This guide takes Vault from a fresh checkout to a production deployment on Vercel backed by a hosted
Supabase project. Follow the steps in order; each one assumes the previous ones are done.

## 0. Prerequisites
- Node.js 20.9+ and npm.
- A Supabase account (one project per environment: `production`, optionally `preview`/`staging`).
- A Vercel account with the repository imported (or the Vercel CLI).
- The Supabase CLI (`npx supabase --version`) for running migrations.
- A transactional email provider for SMTP (Resend, Postmark, SES, Mailgun…).
- A domain you control (recommended; required for HSTS preload).

Before deploying, run locally:
```bash
npm ci
npm run typecheck
npm test
npm run build
```

## 1. Create the Supabase project
1. Supabase dashboard → **New project**. Pick the region closest to you, and a strong database
   password (store it in your password manager; it is not used by the app).
2. **Project Settings → API**: copy
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL` (e.g. `https://abcd1234.supabase.co`)
   - `anon` public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (**server only, never prefix with `NEXT_PUBLIC_`**)

## 2. Apply database migrations (tables, RLS, storage buckets, Realtime)
All schema — including the private `attachments` and `shares` storage buckets, their
`storage.objects` RLS policies and the Realtime publication — is created by the SQL in
`supabase/migrations/`. Never create buckets or policies by hand in the dashboard; they would drift
from what the tests verify.

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
node scripts/check-migrations.mjs   # migration safety check (see docs/OPERATIONS.md)
npx supabase db push                # applies every migration in order
```

Verify in the dashboard:
- **Database → Tables**: every public table shows *RLS enabled*.
- **Storage**: buckets `attachments` and `shares` exist and are **Private** (public = off).
- **Database → Publications → supabase_realtime** includes `vault_items` and `attachments`.

## 3. Configure Supabase Auth
**Authentication → Providers → Email**
- Enable Email provider, **Confirm email: on**, Secure email change: on.
- Minimum password length ≥ 12; enable *Leaked password protection* (HaveIBeenPwned check) if your
  plan supports it.
- Disable every provider you do not use (anonymous sign-ins, phone, OAuth).

**Authentication → Sign In / Providers → User Signups**
- Vault is single-user. Once you have created and confirmed the owner account, turn **Allow new users
  to sign up off**. Supabase's sign-up endpoint is public, so this setting (not the `/signup` page) is
  what stops strangers from registering and using the project's Storage quota. `/signup` then answers
  "This Vault isn't accepting new accounts."

**Authentication → URL Configuration**
- **Site URL**: `https://<your-domain>` (must equal `NEXT_PUBLIC_SITE_URL`).
- **Redirect URLs** (allow list — keep it exact, no broad wildcards in production):
  - `https://<your-domain>/auth/callback`
  - `https://<your-domain>/auth/confirm`
  - For preview deployments only (preview project): `https://<project>-*-<team>.vercel.app/auth/**`
  - Local development: `http://localhost:3000/auth/**`

**Authentication → Email Templates** — use the `token_hash` flow handled by `/auth/confirm`:
- Confirm signup:
  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/`
- Reset password:
  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password`
- Change email address:
  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email_change&next=/settings`

**Authentication → Rate Limits**: keep the defaults or lower them (sign-in, sign-up, OTP/email).

**Sessions**: JWT expiry 3600s (default) is fine; enable refresh-token rotation and reuse detection.

## 4. SMTP (required for production)
Supabase's built-in mailer is heavily rate limited and meant for testing only.
1. In your email provider, verify the sending domain (SPF, DKIM, and a DMARC policy).
2. **Project Settings → Authentication → SMTP Settings** → enable custom SMTP:
   host, port 587 (STARTTLS) or 465, username, password, sender `no-reply@<your-domain>`,
   sender name `Vault`.
3. Send yourself a sign-up confirmation and a password reset to confirm delivery and that links
   point at `https://<your-domain>/auth/confirm`.

## 5. Environment variables (Vercel → Project → Settings → Environment Variables)

| Variable | Scope | Value |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Production / Preview | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Production / Preview | `anon` key |
| `NEXT_PUBLIC_SITE_URL` | Production / Preview | `https://<your-domain>` (preview: the preview URL or staging domain) |
| `SUPABASE_SERVICE_ROLE_KEY` | Production / Preview, **Sensitive** | `service_role` key |
| `CRON_SECRET` | Production, **Sensitive** | ≥ 32 random chars: `openssl rand -base64 48` |
| `SHARE_IP_SALT` | Production / Preview, **Sensitive** | ≥ 32 random chars: `openssl rand -base64 48` |
| `INITIAL_PASSWORD` | Production / Preview, **Sensitive** | First sign-in only, at least 8 characters. In `.env` files, quote it and write `$` as `\$` |

A forgotten password blocks sign-in as well as unlock. To reset sign-in, run
`update public.vault_owner set password_set_at = null;` in the SQL editor, sign in with `INITIAL_PASSWORD`, choose a
new password, then use the Recovery Key to open the vault with it. Don't set a password in the Supabase dashboard:
the app signs in with a derived verifier, so a raw password set there won't work.

Notes:
- Mark server secrets as **Sensitive** so they cannot be read back from the dashboard.
- `NEXT_PUBLIC_SUPABASE_URL` is also read by `next.config.ts` at build time to put the Supabase
  origin (`https://…` and `wss://…`) into the CSP `connect-src`. **Changing it requires a redeploy.**
- Use separate Supabase projects (and therefore separate keys) for Production and Preview.
- Never put real secrets in `.env*` files that are committed. `.env.local` is for local dev only.

## 6. Cron: expired-share cleanup
`/api/cron/cleanup` purges expired shares and their storage objects. It requires
`Authorization: Bearer <CRON_SECRET>`; Vercel Cron sends exactly that header automatically when the
`CRON_SECRET` environment variable is set.

Add a `vercel.json` at the repository root:
```json
{
  "crons": [{ "path": "/api/cron/cleanup", "schedule": "0 3 * * *" }]
}
```
Deploy, then check **Vercel → Project → Settings → Cron Jobs**. To test manually:
```bash
curl -i -H "Authorization: Bearer $CRON_SECRET" https://<your-domain>/api/cron/cleanup
```
A request without the header must return `401`.

## 7. Deploy to Vercel
1. Import the repository (Framework preset: Next.js; build command `next build`; output default).
2. Set the environment variables above, then **Deploy**.
3. Smoke test:
   - `GET https://<your-domain>/api/health` → `{"ok":true,"version":"0.1.0+<sha>"}`
   - Sign up → confirmation email → `/auth/confirm` → set up master password → save the Recovery Key.
   - Add an item, reload, lock, unlock.
   - Create a share link and open it in a private window.

## 8. Domain and HTTPS
1. **Vercel → Project → Settings → Domains** → add `<your-domain>`; create the DNS records Vercel
   shows (A/ALIAS for apex, CNAME for `www`). Vercel provisions and renews TLS certificates.
2. Redirect `www` → apex (or the reverse) so there is a single canonical origin.
3. Update `NEXT_PUBLIC_SITE_URL`, the Supabase **Site URL** and **Redirect URLs** to the final domain,
   then redeploy.
4. The app sends `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` in
   production. Only submit the domain to <https://hstspreload.org> once **every** subdomain serves
   HTTPS — preload is hard to undo.
5. Verify headers:
   ```bash
   curl -sI https://<your-domain>/ | grep -iE "content-security|strict-transport|referrer|permissions|cross-origin|x-content"
   curl -sI https://<your-domain>/s/test | grep -iE "referrer|cache-control"
   ```
   Expect `Referrer-Policy: no-referrer` and `Cache-Control: no-store` on `/s/*`, and
   `Cache-Control: no-store` on `/api/*`.

## 9. Ongoing operations
- Backups, PITR, restore drills and migration safety: see `docs/OPERATIONS.md`.
- Security model and limitations: see `docs/SECURITY.md`.
- Rotate `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` and `SHARE_IP_SALT` if they may have leaked
  (rotating `SHARE_IP_SALT` only resets per-IP rate-limit buckets). Redeploy after rotation.
- Watch Vercel function logs for errors. Server logs go through `lib/security/logger.ts`, which
  redacts tokens, keys, envelopes and other sensitive fields; never bypass it with raw `console.log`.
