# Unified object map (OOUX)

Built from the data contract (`lib/types.ts`, `lib/vault-store-core.ts`, `useVault` actions in `lib/vault-store.tsx:39-52`),
not from today's screens. Detailed attribute lists: `inventory-a.md` §10, `inventory-b.md` §4, `inventory-c.md` §13.

**Store actions available to every record:** `save`, `remove` (returns undo; cascades), `link`/`unlink` (≤ 50 manual links,
`lib/relations.ts:70`), `markAccessed`. Every record has `ItemMeta { createdAt, updatedAt, accessedAt? }`.

## Objects

| Object | Type | Sensitive attributes (R-PRIV class) | Key relationships | Linkable / searchable today |
|---|---|---|---|---|
| **Credential** (login) | core | password (S1), custom fields (S1/S4), notes (S4) | → Contact (sign-in, recovery); reuse peers; links | ✅ / ✅ |
| **Contact** (email / mobile) | core | — (decision P-2) | used by Credential, BankAccount, Profile | ✅ / ✅ |
| **Document** | core | number (S2), values: DOB, address… (S4) | has Files; in a Set; shared via Share; suggested via PersonalDetails | ✅ / ✅ (file names ❌) |
| **File** | child | contents | belongs to Document, Reminder, or VehicleDocument | — / ❌ |
| **Note** (note / link / checklist) | core | content (S4, decision P-3) | links; created from the share inbox | ✅ / ✅ |
| **Reminder** (bill / date / birthday) | core | bill amount (S3) | has Files | ❌ / ❌ |
| **Vehicle** | core | chassis, engine, policy no. (S2) | owns VehicleDocuments; shows licence from Documents | ✅ / ✅ |
| **VehicleDocument** (RC, insurance, PUC…) | child | file | belongs to Vehicle; expiry feeds renewals | ❌ / title only |
| **BankAccount** | core | account no., UPI, customer ID (S2); balance (S3) | has DebitCards; funds CreditCard autopay; → Contacts; SMS target | ✅ / ✅ (last 4 only) |
| **DebitCard** | core | number (S2), CVV (S1) | belongs to BankAccount | ✅ / ✅ (last 4) |
| **CreditCard** | core | number (S2), CVV (S1), outstanding/limit (S3) | has CardStatements; autopay → BankAccount; SMS target | ✅ / ✅ (last 4) |
| **CardStatement** | child | amount (S3) | belongs to CreditCard | — / ❌ |
| **CardBill** | derived | amount (S3) | from CreditCard + today | — |
| **Holding** (wallet, cash, MF, stock) | core | amount (S3) | none | ❌ / ❌ |
| **MoneySummary** | derived | totals, net (S3) | aggregates accounts, holdings, cards | — |
| **Share** (link) | core | link key in URL, password (S1) | → Documents/Files; activity | — / — |
| **Profile** | singleton | DOB (S4) | → Contacts | — |
| **PersonalDetails** | derived | address, blood group… (S4) | from Profile + Contacts + Documents | — |
| **Preferences** | singleton | — | `maskByDefault` (privacy mode), card reminders | — |
| **Vault session / lock prefs** | system | recovery key (S1) | wraps the store; device-local lock settings | — |
| **Account: sessions, devices, security events, backup** | system | — | account-level | — |

## Structural observations (input to P2 IA)
1. **Two document systems:** `Document` and `Vehicle.documents` (`VehicleDocument`) hold overlapping facts (insurance can live in both). The contract keeps them separate; the UI could present them together without data changes. *Decision for P2.*
2. **Two bill systems:** `CardStatement`/`CardBill` (credit cards) and `Reminder` with `bill` (Bills & Dates). Quick-add "Bill" creates the latter only. *Decision for P2.*
3. **Two sources for "primary contact":** `Profile.emailId/phoneId` and `Contact.primary` can disagree (`profile-details.tsx:125,137-139` vs `contacts-view.tsx:125-138`).
4. **Money relationships are not used in flows:** CreditCard.autopayAccountId → BankAccount exists, but paying a bill never touches the account balance (`lib/money.ts:161-171`).
5. **Reminders and Holdings are second-class:** not linkable (`lib/relations.ts:59-68`) and not searchable (`vault-search.ts`).
6. **Hidden data:** `BankAccount.jointHolder` (search only), `CreditCard.availableCredit` (SMS only), `ItemMeta.accessedAt` (Recent only) vs Passwords' own `lastUsedAt`.
7. **Store contract limits the redesign must respect:** no share edit or extend; no password history; no private flag on notes; deletion cascades are fixed in `vault-store-core.ts:208-218`.

## Object relationships (simplified)
```
Profile ─► Contact ◄─ Credential ─► (reuse peers)
              ▲
BankAccount ──┘   ─► DebitCard
   ▲  (autopay)
CreditCard ─► CardStatement ─► CardBill (derived)
Document ─► File        Share ─► Document/File
Vehicle ─► VehicleDocument ─► File
Reminder ─► File        Note
Holding  ─┐
BankAccount, CreditCard ─► MoneySummary (derived)
Any linkable item ◄── manual links (≤50) ──► any linkable item   (Reminder, Holding not linkable)
```
