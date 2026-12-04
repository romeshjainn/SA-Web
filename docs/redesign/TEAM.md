# Team, Tooling and File Ownership

## Verified agent capabilities (checked 2026-12-04)
| Capability | Available | Notes |
|---|---|---|
| Sub-agents (`Agent` tool) | Yes | Types: `general-purpose` (can edit), `Explore` (read-only search), `Plan` (read-only architecture), `fork` (inherits context) |
| Parallel agents | Yes | Several agents launched in one message run concurrently in the background |
| Worktree isolation | Yes | `isolation: "worktree"` gives an agent its own git worktree, used for parallel feature devs in P5 |
| Workflow orchestration (`Workflow` tool) | Yes, opt-in | Deterministic multi-agent scripts; session guideline is < 10 agents per workflow |
| Claude Code "Agent Teams" (persistent named teammates) | **Not available** in this session | Specialists are emulated as briefed sub-agents. Persistence lives in `briefs/` + this folder |
| Browser testing | Yes | `webapp-testing` skill + Python Playwright 1.65.3 + Chromium in an isolated venv `C:\Users\vishwa\.venvs\romos-playwright` (no project dependency changes) |

## Skills and resources inventory (installed and read 2026-12-04)
| Resource | Source | Use in phase |
|---|---|---|
| Anthropic **frontend-design** | `~/.claude/skills/frontend-design` | P3 direction exploration, P4, P5 |
| **ui-ux-pro-max** | `nextlevelbuilder/ui-ux-pro-max-skill@16ee3db` (MIT). Offline Python search over CSV data, no network | P3 palette/type research, P4 stack checks |
| **impeccable** v4.13.1 | `pbakaus/impeccable@63469aa` (Apache-2.0). Launcher downloads a checksum-verified engine binary from GitHub releases on first use | P6/P7 `critique`, `audit`, `polish` only |
| **emil-design-eng** | `emilkowalski/skill@f2a50de` (Markdown only) | P4 motion spec, P5/P6 interaction polish |
| Vercel **react-best-practices** | installed | P5 |
| Vercel **web-design-guidelines** v1.1.0 | installed | P1 problem lens, P2, P6, P7 compliance |
| **webapp-testing** + Playwright | installed (venv above) | P1 screenshots, P6 |
| **dataviz** | built-in | P3/P5 money views |
| Supabase CLI | run via `npx supabase` when needed; not added to `package.json` | test env |
| Project skills listed in `CLAUDE.md` (`nextjs-frontend`, `tailwind-shadcn`, `responsive-mobile-first`, `component-architecture`, `dashboard-ui`, `forms-modals-interaction`) | ❌ **do not exist** | — |

Sources are recorded in `~/.claude/skills/.romos-sources.txt`.

**Overlap rules (one voice per job):**
- *frontend-design vs impeccable:* frontend-design drives creation (P3–P5). Impeccable is used only for evaluation and polish (P6–P7).
  Do **not** run `impeccable init`/`document`, which write PRODUCT.md/DESIGN.md at the repo root and would compete with this folder,
  and do not enable its edit hooks.
- *ui-ux-pro-max output is data, not direction.* Example: its "personal finance" match recommends glassmorphism, which this brief bans.
  Check every result against `README.md` before using it.
- *web-design-guidelines vs impeccable audit:* guidelines are the compliance checklist; impeccable covers visual craft.
- *emil-design-eng* is the motion authority within the project rule (150–250 ms, `prefers-reduced-motion`).
- Not installed on purpose: the other skills in the UUPM bundle (brand, slides, banner, design-system, ui-styling) and Emil's other skills. They overlap with the above.

## Roster
| # | Agent | Agent type | Phases | Writes to |
|---|---|---|---|---|
| 0 | **Orchestrator** (me) | main session | all | `docs/redesign/*` (top level), shared UI files, merges |
| 1 | Product Discovery Researcher (×3, by domain) | `general-purpose`, code **read-only** | P1 | `docs/redesign/discovery/` |
| 2 | Senior UX Architect | `general-purpose` | P2 | `docs/redesign/ux/` |
| 3 | Creative Director (+2 explorers) | `general-purpose` | P3 | `docs/redesign/visual/` (prototypes are standalone HTML, no app code) |
| 4 | Design Systems Engineer | `general-purpose` | P4 | `app/globals.css`, `components/ui/**`, `docs/redesign/design-system/`, dev reference page (in a worktree; merged by orchestrator) |
| 5 | Frontend Implementation Lead | **merged into the Orchestrator** | P5 | Integration, review, merges. A separate agent would add only a handoff layer |
| 6 | Dev — Home, navigation, settings, shared | `general-purpose`, worktree | P5 | see ownership |
| 7 | Dev — Passwords, contacts, personal | `general-purpose`, worktree | P5 | see ownership |
| 8 | Dev — Documents, notes, bills & dates, vehicles | `general-purpose`, worktree | P5 | see ownership |
| 9 | Dev — Money, bank accounts, debit and credit cards | `general-purpose`, worktree | P5 | see ownership |
| 10 | UX & Accessibility Specialist | `general-purpose` | P2 review, P4, P6 | `docs/redesign/qa/a11y-*.md` (fixes are routed to owners) |
| 11 | Visual QA Engineer | `general-purpose` | P1 screenshots, P6 | `docs/redesign/qa/visual-*.md`, screenshots |
| 12 | Independent Design Reviewer | `general-purpose`, fresh context | P7 | `docs/redesign/qa/final-review.md` |

Max concurrency: 4 agents. Agents 10–12 report defects; they don't edit feature code unless the orchestrator assigns a fix.

## File ownership (P5)
| Owner | Files |
|---|---|
| Orchestrator | `app/(app)/layout.tsx`, `app/(app)/template.tsx`, `app/layout.tsx`, `app/globals.css`, `components/ui/**`, `components/layout/**`, `components/common/**`, `lib/nav.ts`, `lib/utils.ts` |
| Dev 6 | `app/(app)/(dashboard)/**`, `components/dashboard/**`, `app/(app)/settings/**/page.tsx` + `layout.tsx`, `components/settings/**` (UI only, not `*-service.ts` or `use-sync-engine.ts`), `components/account/**` (UI only), `app/(app)/shared/**`, `components/shared/**` (UI only), `app/s/[token]/_components/**`, `components/lock/**` (visuals only, no logic) |
| Dev 7 | `app/(app)/passwords/**`, `components/passwords/**`, `app/(app)/emails-mobile/**`, `components/contacts/**`, `components/personal/**` |
| Dev 8 | `app/(app)/documents/**`, `components/documents/**`, `components/files/**` (UI components only), `app/(app)/notes/**`, `components/notes/**`, `components/important-dates/**`, `app/(app)/vehicle/**`, `components/vehicles/**`, `components/relations/**` (UI) |
| Dev 9 | `app/(app)/money/**`, `components/money/**`, `app/(app)/bank-accounts/**`, `components/bank-accounts/**`, `app/(app)/debit-cards/**`, `components/debit-cards/**`, `app/(app)/credit-cards/**`, `components/credit-cards/**`, `components/cards/**`, `app/(app)/investments-wallets/**` |
| Nobody | Everything listed as out of scope in `README.md` |

Hooks such as `use-*.ts` inside feature folders may hold data logic. A dev may restyle their consumers but may only change a hook if it is purely presentational; otherwise they report it.
P2 may change the module boundaries (e.g. merging cards into one "Wallet" area). This table is revised at G2.

## Briefing protocol
Every brief in `briefs/` contains: goal, context files to read, explicit scope and owned files, out-of-scope
list, skills to load, deliverables with paths, definition of done, and the report format. An agent's brief is the only
context it has. Agents report: **files changed · decisions · open issues · verified / not verified.**

## Review protocol
The orchestrator reviews every deliverable against the brief and the quality bar in `README.md`. Weak work is
sent back with specific objections. Conflicting recommendations are resolved in favour of user-task evidence (P1/P2),
and every resolution is recorded in the README decision log.
