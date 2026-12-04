# Jobs To Be Done — RomOS

Sources: top tasks in `inventory-a.md` §8, `inventory-b.md` §2 and `inventory-c.md` §11, plus the object model.
RomOS has one user and no analytics, so **frequency and urgency are hypotheses**. The owner should confirm or correct them at G1.
Tap counts are code-derived estimates for a phone starting from Home.

## Core promise
> "Find anything in seconds, feel safe doing it."
Discovery shows the app is organised around **data collections** (13 nav items, one per type). The jobs below are organised
around **situations**. Several jobs cut across 2–4 current modules.

## Jobs

| # | When I… | I want to… | So that… | Freq. (hyp.) | Urgency | Today | Main friction (evidence) |
|---|---|---|---|---|---|---|---|
| J1 | am signing in to a site or app on my phone | get the username and password into it fast | I'm not blocked | Daily | High | 2–4 taps per value | Username copy missing on mobile list (`credential-row.tsx:64-74`); same-site groups collapsed (`passwords-view.tsx:207-209`); clipboard-clear promise unreliable (`lib/use-copy.ts:48`) |
| J2 | am at a checkout | copy a card's number, expiry and CVV | I can pay without fetching the physical card | Weekly | High | 3–5 taps + swipes | Carousel-only browsing; credit expiry has no copy (`credit-card-details.tsx` vs `debit-card-details.tsx:61`); debit is behind a second switch |
| J3 | am filling an official form or at a counter | read or copy a document number, my address or DOB | the form is done correctly | Weekly | High | 3–4 taps | Groups collapsed (`documents-view.tsx`); the number is shown twice with separate reveals (`document-detail-sheet.tsx:221,226`) |
| J4 | open the app | see what needs my attention: bills due, expiring papers, weak passwords | nothing lapses or costs me money | Daily | Med–High | Home shows bills + security score only | Expiring documents never surface (`lib/selectors.ts:102` unused); doc/vehicle reminders never notify (inventory-b P1); two bill systems (inventory-c U6) |
| J5 | have just paid a card bill or a utility bill | mark it paid, with my balances staying right | my picture of money is accurate | Monthly per bill | Medium | 1–3 taps; three verbs | Mark paid needs a statement first (`bill-card.tsx:146-168`); paying never touches the bank balance (`lib/money.ts:161-171`) |
| J6 | wonder "how much do I have / can I spend?" | see my real money position at a glance | I can decide quickly | Weekly | Medium | Home shows a % only; 2+ taps and a reveal | `dashboard-view.tsx:66-70`; per-page amount eye resets (`use-show-amounts.ts`) |
| J7 | have checked my bank app | update balances in one go | totals are current | Weekly | Low | Three editors, different feedback | inventory-c T2/U12; silent SMS updates (U9) |
| J8 | receive or create a new important item (card, document, login, policy) | save it with minimum typing, scanning where possible | it's there when I need it | Weekly | Low | 4–10 taps + typing | Add hidden on mobile in 6 modules (inventory-a U5, inventory-b P10); different create paths and defaults for the same object (inventory-c U10); vehicle form can't capture most fields (inventory-b P3) |
| J9 | need to give someone a document or my bank details | share exactly that, safely and temporarily | they get it without me oversharing | Monthly | Medium | 5–6 taps | Shares only from Documents (`shared-view.tsx:119-124`); bank share sends the full account number as text (`bank-accounts-view.tsx:27-38`) |
| J10 | remember something vaguely ("the insurance for the car", "that Wi-Fi password") | find it by any word I remember | I don't hunt through modules | Weekly | High | Search 2 taps when indexed | Search skips reminders, holdings and file names, and only matches card/account last four (`vault-search.ts`; inventory-b P9/P14; inventory-c U8) |
| J11 | am around other people, or showing my screen | trust that nothing sensitive is visible unless I choose | I feel safe using it anywhere | Constant | High | Privacy mode inconsistent | **R-PRIV** (`requirements-privacy.md`) |
| J12 | think about losing my phone or password | know I can get back in and my data is backed up | I'm not locked out of my life | Rare | High when needed | Recovery key and backup are in different sections | inventory-a T8; score ignores backups (`security-score.ts:24-27`) |
| J13 | want to fix my security | see and fix weak or reused passwords in one flow | my accounts are safer | Monthly | Low | ~8 taps | Score tile can't deep-link to the filter (`security-score.ts:23`); no password history (`lib/types.ts`) |
| J14 | think of something to remember | capture it instantly (note, checklist, link, date) | it's out of my head | Daily | Medium | 1–5 taps | Quick capture can't make a checklist (`quick-capture.tsx`); share-in works (inventory-b T6) |
| J15 | manage a vehicle's paperwork | see renewals and keep RC, insurance and PUC together | I'm road-legal and renew on time | Monthly | Med–High | 8–10 taps over 2 surfaces | Vehicle papers are separate from Documents (inventory-b P6); "Update" opens the whole form (P8) |
| J16 | want to wipe or leave the app | do it deliberately, knowing the consequences | I never lose data by accident | Rare | Critical when it happens | 1 click for erase | **R-DEST** (`requirements-destructive-actions.md`) |

## Insights for P2 (problem framing, not solutions)
1. **The most frequent jobs (J1, J2, J3, J10) are "retrieve and copy" jobs.** Their speed depends on search, list density and copy
   affordances, not on module pages. The current structure makes the user choose a module first.
2. **"Attention" (J4) is spread over four systems:** card bills, Bills & Dates, document expiry and vehicle renewals, plus the security score. None of them is complete.
3. **Money jobs (J5–J7) are disconnected from each other:** paying, balance and net position don't update together.
4. **Trust jobs (J11, J12, J16) are cross-cutting.** They need one consistent system, not a page each.
5. **Capture (J8, J14) is slowed by forms and hidden add buttons**, and in places blocked outright (vehicle fields).

## Owner frequency estimates (G1, 2026-12-04): these replace the hypotheses above
| Tier | Jobs |
|---|---|
| **Very frequent** | J1 find and copy passwords |
| **Frequent** | J2 card details · J3 documents, document numbers, personal information · J10 search · J14 notes · J6 check bank balances |
| **Weekly** | J7 update bank balances · J4/J5 check bills and payment dates |
| **Weekly / monthly** | J5 credit card dues |
| **Occasional** | Manage bank accounts · J8 add documents · J15 vehicle records · review investments (part of J6) · update personal records |
| *Not ranked by owner (hypotheses kept)* | J9 share, J11 privacy (constant, cross-cutting), J12 recovery/backup, J13 fix security, J16 erase/leave |

Design implication for P2: the hierarchy must favour **retrieve-and-copy** (J1 → J2/J3/J10) and **glanceable balances** (J6)
over management screens. Management flows (accounts, vehicles, investments, personal records) are reached deliberately, not foregrounded.
