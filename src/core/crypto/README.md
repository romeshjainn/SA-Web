# core/crypto — client-side cryptography

Implements `docs/security/CRYPTO_ARCHITECTURE.md` (authoritative). Vetted primitives only:
Argon2id (`hash-wasm` 4.12.0), Web Crypto AES-256-GCM, HKDF-SHA-256, SHA-256, `crypto.getRandomValues`.
Runs in the browser; pure modules also run in Node ≥ 22 (Jest). Never import from server code.

## Public API (`@/core/crypto`)

| Area | Exports |
|---|---|
| Errors | `CryptoError` (`code`: `decryption_failed`, `invalid_input`, `kdf_rejected`, `kdf_failed`, `locked`, `invalid_recovery_key`, `payload_too_large`, `unsupported_environment`). Messages are fixed strings; no data is ever attached. |
| Encoding | `base64UrlEncode/Decode` (strict, canonical, no padding), `utf8Encode/Decode` (fatal), `constantTimeEqual`, `wipe` |
| Random | `randomBytes(n)` (chunked ≤ 65 536), `randomId()` (UUIDv4) |
| KDF | `DEFAULT_KDF`, `KDF_FLOOR`, `KDF_CEILING`, `newKdfParams()`, `assertKdfAcceptable()`, `kdfNeedsUpgrade()`, `normaliseEmail()`, `normalisePassword()` |
| AEAD | `seal(key, plaintext, aad)`, `open(key, envelope, aad)`, `buildAad(fields)`, `buildVaultKeyWrapAad(kind, userId, keyVersion)` |
| Account keys | `createAccountKeys`, `deriveLoginMaterial`, `unwrapVaultKey`, `rewrapForNewPassword`, `regenerateRecoveryKey`, `deriveRecoveryMaterial`, `encodeRecoveryKey`, `parseRecoveryKey` |
| Keyring | `getKeyring`, `requireKeyring`, `setKeyring`, `lockKeyring`, `isKeyringUnlocked`, `subscribeKeyringLock` |
| Records | `encryptRecord({keyring, ctx, plaintext})`, `decryptRecord({keyring, ctx, ciphertext})`, `MAX_RECORD_PLAINTEXT_BYTES` (1 MiB) |

Separate entry points:
- `@/core/crypto/kdf-client` (`client-only`): `workerKdfRunner` / `deriveMasterRootKeyInWorker` — pass as `runner` to the account functions in the browser so Argon2id runs in a module Web Worker (fresh worker per derivation, terminated after; main-thread fallback only when `Worker` is unavailable). Without a runner the derivation runs on the calling thread.
- `@/core/crypto/testing` — **tests only**: `enableWeakKdfForTests()` (throws unless `NODE_ENV === "test"`), `newTestKdfParams()` (m=256 KiB, t=1). Even when enabled, `assertKdfAcceptable` still rejects these params and the worker path always uses the production floor.

Lower-level modules (`hkdf`, `aead` key wrapping, `envelope`, `argon2`) are importable by path for later phases but are not re-exported.

## Exact formats

- **Envelope** (JSON): `{"v":1,"alg":"A256GCM","iv":b64url(12 B),"ct":b64url(ciphertext‖16-byte tag)}`. Exactly these four keys; unknown `v`/`alg`, other IV lengths, non-canonical base64url or extra keys → `decryption_failed`.
- **RecordCiphertext**: `{"v":1,"dek":Envelope,"body":Envelope}`. `body` = AES-GCM(DEK, UTF-8 JSON, AAD); `dek` = AES-GCM(IWK, raw DEK 32 B, AAD) via `wrapKey`. Fresh DEK + IVs per write.
- **Record AAD**: UTF-8 `pv|v1|<purpose>|<ownerId>|<recordType>|<recordId>|<revision>`. Components: 1–200 chars, no `|`, no control chars; revision: safe integer ≥ 0.
- **VK wrap AAD**: UTF-8 `pv|v1|vk|<mp|rk>|<userId>|<keyVersion>` (keyVersion ≥ 1).
- **KdfParams**: `{"alg":"argon2id","v":19,"m":KiB,"t":iters,"p":lanes,"salt":b64url(16 B)}`. Default m=65536, t=3, p=1. Floor: m ≥ 47104, t ≥ 2, 1 ≤ p ≤ 4. Ceiling: m ≤ 1048576 (1 GiB), t ≤ 32.
- **Effective Argon2id salt**: `SHA-256( UTF-8("pv/v1/salt|" + normaliseEmail(email) + "|") ‖ storedSalt[16] )`; `normaliseEmail` = trim → NFKC → lowercase. Argon2id output 32 B = MRK.
- **Password**: NFKC → UTF-8 bytes (lone surrogates rejected); buffer wiped after derivation.
- **HKDF**: SHA-256, salt = `SHA-256("pv/v1/hkdf-salt")`, info = `pv/v1/auth`, `pv/v1/mp-kek`, `pv/v1/recovery-auth`, `pv/v1/recovery-kek`, `pv/v1/item-wrap`, `pv/v1/local-store`, `pv/v1/search-index`, `pv/v1/backup`. `authKey`/`recoveryAuthKey` = 32 B output, base64url (43 chars).
- **Recovery key**: 32 random bytes ‖ 4-bit checksum (high nibble of `SHA-256(UTF-8("pv/v1/rk-check") ‖ RK)[0]`) = 260 bits → 52 Crockford base32 symbols (`0123456789ABCDEFGHJKMNPQRSTVWXYZ`, MSB first), displayed as 13 groups of 4 joined by `-`. Parsing: case-insensitive, spaces/dashes ignored, `O→0`, `I/L→1`. The checksum catches ≈ 15/16 of typos early; a wrong key still fails at the server verifier and the GCM tag.
- **userId**: generated client-side at sign-up (`randomId()`, UUIDv4, lowercase) because it is bound into the wrap AAD before the server is contacted. The server must validate the format and reject duplicates (it never trusts the id for anything but uniqueness/ownership).

## Key handling

- MRK, RK, VK are imported as non-extractable HKDF keys; `importRootKey` zero-fills the raw bytes.
- VK is created with `generateKey` (extractable only so it can be wrapped) and leaves Web Crypto only as `wrapMP`/`wrapRK`. Unlock uses `unwrapKey` directly into a non-extractable HKDF key, so raw VK bytes never enter the JS heap. Re-wrap (password change, recovery, RK regeneration) unwraps into a short-lived extractable AES-GCM handle that is only passed to `wrapKey`.
- DEKs likewise: generated in Web Crypto, wrapped with `wrapKey`, unwrapped as non-extractable decrypt-only keys.
- KEKs are returned as `Kek {kind: "mp"|"rk", key}` so the wrap AAD kind always matches the KEK.
- The keyring (`VaultKeyring`) holds IWK (`wrapKey/unwrapKey`) and LSK/SIK/BK (`encrypt/decrypt`), all non-extractable, in a private field. `toJSON` throws; `wipe()` drops references and marks it locked; `subkey()` then throws `locked`.

## Memory-hygiene limits (residual risk)

- JS strings cannot be wiped: the password typed into an input, `authKey`/`recoveryAuthKey` (sent as base64url strings), the recovery-key display string and decrypted JSON strings remain until GC.
- `wipe()` zero-fills our buffers only; engine copies, hash-wasm's WASM heap (mitigated by a fresh, terminated worker per derivation in the browser) and Web Crypto internals are out of reach.
- Locking drops key references; already-decrypted objects held by UI code must be cleared by their owners.

## Tests

`tests/crypto/*.test.ts` (Jest node project): AES-GCM, HKDF, Argon2id known answers; tamper/AAD/swap/rollback; IV uniqueness over 100 000 seals; KDF floor/downgrade; recovery-key round trip and typo detection; full account flow; canary non-leakage.
