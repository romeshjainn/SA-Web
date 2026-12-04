# Gate 1 — Discovery summary

Date: 2026-12-04 · Phase: P1 Discover · Status: **awaiting owner review (G1)**
Method: three independent researchers read the full frontend source (1,721 lines of inventory, every claim with a file reference);
the orchestrator spot-checked 14 key claims (13 confirmed; 1 line reference corrected) and synthesised the results.
**Not yet done:** browser screenshots, because the local test environment is waiting for Docker Desktop (see the last section).

## Package contents
| File | What it is |
|---|---|
| `inventory-a.md` | Passwords, Emails & mobile, Personal details, Settings (8 sections), Lock/Login, Shared links, public share viewer |
| `inventory-b.md` | Documents, Files, Notes, Bills & Dates, Vehicles, Relations |
| `inventory-c.md` | App shell and navigation, Home, Money, Bank accounts, Debit and Credit cards, card scanner, shared kit, tokens |
| `jtbd.md` | 16 jobs (situation → need → outcome), with current friction |
| `objects.md` | Unified object map from the data contract, plus structural observations |
| `heuristic-audit.md` | 78 findings merged into 10 ranked themes, plus the verification log |
| `requirements-privacy.md` | **R-PRIV**: consistent privacy mode (high priority) |
| `requirements-destructive-actions.md` | **R-DEST**: vault deletion and destructive-action safeguards (critical) |
| `functional-bugs.md` | 18 defects, classified FE / PROTECTED / VERIFY |
| `security-findings.md` | Hard-coded dev password (remediation plan), public harness pages, clipboard |

## What RomOS is today
- 16 authenticated routes, a public share viewer, login and a lock gate. About 30 overlays in the credentials domain alone. Every create/edit is a dialog on desktop and a bottom drawer on phones.
- 13 module destinations, one per data type: Home, Documents, Bills & Dates, Vehicles, Shared, Notes, Money, Bank accounts, Debit cards, Credit cards, Passwords, Emails & mobile, Settings.
- Real strengths to keep: undo on record deletes, unsaved-changes guards, offline/sync status, Android back handling, the share-in to Notes, card scanning, the password generator and health checks, skip link and reduced-motion support.

## Ten findings that matter most
1. **Privacy mode is not trustworthy.** It doesn't cover passwords, many sensitive fields are never masked, there are four masking implementations, and amount toggles reset on each page. → R-PRIV.
2. **Erase vault takes one click** to confirm, while Delete account needs password + typed phrase; its consequence count is wrong. → R-DEST.
3. **The app promises features that don't work:** document/vehicle reminders never fire, "Notify me" is silent on web/PWA, new vehicles can't record most details, and expiring papers never reach Home.
4. **Navigation mirrors the database.** 13 destinations; Money, Bank accounts and Debit cards are buried on phones; Bills & Dates exists in three places; Home repeats the menu as a tile grid.
5. **The most frequent jobs are "retrieve and copy"** (logins, card details, document numbers). They are slowed by collapsed groups, missing copy actions (username on mobile, credit expiry) and carousel-only browsing.
6. **Two models for opening an item:** money and card modules use swipe carousels with inline detail and no list or search; everything else uses list + sheet.
7. **The same real-world thing is split in two:** two bill systems, vehicle papers vs Documents, profile vs contact "primary", and different create paths for the same card or account.
8. **The money picture is incomplete:** no amount on Home (an unexplained %), paying a card doesn't touch balances, and SMS changes balances silently.
9. **Search covers only part of the vault:** no reminders, holdings or file names; numbers match on the last four only; filters aren't in the URL.
10. **Add is hidden on mobile in six modules.** Capture relies on the FAB and long forms; quick capture can't make a checklist.

## Decisions requested at G1
| # | Question | Recommendation |
|---|---|---|
| G1-1 | Accept the problem framing (10 themes, 16 jobs) as the basis for P2 UX architecture? | Yes |
| G1-2 | Confirm or correct the job frequency hypotheses in `jtbd.md` | Owner input |
| G1-3 | R-PRIV P-1: keep passwords and CVV masked even when privacy mode is off? | Yes |
| G1-4 | R-PRIV P-2 / P-3: treat emails and mobile numbers as not sensitive; mask note bodies in lists when privacy is on? | Yes / Yes |
| G1-5 | R-DEST: adopt the 3-tier model, with erase vault requiring password + typed `ERASE` + inline backup? | Yes |
| G1-6 | FE-class functional bugs (B1, B3, B4, B6–B14, B16–B17): fix as part of the redesign? | Yes. Most of these screens are rebuilt anyway |
| G1-7 | PROTECTED bugs (B2 document/vehicle reminders, B15 HEIC conversion): defer to the backend phase, with the UI not promising them meanwhile? | Yes |
| G1-8 | May P2 present related concepts **together in the UI** (e.g. vehicle papers with documents, card bills with other bills) without changing the data model? | Yes, as an option to evaluate, not a commitment |
| G1-9 | `jointHolder`: expose it or leave it hidden? | Expose in the account detail if present |
| G1-10 | Security findings SF-1/SF-2: approve the remediation (separately from the redesign)? | See `security-findings.md`; needs your explicit go-ahead |

## Not verified yet
Everything visual and runtime: contrast and dark mode, crowding at 375 px, carousel feel, Android back inside nested overlays, haptics,
clipboard behaviour on device, toast placement. These need the screenshot pass.

## Test environment status
Plan approved: a local Supabase in Docker, from the repo's migrations, with a fictional owner and sample data only.
**Blocked:** the Docker Desktop engine isn't running (`docker info` can't reach the daemon). As soon as it is started, the orchestrator will set up the
isolated test server (port 3100, gitignored env file, `.env.local` untouched) and run the screenshot pass. The results go in `discovery/screenshots/` as a G1 addendum.
P2 can start before then, because the IA work depends on structure and jobs rather than pixels. The screenshots will feed P2 review and P3.

## Next phase (after G1 approval)
P2 Define: the Senior UX Architect produces the IA and navigation model (mobile + desktop), key journeys for J1–J16, the attention/"today" concept,
search and quick-capture model, progressive-disclosure rules, a state inventory and low-fi wireframes. All of this is grounded in this package
and bound by R-PRIV and R-DEST.
