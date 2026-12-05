# ADR-0004: Argon2id parameters and in-project authentication

- Date: 2026-11-26
- Status: Accepted (Lead); subject to Phase 03 adversarial review
- Phase: 03
- Requirement IDs: S04, S34

## Decision
1. **KDF:** Argon2id via `hash-wasm` 4.12.0 (MIT, WASM embedded; pinned to a release with long exposure rather than the 3-week-old 4.13.0). Default m = 64 MiB, t = 3, p = 1, 16-byte salt, 32-byte output; floor m ≥ 46 MiB, t ≥ 2. Evidence: `docs/security/KDF_BENCHMARKS.md` (measured vs simulated labelled). CSP gains `'wasm-unsafe-eval'` in `script-src` (permits WebAssembly compilation, not JS eval).
2. **Password strength:** `@zxcvbn-ts/core` 4.2.0 + `language-common` 4.1.3 + `language-en` 4.1.1, bundled (offline), lazy-loaded on the sign-up / change-password screens.
3. **Authentication:** in-project, per `docs/security/AUTH_DESIGN.md` (client-derived authKey, scrypt verifier, opaque hashed session tokens, SECURITY DEFINER auth functions, DB-backed rate limits). Supabase Auth not used (ADR-0002).

## Alternatives rejected
- PBKDF2 (Web Crypto native): not memory-hard.
- `argon2-browser`: unmaintained since 2022.
- scrypt in the browser: no vetted maintained WASM with comparable ergonomics; Argon2id is the spec's preference.
- Supabase Auth / GoTrue: unavailable locally; second secret surface.

## Consequences
Unlock costs ~0.3 s on a mid-range laptop; slower devices may take ~2 s (simulated). Params are per-account and upgradable on unlock.
