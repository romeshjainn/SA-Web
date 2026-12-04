# Gate 2 — UX architecture package

Date: 2026-12-04 · Phase: P2 Define · Status: **G2 decided 2026-12-04** (`decisions-g2.md`: Concept C + Money hybrid approved; nine decisions below), **RM-1…RM-21 still awaiting the owner** (`removals-review.md`) · No visual styling in any deliverable.

## How it was produced
| Step | Who | Output |
|---|---|---|
| Function catalogue | Researcher | `function-catalogue.md`: 436 functions with IDs |
| Pattern research | Researcher | `research/patterns.md`: 48 cited sources |
| Concepts + architecture | UX Architect | `ia-concepts.md` … `rationale.md` |
| Function map + defect plan | Analyst | `preservation-map.md`, `defects-coverage.md` |
| Flows | Interaction designer | `flows.md`: E1–E5, J1–J16, X1–X3 |
| Accessibility review | UX & A11y Specialist | `reviews/a11y-usability.md`: 63 findings (3 blockers) |
| Independent critique | Independent Reviewer (blind re-score) | `reviews/critique.md`: "approve with required changes" |
| Revision | UX Architect, per brief `02b` | All findings addressed or rejected with evidence (revision log at the end of `rationale.md`) |
| Verification | Orchestrator | 436/436 mapping check re-run; code claims spot-checked |

## The ten requested items: where to find them
| # | Item | File |
|---|---|---|
| 1 | Three complete structural concepts | `ia-concepts.md` (A "Ask" search-first · B "Jobs" verb hubs · C "Library" unified list) |
| 2 | Comparative scoring | `ia-concepts.md` § Scoring matrix (owner-weighted E1–E5, phone/desktop, sensitivity analysis, critic's blind scores) |
| 3 | Recommended architecture | `information-architecture.md`, `screens.md` |
| 4 | Low-fidelity wireframes | `wireframes.md` (monochrome ASCII, phone and desktop) |
| 5 | Desktop and mobile navigation | `navigation.md` |
| 6 | Complete function mapping | `preservation-map.md` (436/436) |
| 7 | Resolution plan for all 18 defects | `defects-coverage.md` |
| 8 | Accessibility findings | `reviews/a11y-usability.md` + resolutions in the revision log |
| 9 | Independent critique | `reviews/critique.md` |
| 10 | Trade-offs and design rationale | `rationale.md` (decisions, alternatives rejected, trade-offs, risks, revision log) and `interaction-rules.md` |
| + | User flows with tap counts | `flows.md` |

## Scores (1–5; owner-weighted E1–E5, phone 0.6 / desktop 0.4)
| | A Ask | B Jobs | C Library | **Recommended: Library + Money** |
|---|---|---|---|---|
| Architect (revised) | 4.22 | 4.15 | 4.33 | **4.43** |
| Independent critic (blind) | 4.24 | 4.24 | 4.22 | **4.37** |
| Secondary criteria (mean) | 3.50 | 3.33 | 4.67 | 4.50 |

The recommendation wins under both scorings, by about 0.10–0.15. Honest reading: C is the base because of the secondary criteria
(learnability, coverage, build risk), not raw retrieval speed. All of the hybrid's lead over C comes from the dedicated Money destination (E4).

## The recommended architecture in brief
- **4 destinations:** Home · Vault · Money · Search (phone tab bar; desktop collapsible sidebar plus ⌘K palette). No More menu. The old 13 collection pages become type filters of one Vault list with one item template. Old URLs keep working.
- **Retrieval first:** inline copy on every row (passwords: username, password, Open site; cards: number and expiry, CVV kept separate; bank: account number, IFSC). Pinned + recent + primary bank account on Home. Search covers the whole vault, including bills, dates, holdings and file names, with copy from the results.
- **Money:** balances with inline update, "Update all" (new value or "No change"), and every bill (card and other) in one place with a single "Mark paid".
- **Documents:** vehicle papers shown alongside documents (data unchanged), preview, and share from the item and from Shared links.
- **Trust:** R-PRIV (one privacy mode, one revealed value at a time, single money reveal, honest clipboard text) and R-DEST (undo bound to the store's real window; erase = password + ERASE, delete account = password + DELETE, counts + backup, on its own page).
- **No swipe-only interactions**; nothing covers the copy buttons; rows never move under the finger; full keyboard and focus model; works at 320 px; no orientation lock.

## Expected effect (phone taps from Home, estimates for P5 validation)
| Experience | Today | New |
|---|---|---|
| E1 search and act | 3 + typing | 2 + typing (desktop: ⌘K) |
| E2 copy a frequent item | 2 (passwords only) | 1 (any type) |
| E3 copy bank number + IFSC | 3 + swiping | 1–3 |
| E4 update all balances | 5 | 3 |
| E5 find + preview a document | 3–4 | 2–3 |
| J5 mark a card bill paid (no statement) | 3–5 | 2 |
| J15 renew vehicle insurance | 8–10 | ~5 |

## Decisions needed at G2
**Approve:** the recommended architecture, and the 21 removals/merges RM-1…RM-21 (`rationale.md` §5). Highlights: the old tab bar and nav sheet, Balance % KPI, per-page amount eyes,
category launcher, carousels, duplicate Delete account, floating add button, and confirm dialogs on ten undoable single-item deletes (RM-20).

**Owner questions (`rationale.md` §9), each with a recommendation:**
| Q | Question | Recommendation |
|---|---|---|
| Q-6 / RM-17 | Autofocus the unlock field on phone? | **Decided G2 #1:** yes, lock screen only; RM-17 withdrawn |
| FP-2 | Locking discards unsaved work | **Decided G2 #2:** keep, honest wording + notice after unlock |
| FP-3 | "Lock when hidden: immediately" breaks copy-and-switch | Honest wording + device check in P5 |
| FP-5 | Privacy mode synced across devices or per device? | **Decided G2 #3:** per device, on by default (`privacy-security.md` §2) |
| Q-1 / B18 | Set amount owed to ₹0 when paid ≥ owed? | **Decided G2 #4:** yes, ticked by default |
| Q-2 | Prefill the balance after Mark paid? | No |
| Q-3 | Phone 60 / desktop 40 weighting right? | **Decided G2 #7:** confirmed |
| Q-5 | Bulk delete: undo up to 5, confirm above? | Yes |
| Q-13 | Remove confirms on ten undoable deletes (RM-20) | Approve |
| Q-14 | Credit card number follows privacy mode (passwords/CVV stay always hidden) | **Decided G2 #5:** yes |
| Q-15 | Joint holder: display only, or also optional edit? | **Decided G2 #6:** display + optional edit |
| Q-16 | Keep "press back twice to exit" on Android? | **Decided G2 #8:** keep, Home only; sub-screens always go back |
| Q-17 | Include UPI ID in the shared bank-details text? | **Decided G2 #9:** yes, with its own copy action |
| Q-7 | Re-mask revealed values after 30 s? | Yes, with "Keep shown" |
| Q-8…Q-11 | Smaller items | See `rationale.md` §9 |

## Newly classified issues (kept in their own classes)
- **Protected-logic defect B19:** on session end, pending file/share cleanups are cancelled without running (`lib/vault-store-core.ts:847-851`), so deleted files may be left orphaned in storage. Logged in `discovery/functional-bugs.md`; deferred to the backend phase.
- **Future improvements:** confirm-balance-without-change, pinning cards and accounts (FI-1), biometric unlock and others (`rationale.md` §7).
- **Orchestrator-owned changes for P5:** `lib/nav.ts` split (D-2), copy-toast wording (D-1), manifest rename to RomOS + orientation lock removal (D-9).

## Not yet validated
All tap counts and scores are expert estimates; P5 includes timed tasks. Runtime checks pending: screen readers, Android back and
predictive back, camera/file picker with auto-lock, Sonner configuration, and offline erase. The **screenshot pass of the current app is still
blocked on Docker Desktop**. It is not needed for G2 approval, but it will feed P3.

## Next (after G2 approval)
**P3 Visual direction:** three genuinely different visual directions, as real high-fidelity prototypes of the same key screens of
*this* architecture (Home, Search with results, Passwords list + detail, Money with Update all), on phone and desktop, light and dark. Then G3.
