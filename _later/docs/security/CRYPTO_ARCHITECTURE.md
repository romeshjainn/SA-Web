# Cryptographic Architecture

Status: Phase 03 design (Lead). Addendum for sharing/backup in Phase 17. Covers S04 (crypto), hooks for S25/S26/S27.
Primitives are vetted only: Argon2id (WASM, `hash-wasm`), Web Crypto AES-256-GCM, HKDF-SHA-256, SHA-256, CSPRNG (`crypto.getRandomValues`). No custom algorithms.

## 1. Goals and non-goals

- The server (Next.js Route Handlers, Postgres) **never** receives the master password, any key that can decrypt vault data, or plaintext vault content. A full database + server compromise yields ciphertext, wrapped keys, KDF parameters and minimal metadata.
- Authentication (proving who you are to the server) is separate from vault encryption (being able to read data). An auth token or DB credential is never a vault key.
- Forgotten master password **and** lost recovery key = unrecoverable data. This is stated plainly to the user.
- Non-goal: protecting an unlocked vault on a compromised device or against a malicious extension with page access (see `THREAT_MODEL.md`).

## 2. Key hierarchy

```
master password (MP)  ── never leaves the browser, never stored
   │  Argon2id(MP_nfkc, salt_kdf[16B, per account], params)   [Web Worker]
   ▼
Master Root Key  MRK (32 B, imported as non-extractable HKDF key; raw bytes zeroed)
   ├─ HKDF(info="pv/v1/auth")      → authKey (32 B) ── sent to server (as base64url) for login only
   └─ HKDF(info="pv/v1/mp-kek")    → MP-KEK (AES-256-GCM, non-extractable, wrap/unwrap only)

Recovery Key RK (32 B random, shown once as 52-char base32 in groups; never stored by the app)
   ├─ HKDF(info="pv/v1/recovery-auth") → recoveryAuthKey ── sent to server only during recovery
   └─ HKDF(info="pv/v1/recovery-kek")  → RK-KEK (AES-256-GCM)

Vault Key VK (32 B random per account, generated client-side at signup)
   stored server-side twice, wrapped:  wrapMP = AES-GCM(MP-KEK, VK, AAD="pv|v1|vk|mp|<userId>|<keyVersion>")
                                       wrapRK = AES-GCM(RK-KEK, VK, AAD="pv|v1|vk|rk|<userId>|<keyVersion>")
   imported as non-extractable HKDF key after unwrap; raw bytes zeroed
   ├─ HKDF(info="pv/v1/item-wrap")    → IWK  (AES-256-GCM)  wraps per-record DEKs
   ├─ HKDF(info="pv/v1/local-store")  → LSK  (AES-256-GCM)  encrypts IndexedDB cache/queue (Phase 04)
   ├─ HKDF(info="pv/v1/search-index") → SIK  (AES-256-GCM)  encrypts persisted search index (Phase 05)
   └─ HKDF(info="pv/v1/backup")       → BK   (AES-256-GCM)  encrypts backup manifests (Phase 17)

Per-record Data Encryption Key DEK (32 B random, fresh on every write)
   record body = AES-GCM(DEK, plaintext JSON, AAD)
   wrappedDek  = AES-GCM(IWK, DEK, AAD)
Per-blob DEK (documents/scans, Phase 04/11): same pattern, chunked.
```

HKDF salt: 32 zero bytes is acceptable for HKDF when the IKM is uniformly random (MRK, VK, RK); we use the fixed, documented salt `SHA-256("pv/v1/hkdf-salt")` for domain separation. `info` strings are unique per purpose (key separation).

## 3. Envelope format (versioned, crypto-agile)

All ciphertexts use one envelope, serialised as JSON with base64url fields:

```json
{ "v": 1, "alg": "A256GCM", "iv": "<12 B>", "ct": "<ciphertext||tag>" }
```

Encrypted record payload stored server-side:

```json
{ "v": 1, "dek": { "v":1, "alg":"A256GCM", "iv":"…", "ct":"…" }, "body": { "v":1, "alg":"A256GCM", "iv":"…", "ct":"…" } }
```

- `v` and `alg` select the algorithm; unknown values fail closed. A future `v:2` can add e.g. XChaCha20-Poly1305 without breaking old data (crypto agility; old versions decrypt, new writes use the newest).
- **AAD** binds context and prevents swapping ciphertexts between records/users/versions:
  `AAD = UTF-8("pv|v1|" + purpose + "|" + ownerId + "|" + recordType + "|" + recordId + "|" + revision)`
  `revision` is the record's monotonically increasing server revision assigned at write (threat model G-04). The client keeps a per-record high-water mark (Phase 04) and rejects a lower revision, so a server cannot silently serve an older version.
  The same AAD is used for the DEK wrap and the body. Changing any field (moving a ciphertext to another record or user) fails authentication.
- KDF parameters are stored next to the salt: `{ "alg":"argon2id", "v":19, "m": <KiB>, "t": <iters>, "p": <lanes>, "salt": "<16 B>" }`. Unlock refuses parameters below the floor (§6), so a malicious server cannot downgrade the KDF.

## 4. Nonce / IV policy and key-usage limits

- 96-bit IVs from `crypto.getRandomValues` for every encryption. Never counter-based, never reused intentionally.
- DEKs are single-use per write (a new DEK and IV for every record version), so each DEK encrypts one message.
- IWK/LSK/SIK/BK encrypt small key-sized messages or cache entries. NIST SP 800-38D bounds random-IV GCM to 2^32 invocations per key; a personal vault performs orders of magnitude fewer (<10^6 over its life). Rotation (§7) resets the counter by changing VK.
- Tests assert IV uniqueness over 100 000 encryptions and that ciphertext tampering (any bit) fails.

## 5. Text normalisation

Master password is NFKC-normalised before Argon2id so the same password typed on different platforms derives the same key. It is held as a `Uint8Array` that is zero-filled after derivation (best effort; JS strings from inputs cannot be wiped — documented residual risk).

## 6. KDF parameters

Argon2id via `hash-wasm` (MIT; WASM embedded, runs in a dedicated Web Worker so the UI stays responsive). Parameters are chosen from browser benchmarks in `KDF_BENCHMARKS.md` and recorded in ADR-0004:

- Default: `m = 64 MiB, t = 3, p = 1` (OWASP 2024 lists m=46 MiB,t=1 / m=19 MiB,t=2 as minimums; we exceed them).
- Floor (refuse to unlock below): `m ≥ 46 MiB, t ≥ 2, p ≤ 4` — protects against server-side downgrade (threat model G-01).
- Salt: 16 random bytes per account (server-stored, regenerated on master-password change). The client derives the **effective** salt as `SHA-256("pv/v1/salt|" + normalisedEmail + "|" + storedSalt)`, so a malicious server cannot make many accounts share a salt for a batch attack.
- Params are per account and upgradable: on unlock, if stored params are below the current default, the client re-derives and re-wraps VK transparently.

## 7. Rotation

| What | How | Effect |
|---|---|---|
| Master password change | Unlock → derive new MRK (new salt) → re-wrap VK under new MP-KEK → new authKey verifier on server (one transaction). Requires re-auth. | Data not re-encrypted (VK unchanged). Other sessions are revoked. |
| Recovery key regeneration | New RK → new wrapRK + recovery verifier; old one stops working. | — |
| Vault key rotation (after suspected compromise) | Generate VK' → for every record: unwrap DEK with IWK, re-wrap with IWK' (bodies untouched) → re-wrap VK' under MP-KEK and RK-KEK → atomically swap `key_version`. Resumable; old VK kept until complete. | Ciphertext bodies unchanged; key wraps replaced. |
| Full re-encryption ("suspected compromise") | As vault-key rotation, but every record body is also decrypted and re-encrypted under fresh DEKs, so a stolen old VK cannot read new database copies. Old copies (backups) stay readable with the old VK — stated to the user (G-06). | Ciphertext bodies replaced. |
| DEK | New DEK on every write. | Implicit. |

## 8. Authentication (summary; full design in `AUTH_DESIGN.md`)

1. **Pre-login:** `POST /api/auth/prelogin {email}` → `{ kdf params, salt }`. Unknown emails get deterministic fake params (HMAC of email with a server pepper) to resist account enumeration.
2. Client: Argon2id → MRK → authKey. `POST /api/auth/login {email, authKey}`.
3. Server stores only `scrypt(authKey, serverSalt)` (N=2^15, r=8, p=1, Node built-in) and compares in constant time. authKey is high-entropy and derived through Argon2id, so a database thief must still pay Argon2id per password guess.
4. On success the server returns an opaque session cookie (256-bit random; DB stores SHA-256 only) **and** the wrapped key material `{wrapMP, kdf}`. The client unwraps VK locally; wrong password ⇒ login fails at step 3 and, independently, unwrap fails (GCM tag) ⇒ fail closed.

## 9. Memory hygiene and locking

- MRK, VK and subkeys are `CryptoKey` objects with `extractable: false` wherever Web Crypto allows; raw bytes are zeroed after import.
- Keys live in one in-memory key-ring module (`core/crypto/keyring`), never in React state, storage, URLs or logs.
- Lock (manual, idle timer, tab hidden policy, logout) drops all key references and clears decrypted caches; the page holds no plaintext afterwards except what the GC has not yet reclaimed (residual risk; documented).

## 10. Hooks for later phases

- **Local store (Phase 04):** IndexedDB values are envelopes under LSK with AAD = store name + key. Cache keeps ciphertext; decryption on read.
- **Search index (Phase 05):** built in memory after unlock; if persisted, encrypted under SIK.
- **Sharing (Phase 17):** a share creates a random share key SK and **re-encrypts only the fields chosen for sharing** under SK (never wraps the record's own DEK — G-07); SK is carried only in the URL fragment (`#k=…`, never sent to the server). The server enforces expiry/revocation on the ciphertext fetch.
- **Backup (Phase 17):** export = server ciphertext + wrapped keys + manifest encrypted under BK with a SHA-256 integrity list; restore verifies before writing.
- **WebAuthn/passkeys (Phase 19):** may *unlock* via the PRF extension by wrapping VK under a PRF-derived key (an additional wrap, like wrapRK). It never replaces the master-password hierarchy and is optional.

## 11. What the server stores (plaintext metadata)

`users`: id, email (normalised), created_at, kdf params, kdf salt, auth verifier (scrypt hash + salt), recovery verifier, wrapMP, wrapRK, key_version. `sessions`: token hash, user id, created/last-seen/expiry, coarse user-agent label. Records (Phase 04): id, owner, record type, version, timestamps, deleted flag, envelope. Nothing else.

## 12. CSP and workers

Argon2id WASM compilation needs `'wasm-unsafe-eval'` in `script-src` (Phase 03 adds it; it does not allow JS `eval`). The KDF runs in a module Web Worker served from `/_next/static/…` under `worker-src 'self' blob:`. Worker scripts are same-origin static assets; the page CSP governs what they can fetch (`connect-src 'self'`).

## 13. Review log

Threat-model recommendations G-01, G-04, G-06, G-07, G-08, G-11 are incorporated above; G-12 (rate-limit before scrypt, concurrency cap) and G-09 (DB-backed rate limits) are in `AUTH_DESIGN.md`; G-03 (sign-up enumeration) and G-10 (offline unlock brute force on a stolen device) are accepted residual risks with a "no offline unlock on this device" option planned for Phase 04.
