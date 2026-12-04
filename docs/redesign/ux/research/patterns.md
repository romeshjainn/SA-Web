# WP2 — Pattern research: interaction and IA patterns for RomOS

Phase: P2 Define · Brief: `docs/redesign/briefs/02-ux-architecture.md` (WP2) · Author: supporting UX pattern researcher · Date: 2026-12-04
Scope: **interaction and information architecture only.** No colours, typography, styling or brand. Every product claim has a URL.
Inputs read: `README.md`, `decisions-g1.md`, `discovery/summary.md`, `jtbd.md` (incl. owner frequency estimates), `heuristic-audit.md`,
`requirements-privacy.md` (R-PRIV), `requirements-destructive-actions.md` (R-DEST), `objects.md`, and the relevant parts of `inventory-a.md` and `inventory-c.md`.

## How to read this document

**Evidence labels** (after each source):
- **[O]** Official docs or a help centre from the vendor or standards body, read directly.
- **[R]** Reputable UX research (NN/g, Baymard, UXmatters), read directly or as a confirmed excerpt.
- **[S]** Secondary: a third-party article or community or forum post. Treat as indicative only.
- **[U]** Unverified: I could not confirm it from a primary source. Do not rely on it.

**RomOS constraints applied throughout:**
- **C1 · Single user.** No sharing roles, no team features.
- **C2 · R-PRIV.** One global privacy mode (`preferences.maskByDefault`). S1 secrets stay masked even when privacy is off. Copy never requires reveal. Clipboard feedback must be honest.
- **C3 · R-DEST.** Three tiers of destructive action: undo / scoped confirm / catastrophic flow.
- **C4 · Mobile-first.** 375 px first, then a PWA, then the Android Capacitor shell with system Back.
- **C5 · Fixed data contract.** The UI uses `useVault` as it is, including `save`, `remove` (undo), `link`, `markAccessed` and `setPreference`. These already exist in the data: `favorite` on Credential and Document, `pinned`/`favorite`/`archived` on Note, `lastUsedAt` on Credential, `ItemMeta.accessedAt`, and a ⌘K command search with a "Recent" group (`inventory-c.md` §1.7). The data has **no** trash or recently-deleted store, **no** private flag on notes and **no** password history (`objects.md` obs. 7).

Frequency profile (owner, G1). **Very frequent:** J1 copy passwords. **Frequent:** J2 card details, J3 documents and numbers, J10 search, J14 notes, J6 balances. **Weekly:** J7 balance update, J4/J5 bills. **Occasional:** management.

---

## 1. Navigation models for many object types with few destinations

### Proven patterns
| Pattern | Evidence | When it fits |
|---|---|---|
| **Bottom tab bar, 3–5 peer destinations** | Material/Android: the navigation bar "can hold three to five navigation destinations across the same hierarchy level". A drawer can hold more, but "the pattern isn't as ideal as the navigation bar" because users must reach for the top bar. https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns [O]. Apple: "Use a tab bar to support navigation, not to provide actions", keep the tab bar visible, and "Avoid overflow tabs… The More tab makes it harder for people to reach and notice content". https://developer.apple.com/design/human-interface-guidelines/tab-bars [O] | A handful of top-level areas that people switch between often |
| **Tab bar → rail/sidebar on wider screens** | Android: "Avoid using the same bottom navigation bar across sizes… use a nav rail on large screens" (same Android URL) [O]. Apple iPadOS: a tab bar can convert to a sidebar for "a wider set of navigation options" (HIG tab bars) [O] | Tablet and desktop. The same destinations, a different container |
| **A dedicated Search destination** | Apple: "If search is important, give it a primary position… In apps that use tab bars, like Photos and Apple TV, search is a dedicated tab". Also "Aim to make your app's content searchable through a single location". https://developer.apple.com/design/human-interface-guidelines/searching [O]. Apple notes a tab bar "can include a dedicated search tab at the trailing end" (HIG tab bars) [O] | Retrieval-dominant apps. This is RomOS's top job |
| **Hub with type sections (password managers)** | 1Password mobile: **Home** (pinned fields + Favorites, customisable), **Items** (All Items, by category), **Search**, **Watchtower** (security). https://support.1password.com/getting-started-android/ [O]. Apple Passwords groups items into All, Passkeys, Codes, Wi-Fi, Security and Deleted. Deleted holds items for 30 days. https://www.apple.com/legal/privacy/data/en/passwords/ [O]; sidebar list per an iMore explainer [S] | Many object types, but one "find → act" model |
| **Universal list with type filters** | Bitwarden stores five item types (login, card, identity, secure note, SSH key) in one vault, filtered by type, favourites and folders. https://bitwarden.com/help/managing-items/ [O]. *The exact current mobile tab layout is not verified* [U] | When types share a list/detail template and users think "my stuff" rather than "my cards" |
| **Attention / "today" hub** | 1Password Watchtower dashboard: "Any Watchtower category that has items in it will appear on your dashboard". https://support.1password.com/watchtower/ [O]. Copilot Money's dashboard has "Upcoming" (expected recurrings) and "To Review". https://intercom.help/copilotmoney/en/articles/6045480-dashboard-tab-overview [O] | When several systems produce time-bound obligations (see §5) |
| **Visible over hidden navigation** | NN/g: hiding the main navigation cut discoverability "almost in half". Task time was longer and perceived difficulty went up. https://www.nngroup.com/articles/hamburger-menus/ [R] | Any IA. It argues against a "More" bucket for frequently used areas |

### Trade-offs
- **Tabs by object type** (Passwords / Cards / Documents / Money / More) are learnable, but they force a module choice before retrieval and push the rest into "More". RomOS does exactly this today (C-U2).
- **Search-first** is the fastest route when the user remembers a name. It is weak for browsing ("which cards do I have?") and needs a strong zero-query state (recents, pinned).
- **A hub** (Home with favourites/pinned + attention) shortens repeat jobs. It turns into a dashboard template if it tries to summarise every module (current C-U29).
- **A universal list** gives one model for every object. It needs good type filters and per-type row summaries, or it becomes a long undifferentiated list.

### Anti-patterns
- Hidden "More" for frequently used areas (Apple HIG tab bars; NN/g hamburger study).
- Tab bar items that trigger actions such as "Add" (Apple: tab bars are for navigation, not actions).
- One destination per database collection: 13 destinations today (heuristic theme 4).
- Repeating the navigation as a tile grid on Home (C-U29).

### Applicability to RomOS
- With ≤5 slots and 13 object types, **destinations must be jobs, not collections.** Candidates the evidence supports: *Home/Today (attention + pinned)*, *Search or a universal Vault list*, *Money* (glance), *Capture as an action rather than a tab*, and *Settings/You*. WP3 should test at least one search-first concept against one hub concept.
- Related records can be grouped in the UI without data changes: vehicle papers with Documents, card bills with Bills (G1 #9).
- Destinations must not disappear when a section is empty. Apple: "Don't disable or hide tab bar buttons… If a section is empty, explain why" (HIG tab bars) [O]. Use designed empty states.
- Desktop: a sidebar with the same top-level destinations, plus a list-detail split (see §8).

---

## 2. Retrieve-and-copy speed

### Proven patterns
| Pattern | Evidence | Notes |
|---|---|---|
| **Inline copy buttons on list rows** | Bitwarden browser setting: "Display buttons for copying a username or password for each item in the Vaults view". https://bitwarden.com/help/app-settings/ [O] | Bitwarden makes this a user setting. It saves opening the item |
| **Pinned fields on Home** | 1Password: select and hold a password in an item, choose "Pin to Home", then on Home "select the field" to copy it. https://support.1password.com/getting-started-android/ [O] | Pins **a field**, not an item. One tap from Home |
| **Favourites / pinned items at the top** | 1Password Favorites section on Home (same URL) [O]. Proton Pass: "Pinned items stay at the top" on web, extension, iOS and Android. https://proton.me/support/pin-item-proton-pass [O] | RomOS already has `favorite`/`pinned` for credentials, documents and notes |
| **Frequency/context suggestions in quick search** | 1Password Quick Access "shows suggestions for your open apps and frequently used items". From a result you can Copy Username, Copy Password, or open the item. https://support.1password.com/quick-access/ [O] | Actions on the result, not only navigation |
| **Global keyboard summon + copy shortcuts (desktop)** | 1Password: Quick Access opens with Ctrl+Shift+Space on Windows/Linux. Copy password is Ctrl+Shift+C (Win) / Shift+Cmd+C (Mac). https://support.1password.com/keyboard-shortcuts/ , https://support.1password.com/quick-access/ [O]. Users report that arrow-key selection in Quick Access doesn't always set the copy target (community) [S] | The web app can't be global, but it can offer ⌘K + in-palette copy |
| **Long-press / context menu for item actions** | Apple: context menus give quick access to likely commands, but they are "hidden by default". "Always make context menu items available in the main interface, too". Put destructive items last. https://developer.apple.com/design/human-interface-guidelines/context-menus [O]. 1Password Android: long-pressing a password offers Reveal and "Show in Large Type" (getting-started-android) [O] | An accelerator, never the only path |
| **Large Type / readable display** | 1Password "Show in Large Type" (above) [O]. Community reports a missing Quick Access entry and zoom bugs [S] | Useful when reading a value to type on another device or a TV |
| **Recents** | RomOS already has a "Recent" group in command search, from `accessedAt` (`inventory-c.md` §1.7). Apple suggests recent searches and suggestions "help people search faster and type less" (HIG searching) [O] | Recents by *item opened/copied*, not only by query |

### When each fits
- **Inline copy** suits the list rows of the S1/S2 retrieval objects (credential, card, document number). It needs 44 px targets on mobile (Vercel: "On mobile, the minimum size is 44px", https://vercel.com/design/guidelines [O]).
- **Pinned fields** suit the 3–10 values copied most (e.g. one bank login password, a PAN number). That would need per-field pin data, which the contract **lacks**. RomOS can pin *items* (existing `favorite`/`pinned`) and show their primary copy action. Per-field pinning is a future-improvement candidate.
- **Context menus** suit secondary item actions on desktop right-click and mobile long-press. Every action must also exist in the detail view.

### Trade-offs
- Showing several copy buttons per row (username + password + code) crowds 375 px. Bitwarden makes it optional. On phones, one primary copy action per row type plus an overflow is the usual compromise. *Exact per-app row layouts are not verified* [U].
- Copying from a list can't show *which* value was copied unless the feedback names it ("Password for X copied"). WCAG 4.1.3 requires status messages to be programmatically exposed. https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html [O]

### Anti-patterns
- Collapsed groups by default in retrieval lists (A-U3, B-P13).
- Hover-only actions on desktop with no keyboard or touch equivalent (A-U4).
- Missing copy for a field that users type into forms (credit expiry, C-U11; username on mobile, A-U4).
- Carousel-only browsing for cards and accounts (C-U7). It forces sequential swiping for random-access retrieval.

### Applicability to RomOS
- J1 target: from launch, **1 tap to copy a pinned or favourite password, ≤3 actions via search** (open search → type → copy from result).
- One **row template per object type** with a single "primary copy" action: credential → password (username in overflow or as a second action); card → number; document → document number; bank account → account number. Copy works while masked (R-PRIV §3.5).
- `markAccessed` should feed a "Recently used" surface so frequent items rise without manual pinning.

---

## 3. Universal search

### Proven patterns
| Pattern | Evidence |
|---|---|
| **One search location for everything** | Apple: "Aim to make your app's content searchable through a single location". Local search can still filter the current view (HIG searching) [O] |
| **Default scope = all; show the active scope** | NN/g: "Always set the default scope to 'all'". Users often don't notice preselected scopes. Show the scope near the box and offer one-click "search everything". https://www.nngroup.com/articles/scoped-search/ [R]. Apple: "Clearly display the current scope of a search" (HIG searching) [O] |
| **Filter after, not before** | NN/g: choosing a category before searching adds load, and users are more likely to change scope after seeing results. Offer filters on the results (scoped-search) [R] |
| **Zero-query state: recents and suggestions** | Apple: show recent searches before typing (HIG searching) [O]. Material search view shows previous searches on focus (SAP Fiori M3 guidance, https://www.sap.com/design-system/fiori-design-android/v26-4/components/m3-standard-components/search/usage) [S]. NN/g: suggestions are expected, but users picked them in only 23% of the times they were offered. https://www.nngroup.com/articles/site-search-suggestions/ [R] |
| **Privacy of search history** | Apple: "Take privacy into consideration before displaying search history… provide a way for people to clear it" (HIG searching) [O] |
| **Actions in results** | 1Password Quick Access: Copy Username / Copy Password from the result menu (quick-access) [O] |
| **Keyboard model** | WAI-ARIA APG combobox: Down Arrow moves into the list, Enter accepts, Escape closes without changing input, DOM focus stays in the input with `aria-activedescendant`. https://www.w3.org/WAI/ARIA/apg/patterns/combobox/ [O]. Vercel: "All flows are keyboard-operable & follow the WAI-ARIA Authoring Patterns" (guidelines) [O] |
| **Locked content excluded from full-text search** | Apple Notes: a locked note's title stays visible in the list and its contents are hidden until unlocked. https://support.apple.com/102537 , https://support.apple.com/en-asia/guide/iphone/iphf177bb154/15.0/ios [O]. That locked-note body text isn't searchable comes from a third party (Intego) [S] |

### Typo tolerance
- I found no primary source documenting fuzzy-matching behaviour in 1Password, Bitwarden or Apple Passwords search [U]. Baymard's autocomplete research covers e-commerce query handling (https://baymard.com/blog/autocomplete-design [R]), but it isn't specific to vaults. Recommendation: treat typo tolerance as an engineering decision for `vault-search.ts`. Note that RomOS already does accent-insensitive, token-AND matching with number normalisation (`inventory-c.md` §1.7).

### Privacy-safe snippets
- RomOS already shows only "Matches <field>" for private fields while privacy is on (`vault-search.ts:207-212`). This matches the R-PRIV intent and should be kept.
- Search can match a masked value (e.g. typing the last four of a card) without revealing it. The result should show the masked form (`•••• 4821`) and the field name, never the full matched string.

### Anti-patterns
- Partial indexing that makes search unreliable: reminders, holdings and file names are not searchable, and numbers match on the last four only (theme 8). If search silently misses whole types, users learn not to trust it and fall back to navigation.
- Separate search boxes per module with different behaviour (A-U17). NN/g found two search boxes with different scopes "consistently problematic" (scoped-search) [R].
- Filter and search state not in the URL (A-U6). Vercel: "Persist state in the URL so share, refresh, Back/Forward navigation work… Filters, tabs, pagination, expanded panels" (guidelines) [O].
- Recent searches shown without a way to clear them (Apple HIG searching).

### Applicability to RomOS
- One universal search, reachable in one tap on phone and with ⌘K / `/` on desktop. Default scope is all. Type filter chips go on the results.
- Every result row offers its **primary copy action**, the same one as in lists (§2).
- Show recents as **recently opened items** (from `accessedAt`). Keep query history off, or make it clearable.
- Which types get indexed (reminders, holdings, file names) depends on whether `vault-search.ts` is editable UI code or protected. **WP4 must confirm.** If it isn't editable, log it in future improvements rather than designing around it.

---

## 4. Sensitive data display

### Proven patterns
| Pattern | Evidence |
|---|---|
| **Concealed by default, reveal per field** | 1Password Android: long-press a password → "Reveal" / "Show in Large Type" (getting-started-android) [O]. 1Password desktop has an opt-in setting, "Always show passwords and full credit card numbers" (Settings > Security). Its scope and edit-mode behaviour are documented only in community/staff replies: https://1password.community/discussion/127023/always-show-password-and-full-credit-card-numbers-does-not-apply-in-edit-mode [S] |
| **Authentication before viewing full details** | Apple Card: view the card number, expiry and security code by tapping the card-number icon and approving with Face ID / Touch ID / passcode. https://support.apple.com/118544 [O]. Google Wallet private passes "might require verification to view" (fingerprint, PIN…). https://support.google.com/wallet/answer/13026633 [O]. ID pass details are behind "verify it's you". https://support.google.com/wallet/answer/15284332 [O] |
| **Title visible, body hidden** | Apple Notes locked notes: the title stays in the list and the content is hidden until unlocked (support 102537) [O] |
| **Clipboard auto-clear, with honest limits** | 1Password removes copied passwords "after 90 seconds by default". It can be turned off in Settings > Security (quick-access) [O]. Bitwarden: "Clear clipboard: Set when to clear values copied from Bitwarden". Desktop and mobile (app-settings) [O]. Its default is "Never" per community threads [S]. Clipboard history or clipboard managers can defeat clearing (Bitwarden community) [S] |
| **Platform clipboard facts (web)** | MDN: in Firefox and Safari, "Writing requires transient activation", and the `clipboard-read`/`clipboard-write` permissions "are not supported (and not planned to be supported)". https://developer.mozilla.org/en-US/docs/Web/API/Clipboard_API [O]. So a timed clear from a hidden or backgrounded web page **cannot be guaranteed**. This matches R-PRIV's finding about `lib/use-copy.ts` |
| **Platform clipboard facts (Android)** | Android 12+ shows a toast when an app reads the clipboard. `ClipDescription.EXTRA_IS_SENSITIVE` hides the keyboard's clipboard preview. Clearing after a period "is automatically performed starting with Android 13". https://developer.android.com/privacy-and-security/risks/secure-clipboard-handling [O]. The flag "does not change clipboard behavior or add additional security" (ClipDescription reference, https://developer.android.com/reference/android/content/ClipDescription) [O] |
| **Screen capture / screen sharing** | Bitwarden desktop and Android have an "Allow screen capture" setting ("appear in screenshots and screen sharing") (app-settings) [O]. Android 15 hides OTP notifications and private notification content from remote viewers during screen sharing. https://security.googleblog.com/2024/05/io-2024-whats-new-in-android-security.html [O]. The shipped details beyond the announcement are not verified [U] |
| **Timing and accessibility** | WCAG 2.2.1 (Timing Adjustable) applies to time limits "set by the content". Security-motivated limits count as content-set. Some security time limits "may be exempt" as essential. https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html [O] |

### When each fits
- **Per-value reveal with auto re-mask** is the core pattern for S1/S2. It matches R-PRIV §3.4: re-mask on close, navigation, lock, app hide and a timeout.
- **Re-authentication before reveal** (the Wallet pattern) suits a bank-grade single item behind a device unlock. RomOS already has its own vault lock and has no device-biometric step in the web UI. Adding one would be an auth change, which is **out of scope**. Record it only as a future option.
- **A global "discreet"/privacy toggle** is less common in password managers than per-field concealment. 1Password's global setting goes the *other* way: always show. I found no primary documentation of a global discreet mode in the password managers reviewed [U]. Finance apps commonly hide balances, but I could not verify any specific Indian app's behaviour from official sources [U]. RomOS's global mode (R-PRIV) is therefore a deliberate product choice, not an industry standard. It has to be **always visible** and **one-tap reversible**, with exact copy (R-PRIV §3.3, §3.9).

### Trade-offs
- A short auto re-mask timer protects better but interrupts reading a long number. WCAG 2.2.1 suggests letting the user extend it or re-reveal with one action. R-PRIV's 30 s proposal is reasonable if re-reveal is a single action.
- Auth-gated reveal is the most secure option but adds friction to the most frequent jobs. The owner asked for speed, and copy-without-reveal avoids the trade-off entirely for J1–J3.

### Anti-patterns (and where RomOS shows them)
- Promising clipboard clearing that the platform can't guarantee (A-U2, R-PRIV §1). Honest copy: "Copied. Clears in 30 s" only when the clear is guaranteed (native Android path); otherwise "Copied. Clear your clipboard when done".
- Several mask implementations with different rules (R-PRIV §1, four components).
- Revealing one representation but not another of the same value (document face vs field, `document-detail-sheet.tsx:221,226`).
- Revealing on focus in edit fields (`balance-input.tsx`).
- Derived figures leaking masked inputs (Balance %, utilisation, C-U1).

### Applicability to RomOS
- Keep three layers distinct in the UI: **global privacy mode** (S2–S4), **always-concealed S1** (G1 #3) and **per-value reveal** (local, auto re-mask). One component family renders all of them.
- Copy is always available without reveal. Feedback names the field and states clipboard behaviour honestly. It is announced through a live region (WCAG 4.1.3).
- Screen sharing: the web can't detect it, so privacy mode is the user's tool. `FLAG_SECURE` in the Android shell is a native item, already recorded as out of scope (R-PRIV §3.12).

---

## 5. Attention / "what needs me" surfaces

### Proven patterns
| Pattern | Evidence |
|---|---|
| **Show only categories that have items** | Watchtower: "Any Watchtower category that has items in it will appear on your dashboard". Flagged items also show an alert banner on the item itself (support.1password.com/watchtower) [O] |
| **Expiry windows by document type** | Watchtower "Expiring items": cards, memberships and driver's licences within 2 months; API credentials within 3 months; passports within 10 months. Users can add one expiry alert per item (watchtower) [O]. *A separate search excerpt said 9 months for passports, so the windows vary by version* [S] |
| **Checks computed locally** | Weak, reused, expiring and unsecured-site checks run "locally on your own device". https://support.1password.com/watchtower-privacy/ [O] |
| **Upcoming obligations list** | Copilot "Upcoming" section of expected recurrings, scrollable to future ones. A Recurrings tab shows paid vs left-to-pay this month (dashboard-tab-overview; https://help.copilot.money/en/articles/9778259-recurrings-tab-overview) [O] |
| **Aggregated card dues** | CRED (India): automatic bill reminders "so you never miss a due" (App Store listing, https://apps.apple.com/in/app/cred-credit-cards-payments/id1428580080 [O]). A card list with due date and amount per card is described by third-party guides only [S] |
| **Badges sparingly** | Apple: use a tab badge for critical information. "Reserve badges for critical information so you don't dilute their impact" (HIG tab bars) [O] |
| **Avoid alarm fatigue** | NN/g: dashboards should "guide users' attention to critical values" rather than flash unprioritised alerts. https://www.nngroup.com/videos/alert-fatigue-user-interfaces/ [R]. NN/g push notifications: bursts "overwhelm and irritate users". Combine many into one, give in-app control, and make the defaults reasonable. https://www.nngroup.com/articles/push-notification/ [R] |
| **Dismiss / ignore** | Watchtower lets you "Ignore" 2FA suggestions (watchtower) [O]. A general per-item "ignore" for other categories is not documented on that page [U] |

### Prioritisation model (synthesised from the above, not from a single source)
1. **Overdue / due today** (money at risk) → 2. **Due within the next window** (bills, card dues) → 3. **Expiring documents** (long windows) → 4. **Security hygiene** (weak/reused). Each group appears only when it has items. Each row has one direct action (Mark paid / Open / Fix).

### Trade-offs
- An aggregated hub reduces the number of places to check (J4). If every possible signal appears, it also becomes the "generic dashboard" the README forbids.
- Snooze and dismiss need persisted state. The contract has **no field for dismissed attention items**, so a durable snooze is a future improvement. A session-only collapse is UI state and is allowed.

### Anti-patterns (RomOS)
- Attention spread over four systems, with expiring documents never surfacing (J4; B-P4, `getExpiringItems` unused).
- Promising reminders that never fire (B-P1, B-P2). G1 #8 says the UI must not promise them. The attention hub can **display** expiry from data, but it must not offer "Notify me" for documents or vehicles.
- An unexplained score or percentage with no action (C-U1; security score that can't deep-link, J13).

### Applicability to RomOS
- One attention list, fed by card bills, Bills & Dates reminders, document/vehicle-paper expiry (display only) and password health. Groups appear only when non-empty. Every row deep-links to the object or filtered list (URL state).
- Money values in attention rows follow S3 masking.

---

## 6. Money at a glance

### Proven patterns
| Pattern | Evidence |
|---|---|
| **Summary widgets, user-orderable** | Monarch: dashboard widgets summarise finances across accounts (e.g. net worth). Users can reorder and hide them via Customize. https://help.monarch.com/hc/en-us/articles/360058127551 [O] |
| **Net worth = assets − liabilities, drillable** | Monarch net-worth pages describe charting net worth from bank, investment, credit card and loan balances, and viewing assets and liabilities separately. https://www.monarch.com/landing/net-worth [O, marketing] |
| **Manual balance confirmation (reconcile)** | YNAB: "Is your cleared balance X?" → Yes to finish, or No → enter the bank's balance → "Create Adjustment and Finish". Recommended "at least once a week". https://support.ynab.com/en_us/reconciling-accounts-a-guide-BJFE3fHys [O] |
| **Upcoming and paid vs left-to-pay** | Copilot Recurrings tab (above) [O] |
| **Card dues aggregated** | CRED reminders (App Store) [O]. Per-card amount and due list [S] |

### Applicability to RomOS (data-bounded)
- **Show one clearly labelled headline** and keep the label consistent. Today it switches between net and total (C-U16). Show the breakdown on tap (assets / card dues / holdings). It follows S3 masking. Derived percentages are masked too (R-PRIV §3.8).
- **Quick balance update** follows the YNAB reconcile shape: one list of accounts, each showing the current value and "still right? / new value". It's a single flow with one feedback pattern. This replaces the three editors (J7, inventory-c T2/U12). It only uses existing `save`. RomOS has no transactions, so there is no "adjustment" object. The pattern is borrowed only for its confirm-or-correct rhythm.
- **Card dues → "Mark paid"**: one verb, no hidden precondition (C-U4). Whether paying should also reduce a bank balance is **business logic** (`lib/money.ts`), so it is out of scope. The UI must not imply it happens (C-U5). An explicit optional follow-up ("Update HDFC balance?") would use existing `save` only and is a candidate for WP4.
- SMS-driven balance changes need visible feedback and undo (C-U9) if the store exposes them. *Whether undo exists for SMS updates is not verified here.*

### Anti-patterns
- A percentage with no amount on Home (C-U1). Per-page amount eyes that reset (C-U3). Net and total swapping (C-U16). A carousel as the only way to browse accounts and cards (C-U7).

---

## 7. Capture

### Proven patterns
| Pattern | Evidence |
|---|---|
| **One-line quick add with parsing** | Todoist Quick Add recognises dates typed in the task name ("tomorrow at 4 PM", "every Monday"). It highlights the parsed part, and you can tap it to turn it back into plain text. https://www.todoist.com/help/articles/use-quick-add-in-todoist-va4Lhpzz , https://todoist.com/help/articles/205325931 [O] |
| **Global quick entry capturing context** | Things "Quick Entry with Autofill" (Mac) adds the link of the current website, email or file to the new to-do. Setup: Settings > Quick Entry. https://culturedcode.com/things/support/articles/2249437/ [O, via search excerpt] |
| **Card scanning with manual fallback** | Apple Wallet: the camera captures the card and Apple "tries to fill in the name, card number, and expiration date"; the security code is entered by hand. Apple Platform Security, https://support.apple.com/guide/security/secdc2567239/web [O]. "Enter Card Details Manually" fallback (community/third-party) [S] |
| **Document scanning into a note** | Apple Notes: in a note, More → Scan. https://support.apple.com/108963 [O] |
| **Progressive disclosure** | NN/g: defer secondary options to a subsidiary screen. It improves learnability, efficiency and error rate. https://www.nngroup.com/articles/progressive-disclosure/ [R] |
| **Input semantics** | Vercel: correct `type`/`inputmode`, set `autocomplete`, never block paste, "Rarely autofocus on mobile" (guidelines) [O] |

### Applicability to RomOS
- **Capture is an action, not a destination**: a global "+" that offers *Note · Checklist · Link · Login · Card · Document · Bill/Date*. It's context-aware but always lets you switch type (current inline Add is hidden in six modules, A-U5/B-P10).
- **Minimal required fields per type.** For example, Login = site or name + password; Card = scan or number + expiry. Everything else goes in "More details" but stays reachable. After saving, **show the item** (A-U14).
- Quick capture should support a checklist (B-P16). Todoist-style date parsing for Bills & Dates is optional, and it must not create reminders that won't notify on web/PWA (G1 #8).
- Card scanning already exists (`inventory-c.md`). Keep the manual fallback and never auto-capture the CVV, following Apple's model.
- Multi-page document capture (B-T2, one shot per launch) is FE scope only if the files transport supports it. *Not verified.*

### Anti-patterns
- Key fields hidden in a collapsed "More details" when they're needed for the object to be useful (A-T3). Forms that can't capture fields (vehicle, B-P3). "Update" opening the whole form instead of the one field (B-P8).

---

## 8. Item detail model

### Proven patterns
| Pattern | Evidence |
|---|---|
| **List-detail, adaptive** | Android canonical list-detail: expanded width shows both panes. Compact shows one; "When just the detail is visible, pressing the back button redisplays the list". On widening, the list shows the selected item. https://developer.android.com/guide/topics/large-screens/large-screen-canonical-layouts [O] |
| **Sheets for scoped tasks, not navigation** | Apple: a sheet is for "a scoped task that's closely related to their current context". "For complex or prolonged user flows, consider alternatives to sheets". "Display only one sheet at a time". https://developer.apple.com/design/human-interface-guidelines/sheets [O]. NN/g: avoid bottom sheets for lengthy content or to replace page-to-page flows. Don't stack them. https://www.nngroup.com/articles/bottom-sheet/ [R] |
| **Detents for progressive disclosure** | Apple: the medium detent shows the most relevant content and expands to large (HIG sheets) [O] |
| **One template across types** | Apple Wallet and 1Password present different item types through one consistent item view (fields with per-field actions). *This is an observation of the products, not a documented guideline* [U]. The general principle is OOUX and the README's "one mental model across all objects" |

### Trade-offs
- **Sheet on mobile for detail**: fast to dismiss and it keeps list context. Bad for long detail (bank account with cards, statements and links) and it invites stacking (detail → edit → confirm).
- **Full page on mobile**: has a deep-linkable URL, works with Back naturally, and handles long content. It costs a transition and loses list position unless that position is restored.
- **Split view on desktop**: the best fit for retrieval (select → copy → select next). It needs URL state for the selected item (Vercel URL-state rule).

### Applicability to RomOS
- Use **one object template**: header (name, type, status), **primary copy fields first**, then secondary fields, related items (links), files, then management (edit, pin, share, delete last). The same order applies to every type. This fixes C-U17/C-U18/A-U16.
- Phone: detail as a **full-screen route** or a large-detent sheet that never stacks a second sheet. Edit opens as a full-screen form, replacing rather than stacking. Tablet and desktop: **list-detail split** with `?id=` state.
- Replace the carousels with the same list → detail model (C-U7, theme 5).

---

## 9. Destructive actions (supports R-DEST)

### Proven patterns
| Pattern | Evidence |
|---|---|
| **Undo over confirm for reversible actions** | NN/g: use confirmation for serious consequences. "Do not use confirmation dialogs for routine actions". Undo is preferable where possible. https://www.nngroup.com/articles/confirmation-dialog/ [R]. Microsoft: deleting a file usually needs no confirmation because it can be recovered. https://learn.microsoft.com/en-us/windows/win32/uxguide/mess-confirm [O] |
| **Specific, verb-labelled confirmations, no default Yes** | NN/g: "Be specific and inform users about the consequence". Use action labels, not Yes/No. "Avoid giving confirmation dialogs a default Yes answer" (confirmation-dialog) [R] |
| **Undo window length** | Gmail Undo Send: 5, 10, 20 or 30 seconds, default 5. https://support.google.com/mail/answer/2645922 [O]. Material: offer "Undo" in a snackbar, and no "Dismiss" action is needed. https://material.io/components/snackbars [O]. WCAG 2.2.1 supports letting users extend content-set time limits [O] |
| **Recoverable deletion bin** | 1Password Recently Deleted: 30 days; restore from the item menu. https://support.1password.com/archive-delete-items/ [O]. Apple Passwords Deleted: 30 days [O]. Bitwarden Trash: restore or delete permanently. https://bitwarden.com/blog/bitwarden-talks-trash-and-vault-timeout/ [O]; 30-day auto-purge per community quoting release notes [S] |
| **Typed confirmation for catastrophic actions** | GitHub repository deletion: type the repository name in a text box to verify. https://docs.github.com/en/repositories/creating-and-managing-repositories/deleting-a-repository [O] (confirmed on the Enterprise Server version of the page; cloud wording not seen) |
| **Separate destructive from frequent actions** | NN/g on the proximity of consequential options: https://www.nngroup.com/articles/proximity-consequential-options/ [R]. Apple: destructive context-menu items go last (HIG context menus) [O] |

### Applicability to RomOS
- **T1**: immediate action + an undo toast that lasts at least the store's window (≥8–10 s). It names cascades and is announced via a live region. The 4 s Sonner default is shorter than the 10 s store window, which is an anti-pattern (C-U13).
- **T2**: a confirm that names the object and consequence, with Cancel as the default focus ("Delete passport-front.jpg").
- **T3**: counted consequences → inline backup → password → typed `ERASE`/`DELETE` → an outcome-labelled button. This matches the GitHub precedent and R-DEST's chosen model.
- **Recently Deleted** is the industry norm (1Password, Apple, Bitwarden: 30 days), but RomOS's `remove` is final after the undo window. A trash would be a data and business-logic change, so record it as a **future improvement**. The UI must not imply a trash exists.
- Neutral confirms ("Discard changes?") must not reuse destructive styling or wording (A-U11, R-DEST §2).

---

## 10. Mobile specifics

### Proven patterns
| Topic | Evidence | RomOS implication |
|---|---|---|
| **Bottom sheets** | NN/g: support Back to dismiss, include a visible close button (swipe-down is "easy to ignore"), avoid stacking (bottom-sheet) [R]. Apple: support swipe to dismiss. If there are unsaved changes, confirm. Pair Done with Cancel (HIG sheets) [O] | Sheets for short tasks (copy menu, quick add, filters). Never sheet-on-sheet |
| **Android Back** | Android: list-detail on compact, Back from detail returns to the list (canonical layouts) [O]. Use the system back behaviour by default, and only the innermost handler intercepts. https://developer.android.com/guide/navigation/custom-back [O]. Predictive back: avoid touch targets under the system gesture insets. https://developer.android.com/design/ui/mobile/guides/patterns/predictive-back [O]. Older Android guidance: Back shouldn't add history for tab switches or filter changes, and it dismisses transient UI first (archived Android design docs, [S]) | Back order: keyboard → menu/sheet → dialog (never confirms) → detail → list → tab root → exit. Filter changes replace URL state rather than push history (to be decided in WP4) |
| **Thumb reach** | Hoober observed 1,300+ people and found three basic grips. Design for the most constrained grip. https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php [R]. Android: the drawer is less ideal because users reach for the top bar (layout-and-nav-patterns) [O] | Primary navigation, search entry and the primary copy actions sit in the lower half. Rare and destructive actions go higher or deeper |
| **Touch targets** | Vercel: 44 px minimum on mobile; expand hit areas below 24 px (guidelines) [O] | Copy and reveal buttons in rows need 44 px with spacing |
| **Safe areas** | MDN `env(safe-area-inset-*)`: the safe distance from display cut-outs and rounded corners. Example: a sticky footer padded with `env(safe-area-inset-bottom)`. https://developer.mozilla.org/en-US/docs/Web/CSS/env [O]. Vercel: "Account for notches & insets with safe-area variables" [O]. *The `viewport-fit=cover` requirement was not confirmed on the fetched page* [U] | Bottom nav, FAB, toasts and sheets clear the home indicator and the Android gesture bar |
| **Autofocus** | Vercel: "Rarely autofocus on mobile" [O] | Fixes A-U23. Exception: a dedicated search screen the user explicitly opened |
| **FAB** | Android: a FAB is for the single highest-importance action. "Provide only one action at a time at this level" (layout-and-nav-patterns) [O] | One "+" capture entry. Toasts must not cover it (open question in the audit) |

---

## Synthesis

### A. Patterns most worth considering for RomOS, ranked by impact on the owner's frequent jobs

| Rank | Pattern | Jobs | Why (evidence) | Data-contract fit |
|---|---|---|---|---|
| 1 | **Copy without reveal, from every surface** (list row, search result, detail, pinned), with one primary copy action per object type | J1, J2, J3 | Bitwarden list copy buttons; 1Password Quick Access copy actions; R-PRIV §3.5 | ✅ existing values |
| 2 | **One universal search, default scope = all, actions in results, filters after** | J10, J1–J3 | Apple "single location"; NN/g scoped search; APG combobox | ✅ UI. Index coverage depends on whether `vault-search.ts` is in scope (WP4) |
| 3 | **Pinned / favourite + recently used surfaced at the top of Home and of the search zero-state** | J1, J2, J3 | 1Password Home pins and favourites; Proton pinned; Apple recents | ✅ `favorite`, `pinned`, `accessedAt`, `lastUsedAt`. Per-field pins are a future improvement |
| 4 | **Job-based navigation, ≤5 visible destinations, no "More" for frequent areas; rail/sidebar on wide screens** | All | Material 3–5; Apple avoid overflow; NN/g hidden nav | ✅ UI only |
| 5 | **One consistent object template + list-detail (split on desktop, single pane + Back on phone)**, replacing carousels | J2, J3, J6, J7 | Android canonical list-detail; Apple and NN/g sheet limits | ✅ |
| 6 | **Expanded, scannable lists by default** (no collapsed groups; type grouping as headers or filters) | J1, J3 | Contrasts with A-U3/B-P13. NN/g progressive disclosure applies to secondary *options*, not primary content | ✅ |
| 7 | **One global privacy mode with S1 always concealed, per-value reveal with auto re-mask, single mask component** | J11, J1–J3, J6 | 1Password concealment; Wallet auth-to-view as contrast; WCAG 2.2.1 | ✅ `maskByDefault` |
| 8 | **Honest clipboard feedback** (promise clearing only when guaranteed; Android shell sensitive flag) | J1, J2, J11 | MDN clipboard limits; Android secure clipboard guide | ✅ UI copy. Native flag is a shell item |
| 9 | **Money glance: one labelled headline + breakdown, all S3-masked; YNAB-style "still right / new value" bulk balance update** | J6, J7 | Monarch widgets; YNAB reconcile | ✅ `save`. No balance-on-pay logic |
| 10 | **Single attention list, non-empty groups only, one action per row, prioritised by money risk then expiry then hygiene** | J4, J5 | Watchtower; Copilot Upcoming; NN/g alert fatigue | ✅ display only. Durable snooze is a future improvement. No reminder promises (G1 #8) |
| 11 | **"Mark paid" as one verb with no hidden precondition** | J5 | Contrasts with C-U4; CRED aggregation [S] | ✅ if the store action exists without a statement. *WP4 to verify against `use-bill-actions`* |
| 12 | **Global capture "+" with type picker, minimal required fields, show item after save, scan with manual fallback** | J8, J14 | Android FAB; Todoist Quick Add; Apple Wallet scan | ✅ |
| 13 | **Keyboard-first desktop: ⌘K / `/` search, arrow + Enter, copy shortcut on the focused result, URL-persisted filters** | J1, J10 | 1Password shortcuts; APG; Vercel | ✅ ⌘K exists today |
| 14 | **Tiered destructive model: undo ≥ store window, specific T2 confirms, typed T3** | J16 | NN/g; Gmail; GitHub; R-DEST | ✅ UI only. A trash would be a future improvement |
| 15 | **Mobile overlay discipline: one sheet at a time, visible close, Back dismisses, safe areas, no mobile autofocus** | All | NN/g, Apple, Android, MDN, Vercel | ✅ |

### B. Anti-patterns RomOS currently shows (cross-referenced to `heuristic-audit.md`)
| Anti-pattern | Audit theme / ID | Counter-pattern (rank above) |
|---|---|---|
| Navigation mirrors the database: 13 destinations, frequently used areas in "More", Home repeats the menu | Theme 4 (C-U2, C-U29, A-U13) | 4 |
| Retrieval behind collapsed groups; carousel-only cards and accounts | Themes 5, 8 (A-U3, B-P13, C-U7) | 5, 6 |
| Missing copy on frequently typed fields; hover-only actions | Theme 8 (A-U4, C-U11) | 1, 13 |
| Search silently skips whole types; numbers only by last four; filters not in the URL | Theme 8 (C-U8, B-P9, B-P14, A-U6) | 2, 13 |
| Privacy mode inconsistent; four mask implementations; per-page amount eyes; reveal on focus; derived figures leak | Theme 1 (A-U1, C-U3, B-P5, B-P20) | 7 |
| Clipboard-clear promise the platform can't keep | Theme 1 (A-U2) | 8 |
| Attention split across four systems; expiring items never surface; score without action | Themes 3, 6 (B-P4, C-U6, C-U15, C-U1) | 10 |
| UI promising reminders that never fire | Theme 3 (B-P1, B-P2) | 10 (display-only attention) |
| Money headline swaps net/total; % without amount; three balance editors; three verbs for "paid" | Theme 7 (C-U1, C-U16, C-U4, C-U12) | 9, 11 |
| Add hidden on mobile in six modules; long forms; no detail after save | Themes 4, 9 (A-U5, B-P10, A-T3, A-U14) | 12 |
| Erase vault in one click; destructive styling on neutral confirms; 4 s undo vs 10 s store window; bill removal without confirm or undo | Theme 2 (A-U10, A-U11, C-U13, C-U14) | 14 |
| Mobile autofocus; five-icon phone top bar; Settings in three places | Themes 4, 10 (A-U23, C-U30, C-U31) | 4, 15 |

### C. Future-improvement candidates surfaced by this research (data/logic changes; not to be designed around)
- A per-field pin (1Password "Pin to Home") needs field-level pin data.
- Recently Deleted / trash (30-day industry norm) needs a store change.
- Durable snooze or dismiss for attention items needs persisted state.
- Biometric re-auth before reveal (Wallet pattern) is an auth change.
- Search indexing of reminders, holdings and file names, *if* `vault-search.ts` is protected.
- Android shell: `EXTRA_IS_SENSITIVE` on copy, native clipboard clear, `FLAG_SECURE` / screen-capture option (Bitwarden precedent).

## What I could not verify
- Exact current mobile tab layouts of Bitwarden, Proton Pass and Dashlane. I did not research Dashlane in depth.
- Fuzzy and typo-tolerance behaviour of any password manager's search.
- Any official "discreet mode" or balance-hiding behaviour in Indian finance apps (CRED, Jupiter, Fold). CRED details beyond its App Store listing come from third-party guides.
- DigiLocker's in-app search and IA. Only the official site and secondary descriptions were found (https://digilocker.gov.in/ [O]; Vikaspedia [S]).
- Apple Wallet and 1Password "one template across types" is my observation, not a documented guideline.
- Exact Material 3 snackbar durations (m3.material.io wasn't fetched). Android 15 screen-share protections as finally shipped. Bitwarden's clear-clipboard default (community-sourced). The safe-area `viewport-fit=cover` requirement.
- Whether RomOS's `vault-search.ts`, `use-bill-actions` and SMS updates allow the UI changes suggested in ranks 2, 11 and §6. WP4 must check these against the protected-file list.
