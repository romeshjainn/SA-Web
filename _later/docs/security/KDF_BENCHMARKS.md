# KDF Benchmarks — Argon2id in the browser

Run: `node scripts/bench-kdf.mjs --runs 3` (2026-11-26). Library: `hash-wasm` 4.12.0 (`argon2id`, WASM), executed in headless Chromium 159 via Playwright, main thread, p = 1, hashLength 32. Median of 3 runs.

- **1x = measured on** AMD Ryzen 5 5625U (6C/12T), 14 GiB RAM, Windows 11 — a mid-range 2022 laptop.
- **4x / 6x = simulated** with CDP `Emulation.setCPUThrottlingRate`. CPU throttling slows JS/WASM execution only; it does **not** model mobile memory bandwidth or memory pressure, so these are rough proxies for slower phones, not phone measurements. **No mobile hardware was measured** (no devices, no emulators — AGENTS.md rule 2).

| m (MiB) | t | p | 1x (measured, ms) | 4x (simulated, ms) | 6x (simulated, ms) |
|---|---|---|---|---|---|
| 19 | 2 | 1 | 52 | 269 | 476 |
| 46 | 1 | 1 | 91 | 331 | 617 |
| 46 | 2 | 1 | 132 | 665 | 1045 |
| 64 | 2 | 1 | 169 | 951 | 1615 |
| 64 | 3 | 1 | 264 | 1362 | 1997 |
| 128 | 3 | 1 | 813 | 3235 | 4695 |

## Choice (ADR-0004)

Target: unlock ≤ ~0.5 s on a mid-range laptop and ≤ ~2 s on a slow device (6x simulated); memory ≤ 64 MiB so low-memory phones do not crash the tab.

- **Default: m = 64 MiB, t = 3, p = 1** → 264 ms measured, ~2.0 s at 6x simulated. Exceeds OWASP 2024 minimums (m=46 MiB/t=1, m=19 MiB/t=2).
- **Floor: m ≥ 46 MiB, t ≥ 2** (refuse weaker server-supplied params).
- 128 MiB was rejected: ~4.7 s at 6x and higher OOM risk on low-memory phones.

## Limitations

The KDF will run inside a dedicated Web Worker in the app; worker vs main-thread cost is equivalent for WASM. Real phone timings are unknown; revisit in Phase 18/20 with any real-device data the owner can supply (optional, never a prerequisite).
