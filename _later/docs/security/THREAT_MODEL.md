# Threat Model — Personal Vault

- Status: Phase 03, Stream A (security agent). Draft for independent review in `docs/reviews/PHASE_03_crypto_auth.md`.
- Date: 2026-11-26
- Covers: spec §4 (threat model, "can and cannot protect against"), hooks for §25 (sharing), §26 (backup/recovery), §27 (passkeys/autofill).
- Authoritative crypto design: `docs/security/CRYPTO_ARCHITECTURE.md`. Auth design: `docs/security/AUTH_DESIGN.md` (Phase 03, Stream C). Web hardening baseline: `docs/SECURITY_PRINCIPLES.md`.
- Inputs reviewed: `AGENTS.md`, `docs/SECURITY_PRINCIPLES.md`, `docs/spec/MASTER_SPEC.md` §4/§25–27, ADR-0002, `docs/reviews/PHASE_01_security.md`, `src/proxy.ts`, `src/core/security/headers.ts`, `supabase/migrations/0001_foundation.sql` (working tree).

**This document does not claim that the product is secure.** It lists what we try to defend against, how, and what remains. Every control is labelled:

- **[impl]** implemented in the repository and covered by a test that has been run (with the test path).
- **[wip]** code exists in the working tree but has not been re-verified by an independent reviewer.
- **[planned: Phase NN]** designed, not yet implemented.
- **[none]** no control; accepted or out of scope.

At the time of writing (Phase 03 start) almost every vault-specific control is **[planned]**: `src/core/crypto` and `src/core/auth` contain only type definitions. Implemented controls are limited to the Phase 01 foundation (security headers/CSP, RLS convention, logging redaction, input validation).

---

## 1. System overview

Personal Vault is a single Next.js 16 (App Router) + TypeScript application, installable as a PWA. There is no separate backend service (ADR-0001).

| Component | Where it runs | Role | Sees plaintext vault data? |
|---|---|---|---|
| UI (React) | Browser main thread | Renders decrypted records after unlock | **Yes**, while unlocked |
| Crypto worker | Browser Web Worker | Argon2id (WASM, `hash-wasm`), heavy crypto | Yes (master password, MRK) for the duration of derivation |
| Key ring | Browser memory (`core/crypto/keyring`) | Holds non-extractable `CryptoKey`s | Holds keys, not data |
| IndexedDB | Browser storage on disk | Offline cache + sync queue (LSK-encrypted, Phase 04) | No (ciphertext + metadata) |
| Service worker | Browser, persistent | App-shell caching, offline (Phase 02/04) | Must not; caches only public static assets |
| Proxy (`src/proxy.ts`) | Next.js server | Per-request CSP nonce, security headers | No |
| Route Handlers | Next.js server (Node runtime) | Auth, session, record CRUD (ciphertext), share fetch, backup | No; sees authKey, session tokens, ciphertext, metadata |
| Postgres | Supabase (prod target) / PGlite (dev, tests) | Persistent store, RLS per user | No; ciphertext, wrapped keys, verifiers, metadata |
| Backups/exports | User's files (downloads), possibly cloud drives | Encrypted export (Phase 17) | No, unless the user's master password/recovery key is also obtained |
| Share links | URL given by the user to a recipient | Read-only access to a minimal encrypted subset (Phase 17) | Recipient browser decrypts with fragment key |
| User devices | Laptop / phone / shared machines | Run the browser | Yes while unlocked |
| Browser extensions | Inside the user's browser | Third-party code with possible page access | Can read the DOM while unlocked |

### 1.1 Trust boundaries

```mermaid
flowchart LR
  subgraph DEV["User device (trusted only while uncompromised)"]
    subgraph BR["Browser origin (TB1: same-origin, CSP-enforced)"]
      UI["UI main thread<br/>(decrypted view)"]
      KR["Key ring<br/>(non-extractable CryptoKeys)"]
      WK["Crypto worker<br/>(Argon2id WASM)"]
      IDB[("IndexedDB<br/>LSK ciphertext")]
      SW["Service worker<br/>(static shell cache)"]
    end
    EXT["Browser extensions<br/>(TB2: outside our control)"]
    CLIP["OS clipboard / clipboard history<br/>(TB3)"]
    FILES["Downloaded backups<br/>(TB4)"]
  end

  subgraph SRV["Hosting provider (TB5: untrusted for confidentiality)"]
    PX["Proxy<br/>CSP nonce + headers"]
    RH["Route Handlers<br/>auth, records, share, backup"]
    DB[("Postgres<br/>RLS, ciphertext,<br/>wrapped keys, verifiers")]
  end

  REC["Share recipient browser<br/>(TB6)"]
  SUP["Supply chain: npm, WASM, fonts,<br/>CI actions, build host (TB7)"]

  UI <--> KR
  UI <--> WK
  UI <--> IDB
  SW --- UI
  EXT -. "DOM access if permitted" .-> UI
  UI -- "copy (user action)" --> CLIP
  UI -- "export (Phase 17)" --> FILES
  UI <== "HTTPS: authKey, session cookie,<br/>ciphertext, metadata" ==> PX
  PX --> RH
  RH <--> DB
  RH == "JS/HTML/WASM delivered to browser<br/>(fundamental trust dependency)" ==> UI
  REC -- "GET ciphertext by share id;<br/>key stays in #fragment" --> RH
  SUP == "code that runs in TB1 and TB5" ==> RH
```

Key boundary facts:

- **TB1 → TB5:** only the authKey (login), session cookie, ciphertext envelopes, wrapped keys, KDF parameters and minimal metadata cross. The master password, MRK, VK, DEKs and recovery key never cross (design; **[planned: Phase 03]**, verified by canary network scans).
- **TB5 → TB1 (code delivery):** the server delivers the JavaScript that performs decryption. A server that is compromised *and* chooses to ship modified JavaScript defeats client-side encryption. See T-03.
- **TB2:** an extension with host permissions for our origin runs with DOM access. We cannot defend the unlocked vault against it.

---

## 2. Assets

| ID | Asset | Where it exists | Sensitivity | Notes |
|---|---|---|---|---|
| A1 | Master password (MP) | User memory; browser input field and worker memory during derivation | Critical | Never stored, never sent. JS strings cannot be wiped (residual). |
| A2 | Master Root Key (MRK) | Browser memory (non-extractable HKDF key) | Critical | Derived by Argon2id; yields authKey and MP-KEK. |
| A3 | Vault Key (VK) and subkeys (IWK, LSK, SIK, BK) | Browser memory while unlocked; server only as `wrapMP`/`wrapRK` | Critical | Compromise of VK = all data, all time, until rotation. |
| A4 | Per-record DEKs | Browser memory transiently; server wrapped under IWK | High | One per record version. |
| A5 | Recovery key (RK) | Shown once; user's printout/password manager | Critical | 256-bit; equal to full access. |
| A6 | authKey / recoveryAuthKey | Browser transiently; server request bodies | High | Login credential; cannot decrypt data (separate HKDF branch). |
| A7 | Server-side verifiers (scrypt hashes) | Postgres `users` | Medium | Offline guessing oracle at Argon2id + scrypt cost. |
| A8 | Wrapped keys (`wrapMP`, `wrapRK`), KDF params, salt | Postgres; offline cache; backups | Medium | `wrapMP` is an offline guessing oracle at Argon2id cost. |
| A9 | Session tokens | HttpOnly cookie in browser; SHA-256 hash in DB | High | Grants API access (ciphertext + metadata), not decryption. |
| A10 | Vault ciphertext (records, blobs) | Postgres, IndexedDB, backups | High (if keys leak) | Bound to owner/type/id/version via AAD. |
| A11 | Metadata | Postgres, logs, network timing | Medium | Email, record types, counts, sizes, timestamps, IPs, user-agent label. |
| A12 | Scans/images/documents | Camera stream, canvas/`Blob` in memory, encrypted blobs | Critical | ID documents, cards. OCR runs locally (Phase 07). |
| A13 | Clipboard contents | OS clipboard, clipboard history, cloud clipboard sync | High | Passwords, card numbers after "copy". |
| A14 | Decrypted plaintext in the page | DOM, React tree, JS heap, search index in memory | Critical | Exists only while unlocked. |
| A15 | Server secrets | Env vars: `DATABASE_URL`, migration URL, prelogin pepper | High | Compromise enables enumeration/DB access, not decryption. |
| A16 | Share keys (SK) | Share URL fragment; recipient browser | High (scoped) | Grants access only to the shared subset. |
| A17 | Code integrity | Build output, CDN/host, service-worker cache | Critical | Code that runs with access to A1–A14. |

---

## 3. Adversaries and capabilities

| ID | Adversary | Capabilities | Out of reach (by design) |
|---|---|---|---|
| AD1 | Remote opportunistic attacker | Internet access to public endpoints; credential stuffing; automated scanning; phishing emails | No access to DB, server, or device |
| AD2 | Targeted remote attacker | AD1 + knows the victim's email, crafts phishing sites, attempts XSS/CSRF, abuses share links | Same |
| AD3 | Database thief | Read (possibly write) access to a Postgres dump or live DB (leaked creds, provider breach, backup leak, RLS bypass) | Does not control served code |
| AD4 | Compromised server / malicious operator / hosting provider | Full control of Route Handlers, DB, env secrets, logs; **can modify JavaScript served to browsers** | Cannot break AES-GCM/Argon2id; cannot read memory of a browser that never loads its code after compromise |
| AD5 | Network attacker | On-path (public Wi-Fi), DNS manipulation | Defeated by TLS + HSTS unless the user accepts certificate errors or TLS PKI is subverted |
| AD6 | Malicious browser extension | DOM read/write on our origin if granted; can read inputs, inject script, intercept clipboard | — (we cannot defend against it while unlocked) |
| AD7 | Device thief (device off or locked) | Physical access to disk: IndexedDB, browser profile, downloaded backups | Cannot read keys that only exist in RAM of a locked vault |
| AD8 | Device attacker while unlocked | Malware, keylogger, or a person at the unlocked screen | — (we cannot defend) |
| AD9 | Shared-device co-user | Uses the same OS account/browser profile later | Locked vault, if user locked/logged out |
| AD10 | Supply-chain attacker | Compromises an npm package, WASM blob, font, GitHub Action, or build host | — (we reduce, cannot eliminate) |
| AD11 | Share recipient / link holder | Has a share URL (intended or leaked) | Data outside the share scope |
| AD12 | Insider developer error ("lazy/confused developer") | Writes a privileged query, logs a key, adds telemetry | Mitigated by API design, lint, review, canary tests |

---

## 4. Threats

Rating scale: **Likelihood** L/M/H (over the product's life, assuming planned controls), **Impact** L/M/H/Critical. STRIDE: S=Spoofing, T=Tampering, R=Repudiation, I=Information disclosure, D=Denial of service, E=Elevation of privilege.

### T-01 Malicious actors (general, internet-facing) — S, T, I, D, E
- **Scenario:** AD1/AD2 probe all public endpoints: `/api/auth/*`, record APIs, share endpoints, health.
- **Likelihood:** H (any internet service). **Impact:** depends on the specific threat below.
- **Mitigations:** zod validation on every Route Handler **[impl]** (`tests/core/validation.test.ts`); body-size limit enforced on the stream **[impl]** (Phase 01 review); generic error responses **[impl]** (`tests/core/errors.test.ts`); rate limiting on auth/share **[planned: Phase 03 / 17]**; minimal endpoint surface, no Supabase PostgREST exposure (ADR-0002) **[impl]**; client-side encryption so that most server-side bugs expose ciphertext only **[planned: Phase 03/04]**.
- **Residual:** M. Unknown bugs in Route Handlers; addressed by the specific threats below and the Phase 20 audit.

### T-02 Database compromise — I, T
- **Scenario:** AD3 obtains a dump or live access (leaked `DATABASE_URL`, provider incident, SQL injection, misconfigured Supabase API roles).
- **Likelihood:** M. **Impact:** H (metadata + offline guessing), not Critical if crypto holds.
- **What the thief gets:** emails, record types/counts/sizes/timestamps, sessions (hashes only), scrypt verifiers, `wrapMP`/`wrapRK`, KDF params/salts, ciphertext.
- **Mitigations:**
  - Zero-knowledge storage: only ciphertext and wrapped keys in DB **[planned: Phase 03/04]**; canary test that a synthetic secret never appears in any DB column **[planned: Phase 03]**.
  - Session tokens stored as SHA-256 only **[planned: Phase 03]**.
  - Verifier = scrypt(authKey) where authKey = HKDF(Argon2id(MP)) → each guess costs Argon2id + scrypt **[planned: Phase 03]**.
  - Least-privilege runtime role `vault_runtime` (no owner, no BYPASSRLS), migrations via a separate credential, Supabase `anon`/`authenticated` privileges revoked, `TEMP` revoked **[impl]** (SEC-03/04 resolved on re-verification 2026-11-26; SEC-01 startup guard hardened for NEW-1/NEW-2 — `session_user` checked, extra role memberships refused — pending re-verification).
  - TLS to DB with verification required in production **[impl]** (SEC-08 resolved).
- **Write access (tampering):** an attacker who can *write* can delete records, roll back records to older authentic ciphertexts, swap KDF params, or replace `wrapMP`. AAD prevents moving ciphertext between records/users (T-22); the KDF floor prevents downgrade below the floor (T-21). Rollback/withholding is **not** fully prevented (T-22).
- **Residual:** M. Offline guessing against weak master passwords (T-10/T-11); metadata disclosure (T-23); rollback/deletion.

### T-03 Backend compromise, including malicious JavaScript delivery — S, T, I, E
- **Scenario:** AD4 controls the Next.js server or host (stolen deploy credentials, compromised hosting account, malicious operator, supply-chain injection at build time).
- **Likelihood:** L–M. **Impact:** Critical.
- **Passive compromise** (reads DB, logs, request bodies): gets T-02 data plus authKeys of users who log in during the compromise (login-only credential; cannot decrypt, because MP-KEK is a separate HKDF branch) and any data the server is (wrongly) sent.
- **Active compromise — the fundamental web-crypto limitation:** the server delivers the code that asks for the master password and performs decryption. A compromised server can serve modified JavaScript (or a modified service worker) that exfiltrates the master password, MRK or plaintext the next time the user unlocks. **Client-side encryption in a web app cannot defend against this.** CSP and SRI do not help: the attacker controls the HTML that declares them.
- **Mitigations (reduce, not eliminate):**
  - Separate deploy credentials, MFA on hosting/GitHub accounts, protected branches, required review **[planned: Phase 20/21]** (operational; documented in `docs/DEPLOYMENT.md`).
  - Reproducible build + published build hashes so a technically skilled user can compare served assets **[planned: Phase 21, optional]**.
  - Service-worker update policy that does not let a one-time compromise persist indefinitely (no long-lived cached HTML; `Cache-Control: no-cache` on the SW script) **[planned: Phase 02/04]**.
  - The server never needs and never receives plaintext, so a *passive* compromise or a DB-only compromise does not expose vault content **[planned: Phase 03/04]**.
- **Residual:** H for active compromise (accepted; stated in §5). Users who need protection against a malicious server would need a signed native/extension client, which is out of scope (web app only).

### T-04 Unauthorized account access — S, E
- **Scenario:** Credential stuffing, guessed master password, stolen recovery key, account recovery abuse, account enumeration to target users.
- **Likelihood:** M. **Impact:** Critical if the attacker has the MP (they can then also decrypt); M if they only get a session.
- **Mitigations:**
  - Login requires authKey derived from MP via Argon2id → each online guess costs the attacker Argon2id client-side **[planned: Phase 03]**.
  - Rate limiting per account and per IP on `/api/auth/*` with exponential backoff **[planned: Phase 03]** (see T-24 for lockout abuse).
  - Account enumeration resistance: prelogin returns deterministic fake params for unknown emails (HMAC with server pepper) **[planned: Phase 03]**; signup/recovery responses must not reveal existence (see design gap G-03).
  - Vault recovery requires the 256-bit recovery key; there is no email-only "reset" that grants vault access **[planned: Phase 03]**. An email-based *account* reset, if ever added, must not grant decryption.
  - Re-authentication for sensitive actions (export, change password, delete account, reveal highest-sensitivity items) **[planned: Phase 03]**.
  - Session list and revocation **[planned: Phase 03]**.
  - Passkeys as an additional unlock factor **[planned: Phase 19]** (never replace MP).
- **Residual:** M. No second factor for login in the base design; a user whose MP is phished (T-09) is fully compromised.

### T-05 Session compromise — S, I
- **Scenario:** Theft of the session cookie (XSS cannot read HttpOnly, but malware/extension/physical access can), session fixation, a session left open on a shared device.
- **Likelihood:** M. **Impact:** M — a session grants API access to ciphertext and metadata, ability to delete/overwrite records, but **not** decryption (keys are not in the session).
- **Mitigations:** 256-bit random opaque token, SHA-256 in DB **[planned: Phase 03]**; cookie `HttpOnly; Secure; SameSite=Strict; Path=/; __Host-` prefix **[planned: Phase 03]**; short idle and absolute expiry, rotation on login/privilege change, server-side revocation **[planned: Phase 03]**; logout invalidates server session and wipes keys/caches **[planned: Phase 03]**; MP change revokes other sessions **[planned: Phase 03]**; HSTS **[impl]** (`tests/security/headers.test.ts`).
- **Residual:** L–M. A stolen live session can destroy data (delete/overwrite ciphertext) until expiry; backups (Phase 17) are the recovery path.

### T-06 Cross-site scripting (XSS) — T, I, E
- **Scenario:** Attacker-controlled data (record fields, share content, imported files, OCR/QR output, URL params) rendered as HTML, or a dependency gadget. XSS in the unlocked app = full plaintext access and the ability to call the key ring.
- **Likelihood:** M. **Impact:** Critical.
- **Mitigations:**
  - React escaping by default; ban `dangerouslySetInnerHTML` and `javascript:` URLs in lint **[planned: Phase 02/03]**.
  - Strict CSP with per-request nonce + `strict-dynamic`, no `unsafe-inline` scripts, `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'`, `connect-src 'self'` (limits exfiltration to our own origin) **[impl]** (`tests/security/headers.test.ts`).
  - Proxy matcher prefix bug lets some paths render HTML without CSP (SEC-05) **[resolved, unit level]**; API branch lacks a restrictive CSP **[resolved]**.
  - Trusted Types (`require-trusted-types-for 'script'`) **[planned: Phase 18/19]** (SEC-12).
  - User-supplied URLs (credential website) rendered only with `http(s):` scheme allowlist and `rel="noopener noreferrer"` **[planned: Phase 06]**.
  - Scanned/OCR/QR content treated as untrusted text, never HTML, verified by user (AGENTS.md rule 9) **[planned: Phase 07]**.
  - Keys are non-extractable `CryptoKey`s, so XSS cannot export raw key bytes — but it can still **use** them to decrypt everything while unlocked **[planned: Phase 03]**.
- **Residual:** M. CSP `style-src-attr 'unsafe-inline'` permits CSS redressing after an HTML injection; `connect-src 'self'` still allows exfiltration to our own API if an attacker controls an account (e.g. writes stolen data into their own vault via a share/import endpoint).

### T-07 Cross-site request forgery (CSRF) — T, E
- **Scenario:** A third-party site triggers state-changing requests with the victim's cookie (delete records, revoke sessions, create share).
- **Likelihood:** L. **Impact:** M.
- **Mitigations:** `SameSite=Strict` session cookie **[planned: Phase 03]**; JSON-only APIs requiring `Content-Type: application/json` (non-simple → CORS preflight) **[impl]** (`parseJsonBody`); `Origin`/`Sec-Fetch-Site` check on all non-GET handlers **[planned: Phase 03]**; no CORS headers emitted **[impl]**; Server Actions are origin-checked by Next.js **[framework]**; `form-action 'self'` **[impl]**.
- **Residual:** L. Same-site subdomain attacks if the app is ever hosted under a shared parent domain (use a dedicated registrable domain; `__Host-` cookie).

### T-08 Malicious browser extensions — I, T
- **Scenario:** AD6 with "read and change data on all sites" reads the DOM, inputs (master password as typed), clipboard, or injects script into our page. Extension content scripts are not bound by our CSP.
- **Likelihood:** M. **Impact:** Critical while unlocked; MP capture at unlock time.
- **Mitigations (limited):** auto-lock and masked-by-default fields reduce what is in the DOM at any time **[planned: Phase 03/06]**; reveal on demand only **[planned: Phase 06]**; user guidance to use a dedicated browser profile without extensions **[planned: Phase 21 docs]**.
- **Residual:** H (accepted; §5). We cannot detect or block extensions.

### T-09 Phishing — S, I
- **Scenario:** Look-alike domain imitates the unlock screen to capture the MP (and then fetches the real wrapMP using it); fake "recovery" emails ask for the recovery key; fake share links.
- **Likelihood:** M. **Impact:** Critical.
- **Mitigations:** passkey unlock (origin-bound) reduces MP typing **[planned: Phase 19]**; the app never asks for the recovery key except in the recovery flow, and says so **[planned: Phase 03 UI copy]**; the product sends no emails containing links that request secrets (no email service in scope) **[design]**; browser password-manager autofill of the MP is origin-bound if the user uses it **[user choice]**.
- **Residual:** M–H. A user who types the MP into a phishing site and the attacker who also logs in with the resulting authKey gets full access. Login 2FA would reduce the impact of a phished MP only if the attacker cannot relay it in real time.

### T-10 Weak master passwords — I
- **Scenario:** User chooses a guessable MP; any offline oracle (T-11) then succeeds.
- **Likelihood:** H (human behaviour). **Impact:** Critical.
- **Mitigations:** offline zxcvbn-style strength meter with honest messaging, minimum length, block of top common passwords **[planned: Phase 03]**; generated passphrase suggestion **[planned: Phase 03]**; Argon2id with m=64 MiB, t=3, p=1 default **[planned: Phase 03, ADR-0004]**.
- **Residual:** M–H. We do not (and should not) prevent a determined user from choosing a weak password beyond a minimum; Argon2id only multiplies the cost per guess.

### T-11 Brute force — online and offline — S, I
- **Online (against `/api/auth/login`):** attacker must compute Argon2id per guess *and* pass rate limits. Mitigations: per-account + per-IP rate limit with exponential backoff **[planned: Phase 03]**, client UX back-off **[planned: Phase 03]**. Residual: L, provided rate limit state is shared across server instances (see G-09).
- **Offline against the verifier** (AD3/AD4): `scrypt(authKey)` → guess cost = Argon2id(64 MiB, t=3) + HKDF + scrypt(N=2^15). Residual: depends entirely on MP entropy (T-10).
- **Offline against `wrapMP`** (AD3/AD4, stolen laptop with offline cache, stolen backup): AES-GCM tag check after Argon2id is an equally good oracle; the scrypt layer adds nothing here. The effective protection is **Argon2id cost × MP entropy**. Residual: as above.
- **Offline against `wrapRK`/recovery verifier:** RK is 256-bit uniform → infeasible. Residual: L.
- **Mitigations summary:** memory-hard KDF **[planned: Phase 03]**, per-account random salt **[planned: Phase 03]**, `wrapMP` returned only after successful authentication (not from prelogin) **[planned: Phase 03]**, KDF parameter floor and upgrade path **[planned: Phase 03]**.
- **Likelihood:** M (offline, after a DB/backup/device leak). **Impact:** Critical for weak MPs.

### T-12 Data leakage (logs, errors, URLs, referrers, analytics, caches) — I
- **Scenario:** Secrets or plaintext end up in server logs, error responses, URLs/query strings, `Referer` headers, browser history, HTTP caches, crash reports or analytics.
- **Likelihood:** M (developer error is the main source). **Impact:** H.
- **Mitigations:**
  - No analytics, telemetry or error-reporting services at all **[impl]** (`scripts/check-forbidden.mjs`; plausible, Application Insights and hard-coded analytics hosts added — SEC-11 fixed, pending re-verification). `connect-src 'self'` blocks browser beacons **[impl]**.
  - Logger with key- and pattern-based redaction **[impl]** (`tests/core/logger.test.ts`) — denylist has known gaps (SEC-06 partially resolved; residual accepted: free text without a label, homoglyph keys, `content`/`text`/`value` keys; keys `plaintext|decrypted|record|fields` are dropped; scheme-less userinfo redacted; NEW-3 ReDoS fixed, pending re-verification). **Primary control must be: never pass secrets to the logger** **[planned: Phase 03]** + canary tests per feature.
  - Generic error responses; unknown error messages never copied to clients **[impl]** (`tests/core/errors.test.ts`).
  - No secrets in URLs: authKey, tokens and record content only in POST bodies/cookies; share key only in the `#fragment` **[planned: Phase 03/17]**.
  - `Referrer-Policy: no-referrer` **[impl]**; `Cache-Control: no-store` on API **[impl]** (`tests/security/headers.test.ts`).
  - Canary leak scans across logs, URLs, storage and network **[planned: Phase 03]** (fixture exists: `e2e/fixtures/canary.ts`).
- **Residual:** M. Denylist redaction will always have gaps; hosting-provider request logs (paths, IPs, user agents) are outside our control.

### T-13 Backup compromise — I, T
- **Scenario:** An exported backup file is stolen (downloads folder, cloud drive, email attachment), or tampered with before restore.
- **Likelihood:** M. **Impact:** H (offline guessing against `wrapMP` inside the backup; metadata).
- **Mitigations:** backup contains only ciphertext + wrapped keys + manifest encrypted under BK with a SHA-256 integrity list **[planned: Phase 17]**; restore verifies integrity and AAD before writing anything **[planned: Phase 17]**; re-auth before export **[planned: Phase 03/17]**; clear user messaging that the backup is as strong as their MP **[planned: Phase 17]**.
- **Residual:** M. Offline guessing with no rate limit (T-11); a backup made before an MP change can still be opened with the **old** MP forever; restoring an old backup reintroduces deleted data.

### T-14 Sharing abuse — I, D, R
- **Scenario:** Leaked share link; brute-forcing share ids; over-sharing (whole record when one field was intended); spam/hosting abuse via share endpoint; recipient re-shares; revocation expected to "unshare" already-viewed data.
- **Likelihood:** M. **Impact:** M–H (scoped to the shared subset).
- **Mitigations:** share id ≥128-bit random, separate from the share key; SK only in the URL fragment (never sent to server) **[planned: Phase 17]**; server-enforced expiry (12/24 h) and revocation on the ciphertext fetch **[planned: Phase 17]**; minimal field subset re-encrypted under a fresh key (see G-07) **[planned: Phase 17]**; rate limits and size limits on share creation/fetch **[planned: Phase 17]**; audit entries (created/viewed/revoked, no content) **[planned: Phase 17]**; share view page with the same strict CSP and no third-party resources **[planned: Phase 17]**; `Referrer-Policy: no-referrer` **[impl]**.
- **Residual:** M. Fragments persist in browser history, synced tabs, chat apps and screenshots; once a recipient has viewed data, revocation cannot recall it.

### T-15 Device compromise — I, T
Split by device state:

| State | What the attacker gets | Mitigations | Residual |
|---|---|---|---|
| **Unlocked, malware/keylogger present** (AD8) | Everything: MP as typed, plaintext, keys usable | None effective | **H — cannot protect** |
| **Unlocked, attacker at the screen** (e.g. walked away) | Whatever is visible/revealable; can export? | Idle auto-lock, privacy blur on app-switch, re-auth for export/reveal-highest/MP change **[planned: Phase 03]** | M (until idle timer fires) |
| **Locked / logged out, stolen laptop (powered on or off)** (AD7) | IndexedDB ciphertext (LSK), cached `wrapMP`+params if offline unlock is supported, browser profile, possibly a live session cookie | Keys only in RAM; lock drops references **[planned: Phase 03]**; offline cache encrypted under LSK **[planned: Phase 04]**; full-disk encryption (user/OS) **[none, user]** | M — offline guessing against cached `wrapMP` (T-11) |
| **Shared device** (AD9) | Same as stolen laptop, plus a possibly still-valid session | Logout wipes keys, caches and (optionally) the offline cache; "this is a shared device" option to disable offline cache **[planned: Phase 03/04]** | M — browser history/autofill outside our control |
| **Memory remanence after lock** | Plaintext/keys not yet garbage-collected; JS strings cannot be zeroed | Non-extractable keys; zero `Uint8Array` buffers; reload-on-lock option **[planned: Phase 03]** | M (documented in CRYPTO_ARCHITECTURE §5/§9) |

- **Likelihood:** M. **Impact:** Critical (unlocked) / M (locked).

### T-16 Clipboard exposure — I
- **Scenario:** Copied passwords/card numbers persist in the OS clipboard, Windows clipboard history (Win+V), cloud clipboard sync, mobile keyboard clipboards, or are read by other apps/extensions.
- **Likelihood:** H. **Impact:** M–H.
- **Mitigations:** copy only on explicit user action; auto-clear after a timeout **where the browser permits** (only if the clipboard still holds our value and the page has focus/permission) **[planned: Phase 06]**; honest UI message when clearing is not possible **[planned: Phase 06]**; never copy CVV automatically **[planned: Phase 08]**.
- **Residual:** H. Browsers cannot remove entries from OS clipboard history or cloud sync; clearing fails if the tab is closed or backgrounded.

### T-17 Browser storage exposure — I
- **Scenario:** Secrets written to `localStorage`/`sessionStorage`/cookies/Cache Storage/IndexedDB in plaintext; service worker caching authenticated API responses; bfcache restoring a decrypted page after logout.
- **Likelihood:** M (developer error). **Impact:** H.
- **Mitigations:** rule: never store secrets or plaintext in web storage (AGENTS.md rule 6) **[impl as policy]**; IndexedDB values are LSK envelopes with AAD = store + key **[planned: Phase 04]**; persisted search index encrypted under SIK or not persisted **[planned: Phase 05]**; service worker caches only static public assets, never `/api/*` **[planned: Phase 02/04]**; `Cache-Control: no-store` on API **[impl]**; storage canary scans in E2E **[planned: Phase 03]**; clear decrypted caches on lock; consider `Cache-Control: no-store` on authenticated HTML to avoid bfcache restoring decrypted views **[planned: Phase 03]**.
- **Residual:** L–M. Metadata in IndexedDB keys (record ids, types) is visible to anyone with disk access unless the keys themselves are opaque.

### T-18 Supply chain (npm, WASM, fonts, CI actions, build host) — T, E
- **Scenario:** A compromised dependency or transitive dependency executes in the browser (full access while unlocked) or on the server/CI (secrets, build output tampering → T-03).
- **Likelihood:** M. **Impact:** Critical.
- **Mitigations:** small, pinned dependency set with lockfile and `npm ci` **[impl]**; dependency policy in `docs/DEPENDENCIES.md` **[impl as policy]**; Argon2id WASM from a single vetted package (`hash-wasm`), embedded, no runtime CDN **[planned: Phase 03]**; Argon2id known-answer test vectors (RFC 9106) to detect a tampered WASM **[planned: Phase 03]**; self-hosted fonts, no third-party CDNs, `font-src 'self'` **[impl]**; `npm audit` in CI and before each phase gate **[planned: Phase 03+]**; SHA-pinned GitHub Actions with least-privilege `permissions:` **[impl]** (SEC-11 fixed, pending re-verification); `check-forbidden` telemetry/package denylist **[impl]**.
- **Residual:** M–H. Install-time scripts and transitive updates remain a risk; KATs only detect wrong outputs, not exfiltration.

### T-19 Third-party dependency vulnerabilities — I, E, D
- **Scenario:** A known CVE in Next.js, React, `pg`, zod, PGlite, `hash-wasm`, etc.
- **Likelihood:** M–H. **Impact:** varies (Next.js RCE/SSR bugs → T-03).
- **Mitigations:** `npm audit` gate, prompt patching, minimal deps, Node runtime only for Route Handlers **[planned: Phase 03+, Phase 20 audit]**; a dependency review is a mandatory item of each phase gate **[planned]**.
- **Residual:** M. Zero-days.

### T-20 Scans, images and camera — I
- **Scenario:** Camera frames or scanned ID images retained in memory, object URLs, canvas, or sent to a server-side OCR.
- **Likelihood:** L–M. **Impact:** Critical (identity documents).
- **Mitigations:** OCR/QR entirely in the browser **[planned: Phase 07]**; `Permissions-Policy: camera=(self)` only **[impl]**; revoke object URLs and stop media tracks immediately **[planned: Phase 07]**; blobs encrypted with per-blob DEKs before upload **[planned: Phase 04/11]**.
- **Residual:** L–M. Browser/OS may cache camera frames; screenshots by the OS.

### T-21 KDF downgrade / parameter substitution by the server — T, I
- **Scenario:** AD4 (or DB writer AD3) returns weaker Argon2id params or an attacker-chosen salt in prelogin/login, so the next unlock produces an authKey that is cheaper to brute-force, or uses a salt shared across all users to enable precomputation.
- **Likelihood:** L. **Impact:** H.
- **Mitigations:** client refuses params below the floor (m ≥ 19 MiB, t ≥ 2) and unknown `alg`/`v` **[planned: Phase 03]**; unlock with substituted params fails anyway (wrong MRK → login and unwrap fail) unless the attacker only wants to capture a weak authKey.
- **Residual:** M. The floor is 3–10× weaker than the default; the server chooses the salt. See G-01.

### T-22 Ciphertext swapping, replay and rollback — T
- **Scenario:** AD3/AD4 moves a ciphertext to another record/user, replays an older version of a record, swaps `wrapMP` between users, deletes or withholds records, or reorders sync operations.
- **Likelihood:** L–M. **Impact:** M–H (integrity: e.g. restoring an old password, hiding a record).
- **Mitigations:** AAD binds purpose, owner, record type, record id and schema version for both DEK wrap and body; `wrapMP`/`wrapRK` AAD binds userId **[planned: Phase 03]**; any change fails the GCM tag and fails closed **[planned: Phase 03]**; envelope `v`/`alg` unknown → fail closed **[planned: Phase 03]**.
- **Residual:** M. AAD does not include a monotonic record revision, so a malicious server can serve an **older authentic version** of a record, or omit records entirely; the client cannot detect this without a client-held high-water mark or an authenticated vault manifest. See G-04.

### T-23 Metadata leakage — I
- **Scenario:** Server/DB/network observers learn: email, account existence, record types and counts per type (e.g. "has 3 bank accounts, 2 passports"), record sizes (≈ document size), timestamps (activity patterns), IP addresses, coarse user agent, share activity.
- **Likelihood:** H (inherent). **Impact:** M.
- **Mitigations:** keep plaintext columns to the minimum listed in CRYPTO_ARCHITECTURE §11 **[planned: Phase 04]**; titles, tags, names, URLs and all fields inside the encrypted body **[planned: Phase 04]**; no analytics **[impl]**; consider padding ciphertext to size buckets **[planned: Phase 04, optional]**.
- **Residual:** M (accepted). Record type and timestamps remain visible by design; hiding them would require an opaque single-blob or padded design (see G-05).

### T-24 Denial of service and account-lockout abuse — D
- **Scenario:** Attacker triggers per-account rate limits to lock the victim out; floods Argon2id-heavy flows (client-side, so cheap for the server) or scrypt verification (server CPU, ~50–100 ms each, memory ~16 MiB at N=2^15 r=8); floods share endpoints; unauthenticated `/api/health` triggers DB init (SEC-09).
- **Likelihood:** M. **Impact:** M.
- **Mitigations:** rate limits keyed on (account, IP) with backoff rather than hard account lockout; successful login from a known session/device not blocked by attacker-induced limits **[planned: Phase 03]**; global concurrency cap on scrypt verifications **[planned: Phase 03]**; hosting-level DDoS protection **[operational, Phase 21]**; health check without migrations on request path **[impl]**; init backoff/rate limit **[planned]** (SEC-09 partially resolved, remainder deferred).
- **Residual:** M. Distributed attacks against one account; scrypt is a server CPU amplifier.

### T-25 RLS bypass (authorization) — E, I, T
- **History (Phase 01 review):** SEC-01 (RESET ROLE / `set_config` impersonation inside `withUser`), SEC-02 (privileged `db.query` as the obvious API), SEC-03 (Supabase `anon`/`authenticated` default grants on bookkeeping tables), SEC-04 (temp-table shadowing across pooled connections).
- **Likelihood:** M (developer error, SQL injection). **Impact:** H — cross-account read/write of ciphertext and metadata; cannot decrypt other users' data.
- **Mitigations:** `ENABLE`+`FORCE` RLS on every table, owner policy, grants only to `vault_app` **[impl]** (`tests/data/rls.test.ts`); dedicated non-owner runtime role, migrations with a separate credential, revoke Supabase API-role privileges and `TEMP`, scoped `search_path` **[wip]** (working tree; re-verification pending); remove privileged `query` from the app-facing `Db` **[wip]**; parameterised queries only, extended protocol rejects multi-statement **[impl]**; two-user cross-account tests for every new table **[planned: every data phase]**; lint gate forbidding `role`/`set_config`/`reset` in feature SQL **[planned]**.
- **Residual:** M. Identity is still a GUC set by the server; any SQL injection inside a user scope can change it (Phase 01 residual). Confidentiality ultimately rests on client-side encryption, not RLS.

### T-26 Server-side request forgery (SSRF) — I, E
- **Scenario:** Server fetches a user-supplied URL (favicons, website metadata, breach checks, document import by URL).
- **Likelihood:** L (no such feature is planned). **Impact:** H if introduced (cloud metadata endpoints, internal DB).
- **Mitigations:** design rule: **the server makes no outbound requests based on user input** **[design]**; favicons/website metadata are not fetched server-side; the optional k-anonymity breach check (Phase 06, default off) must be a fixed-host request with no user-controlled URL, and its CSP/`connect-src` exception must be explicit and reviewed **[planned: Phase 06]**.
- **Residual:** L. Revisit if any outbound fetch is added.

### T-27 Timing attacks on authentication — I, S
- **Scenario:** Response-time differences reveal whether an email exists (DB hit vs HMAC fake-params path; scrypt run vs skipped) or leak verifier bytes via non-constant-time comparison.
- **Likelihood:** M. **Impact:** L–M (enumeration enables targeting and phishing).
- **Mitigations:** constant-time comparison (`crypto.timingSafeEqual`) on equal-length buffers **[planned: Phase 03]**; run scrypt against a dummy verifier for unknown accounts **[planned: Phase 03]**; prelogin performs a comparable amount of work on both paths **[planned: Phase 03]**; session token lookup by SHA-256 hash (no secret-dependent comparison in SQL) **[planned: Phase 03]**.
- **Residual:** L–M. Network jitter masks small differences but statistical attacks remain possible; signup "email already registered" is a separate, non-timing enumeration channel (G-03).

### T-28 Malicious or stale service worker — T, E
- **Scenario:** An XSS or a one-time server compromise installs/keeps a malicious service worker that persists after the bug is fixed; a stale SW serves an old vulnerable build.
- **Likelihood:** L. **Impact:** Critical (persistent code injection).
- **Mitigations:** SW script served from our origin with `Cache-Control: no-cache` and a narrow scope; SW never caches `/api/*` or authenticated HTML; versioned SW with a kill-switch path that unregisters itself **[planned: Phase 02/04/19]**; `worker-src 'self' blob:` **[impl]**, review whether `blob:` is needed **[planned]**.
- **Residual:** L–M.

### T-29 Repudiation and audit — R
- **Scenario:** User cannot tell whether a session/share/MP change was theirs.
- **Likelihood:** M. **Impact:** L–M.
- **Mitigations:** user-visible session list (created/last seen/coarse device label) **[planned: Phase 03]**; security event list (login, MP change, recovery used, share created/viewed/revoked, export) without content **[planned: Phase 03/17]**.
- **Residual:** L. A server-side audit log can be altered by AD4.

### T-30 Insider developer error (sharp edges) — E, I
- **Scenario:** AD12 uses a privileged DB path, logs a key, passes a raw `Uint8Array` key where an envelope is expected, reuses an IV, decrypts without AAD, or ignores a failed verification.
- **Likelihood:** H over 21 phases. **Impact:** H.
- **Mitigations:** misuse-resistant crypto API: callers never choose algorithm, IV or AAD format; encrypt/decrypt take semantic types (`RecordContext`), fail closed by throwing **[planned: Phase 03]**; `@/core/data/server` exposes only `withUser`/`withAnonymous`, `.privileged` lint-restricted to the data layer and auth bootstrap **[impl]** (SEC-02 fixed, pending re-verification); ESLint boundary rules incl. relative imports **[impl]** (SEC-10 resolved); independent review per phase **[process]**; canary tests **[planned]**.
- **Residual:** M.

---

## 5. What we CAN and CANNOT protect against

### 5.1 What we CAN protect against (once planned controls are implemented and verified)

- **A stolen database or server-side backup** does not reveal vault contents, as long as the user's master password is strong. The attacker sees emails, record types, counts, sizes and timestamps.
- **A passive server compromise** (someone reading the database, logs or traffic on the server) does not reveal vault contents, because the server never receives the master password, vault keys or plaintext.
- **Moving or swapping encrypted records** between users or records is detected and refused.
- **Another user of the service** cannot read or change your records through the API: row-level security blocks cross-account access, and even if it failed they would only get ciphertext.
- **Someone on the network** (public Wi-Fi) cannot read or change traffic (HTTPS + HSTS), unless the user ignores certificate warnings.
- **Online password guessing** is slowed by Argon2id and rate limits.
- **A stolen, locked or switched-off device** exposes only encrypted data, unless the master password is weak.
- **Most XSS and CSRF classes** are blocked by React escaping, a strict nonce-based CSP, SameSite cookies and Origin checks.
- **Accidental leaks** to logs, URLs, referrers and analytics are reduced by design: no analytics, no secrets in URLs, redacted logs, canary tests.
- **A forgotten master password** is recoverable **if** the user kept the recovery key.

### 5.2 What we CANNOT protect against (stated plainly)

- **A compromised device while the vault is unlocked.** Malware, a keylogger, a remote-access tool or a person at your unlocked screen can see everything you can see.
- **A malicious or compromised server that ships modified JavaScript.** In a web app, the server delivers the code that handles your master password. If an attacker controls that code, they can capture your master password or data the next time you unlock. Client-side encryption cannot prevent this; it can only make a silent, passive breach useless.
- **Malicious browser extensions** that you have allowed to read this site. They run inside the page and can read what you type and see.
- **Phishing** if you type your master password into a fake site.
- **A weak master password** combined with a stolen database, backup file or laptop. Argon2id makes each guess expensive, but it cannot make a guessable password safe.
- **Losing both the master password and the recovery key.** Your data is then permanently unreadable. Nobody, including the operator, can recover it. This is by design.
- **Anything after you share it.** Once a recipient has opened a share link, revoking the link cannot recall what they saw or copied.
- **Clipboard history and cloud clipboard sync.** Browsers cannot remove copied values from OS clipboard history.
- **Data copied out of the app** (screenshots, printouts, exported plaintext if ever offered, your own notes elsewhere).
- **Metadata visible to the server:** your email, how many records of each type you have, their approximate sizes, and when you use the app.
- **A server that deletes or withholds your data, or serves an older version of a record.** Encryption shows that data came from you; it cannot force the server to keep it. Keep your own encrypted backups.
- **An attacker who already obtained your vault key** (for example from an earlier unlocked-device compromise) keeps the ability to decrypt record bodies that have not been rewritten, even after a master-password change (see G-06).
- **Zero-day vulnerabilities** in browsers, the OS, Next.js or other dependencies.

---

## 6. Security assumptions

1. Browser vendors implement Web Crypto (AES-GCM, HKDF, `getRandomValues`), same-origin policy, CSP and HttpOnly cookies correctly.
2. AES-256-GCM, HKDF-SHA-256, SHA-256, scrypt and Argon2id are secure as standardised; `hash-wasm` implements Argon2id correctly (checked by RFC 9106 known-answer tests, planned).
3. TLS is correctly deployed with HSTS; the user does not bypass certificate errors.
4. The JavaScript the user's browser loads is the code in this repository's reviewed build (see T-03 — this is the assumption we cannot enforce).
5. The user's device and browser profile are not compromised at the time of unlock.
6. The user chooses a master password of adequate strength and stores the recovery key safely and separately.
7. Server secrets (DB credentials, prelogin pepper) are injected via the host's secret store, never committed, and differ between environments.
8. Production runs on managed Postgres (Supabase target) with the runtime/migration role split of ADR-0002 item 5; PGlite is dev/test only.
9. The app is served from its own registrable domain (no shared parent domain with untrusted content).
10. Rate-limit state is shared across server instances in production (otherwise per-instance limits are weaker; G-09).

---

## 7. Review cadence

- **Every phase gate:** the phase's independent reviewer checks the threats tagged to that phase in §8 and updates their status in this file.
- **On design change** to crypto, auth, sharing, backup, storage or any new outbound network call: update this document in the same change.
- **Phase 17** (sharing/backup/recovery) and **Phase 19** (passkeys/autofill/PWA hardening): full re-read of T-13, T-14, T-28 and §5.
- **Phase 20:** independent audit against this document; every **[planned]** label must become **[impl]** with a test path, or be explicitly accepted as residual risk.
- **After release:** at least every 6 months, after any security incident, and after any major Next.js/React upgrade.

---

## 8. Threat → control → test mapping

| Threat | Key control(s) | Status | Test / evidence |
|---|---|---|---|
| T-02 DB compromise | Zero-knowledge storage; canary never in DB | planned: Phase 03/04 | planned: Phase 03 `tests/security` canary DB scan |
| T-02/T-25 | Runtime/migration role split; Supabase API roles revoked; TEMP revoked | impl | `tests/data/rls.test.ts`, `tests/data/migrate.test.ts`, `tests/data/roles.test.ts` (SEC-03/04 resolved; SEC-01 NEW-1/NEW-2 fixes pending re-verification) |
| T-03 Backend / malicious JS | Operational controls; no plaintext to server; SW update policy | planned: Phase 02/04/21 | planned: Phase 21 deployment checklist; Phase 03 network canary scan (passive part only) |
| T-04 Account access | Argon2id authKey; rate limits; re-auth; session revoke | planned: Phase 03 | planned: Phase 03 integration + E2E auth flows |
| T-05 Session | `__Host-` HttpOnly Secure SameSite=Strict cookie; hashed tokens; expiry; revoke on MP change | planned: Phase 03 | planned: Phase 03 cookie attribute + expiry tests |
| T-06 XSS | Nonce CSP, `strict-dynamic`, `object-src/base-uri` none | impl | `tests/security/headers.test.ts` |
| T-06 | Anchor proxy matcher; API CSP (SEC-05) | resolved (unit level) | planned: Phase 03 header probe test for `/_next/staticX`, `/favicon.icoX`, `/api/nope` |
| T-06 | Lint ban on `dangerouslySetInnerHTML`; Trusted Types | planned: Phase 02/18 | planned: lint rule test; Phase 18 CSP check |
| T-07 CSRF | SameSite=Strict; Origin check; JSON-only | partial (JSON-only impl) | planned: Phase 03 cross-origin request tests |
| T-08 Extensions | Auto-lock; masked fields; guidance | planned: Phase 03/06/21 | planned: Phase 03 auto-lock E2E |
| T-09 Phishing | Passkey unlock; recovery-key UX copy | planned: Phase 03/19 | planned: Phase 19 WebAuthn E2E (virtual authenticator) |
| T-10 Weak MP | Strength meter; minimum length; common-password block | planned: Phase 03 | planned: Phase 03 unit tests |
| T-11 Brute force | Argon2id 64 MiB/t3; floor; wrapMP only after auth; rate limits | planned: Phase 03 | planned: Phase 03 KDF KAT, floor-refusal test, rate-limit test; `docs/security/KDF_BENCHMARKS.md` |
| T-12 Leakage | No analytics; redaction; generic errors; no-referrer; no-store | impl (partial) | `tests/core/logger.test.ts`, `tests/core/errors.test.ts`, `tests/security/headers.test.ts` |
| T-12 | Redaction gaps (SEC-06), telemetry denylist (SEC-11) | partially resolved (SEC-06 residual accepted); SEC-11 fixed, pending re-verification | planned: Phase 03 canary log tests incl. `authKey` field |
| T-12 | Canary scans of logs/URLs/storage/network | planned: Phase 03 | planned: Phase 03 E2E using `e2e/fixtures/canary.ts` |
| T-13 Backup | BK-encrypted manifest; integrity list; verify-before-restore; re-auth | planned: Phase 17 | planned: Phase 17 tamper + restore tests |
| T-14 Sharing | Random id; fragment key; server expiry/revoke; minimal re-encrypted subset; rate limits | planned: Phase 17 | planned: Phase 17 expiry, revocation, fragment-not-sent tests |
| T-15 Device | Lock wipes key ring + caches; idle/tab-hide auto-lock; offline cache under LSK | planned: Phase 03/04 | planned: Phase 03 "keys wiped on lock/logout" tests |
| T-16 Clipboard | Auto-clear where supported; honest messaging | planned: Phase 06 | planned: Phase 06 clipboard timer tests |
| T-17 Storage | LSK/SIK envelopes; SW never caches API; storage canary | planned: Phase 03/04/05 | planned: Phase 04 IndexedDB inspection test |
| T-18/T-19 Supply chain / CVEs | Lockfile; pinned deps; no CDN; Argon2id KAT; npm audit; SHA-pinned actions | partial | `scripts/check-forbidden.mjs`; planned: Phase 03 RFC 9106 KAT; Phase 20 audit |
| T-20 Scans | Local OCR; `camera=(self)`; revoke object URLs | partial (Permissions-Policy impl) | `tests/security/headers.test.ts`; planned: Phase 07 |
| T-21 KDF downgrade | Param floor; unknown alg fails closed | planned: Phase 03 | planned: Phase 03 unit test: params below floor rejected |
| T-22 Swap/replay | AAD binding; envelope version fail-closed | planned: Phase 03 | planned: Phase 03 tamper tests (bit flip, swapped record id/owner/type) |
| T-22 Rollback | High-water mark / signed manifest (G-04) | not designed | — |
| T-23 Metadata | Minimal plaintext columns; everything else in body | planned: Phase 04 | planned: Phase 04 schema review test (column allowlist) |
| T-24 DoS/lockout | Backoff not hard lockout; scrypt concurrency cap | planned: Phase 03 | planned: Phase 03 rate-limit tests |
| T-25 RLS | FORCE RLS; owner policy; two-user tests | impl (+wip fixes) | `tests/data/rls.test.ts` |
| T-26 SSRF | No user-controlled outbound fetches | design | planned: Phase 20 grep/CodeQL check for server-side `fetch` |
| T-27 Timing | `timingSafeEqual`; dummy scrypt for unknown users | planned: Phase 03 | planned: Phase 03 unit tests (code path parity) |
| T-28 Service worker | No-cache SW; no API caching; kill-switch | planned: Phase 02/04/19 | planned: Phase 19 PWA tests |
| T-29 Audit | Session list; security events | planned: Phase 03/17 | planned: Phase 03 session list E2E |
| T-30 Dev error | Misuse-resistant crypto API; restricted DB API; lint | planned/impl | `tests/security/eslint-boundaries.test.ts` (SEC-10 resolved; SEC-02 `.privileged` rule pending re-verification) |

---

## 9. Design gaps and recommendations for `CRYPTO_ARCHITECTURE.md`

These are recommendations to the Stream B author; this document does not change the design.

- **G-01 Server-chosen salt and weak floor (T-21).** The server supplies both salt and params. A malicious server can hand every user the same salt at floor parameters, capture authKeys at the next login and run one shared precomputation. Recommend: derive the effective Argon2id salt client-side as `SHA-256("pv/v1/salt" || normalised email || server_salt)` so salts cannot be shared across accounts; raise the floor toward the default (e.g. m ≥ 46 MiB); and cache the last-seen params per account on the device, warning if they go down.
- **G-02 `authKey` is a log-redaction blind spot.** SEC-06 found that key names containing `auth` are not redacted. `authKey` and `recoveryAuthKey` travel in request bodies. Recommend: Route Handlers must never log request bodies, and add a canary test for exactly these field names.
- **G-03 Enumeration via signup and recovery.** Prelogin fake params do not cover "email already registered" at signup or different recovery responses. Also, fake params must be indistinguishable from real ones, including accounts still on older or upgraded params. Recommend uniform responses and timing, or accepting enumeration explicitly as a residual risk.
- **G-04 No rollback/omission detection (T-22).** AAD includes `schemaVersion` but not the record revision. A server can replay an older authentic record version or withhold records. Recommend: include the record revision in the AAD and keep a client-side per-record high-water mark in the encrypted local store. Optionally keep an encrypted, VK-authenticated vault manifest (ids + revisions) that is checked on sync.
- **G-05 Record type in AAD and in plaintext.** This is a necessary metadata leak (T-23), and it should be documented there as accepted. Consider size padding for blobs.
- **G-06 MP change and VK rotation do not re-encrypt bodies.** A master-password change keeps VK, so anyone who already has an old `wrapMP` and the old MP (for example a phished MP) still has VK. Rotating VK only re-wraps DEKs, so an attacker who already exfiltrated VK can unwrap the *old* DEKs from any earlier dump, and the bodies stay decryptable. Recommend: the "suspected compromise" flow should re-encrypt bodies with fresh DEKs, not only re-wrap them, and should tell the user that an MP change alone is not enough after a compromise.
- **G-07 Sharing must not share the record DEK.** §10 says "the record DEK (or a re-encryption of the minimal fields)". Wrapping the record DEK under SK exposes the whole body, including fields the user did not choose to share, and every future decryption of that record version. Recommend making minimal-field re-encryption under a fresh share DEK mandatory.
- **G-08 CSP vs WASM worker.** The current CSP has no `'wasm-unsafe-eval'`, and `/_next/static/*` (where bundled worker scripts live) is excluded from the proxy and gets no security headers (SEC-05). Recommend: document which CSP governs the Argon2id worker, allow `'wasm-unsafe-eval'` only where required (never `'unsafe-eval'` in production), and review the need for `worker-src blob:`.
- **G-09 Rate-limit storage.** In-memory rate limits are per instance and reset on cold start (serverless). Recommend a Postgres-backed counter table, or document the limitation in `AUTH_DESIGN.md`.
- **G-10 Offline unlock caches `wrapMP` on the device.** This creates an offline brute-force oracle on any stolen laptop (T-15), with no rate limit. Recommend: make it explicit in §10/Phase 04, offer a "shared device / no offline unlock" option, and enforce the KDF floor on cached params too.
- **G-11 `wrapMP` AAD binds `userId` but not `key_version` or KDF params.** A substituted params set fails anyway (wrong key), but binding `key_version` lets the client detect a rollback of `wrapMP` to a pre-rotation VK. Recommend: `AAD = "pv|v1|vk|mp|<userId>|<key_version>"`.
- **G-12 scrypt CPU cost on the server is a DoS amplifier (T-24).** Recommend: a concurrency cap, and checking the rate limit *before* scrypt.

---

## 10. Phase 01 review findings referenced

SEC-01 (RLS/role escape; **partially resolved**, NEW-1/NEW-2 guard fixes pending re-verification), SEC-02 (privileged API; **partially resolved**, `.privileged` lint rule pending re-verification), SEC-03 (**resolved, simulated**; re-check on real Supabase in Phase 20), SEC-04 (**resolved**), SEC-05 (proxy matcher and API CSP; **resolved, unit level**), SEC-06 (log redaction gaps; **partially resolved**, residual accepted; NEW-3 ReDoS fixed, pending re-verification), SEC-07/08 (config; **resolved**), SEC-09 (health init; **partially resolved**, backoff deferred), SEC-10 (relative-import boundary bypass; **resolved**), SEC-11 (telemetry denylist, SHA-pinned actions; **fixed, pending re-verification**), SEC-12 (Trusted Types, `style-src-attr`; **deferred to Phase 18/19, accepted**), SEC-13/14 (**resolved**), NEW-4 (this status update; **resolved**). Source: `docs/reviews/PHASE_01_security.md` (Re-verification 2026-11-26).
