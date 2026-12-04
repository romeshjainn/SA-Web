/* RomOS · Direction B "Instrument" · prototype
   Plain JS, no build. Data: window.ROMOS_SAMPLE (../shared/data.js, fictional). Icons: window.ROMOS_ICONS (Lucide 1.82.0). */
(function () {
  "use strict";

  const D = window.ROMOS_SAMPLE;
  const I = window.ROMOS_ICONS;
  const TODAY = "2026-12-04";

  /* ================= helpers ================= */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const icon = (name, cls = "") => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[name] || ""}</svg>`;
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const fmtDate = (iso) => { const [y, m, d] = iso.slice(0, 10).split("-"); return `${+d} ${MON[+m - 1]} ${y}`; };
  const fmtShort = (iso) => { const [, m, d] = iso.slice(0, 10).split("-"); return `${+d} ${MON[+m - 1]}`; };
  const daysUntil = (iso) => Math.round((Date.parse(iso.slice(0, 10)) - Date.parse(TODAY)) / 864e5);
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");
  const digits = (s) => String(s).replace(/\W/g, "");
  const last4 = (s) => digits(s).slice(-4);
  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };
  const groupNum = (n) => digits(n).replace(/(.{4})(?=.)/g, "$1 ");
  const spaced = (s) => String(s).split("").join(" ");

  /* ================= derived data ================= */
  const creds = D.credentials;
  const credBy = (id) => creds.find((c) => c.id === `sample-pw-${id}`);
  const bankBy = (id) => D.bankAccounts.find((b) => b.id === id);
  const ccBy = (id) => D.creditCards.find((c) => c.id === id);
  const docBy = (id) => D.documents.find((d) => d.id === id);
  const primaryBank = D.bankAccounts[0]; // contract: the first account becomes primary (F-BANK); sample data sets no flag
  const debitBank = (dc) => bankBy(dc.accountId);
  const cardBank = (c) => c.bankName || (debitBank(c) || {}).bankName || "";

  // Card bills derived with the app's own rule (lib/card-bills.ts expectedCycle): statement day 5, due day 25,
  // no recorded statement and money owed => last cycle (5 Nov, due 25 Nov) is "Overdue by 9 days", "No amount yet".
  const cardBills = D.creditCards.filter((c) => c.outstanding > 0).map((c) => ({
    key: `card:${c.id}`, kind: "card", card: c, title: `${c.nickname} bill`, due: "2026-11-25",
    days: daysUntil("2026-11-25"), amount: null, owed: c.outstanding,
  }));
  const settledCards = D.creditCards.filter((c) => c.outstanding <= 0);
  const reminderBills = D.reminders.filter((r) => r.bill).map((r) => ({
    key: `bill:${r.id}`, kind: "bill", rem: r, title: r.title, due: r.date, days: daysUntil(r.date), amount: r.bill.amount,
  }));
  const allBills = [...cardBills, ...reminderBills].sort((a, b) => a.days - b.days);
  const overdueBills = allBills.filter((b) => b.days <= 0);
  const soonBills = allBills.filter((b) => b.days > 0 && b.days <= 7);
  const laterBills = allBills.filter((b) => b.days > 7);

  const bankTotal = D.bankAccounts.reduce((s, b) => s + b.balance, 0);
  const holdTotal = D.holdings.reduce((s, h) => s + h.amount, 0);
  const owedTotal = D.creditCards.reduce((s, c) => s + c.outstanding, 0);
  const net = bankTotal + holdTotal - owedTotal;

  // Expiring soon (lib/selectors.ts getExpiringItems: 60-day window; electric vehicles have no PUC)
  const expiring = [];
  D.documents.filter((d) => d.expiresOn).forEach((d) => { const n = daysUntil(d.expiresOn); if (n >= 0 && n <= 60) expiring.push({ kind: "doc", id: d.id, title: d.title, sub: d.issuer, days: n }); });
  D.vehicles.forEach((v) => {
    if (v.fuel !== "Electric" && v.puc) { const n = daysUntil(v.puc.validTill); if (n <= 60) expiring.push({ kind: "vehicle", id: v.id, title: `${v.nickname} PUC`, sub: v.registrationNumber, days: n }); }
    const ni = daysUntil(v.insurance.validTill); if (ni <= 60) expiring.push({ kind: "vehicle", id: v.id, title: `${v.nickname} insurance`, sub: v.insurance.provider, days: ni });
  });
  expiring.sort((a, b) => a.days - b.days);

  const DOC_SECTIONS = [
    ["Identity", ["sample-doc-aadhaar", "sample-doc-pan", "sample-doc-passport", "sample-doc-driving-licence", "sample-doc-voter-id", "sample-doc-ration-card", "sample-doc-birth"]],
    ["Education", ["sample-doc-degree", "sample-doc-marks-12", "sample-doc-marks-10"]],
    ["Health & insurance", ["sample-doc-abha", "sample-doc-ayushman", "sample-doc-covid", "sample-doc-health-insurance", "sample-doc-life-insurance"]],
  ];
  const docTypeLabel = (d) => d.customTypeLabel || ({ aadhaar: "Aadhaar", pan: "PAN", passport: "Passport", "driving-license": "Driving licence", "voter-id": "Voter ID", certificate: "Certificate", marksheet: "Marksheet", medical: "Medical", insurance: "Insurance" }[d.type] || "Document");

  const VAULT_TYPES = [
    ["all", "All", null], ["me", "My details", null], ["passwords", "Passwords", creds.length], ["cards", "Cards", D.creditCards.length + D.debitCards.length],
    ["documents", "Documents", D.documents.length], ["bank", "Bank accounts", D.bankAccounts.length], ["notes", "Notes", D.notes.length],
    ["contacts", "Emails & phones", D.contacts.length], ["dates", "Dates", D.reminders.filter((r) => !r.bill).length], ["vehicles", "Vehicles", D.vehicles.length], ["shared", "Shared links", 0],
  ];

  // Prototype-only session history: the sample data has no accessedAt/lastUsedAt, so "Recently used" is simulated.
  const RECENT = [["cc", "sample-cc-hdfc"], ["cred", "sample-pw-sbi"], ["doc", "sample-doc-pan"]];
  const RECENT_SEARCH = [["cc", "sample-cc-hdfc"], ["cred", "sample-pw-sbi"], ["doc", "sample-doc-pan"], ["bank", "sample-acc-hdfc"], ["cred", "sample-pw-gmail-personal"]];

  /* ================= state ================= */
  const SCREENS = [
    ["unlock", "1 Unlock"], ["home", "2 Home"], ["search", "3 Global search"], ["results", "4 Search results"], ["password", "5 Password detail"],
    ["money", "6 Money · balances"], ["bills", "7 Cards and bills"], ["documents", "8 Documents"], ["document", "9 Document preview"],
    ["form", "10 Add / edit"], ["privacy", "11 Privacy mode"], ["settings", "12 Settings"],
  ];
  const VARIANTS = {
    money: [["overview", "Money overview"], ["update", "Update all"]],
    bills: [["list", "Bills & dues"], ["markpaid", "Mark paid sheet"], ["paid", "Paid + Undo toast"], ["card", "Credit card detail"]],
    privacy: [["masked", "Privacy on, masked"], ["revealed", "One value revealed + copy"]],
    settings: [["index", "Settings index"], ["data", "Data & backup"], ["erase", "Erase vault page"]],
  };
  const STATES = {
    unlock: ["default", "error"], home: ["default", "empty", "loading", "error"], search: ["default", "empty", "loading"],
    results: ["default", "empty", "loading", "error"], password: ["default", "loading"], money: ["default", "empty", "loading"],
    bills: ["default", "empty"], documents: ["default", "empty", "loading", "error"], document: ["default", "loading", "error"],
    form: ["default", "error"], privacy: ["default"], settings: ["default"],
  };

  const S = {
    screen: "home", vp: "desktop", theme: "light", privacy: "on", state: "default", v: "",
    revealed: null, revealUntil: 0, keep: false,
    paid: {}, sheet: null, sheetAmountShown: false, setZero: true,
    upd: {}, updActive: 0, editRow: null,
    toasts: [], query: "", activeRow: -1, activeCell: 0, expandExpiring: false,
    pinned: true,
  };

  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1));
    S.screen = SCREENS.some(([k]) => k === p.get("screen")) ? p.get("screen") : "home";
    S.vp = p.get("vp") === "phone" ? "phone" : "desktop";
    S.theme = p.get("theme") === "dark" ? "dark" : "light";
    S.privacy = p.get("privacy") === "off" ? "off" : "on";
    const states = STATES[S.screen] || ["default"];
    S.state = states.includes(p.get("state")) ? p.get("state") : "default";
    const vs = VARIANTS[S.screen];
    S.v = vs ? (vs.some(([k]) => k === p.get("v")) ? p.get("v") : vs[0][0]) : "";
    resetTransient();
    S._demoToastShown = false; S._demoPaid = false;
  }
  function writeHash() {
    const p = new URLSearchParams({ screen: S.screen, vp: S.vp, theme: S.theme, privacy: S.privacy, state: S.state });
    if (S.v) p.set("v", S.v);
    history.replaceState(null, "", "#" + p.toString());
  }
  function resetTransient() {
    S.revealed = null; S.keep = false; S.paid = {}; S.sheet = null; S.sheetAmountShown = false; S.setZero = true;
    S.upd = {}; S.updActive = 0; S.editRow = null; S.toasts = []; S.activeRow = -1; S.activeCell = 0; S.expandExpiring = false;
    S.query = S.screen === "results" ? "hdfc" : "";
    if (S.screen === "privacy" && S.v === "revealed") { S.revealed = "bank-acct:sample-acc-hdfc"; S.revealUntil = Date.now() + 24000; }
    if (S.screen === "bills" && S.v === "markpaid") S.sheet = { key: "card:sample-cc-hdfc" };
    if (S.screen === "bills" && S.v === "paid") S.paid["bill:sample-rem-electricity"] = true;
    if (S.screen === "money" && S.v === "update") { S.upd = { "acc:sample-acc-sbi": { state: "saved", value: "42,000" }, "acc:sample-acc-icici": { state: "nochange" } }; S.updActive = 3; }
  }

  /* ================= sensitive values ================= */
  const copyMap = {};
  let copySeq = 0;
  const isMasked = (cls, key) => (S.revealed === key ? false : cls === "S1" ? true : S.privacy === "on");
  function sv(cls, key, raw, field, opts = {}) {
    const masked = isMasked(cls, key);
    if (!masked) {
      const shown = opts.display || raw;
      const label = /^[A-Z0-9]{4,}$/.test(digits(raw)) && opts.spell ? spaced(digits(raw)) : shown;
      return `<span class="sv shown ${S.revealed === key ? "revealed" : ""}" aria-label="${esc(field)}, ${esc(label)}">${esc(shown)}</span>`;
    }
    if (cls === "S1") return `<span class="sv" aria-label="${esc(field)}, hidden"><span class="dots" aria-hidden="true">••••••••</span></span>`;
    if (cls === "S2") return `<span class="sv" aria-label="${esc(field)}, hidden, ends in ${spaced(last4(raw))}"><span class="dots" aria-hidden="true">••••</span><span aria-hidden="true"> ${esc(last4(raw))}</span></span>`;
    if (cls === "S3") return `<span class="sv" aria-label="${esc(field)}, hidden"><span aria-hidden="true">₹ </span><span class="dots" aria-hidden="true">••••</span></span>`;
    return `<span class="sv" aria-label="${esc(field)}, hidden"><span class="dots" aria-hidden="true">••••</span></span>`;
  }
  function revealBtn(key, field, item, phoneLabel = true) {
    const on = S.revealed === key;
    const lbl = S.vp === "phone" && !phoneLabel ? "" : on ? "Hide" : "Show";
    return `<button class="act-btn" data-act="reveal" data-key="${esc(key)}" data-field="${esc(field)}" aria-pressed="${on}" aria-label="Show ${esc(field)} for ${esc(item)}" title="Show ${esc(field)}">${icon(on ? "eye-off" : "eye")}${lbl ? `<span>${lbl}</span>` : ""}</button>`;
  }
  function copyBtn(label, field, item, raw, ico = "copy", extra = "") {
    const id = "c" + ++copySeq;
    copyMap[id] = { raw, field, item };
    return `<button class="act-btn ${extra}" data-act="copy" data-cid="${id}" aria-label="Copy ${esc(field)} for ${esc(item)}" title="Copy ${esc(field)}">${icon(ico)}<span>${esc(label)}</span></button>`;
  }
  const missingBtn = (label, reason) => `<button class="act-btn" aria-disabled="true" data-act="missing" data-reason="${esc(reason)}" aria-label="${esc(reason)}">${esc(label)}</button>`;
  const showAmountBtn = (key, item) => (S.privacy === "on" ? revealBtn(key, "amount", item) : "");
  const keepShown = (key) => (S.revealed === key && !S.keep
    ? `<span class="keep">Hides in <span class="t cd">${secsLeft()}</span><button class="act-btn" data-act="keep">Keep shown</button></span>`
    : S.revealed === key ? `<span class="keep">Shown until you leave</span>` : "");
  const secsLeft = () => Math.max(0, Math.ceil((S.revealUntil - Date.now()) / 1000)) + " s";

  /* ================= small pieces ================= */
  const glyph = (kind, ico, letter) => `<span class="glyph ${kind} ${letter ? "mono-l" : ""}" aria-hidden="true">${letter ? esc(letter) : icon(ico)}</span>`;
  const kbd = (k) => `<span class="kbd">${k}</span>`;
  function privacySwitch() {
    const on = S.privacy === "on";
    if (S.vp === "phone") {
      return `<button class="privacy" role="switch" aria-checked="${on}" aria-label="Privacy mode" data-act="privacy">${icon(on ? "lock-keyhole" : "eye")}<span class="plabel">Privacy<b>${on ? "On" : "Off"}</b></span></button>`;
    }
    return `<button class="privacy" role="switch" aria-checked="${on}" aria-label="Privacy mode" data-act="privacy" title="Privacy mode: hide numbers and amounts. Passwords always stay hidden">${icon(on ? "lock-keyhole" : "eye")}<span>Privacy ${on ? "on" : "off"}</span><span class="track" aria-hidden="true"></span></button>`;
  }
  const sect = (title, n, extra = "") => `<div class="sect" role="heading" aria-level="2"><span>${esc(title)}</span>${n != null ? `<span class="n">${n}</span>` : ""}<span class="sp"></span>${extra}</div>`;

  /* ================= rows ================= */
  function rowLogin(c, o = {}) {
    const ph = S.vp === "phone";
    const site = c.url ? host(c.url) : "";
    const user = c.username ? copyBtn("Username", "username", c.name, c.username, "copy") : missingBtn("No username", `No username saved for ${c.name}`);
    const pw = copyBtn("Password", "password", c.name, c.password, "key-round");
    const sub = ph
      ? `<span class="ellip">${esc(c.username)}</span>${site ? `<span>${esc(site)}</span>` : ""}`
      : `<span class="ellip">${esc(c.username)}</span>`;
    const siteLink = !ph && site ? `<a href="#" class="sitelink" data-act="open-site" aria-label="Open site for ${esc(c.name)}" title="Open site">${esc(site)}${icon("external-link", "sm")}</a>` : "";
    return `<li><div class="row ${o.sel ? "sel" : ""}">
      ${glyph("login", null, c.name[0])}
      <div class="t"><a href="#" class="main-link title" data-act="open" data-screen="password"><span class="nm">${esc(c.name)}</span></a><span class="sub">${sub}${siteLink}</span></div>
      ${ph ? `<div class="acts"></div><div class="strip">${user}${pw}${site ? `<button class="act-btn" data-act="open-site" aria-label="Open site for ${esc(c.name)}">${icon("external-link")}<span>Open site</span></button>` : ""}</div>` : `<div class="acts">${user}${pw}</div>`}
    </div></li>`;
  }
  function rowCard(c, kind, o = {}) {
    const bank = cardBank(c);
    const name = c.nickname;
    const status = kind === "credit" && c.outstanding > 0 ? `<span class="tag danger">Bill overdue</span>` : "";
    return `<li><div class="row ${o.sel ? "sel" : ""}">
      ${glyph("card", "credit-card")}
      <div class="t"><a href="#" class="main-link title" data-act="open" data-screen="bills" data-v="card"><span class="nm">${esc(name)}</span>${status}</a>
        <span class="sub"><span>${esc(bank)}</span><span>${kind === "credit" ? "Credit" : "Debit"}</span>${sv("S2", `card-num:${c.id}`, c.number, "Card number")}</span></div>
      <div class="acts"></div>
      <div class="strip">${copyBtn("Number", "card number", name, digits(c.number), "copy")}${copyBtn(`Expiry ${c.expiry}`, "expiry", name, c.expiry, "calendar")}<span class="gap" aria-hidden="true"></span>${c.cvv ? copyBtn("CVV", "CVV", name, c.cvv, "lock") : missingBtn("No CVV", `No CVV saved for ${name}`)}</div>
    </div></li>`;
  }
  function rowBank(b, o = {}) {
    const isPrimary = b === primaryBank;
    return `<li><div class="row ${o.sel ? "sel" : ""}">
      ${glyph("bank", "landmark")}
      <div class="t"><a href="#" class="main-link title" data-act="open" data-screen="privacy"><span class="nm">${esc(b.bankName)}</span>${isPrimary ? `<span class="tag accent">Primary</span>` : ""}</a>
        <span class="sub"><span>${esc(b.type)}</span>${sv("S2", `bank-acct:${b.id}`, b.accountNumber, "Account number")}</span></div>
      <div class="acts"></div>
      <div class="strip">${copyBtn("Account no.", "account number", b.bankName, b.accountNumber)}${copyBtn("IFSC", "IFSC", b.bankName, b.ifsc)}${copyBtn("All details", "all details", b.bankName, `${b.bankName}\n${b.holder}\nA/c ${b.accountNumber}\nIFSC ${b.ifsc}\n${b.branch}\nUPI ${b.upiId}`, "list-checks")}</div>
    </div></li>`;
  }
  function docStatus(d) {
    if (!d.expiresOn) return "";
    const n = daysUntil(d.expiresOn);
    if (n < 0) return `<span class="tag danger">Expired</span>`;
    if (n <= 60) return `<span class="tag warn">Expires in ${plural(n, "day")}</span>`;
    return "";
  }
  function rowDoc(d, o = {}) {
    const key = `doc-num:${d.id}`;
    const docActs = `${S.privacy === "on" || S.revealed === key ? revealBtn(key, "number", d.title) : ""}${copyBtn("Number", "number", d.title, d.number)}`;
    return `<li><div class="row ${o.sel ? "sel" : ""}">
      ${glyph("doc", "file-text")}
      <div class="t"><a href="#" class="main-link title" data-act="open" data-screen="document"><span class="nm">${esc(d.title)}</span>${docStatus(d)}</a>
        <span class="sub"><span>${esc(docTypeLabel(d))}</span>${sv("S2", key, d.number, "Document number", { spell: true })}</span></div>
      ${S.vp === "phone" ? `<div class="acts"></div><div class="strip">${docActs}</div>` : `<div class="acts">${docActs}</div>`}
    </div></li>`;
  }
  function rowNote(n) {
    const hidden = S.privacy === "on";
    const body = n.content ? n.content.split("\n")[0] : n.checklist ? `${n.checklist.filter((c) => c.done).length} of ${n.checklist.length}` : n.url;
    return `<li><div class="row">
      ${glyph("note", "sticky-note")}
      <div class="t"><a href="#" class="main-link title" data-act="noop"><span class="nm">${esc(n.title)}</span></a><span class="sub">${hidden ? `<span>${icon("lock", "sm")} Note hidden</span>` : esc(body)}</span></div>
      <div class="acts"></div></div></li>`;
  }
  function billMeta(b) {
    const marker = b.kind === "card" ? `<span class="tag">Card</span>` : `<span class="tag">Bill</span>`;
    const amt = b.amount == null ? `<span>No amount yet</span>` : sv("S3", `bill-amt:${b.key}`, inr(b.amount), "Amount");
    return `${marker}${amt}`;
  }
  function billStatus(b) {
    if (b.days < 0) return `<span class="tag danger">Overdue by ${plural(-b.days, "day")}</span>`;
    if (b.days === 0) return `<span class="tag danger">Due today</span>`;
    if (b.days <= 7) return `<span class="tag warn">Due in ${plural(b.days, "day")}</span>`;
    return `<span class="tag">Due ${fmtShort(b.due)}</span>`;
  }
  function rowBill(b, o = {}) {
    const paid = S.paid[b.key];
    const btn = paid
      ? `<button class="act-btn strong" data-act="undo-paid" data-key="${b.key}" aria-label="Undo mark paid for ${esc(b.title)}">${icon("undo-2")}<span>Undo</span></button>`
      : `<button class="act-btn strong" data-act="markpaid" data-key="${b.key}" aria-label="Mark paid: ${esc(b.title)}">${icon("check")}<span>Mark paid</span></button>`;
    return `<li><div class="row ${paid ? "paid" : ""} ${o.sel ? "sel" : ""}">
      ${b.kind === "card" ? glyph("card", "credit-card") : glyph("bill", "receipt")}
      <div class="t"><a href="#" class="main-link title" data-act="open" data-screen="bills" data-v="card"><span class="nm">${esc(b.title)}</span></a>
        <span class="sub">${paid ? `<span class="tag ok">Paid</span>` : billStatus(b)}${billMeta(b)}</span></div>
      <div class="acts">${btn}</div></div></li>`;
  }
  function rowExpiring(e) {
    return `<li><div class="row">
      ${e.kind === "doc" ? glyph("doc", "file-text") : glyph("vehicle", "car")}
      <div class="t"><a href="#" class="main-link title" data-act="open" data-screen="${e.kind === "doc" ? "document" : "home"}"><span class="nm">${esc(e.title)}</span></a><span class="sub"><span>${esc(e.sub)}</span></span></div>
      <div class="acts"><span class="tag warn">Expires in ${plural(e.days, "day")}</span></div></div></li>`;
  }
  function moneyRow(kind, item, o = {}) {
    const id = item.id;
    const key = `amt:${kind}:${id}`;
    const name = kind === "acc" ? item.bankName : kind === "cc" ? item.nickname : item.name;
    const amount = kind === "cc" ? item.outstanding : kind === "acc" ? item.balance : item.amount;
    const g = kind === "acc" ? glyph("bank", "landmark") : kind === "cc" ? glyph("card", "credit-card") : glyph("money", item.kind === "cash" || item.kind === "wallet" ? "wallet" : "indian-rupee");
    const sub = kind === "cc" ? `<span>Owed</span><span>of ${S.privacy === "on" && S.revealed !== key ? "limit hidden" : inr(item.creditLimit)}</span>` : item.invested ? `<span>Invested ${S.privacy === "on" && S.revealed !== key ? "₹ ••••" : inr(item.invested)}</span>` : `<span>Changed today</span>`;
    const editing = S.editRow === key;
    const ph = S.vp === "phone";
    const update = `<button class="act-btn" data-act="edit-row" data-key="${key}" aria-label="Update ${kind === "cc" ? "amount owed" : "balance"} for ${esc(name)}">${icon("pencil")}<span>Update</span></button>`;
    const saved = S.upd[key] && S.upd[key].state === "saved" ? `<span class="saved">${icon("check", "sm")} Saved <button data-act="undo-row" data-key="${key}">Undo</button></span>` : "";
    return `<li><div class="row ${o.sel ? "sel" : ""}">
      ${g}
      <div class="t"><a href="#" class="main-link title" data-act="open" data-screen="${kind === "cc" ? "bills" : "money"}" ${kind === "cc" ? 'data-v="card"' : ""}><span class="nm">${esc(name)}</span></a><span class="sub">${sub}</span></div>
      <div class="acts">${ph ? `<span class="amt">${sv("S3", key, inr(amount), "Balance")}</span>` : `<span class="amt">${sv("S3", key, inr(amount), "Balance")}</span>${showAmountBtn(key, name)}${saved || update}`}</div>
      ${ph ? `<div class="strip">${showAmountBtn(key, name)}${saved || update}</div>` : ""}
      ${editing ? `<div class="inline-edit"><div class="field"><label for="ie-${id}">New ${kind === "cc" ? "amount owed" : "balance"}</label><div class="input"><span class="mono muted">₹</span><input id="ie-${id}" class="mono" inputmode="decimal" autocomplete="off" data-row="${key}"></div></div><button class="btn primary" data-act="save-row" data-key="${key}">${icon("check")}Save</button><button class="btn" data-act="cancel-row">Cancel</button></div>` : ""}
    </div></li>`;
  }
  function rowFromRef([t, id]) {
    if (t === "cc") return rowCard(ccBy(id), "credit");
    if (t === "cred") return rowLogin(creds.find((c) => c.id === id));
    if (t === "doc") return rowDoc(docBy(id));
    if (t === "bank") return rowBank(bankBy(id));
    return "";
  }

  /* ================= shells ================= */
  function desktopShell(nav, mainHtml, opts = {}) {
    const badge = overdueBills.filter((b) => !S.paid[b.key]).length;
    const navItem = (k, label, ico, b) => `<a href="#" data-act="nav" data-nav="${k}" ${nav === k ? 'aria-current="page"' : ""}>${icon(ico)}<span>${label}</span>${b ? `<span class="badge" aria-label="${b} overdue bills">${b}</span>` : ""}</a>`;
    return `<div class="d-shell">
      <aside class="side" aria-label="Sidebar">
        <div class="brand"><span class="mark">${icon("vault")}</span>RomOS<button class="btn ghost icon collapse" aria-label="Collapse sidebar" title="Collapse sidebar  Ctrl+B">${icon("panel-left-close")}</button></div>
        <button class="side-search" data-act="palette">${icon("search")}<span>Search</span>${kbd("Ctrl K")}</button>
        <button class="btn side-new" data-act="noop">${icon("plus")}New</button>
        <nav class="nav" aria-label="Main">${navItem("home", "Home", "house", badge)}${navItem("vault", "Vault", "vault")}${navItem("money", "Money", "indian-rupee")}</nav>
        <div class="side-foot">
          <a href="#" class="navlike" data-act="nav" data-nav="settings" style="display:flex;gap:10px;align-items:center;height:32px;padding:0 8px;border-radius:5px;font-weight:550;color:var(--ink-2);${nav === "settings" ? "background:var(--panel);box-shadow:0 0 0 1px var(--line)" : ""}" ${nav === "settings" ? 'aria-current="page"' : ""}>${icon("settings")}Settings</a>
          <button data-act="nav" data-nav="unlock" style="display:flex;gap:10px;align-items:center;height:32px;padding:0 8px;border-radius:5px;font-weight:550;color:var(--ink-2);width:100%">${icon("lock")}Lock vault</button>
          <div class="who"><span class="avatar" aria-hidden="true">AR</span><div><div class="nm">Asha Rao</div><div class="em">Sample vault</div></div></div>
        </div>
      </aside>
      <div class="main">${mainHtml}</div>
      ${statusBar()}
    </div>${opts.overlay || ""}`;
  }
  function topline(title, ctx) {
    return `<div class="topline">${ctx ? `<span class="ctx">${esc(ctx)}${icon("chevron-right")}</span>` : ""}<h1 tabindex="-1">${esc(title)}</h1><span class="sp"></span>${privacySwitch()}<span class="sync">${icon("cloud-check")}Synced 10:42</span></div>`;
  }
  function statusBar() {
    const on = S.privacy === "on";
    const live = S.revealed
      ? `<span class="cell live">${icon("eye")}1 value shown${S.keep ? " until you leave" : ` · hides in <span class="t cd">${secsLeft()}</span>`}<button class="link" data-act="hide-all">Hide now</button></span>`
      : "";
    return `<footer class="status" aria-label="Status">
      <span class="cell ${on ? "on" : ""}">${icon(on ? "lock-keyhole" : "eye")}${on ? "Privacy on: numbers and amounts hidden" : "Privacy off: numbers and amounts shown"} · passwords always hidden</span>
      ${live}
      <span class="sp"></span>
      <span class="cell">${kbd("Ctrl K")} search</span><span class="cell">${kbd("/")} filter</span><span class="cell">${kbd("Ctrl B")} sidebar</span><span class="cell">${kbd("Alt T")} toasts</span>
    </footer>`;
  }
  function phoneShell(o) {
    const badge = overdueBills.filter((b) => !S.paid[b.key]).length;
    const tab = (k, label, ico, b) => `<a href="#" data-act="nav" data-nav="${k}" ${o.tab === k ? 'aria-current="page"' : ""} ${b ? `aria-label="${label}, ${b} overdue bills"` : ""}>${icon(ico)}<span>${label}</span>${b ? `<span class="badge" aria-hidden="true">${b}</span>` : ""}</a>`;
    const top = o.top != null ? o.top : o.back
      ? `<div class="ptop detail"><button class="back" data-act="nav" data-nav="${o.backNav || "home"}">${icon("chevron-left")}${esc(o.back)}</button><h1 tabindex="-1">${esc(o.title)}</h1>${o.right || ""}</div>`
      : `<div class="ptop"><h1 tabindex="-1">${o.mark ? `<span class="mark">${icon("vault")}</span>` : ""}${esc(o.title)}</h1>${o.add ? `<button class="btn sm" data-act="noop" aria-label="${esc(o.add)}">${icon("plus")}Add</button>` : ""}${privacySwitch()}<button class="iconbtn" aria-label="Sync: up to date">${icon("cloud-check", "sync-ok")}</button><button class="iconbtn" aria-label="Account menu"><span class="avatar">AR</span></button></div>`;
    return `<div class="p-shell">
      <div class="osbar" aria-hidden="true"><span>9:41</span><span class="r"><svg class="ico" viewBox="0 0 24 24">${I["wifi-off"] ? "" : ""}</svg><span class="bat"></span></span></div>
      ${top}
      ${o.chrome || ""}
      <div class="pbody-scroll" id="pscroll">${o.body}</div>
      ${o.foot || ""}
      ${o.noTabs ? `<div style="height:22px;background:var(--panel);flex:none"></div>` : `<nav class="tabbar" aria-label="Main">${tab("home", "Home", "house", badge)}${tab("vault", "Vault", "vault")}${tab("money", "Money", "indian-rupee")}${tab("search", "Search", "search")}</nav>`}
      <div class="homeind" aria-hidden="true"></div>
    </div>${o.overlay || ""}`;
  }

  /* ================= states ================= */
  const skeletonRows = (n) => Array.from({ length: n }, (_, i) => `<div class="skel-row" aria-hidden="true"><span class="sq"></span><span class="lines"><span class="skel ${i % 2 ? "w40" : "w60"}"></span><span class="skel w25"></span></span><span class="skel w80"></span></div>`).join("");
  const loadingBlock = (label, n = 6) => `<div aria-busy="true"><span class="sr">${esc(label)}</span>${skeletonRows(n)}</div>`;
  const errorBlock = (title, text) => `<div class="state-msg" role="alert"><div class="hd">${icon("circle-alert")}${esc(title)}</div><p>${esc(text)}</p><div class="acts"><button class="btn primary" data-act="retry">${icon("refresh-cw")}Try again</button></div></div>`;

  /* ================= screens: Home ================= */
  function homeQuick() {
    const pins = [credBy("instagram-personal"), credBy("gmail-personal")];
    const wifi = D.notes.find((n) => n.pinned);
    return `<div class="subgroup"><span>Pinned</span><span class="n">3</span><span class="sp"></span>${S.vp === "desktop" ? "" : ""}</div>
      <ul class="rows">${pins.map((c) => rowLogin(c)).join("")}${rowNote(wifi)}</ul>
      <div class="subgroup"><span>Primary bank account</span></div>
      <ul class="rows">${rowBank(primaryBank)}</ul>
      <div class="subgroup"><span>Recently used</span><span class="n">3</span></div>
      <ul class="rows">${RECENT.map(rowFromRef).join("")}</ul>`;
  }
  function needsYou() {
    const showN = S.expandExpiring ? expiring.length : 3;
    const open = overdueBills;
    return `${open.length ? `<div class="subgroup"><span>Overdue and due today</span><span class="n">${open.length}</span><span class="sp"></span><a href="#" class="act" data-act="open" data-screen="bills">Bills & dues</a></div>
      <ul class="rows">${open.map((b) => rowBill(b)).join("")}</ul>` : ""}
      ${soonBills.length ? "" : ""}
      <div class="subgroup"><span>Expiring soon</span><span class="n">${expiring.length}</span></div>
      <ul class="rows">${expiring.slice(0, showN).map(rowExpiring).join("")}</ul>
      ${expiring.length > 3 ? `<div style="padding:6px 14px 10px"><button class="act-btn" data-act="expand-exp" aria-expanded="${S.expandExpiring}">${icon(S.expandExpiring ? "arrow-up" : "chevron-down")}<span>${S.expandExpiring ? "Show fewer" : `Show all ${expiring.length}`}</span></button></div>` : ""}`;
  }
  function moneyLine() {
    const key = "amt:net";
    return `<div class="moneyline">
      <div class="lbl">Net after card dues</div>
      <div class="val">${sv("S3", key, inr(net), "Net after card dues")}${showAmountBtn(key, "net after card dues")}${keepShown(key)}</div>
      <div class="lbl" style="font-weight:500">Last changed today</div>
      <div class="acts"><button class="btn primary" data-act="open" data-screen="money" data-v="update">${icon("refresh-cw")}Update balances</button><span class="sp"></span><a href="#" class="btn ghost" data-act="open" data-screen="money">Open Money${icon("chevron-right")}</a></div>
    </div>`;
  }
  function homeEmpty() {
    return `<div class="welcome"><h2>Your vault is empty</h2><p class="muted">Add the things you look up most. Each one can be copied in one tap from here.</p>
      <div class="types">${[["key-round", "Login"], ["credit-card", "Card"], ["file-text", "Document"], ["sticky-note", "Note"]].map(([i, l]) => `<button class="btn" data-act="noop">${icon(i)}${l}</button>`).join("")}</div>
      <p class="muted" style="font-size:12.5px">Exploring first? <a href="#" style="color:var(--accent-text);font-weight:600" data-act="open" data-screen="settings" data-v="data">Add sample data</a> in Settings › Data & backup.</p></div>`;
  }
  function screenHome() {
    const st = S.state;
    if (S.vp === "desktop") {
      let left, right;
      if (st === "loading") { left = loadingBlock("Loading Home", 8); right = loadingBlock("Loading", 5); }
      else if (st === "error") { left = errorBlock("Couldn't load your vault", "RomOS couldn't read your vault on this device. Your encrypted data is unaffected."); right = ""; }
      else if (st === "empty") { left = homeEmpty(); right = `<div class="state-msg neutral"><div class="hd">${icon("circle-check")}Nothing needs you</div></div>`; }
      else { left = homeQuick(); right = needsYou(); }
      const main = `${topline("Home")}
        <div class="home-grid">
          <section class="panel" aria-labelledby="qa-h"><div class="phead"><h2 id="qa-h">Quick access</h2><span class="sp"></span>${st === "default" ? `<button class="btn ghost" data-act="noop">${icon("pencil")}Edit pins</button>` : ""}</div><div class="pbody">${left}</div></section>
          <div class="home-col">
            <section class="panel" aria-labelledby="ny-h"><div class="phead"><h2 id="ny-h">Needs you</h2>${st === "default" ? `<span class="count">${overdueBills.length + expiring.length}</span>` : ""}</div><div class="pbody">${right}</div></section>
            ${st === "default" || st === "empty" ? `<section class="panel" aria-label="Money">${st === "empty" ? `<div class="moneyline"><div class="lbl">Net after card dues</div><p class="muted">Add a bank account or wallet to see your money in one place.</p></div>` : moneyLine()}</section>` : ""}
          </div>
        </div>`;
      return desktopShell("home", main, { overlay: S.sheet ? markPaidSheet() : S.screen === "search" || S.screen === "results" ? paletteOverlay() : "" });
    }
    let body;
    if (st === "loading") body = loadingBlock("Loading Home", 9);
    else if (st === "error") body = errorBlock("Couldn't load your vault", "RomOS couldn't read your vault on this device. Your encrypted data is unaffected.");
    else if (st === "empty") body = homeEmpty();
    else body = `${sect("Quick access", null, `<button class="act" data-act="noop" style="height:32px">Edit pins</button>`)}${homeQuick()}
      ${sect("Needs you", overdueBills.length + expiring.length)}${needsYou()}
      ${sect("Money", null)}${moneyLine()}`;
    return phoneShell({ title: "Home", mark: true, tab: "home", body, foot: `<div class="p-add"><button class="btn" data-act="noop" aria-label="Add">${icon("plus")}Add</button></div>`, overlay: markPaidSheet() });
  }

  /* ================= Search ================= */
  function searchAll(q) {
    const toks = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!toks.length) return [];
    const m = (hay) => { const h = hay.toLowerCase(); const hd = digits(hay); return toks.every((t) => h.includes(t) || (/\d/.test(t) && hd.includes(digits(t)))); };
    const g = [];
    const pw = creds.filter((c) => m([c.name, c.username, host(c.url), c.category].join(" ")));
    if (pw.length) g.push(["Passwords", pw.map((c) => ["cred", c])]);
    const cards = [...D.creditCards.map((c) => ["cc", c]), ...D.debitCards.map((c) => ["dc", c])].filter(([, c]) => m([c.nickname, cardBank(c), c.network, c.tier, c.number].join(" ")));
    if (cards.length) g.push(["Cards", cards]);
    const banks = D.bankAccounts.filter((b) => m([b.bankName, b.nickname, b.type, b.holder, b.accountNumber, b.ifsc, b.upiId].join(" ")));
    if (banks.length) g.push(["Bank accounts", banks.map((b) => ["bank", b])]);
    const docs = D.documents.filter((d) => m([d.title, docTypeLabel(d), d.holder, d.issuer, d.number, (d.tags || []).join(" ")].join(" ")));
    if (docs.length) g.push(["Documents", docs.map((d) => ["doc", d])]);
    const notes = D.notes.filter((n) => m([n.title, n.content || "", n.url || ""].join(" ")));
    if (notes.length) g.push(["Notes", notes.map((n) => ["note", n])]);
    const bills = allBills.filter((b) => m(b.title + " " + (b.card ? cardBank(b.card) : "")));
    if (bills.length) g.push(["Bills (Money)", bills.map((b) => ["billr", b])]);
    return g;
  }
  function resultPhoneRow([t, x]) {
    if (t === "cred") return rowLogin(x);
    if (t === "cc") return rowCard(x, "credit");
    if (t === "dc") return rowCard(x, "debit");
    if (t === "bank") return rowBank(x);
    if (t === "doc") return rowDoc(x);
    if (t === "note") {
      const bodyMatch = S.query && !x.title.toLowerCase().includes(S.query.toLowerCase());
      return `<li><div class="row">${glyph("note", "sticky-note")}<div class="t"><a href="#" class="main-link title" data-act="noop"><span class="nm">${esc(x.title)}</span></a><span class="sub">${bodyMatch && S.privacy === "on" ? "Matches note text" : ""}</span></div><div class="acts"></div></div></li>`;
    }
    if (t === "billr") return rowBill(x);
    return "";
  }
  function screenSearchPhone() {
    const isResults = S.screen === "results";
    const q = S.query;
    const input = `<div class="pfilter" role="search" style="padding-top:10px"><div class="input">${icon("search")}<input type="search" aria-label="Search everything" value="${esc(q)}" placeholder="Search everything" data-act="search-input" class="${isResults ? "" : "force-focus-input"}">${q ? `<button class="btn ghost icon" data-act="clear-search" aria-label="Clear search">${icon("x")}</button>` : ""}</div></div>`;
    let body = "";
    if (S.state === "loading") body = loadingBlock("Searching", 7);
    else if (!isResults && S.state === "empty") {
      body = `<div class="state-msg neutral"><div class="hd">${icon("vault")}Your vault is empty</div><p>Add something to search it here, or add sample data to explore.</p><div class="acts"><button class="btn primary" data-act="noop">${icon("plus")}Add a password</button><button class="btn" data-act="noop">Add sample data</button></div></div>`;
    } else if (!isResults) {
      body = `${sect("Go to", null)}<div style="display:flex;flex-wrap:wrap;gap:8px;padding:10px 16px 14px">${["Passwords", "Cards", "Documents", "Bank accounts", "Money", "Bills & dues"].map((l) => `<button class="btn sm" data-act="noop">${esc(l)}</button>`).join("")}<button class="btn sm" data-act="noop">More…</button></div>
        ${sect("Recently used", 5)}<ul class="rows">${RECENT_SEARCH.map(rowFromRef).join("")}</ul>
        ${sect("Commands", null)}<ul class="rows">${["Update balances|refresh-cw", "Add a password|plus", "Generate password|key-round"].map((s) => { const [l, i] = s.split("|"); return `<li><div class="row" style="grid-template-columns:32px 1fr">${glyph("note", i)}<div class="t"><a href="#" class="main-link title" data-act="noop">${l}</a></div></div></li>`; }).join("")}</ul>
        <p class="muted" style="font-size:12.5px;padding:12px 16px 20px">RomOS keeps no search history.</p>`;
    } else if (S.state === "error") {
      body = errorBlock("Search couldn't run", "The search index for this session couldn't be built. Your vault is unaffected.");
    } else {
      const groups = S.state === "empty" ? [] : searchAll(q);
      if (!groups.length) {
        const qq = S.state === "empty" ? "hdfx" : q;
        body = `<div class="state-msg neutral"><div class="hd">${icon("search")}Nothing matches “${esc(qq)}”</div><p>Check the spelling, or try a name, bank, tag, last 4 digits or a word from a note.</p><div class="acts"><button class="btn" data-act="noop">${icon("plus")}Add “${esc(qq)}” as a note</button><button class="btn ghost" data-act="clear-search">Clear search</button></div></div>`;
      } else {
        const total = groups.reduce((s, [, r]) => s + r.length, 0);
        const chips = `<div style="display:flex;gap:6px;overflow-x:auto;padding:8px 16px;border-bottom:1px solid var(--line);scrollbar-width:none" aria-label="Filter results by type"><div class="seg" style="flex-wrap:nowrap">${[["All", total], ...groups.map(([gname, r]) => [gname.replace(" (Money)", ""), r.length])].map(([l, n], i) => `<button aria-pressed="${i === 0}">${esc(l)}<span class="n">${n}</span></button>`).join("")}</div></div>`;
        body = `<span class="sr" role="status">${total} results</span>${chips}${groups.map(([gname, r]) => `${sect(gname, r.length)}<ul class="rows">${r.slice(0, 5).map(resultPhoneRow).join("")}</ul>`).join("")}
          ${sect("Commands", null)}<ul class="rows"><li><div class="row" style="grid-template-columns:32px 1fr">${glyph("note", "plus")}<div class="t"><a href="#" class="main-link title" data-act="noop">Add “${esc(q)}” as a note</a></div></div></li></ul><div style="height:12px"></div>`;
      }
    }
    return phoneShell({ top: "", chrome: input, tab: "search", body });
  }

  /* desktop palette */
  let paletteRows = [];
  function paletteOverlay() {
    const q = S.query;
    paletteRows = [];
    const rowsHtml = [];
    const cellBtn = (label, ico, act, extra = "") => ({ label, ico, act, extra });
    const pushRow = (item, cells) => { paletteRows.push({ item, cells }); return paletteRows.length - 1; };
    const renderRow = (i) => {
      const r = paletteRows[i];
      const active = S.activeRow === i;
      const cellsHtml = r.cells.map((c, j) => `${c.gap ? `<span class="gap" style="width:8px;height:18px;border-right:1px solid var(--line-strong);margin-right:4px"></span>` : ""}${c.html ? c.html(j + 1, active && S.activeCell === j + 1) : ""}`).join("");
      return `<div class="prow ${active ? "active" : ""}" role="row" id="pr-${i}"><div class="cell-item ${active && S.activeCell === 0 ? "cell-active" : ""}" role="gridcell" id="pc-${i}-0" data-act="open" data-screen="${r.item.screen || "home"}" ${r.item.v ? `data-v="${r.item.v}"` : ""}>${r.item.glyph}<div style="min-width:0"><div class="title">${esc(r.item.title)}</div><div class="sub">${r.item.sub || ""}</div></div></div><div class="cells">${cellsHtml}</div></div>`;
    };
    const cellCopy = (label, field, item, raw, ico = "copy") => ({ html: (j, act) => copyBtn(label, field, item, raw, ico, act ? "cell-active" : "").replace("<button", `<button role="gridcell" tabindex="-1"`) });
    const cellMissing = (label, reason) => ({ html: () => missingBtn(label, reason) });
    const grp = (title, n, more) => `<div class="grp" role="row"><span role="gridcell">${esc(title)}</span>${n != null ? `<span class="n">${n}</span>` : ""}<span class="sp"></span>${more ? `<a href="#" data-act="noop">${esc(more)}</a>` : ""}</div>`;

    const credItem = (c) => pushRow({ glyph: glyph("login", null, c.name[0]), title: c.name, sub: `<span>${esc(c.username)}</span><span>${esc(host(c.url))}</span>`, screen: "password" }, [cellCopy("Username", "username", c.name, c.username), cellCopy("Password", "password", c.name, c.password, "key-round"), { html: () => `<button class="act-btn" role="gridcell" tabindex="-1" data-act="open-site" aria-label="Open site for ${esc(c.name)}">${icon("external-link")}<span>Open site</span></button>` }]);
    const cardItem = (c, kind) => pushRow({ glyph: glyph("card", "credit-card"), title: c.nickname, sub: `<span>${esc(cardBank(c))}</span><span>${kind}</span>${sv("S2", `card-num:${c.id}`, c.number, "Card number")}`, screen: "bills", v: "card" }, [cellCopy("Number", "card number", c.nickname, digits(c.number)), cellCopy(`Expiry ${c.expiry}`, "expiry", c.nickname, c.expiry, "calendar"), { gap: true, ...(c.cvv ? cellCopy("CVV", "CVV", c.nickname, c.cvv, "lock") : cellMissing("No CVV", "No CVV saved")) }]);
    const bankItem = (b) => pushRow({ glyph: glyph("bank", "landmark"), title: b.bankName, sub: `<span>${esc(b.type)}</span>${sv("S2", `bank-acct:${b.id}`, b.accountNumber, "Account number")}`, screen: "privacy" }, [cellCopy("Account no.", "account number", b.bankName, b.accountNumber), cellCopy("IFSC", "IFSC", b.bankName, b.ifsc), cellCopy("All details", "all details", b.bankName, `${b.bankName} ${b.accountNumber} ${b.ifsc}`, "list-checks")]);
    const docItem = (d) => pushRow({ glyph: glyph("doc", "file-text"), title: d.title, sub: `<span>${esc(docTypeLabel(d))}</span>${sv("S2", `doc-num:${d.id}`, d.number, "Document number")}`, screen: "document" }, [cellCopy("Number", "number", d.title, d.number)]);
    const billItem = (b) => pushRow({ glyph: b.kind === "card" ? glyph("card", "credit-card") : glyph("bill", "receipt"), title: b.title, sub: billMeta(b), screen: "bills" }, [{ html: () => `<span style="margin-right:6px">${S.paid[b.key] ? `<span class="tag ok">Paid</span>` : billStatus(b)}</span><button class="act-btn strong" role="gridcell" tabindex="-1" data-act="markpaid" data-key="${b.key}">${icon("check")}<span>Mark paid</span></button>` }]);
    const cmdItem = (label, ico) => pushRow({ glyph: glyph("note", ico), title: label, sub: "", screen: label.startsWith("Update") ? "money" : "home", v: label.startsWith("Update") ? "update" : "" }, []);

    let content = "";
    if (S.state === "loading") content = loadingBlock("Searching", 6);
    else if (!q) {
      if (S.screen === "search" && S.state === "empty") {
        content = `<div class="state-msg neutral"><div class="hd">${icon("vault")}Your vault is empty</div><p>Add something to search it here.</p></div>`;
        const ci = cmdItem("Add a password", "plus"); content += grp("Commands") + renderRow(ci) + renderRow(cmdItem("Add sample data", "database"));
      } else {
        content += grp("Go to") + `<div style="display:flex;flex-wrap:wrap;gap:6px;padding:4px 16px 8px">${["Passwords", "Cards", "Documents", "Bank accounts", "Notes", "Money", "Bills & dues", "My details"].map((l) => `<button class="chip" data-act="noop">${esc(l)}</button>`).join("")}</div>`;
        const idx = [cardItem(ccBy("sample-cc-hdfc"), "Credit"), credItem(credBy("sbi")), docItem(docBy("sample-doc-pan")), bankItem(bankBy("sample-acc-hdfc")), credItem(credBy("gmail-personal"))];
        content += grp("Recently used", 5) + idx.map(renderRow).join("");
        content += grp("Commands") + [cmdItem("Update balances", "refresh-cw"), cmdItem("Add a password", "plus"), cmdItem("Generate password", "key-round")].map(renderRow).join("");
      }
    } else if (S.state === "error") {
      content = errorBlock("Search couldn't run", "The search index for this session couldn't be built. Your vault is unaffected.");
    } else {
      const groups = S.state === "empty" ? [] : searchAll(q);
      if (!groups.length) {
        const qq = S.state === "empty" ? "hdfx" : q;
        content = `<div class="state-msg neutral"><div class="hd">${icon("search")}Nothing matches “${esc(qq)}”</div><p>Check the spelling, or try a name, bank, tag, last 4 digits or a word from a note.</p></div>` + grp("Commands") + renderRow(cmdItem(`Add “${qq}” as a note`, "plus"));
      } else {
        for (const [gname, rows] of groups) {
          const ids = rows.slice(0, 5).map(([t, x]) => (t === "cred" ? credItem(x) : t === "cc" ? cardItem(x, "Credit") : t === "dc" ? cardItem(x, "Debit") : t === "bank" ? bankItem(x) : t === "doc" ? docItem(x) : t === "billr" ? billItem(x) : pushRow({ glyph: glyph("note", "sticky-note"), title: x.title, sub: S.privacy === "on" ? "Matches note text" : "" }, [])));
          content += grp(gname, rows.length, rows.length > 5 ? `Show all ${rows.length}` : "") + ids.map(renderRow).join("");
        }
        content += grp("Commands") + renderRow(cmdItem(`Add “${q}” as a note`, "plus"));
      }
    }
    const total = q ? searchAll(q).reduce((s, [, r]) => s + r.length, 0) : 0;
    const typeChips = q && total ? `<div class="ptypes"><div class="seg" aria-label="Filter results by type">${[["All", total], ...searchAll(q).map(([gname, r]) => [gname.replace(" (Money)", ""), r.length])].map(([l, n], i) => `<button aria-pressed="${i === 0}">${esc(l)}<span class="n">${n}</span></button>`).join("")}</div></div>` : "";
    void rowsHtml;
    return `<div class="scrim" data-act="close-palette"></div>
      <div class="palette" role="dialog" aria-modal="true" aria-label="Search RomOS">
        <div class="pin">${icon("search")}<input id="pal-input" role="combobox" aria-expanded="true" aria-controls="pal-grid" aria-activedescendant="${S.activeRow >= 0 ? `pc-${S.activeRow}-${S.activeCell}` : ""}" aria-label="Search RomOS" placeholder="Search passwords, cards, accounts, documents…" value="${esc(q)}" autocomplete="off" spellcheck="false"><span class="scope">Everything</span>${kbd("Esc")}</div>
        ${typeChips}
        <div class="pres" role="grid" id="pal-grid" aria-label="Results">${content}</div>
        <div class="sr" role="status" aria-live="polite">${q ? `${total} results` : ""}</div>
        <div class="pfoot"><span>${kbd("↓")}${kbd("↑")} results</span><span>${kbd("→")}${kbd("←")} actions</span><span>${kbd("↵")} open or run</span><span>${kbd("Ctrl ⇧ C")} copy number or username</span><span>${kbd("Ctrl ↵")} all results</span><span class="sp"></span><span>Ctrl K is RomOS's while it has focus</span></div>
      </div>`;
  }

  /* ================= Vault list (desktop) ================= */
  function vaultChips(active) {
    if (S.vp === "phone") {
      return `<div class="pchips"><span class="fixed"><button class="btn sm" data-act="noop">${icon("list-filter")}All types</button></span>
        <nav class="scroller" aria-label="Vault types">${VAULT_TYPES.filter(([, , n]) => n !== 0).slice(1).map(([k, l, n]) => `<a href="#" class="chip" ${k === active ? 'aria-current="page"' : ""}>${esc(l)}${n != null ? `<span class="n">${n}</span>` : ""}</a>`).join("")}</nav>
        <span class="fixed"><button class="btn sm" data-act="noop">${icon("sliders-horizontal")}Filters · 0</button></span></div>`;
    }
    return `<nav class="chips" aria-label="Vault types">${VAULT_TYPES.map(([k, l, n]) => `<a href="#" class="chip" ${k === active ? 'aria-current="page"' : ""}>${esc(l)}${n != null ? `<span class="n">${n}</span>` : ""}</a>`).join("")}<button class="chip filters" data-act="noop">${icon("sliders-horizontal", "sm")}Filters · 0</button></nav>`;
  }
  function vaultListPane(type, label, addLabel, bodyHtml, count) {
    return `<section class="panel pane-list" aria-label="${esc(label)} list">
      <div class="filterbar"><div class="input">${icon("list-filter")}<input aria-label="Filter ${esc(label.toLowerCase())}" placeholder="Filter ${esc(label.toLowerCase())}">${kbd("/")}</div><button class="btn primary" data-act="open" data-screen="form" aria-label="${esc(addLabel)}">${icon("plus")}Add</button></div>
      ${vaultChips(type)}
      <div class="pbody">${bodyHtml}</div>
    </section>`;
  }
  function passwordsList(selId) {
    const pinned = creds.filter((c) => c.favorite);
    const rest = creds.filter((c) => !c.favorite).sort((a, b) => a.name.localeCompare(b.name)).slice(0, 14);
    return `${sect("Pinned", pinned.length, `<span class="meta">${creds.length} saved · 0 weak · 0 reused</span>`)}<ul class="rows">${pinned.map((c) => rowLogin(c, { sel: c.id === selId })).join("")}</ul>
      ${sect("All passwords", creds.length - pinned.length, `<span class="meta">A–Z</span>`)}<ul class="rows">${rest.map((c) => rowLogin(c)).join("")}</ul>`;
  }

  /* ================= Password detail ================= */
  function strength(pw) {
    let s = 0; if (pw.length >= 12) s++; if (pw.length >= 16) s++; if (/[^A-Za-z0-9]/.test(pw)) s++; if (/\d/.test(pw) && /[A-Z]/.test(pw)) s++;
    return Math.max(1, s);
  }
  function detailHeader(o) {
    return `<div class="dhead">
      <div class="top">${o.back ? `<button class="btn ghost" data-act="noop">${icon("chevron-left")}Back to list</button>` : ""}<span class="ctx">${esc(o.ctx)}</span><span class="sp"></span>${o.actions || `<button class="btn" data-act="noop">${icon("pencil")}Edit</button><button class="btn icon" data-act="noop" aria-label="More actions for ${esc(o.title)}">${icon("ellipsis")}</button>`}</div>
      <div class="id">${o.glyph}<div style="min-width:0"><h2 class="title" tabindex="-1">${esc(o.title)}</h2><div class="subt">${o.sub || ""}</div></div></div>
    </div>`;
  }
  function frow(label, value, actions, cls = "") {
    return `<div class="frow ${cls}"><span class="fl">${label}</span><span class="fv">${value}</span><span class="fa">${actions || ""}</span></div>`;
  }
  function passwordDetailBody(c) {
    const st = strength(c.password);
    const key = `pw:${c.id}`;
    return `<div class="readout" role="group" aria-label="Login details">
        ${frow("Username", `<span style="font-weight:550">${esc(c.username)}</span>`, copyBtn("Copy", "username", c.name, c.username))}
        ${frow("Password", `${sv("S1", key, c.password, "Password")}${keepShown(key)}`, `${revealBtn(key, "password", c.name)}${copyBtn("Copy", "password", c.name, c.password)}`)}
        ${frow("Website", `<span class="sv shown" style="font-family:var(--font-ui)">${esc(host(c.url))}</span>`, `${copyBtn("Copy", "website", c.name, c.url)}<button class="act-btn" data-act="open-site" aria-label="Open site for ${esc(c.name)}">${icon("external-link")}<span>Open site</span></button>`)}
      </div>
      <div class="strength" aria-label="Password strength: ${st >= 3 ? "strong" : "fair"}">${[1, 2, 3, 4].map((i) => `<i class="${i <= st ? "on" : ""}"></i>`).join("")}<span>${st >= 3 ? "Strong" : "Fair"} · not reused · changed ${fmtShort(c.passwordChangedAt)}</span></div>
      <div class="collapse-list">
        ${[["Recovery contact", "Not set"], ["Custom fields", "None"], ["Notes", S.privacy === "on" ? "Hidden" : esc(c.notes)], ["Related items", "None"]].map(([t, s]) => `<button class="collapse-row" aria-expanded="false">${icon("chevron-right")}<b>${t}</b><span class="s">${s}</span><span class="sp"></span></button>`).join("")}
      </div>
      <div class="meta-line"><span>Category <b>${esc(c.category[0].toUpperCase() + c.category.slice(1))}</b></span><span>Added <span class="mono">${fmtDate(c.createdAt)}</span></span><span>Updated <span class="mono">${fmtDate(c.updatedAt)}</span></span><span>Last used —</span></div>`;
  }
  function screenPassword() {
    const c = credBy("gmail-personal");
    const head = (back) => detailHeader({ ctx: "Vault › Passwords", title: c.name, glyph: glyph("login", null, "G"), sub: `<span>${esc(host(c.url))}</span><span class="tag">Email</span><span class="tag accent">${icon("check", "sm")}Pinned</span>`, back });
    if (S.vp === "desktop") {
      const detail = S.state === "loading" ? loadingBlock("Loading Gmail (Personal)", 5) : `${head(true)}<div class="dbody">${passwordDetailBody(c)}</div>`;
      return desktopShell("vault", `${topline("Passwords", "Vault")}<div class="panes">${vaultListPane("passwords", "Passwords", "Add password", passwordsList(c.id))}<section class="panel pane-detail" aria-label="${esc(c.name)} details">${detail}</section></div>`);
    }
    const body = S.state === "loading" ? loadingBlock("Loading", 5) : `<div class="dhead" style="border:0;padding-bottom:4px"><span class="ctx">Vault › Passwords</span><div class="id">${glyph("login", null, "G")}<div><h2 class="title">${esc(c.name)}</h2><div class="subt"><span>${esc(host(c.url))}</span><span class="tag">Email</span></div></div></div></div><div class="dbody" style="overflow:visible">${passwordDetailBody(c)}</div>`;
    return phoneShell({ back: "Passwords", backNav: "vault", title: "", right: `<span style="flex:1"></span><button class="btn ghost sm" data-act="noop">Edit</button><button class="btn ghost icon" data-act="noop" aria-label="More actions">${icon("ellipsis")}</button>`, tab: "vault", body });
  }

  /* ================= Money ================= */
  function moneyHeadline() {
    const key = "amt:net";
    const shown = (k, v, f) => sv("S3", k, inr(v), f);
    return `<div class="headline">
      <div class="lbl">Net after card dues</div>
      <div class="big">${shown(key, net, "Net after card dues")}${showAmountBtn(key, "net after card dues")}${keepShown(key)}</div>
      <div class="breakdown"><span>In accounts, wallets and investments</span>${shown("amt:in", bankTotal + holdTotal, "In accounts")}<span>Owed on cards</span>${shown("amt:owed", owedTotal, "Owed on cards")}</div>
      <div class="acts"><button class="btn primary" data-act="open" data-screen="money" data-v="update">${icon("refresh-cw")}Update all</button><button class="btn" data-act="noop">Move money</button><button class="btn" data-act="noop">${icon("plus")}Add</button></div>
    </div>`;
  }
  function billsSection(o = {}) {
    const later = laterBills;
    return `${sect("Bills & dues", allBills.length, `<button class="act" data-act="noop">${icon("plus", "sm")}Add bill</button>`)}
      ${S.state === "empty" ? `<div class="state-msg neutral"><div class="hd">${icon("circle-check")}No bills due</div><p>Card bills appear here once a card has billing days. Add other bills to see them alongside.</p><div class="acts"><button class="btn" data-act="noop">${icon("plus")}Add bill</button></div></div>` : `
      <div class="subgroup"><span>Overdue</span><span class="n">${overdueBills.length}</span></div><ul class="rows">${overdueBills.map((b) => rowBill(b, { sel: o.sel === b.key })).join("")}</ul>
      <div class="subgroup"><span>Later</span><span class="n">${later.length}</span></div><ul class="rows">${later.map((b) => rowBill(b)).join("")}</ul>
      <button class="collapse-row" style="border-radius:0;border-width:0 0 1px;min-height:36px" aria-expanded="false">${icon("chevron-right")}<b>Completed</b><span class="s">${settledCards.length}</span></button>`}`;
  }
  function moneySections(o = {}) {
    if (S.state === "loading") return loadingBlock("Loading Money", 10);
    if (S.state === "empty" && S.screen === "money") return `<div class="state-msg neutral"><div class="hd">${icon("wallet")}No money items yet</div><p>Add a bank account or wallet to see your money in one place.</p><div class="acts"><button class="btn primary" data-act="noop">${icon("plus")}Add bank account</button><button class="btn" data-act="noop">Add wallet</button></div></div>`;
    const add = (l) => `<button class="act" data-act="noop" aria-label="Add ${l}">${icon("plus", "sm")}Add</button>`;
    return `${moneyHeadline()}
      ${billsSection(o)}
      ${sect("Bank accounts", D.bankAccounts.length, add("bank account"))}<ul class="rows">${D.bankAccounts.map((b) => moneyRow("acc", b, { sel: o.sel === b.id })).join("")}</ul>
      ${sect("Credit cards · owed", D.creditCards.length, add("credit card"))}<ul class="rows">${D.creditCards.map((c) => moneyRow("cc", c, { sel: o.sel === c.id })).join("")}</ul>
      ${sect("Wallets & cash", D.holdings.filter((h) => h.kind === "cash" || h.kind === "wallet").length, add("wallet"))}<ul class="rows">${D.holdings.filter((h) => h.kind === "cash" || h.kind === "wallet").map((h) => moneyRow("hold", h)).join("")}</ul>
      ${sect("Investments", D.holdings.filter((h) => h.kind === "mutual-fund" || h.kind === "stock").length, add("investment"))}<ul class="rows">${D.holdings.filter((h) => h.kind === "mutual-fund" || h.kind === "stock").map((h) => moneyRow("hold", h)).join("")}</ul>`;
  }
  function bankDetail(b, ctx) {
    const acctKey = `bank-acct:${b.id}`;
    const upiKey = `bank-upi:${b.id}`;
    const balKey = `amt:acc:${b.id}`;
    const linked = D.debitCards.filter((d) => d.accountId === b.id);
    return `${detailHeader({ ctx, title: b.bankName, glyph: glyph("bank", "landmark"), sub: `<span>${esc(b.type)} account</span>${b === primaryBank ? `<span class="tag accent">Primary</span>` : ""}`, back: true })}
      <div class="dbody">
        <div class="readout" role="group" aria-label="Account details">
          ${frow("Account number", `${sv("S2", acctKey, b.accountNumber, "Account number", { display: groupNum(b.accountNumber), spell: true })}${keepShown(acctKey)}`, `${revealBtn(acctKey, "account number", b.bankName)}${copyBtn("Copy", "account number", b.bankName, b.accountNumber)}`)}
          ${frow("IFSC", `<span class="sv shown">${esc(b.ifsc)}</span>`, copyBtn("Copy", "IFSC", b.bankName, b.ifsc))}
          ${frow("Holder", `<span style="font-weight:550">${esc(b.holder)}</span>`, copyBtn("Copy", "holder", b.bankName, b.holder))}
          ${frow("UPI ID", `${sv("S2", upiKey, b.upiId, "UPI ID")}${keepShown(upiKey)}`, `${S.privacy === "on" || S.revealed === upiKey ? revealBtn(upiKey, "UPI ID", b.bankName) : ""}${copyBtn("Copy", "UPI ID", b.bankName, b.upiId)}`)}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">${copyBtn("Copy all details", "all details", b.bankName, `${b.bankName}\n${b.holder}\nA/c ${b.accountNumber}\nIFSC ${b.ifsc}\n${b.branch}\nUPI ${b.upiId}`, "list-checks")}<button class="act-btn" data-act="noop">${icon("share-2")}<span>Share details</span></button></div>
        <div>
          <div class="block-title">Balance<span class="sp"></span><span class="muted" style="font-weight:500;font-stretch:100%">Changed today</span></div>
          <div class="readout">${frow("Balance", `${sv("S3", balKey, inr(b.balance), "Balance")}${keepShown(balKey)}`, `${showAmountBtn(balKey, b.bankName)}<button class="act-btn" data-act="noop">${icon("pencil")}<span>Update</span></button>`, "big")}</div>
        </div>
        <div class="collapse-list">
          <button class="collapse-row" aria-expanded="false">${icon("chevron-right")}<b>Linked cards</b><span class="s">${linked.map((d) => esc(d.nickname)).join(", ") || "None"}</span><span class="sp"></span></button>
          <button class="collapse-row" aria-expanded="false">${icon("chevron-right")}<b>Branch</b><span class="s">${esc(b.branch)}</span><span class="sp"></span></button>
          <button class="collapse-row" aria-expanded="false">${icon("chevron-right")}<b>Account info</b><span class="s">Customer ID, nominee, opened ${b.openedOn.slice(0, 4)}</span><span class="sp"></span></button>
          <button class="collapse-row" aria-expanded="false">${icon("chevron-right")}<b>Balance history</b><span class="s">1 entry</span><span class="sp"></span></button>
        </div>
      </div>`;
  }
  function updateAllBody() {
    const rows = [
      ...D.bankAccounts.map((b) => ["acc", b, b.bankName, b.balance, "New balance"]),
      ...D.creditCards.map((c) => ["cc", c, c.nickname, c.outstanding, "Amount owed"]),
      ...D.holdings.map((h) => ["hold", h, h.name, h.amount, h.kind === "mutual-fund" || h.kind === "stock" ? "Current value" : "New balance"]),
    ];
    const heads = { 0: "Bank accounts", [D.bankAccounts.length]: "Credit cards · amount owed", [D.bankAccounts.length + D.creditCards.length]: "Wallets, cash and investments" };
    return `<p class="muted" style="padding:12px 14px;font-size:13px;border-bottom:1px solid var(--line)">Type the latest amount, or choose No change. RomOS records when a balance changes, not when you check it. ${kbd("↵")} saves and moves on; ${kbd("↵")} on an empty field means no change.</p>
      ${rows.map(([kind, it, name, amt, lbl], i) => {
        const key = `${kind}:${it.id}`;
        const u = S.upd[key];
        const wasKey = `was:${key}`;
        const glyphH = kind === "acc" ? glyph("bank", "landmark") : kind === "cc" ? glyph("card", "credit-card") : glyph("money", "wallet");
        const state = u && u.state === "saved" ? `<span class="saved">${icon("check", "sm")} Saved ${S.privacy === "on" ? "" : `<span class="mono">₹${esc(u.value)}</span>`} <button data-act="upd-undo" data-key="${key}">Undo</button></span>`
          : u && u.state === "nochange" ? `<span class="muted" style="display:inline-flex;gap:6px;align-items:center">${icon("check", "sm")}Checked · no change</span>` : "";
        return `${heads[i] ? sect(heads[i], null) : ""}<div class="upd-row ${S.updActive === i ? "active" : ""}">
          ${glyphH}
          <div style="min-width:0"><div style="font-weight:600" class="ellip">${esc(name)}</div><div class="was">was ${sv("S3", wasKey, inr(amt), "Previous amount")}${showAmountBtn(wasKey, name)}<span>· changed today</span></div></div>
          ${state ? `<div class="state">${state}</div>` : `<div class="ctl"><div class="field"><label for="u-${i}">${lbl}</label><div class="input"><span class="mono muted">₹</span><input id="u-${i}" class="mono" inputmode="decimal" autocomplete="off" data-upd="${key}" data-idx="${i}"></div></div><button class="btn" data-act="upd-nochange" data-key="${key}" data-idx="${i}">No change</button></div>`}
        </div>`;
      }).join("")}`;
  }
  function screenMoney() {
    const b = bankBy("sample-acc-hdfc");
    if (S.v === "update") {
      const foot = `<div class="upd-foot"><span class="lbl">Net after card dues</span>${sv("S3", "amt:net", inr(net), "Net after card dues")}<span class="muted" style="font-size:12.5px">${Object.values(S.upd).filter((u) => u.state === "saved").length} changed · ${Object.values(S.upd).filter((u) => u.state === "nochange").length} checked</span><span class="sp"></span><button class="btn primary" data-act="upd-done">Done</button></div>`;
      if (S.vp === "desktop") {
        return desktopShell("money", `${topline("Update balances", "Money")}<div class="panes"><section class="panel pane-full" aria-label="Update balances"><div class="pbody">${updateAllBody()}</div>${foot}</section></div>`);
      }
      return phoneShell({ back: "Money", backNav: "money", title: "Update balances", right: `<button class="btn ghost sm" data-act="upd-done" style="margin-left:auto">Done</button>`, noTabs: true, body: updateAllBody(), foot });
    }
    if (S.vp === "desktop") {
      const detail = S.state === "loading" ? loadingBlock("Loading", 4) : S.state === "empty" ? `<div class="empty-pane"><h2>Money</h2><p class="muted">Balances, card dues and every bill in one place. Add an account to start.</p></div>` : bankDetail(b, "Money › Bank accounts");
      return desktopShell("money", `${topline("Money")}<div class="panes"><section class="panel pane-list" style="width:520px" aria-label="Money"><div class="pbody">${moneySections({ sel: b.id })}</div></section><section class="panel pane-detail" aria-label="${esc(b.bankName)} details">${detail}</section></div>`);
    }
    return phoneShell({ title: "Money", tab: "money", body: moneySections() });
  }

  /* ================= Bills / cards ================= */
  function cardDetail(c) {
    const numKey = `card-num:${c.id}`;
    const cvvKey = `cvv:${c.id}`;
    const owedKey = `amt:cc:${c.id}`;
    const bill = cardBills.find((x) => x.card === c);
    const paid = bill && S.paid[bill.key];
    return `${detailHeader({ ctx: "Money › Credit cards", title: c.nickname, glyph: glyph("card", "credit-card"), sub: `<span>${esc(c.bankName)}</span><span>${esc(c.network[0].toUpperCase() + c.network.slice(1))} ${esc(c.tier)}</span><span>Credit</span>`, back: true })}
      <div class="dbody">
        ${bill ? `<div class="alert ${paid ? "info" : "danger"}" role="group" aria-label="Bill">${icon(paid ? "circle-check" : "circle-alert")}<div><b>${paid ? "Bill marked paid" : `Bill overdue by ${plural(-bill.days, "day")}`}</b><div class="muted" style="font-size:12.5px">Due ${fmtDate(bill.due)} · No amount yet · bill expected ${fmtShort("2026-11-05")}</div></div><div style="display:flex;gap:6px">${paid ? `<button class="act-btn strong" data-act="undo-paid" data-key="${bill.key}">${icon("undo-2")}<span>Undo</span></button>` : `<button class="btn primary" data-act="markpaid" data-key="${bill.key}">${icon("check")}Mark paid</button>`}<button class="btn" data-act="noop">Add bill</button></div></div>` : ""}
        <div class="readout" role="group" aria-label="Card details">
          ${frow("Card number", `${sv("S2", numKey, c.number, "Card number", { display: groupNum(c.number), spell: true })}${keepShown(numKey)}`, `${revealBtn(numKey, "card number", c.nickname)}${copyBtn("Copy", "card number", c.nickname, digits(c.number))}`)}
          ${frow("Expiry", `<span class="sv shown">${esc(c.expiry)}</span>`, copyBtn("Copy", "expiry", c.nickname, c.expiry))}
          ${frow("Name on card", `<span style="font-weight:550">${esc(c.holder.toUpperCase())}</span>`, copyBtn("Copy", "name on card", c.nickname, c.holder))}
          ${frow("CVV", `${sv("S1", cvvKey, c.cvv, "CVV")}${keepShown(cvvKey)}`, `${revealBtn(cvvKey, "CVV", c.nickname)}${copyBtn("Copy", "CVV", c.nickname, c.cvv)}`)}
        </div>
        <div>${copyBtn("Copy summary", "card summary", c.nickname, `${c.bankName} •••• ${last4(c.number)} exp ${c.expiry} ${c.holder}`, "list-checks")}</div>
        <div><div class="block-title">Owed and limit<span class="sp"></span><span class="muted" style="font-weight:500;font-stretch:100%">Changed today</span></div>
        <div class="readout">${frow("Owed", `${sv("S3", owedKey, inr(c.outstanding), "Amount owed")} <span class="note">of ${S.privacy === "on" && S.revealed !== owedKey ? "₹ ••••" : inr(c.creditLimit)} limit · ${S.privacy === "on" && S.revealed !== owedKey ? "•• %" : Math.round((c.outstanding / c.creditLimit) * 100) + " %"} used</span>${keepShown(owedKey)}`, `${showAmountBtn(owedKey, c.nickname)}<button class="act-btn" data-act="noop">${icon("pencil")}<span>Update</span></button>`)}</div></div>
        <div class="collapse-list">
          <button class="collapse-row" aria-expanded="false">${icon("chevron-right")}<b>Billing</b><span class="s">Statement on the ${c.statementDay}th, due on the ${c.dueDay}th · no autopay</span><span class="sp"></span></button>
          <button class="collapse-row" aria-expanded="false">${icon("chevron-right")}<b>Bill history</b><span class="s">None recorded</span><span class="sp"></span></button>
          <button class="collapse-row" aria-expanded="false">${icon("chevron-right")}<b>Notes</b><span class="s">${S.privacy === "on" ? "Hidden" : esc(c.notes)}</span><span class="sp"></span></button>
        </div>
      </div>`;
  }
  function markPaidSheet() {
    if (!S.sheet) return "";
    const bill = allBills.find((b) => b.key === S.sheet.key);
    const c = bill.card;
    const amtKey = "sheet-amt";
    const masked = S.privacy === "on" && !S.sheetAmountShown;
    const body = `<div class="sbody">
        <p class="muted" style="font-size:13px">No statement is recorded for this cycle, so RomOS records the payment as a paid bill.</p>
        <div class="field"><label for="mp-amt">Amount paid</label><div class="input"><span class="mono muted">₹</span><input id="mp-amt" class="mono" inputmode="decimal" autocomplete="off" value="${masked ? "" : Number(c.outstanding).toLocaleString("en-IN")}" placeholder="${masked ? "••••" : ""}" aria-describedby="mp-amt-h"><button class="act-btn" data-act="sheet-show" aria-pressed="${!masked}" aria-label="Show amount paid">${icon(masked ? "eye" : "eye-off")}<span>${masked ? "Show" : "Hide"}</span></button></div><span class="hint" id="mp-amt-h">${masked ? "Filled in from the amount owed. Hidden while privacy is on." : "Filled in from the amount owed."}</span></div>
        <div class="field"><label for="mp-date">Paid on</label><div class="input"><input id="mp-date" class="mono" value="04/12/2026">${icon("calendar")}</div></div>
        <button class="check" data-act="toggle-zero" role="checkbox" aria-checked="${S.setZero}"><span class="box ${S.setZero ? "on" : ""}">${S.setZero ? icon("check") : ""}</span>Also set amount owed to ₹0</button>
      </div>`;
    void amtKey;
    const foot = `<div class="sfoot"><button class="btn" data-act="close-sheet">Cancel</button><button class="btn primary" data-act="sheet-save">${icon("check")}Save payment</button></div>`;
    if (S.vp === "phone") {
      return `<div class="scrim" data-act="close-sheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="mp-h"><div class="grab" aria-hidden="true"></div><div class="shead"><h2 id="mp-h">Record payment · ${esc(c.nickname)}</h2><button class="btn ghost icon" data-act="close-sheet" aria-label="Close">${icon("x")}</button></div>${body}${foot}</div>`;
    }
    return `<div class="scrim" data-act="close-sheet"></div><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="mp-h"><div class="shead"><h2 id="mp-h">Record payment · ${esc(c.nickname)}</h2><button class="btn ghost icon" data-act="close-sheet" aria-label="Close">${icon("x")}</button></div>${body}${foot}</div>`;
  }
  function screenBills() {
    const c = ccBy("sample-cc-hdfc");
    if (S.vp === "desktop") {
      const list = S.state === "empty" ? billsSection() : `${billsSection({ sel: "card:sample-cc-hdfc" })}${sect("Credit cards · owed", D.creditCards.length, `<button class="act" data-act="noop">${icon("plus", "sm")}Add</button>`)}<ul class="rows">${D.creditCards.map((x) => moneyRow("cc", x, { sel: false })).join("")}</ul>`;
      return desktopShell("money", `${topline("Bills & dues", "Money")}<div class="panes"><section class="panel pane-list" style="width:500px" aria-label="Bills and dues"><div class="phead"><div class="seg" role="radiogroup" aria-label="Show bills">${[["All", allBills.length], ["Overdue", overdueBills.length], ["Due soon", soonBills.length], ["Card bills", cardBills.length], ["Completed", settledCards.length]].map(([l, n], i) => `<button role="radio" aria-checked="${i === 0}">${l}<span class="n">${n}</span></button>`).join("")}</div></div><div class="pbody">${list}</div></section><section class="panel pane-detail" aria-label="${esc(c.nickname)} details">${cardDetail(c)}</section></div>`, { overlay: markPaidSheet() });
    }
    if (S.v === "card") {
      return phoneShell({ back: "Money", backNav: "money", title: "", right: `<span style="flex:1"></span><button class="btn ghost sm" data-act="noop">Edit</button><button class="btn ghost icon" data-act="noop" aria-label="More actions">${icon("ellipsis")}</button>`, tab: "money", body: cardDetail(c).replace('class="dhead"', 'class="dhead" style="border:0"') });
    }
    const list = `${billsSection()}${S.state === "empty" ? "" : `${sect("Credit cards · owed", D.creditCards.length, `<button class="act" data-act="noop">${icon("plus", "sm")}Add</button>`)}<ul class="rows">${D.creditCards.map((x) => moneyRow("cc", x)).join("")}</ul>`}`;
    return phoneShell({ back: "Money", backNav: "money", title: "Bills & dues", tab: "money", body: list, overlay: markPaidSheet() });
  }

  /* ================= Documents ================= */
  function documentsList(selId) {
    if (S.state === "loading") return loadingBlock("Loading documents", 9);
    if (S.state === "error") return errorBlock("Couldn't load documents", "The document list didn't load. Your files and numbers are unaffected.");
    if (S.state === "empty") return `<div class="state-msg neutral"><div class="hd">${icon("file-text")}No documents yet</div><p>Photograph an ID, policy or certificate to keep it with its number.</p><div class="acts"><button class="btn primary" data-act="noop">${icon("plus")}Add document</button></div></div>`;
    const exp = D.documents.filter((d) => d.expiresOn && daysUntil(d.expiresOn) <= 60);
    const used = new Set(DOC_SECTIONS.flatMap(([, ids]) => ids));
    const other = D.documents.filter((d) => !used.has(d.id));
    return `${sect("Expiring or missing info", exp.length, `<button class="act" data-act="noop">${icon("list-checks", "sm")}Select</button>`)}<ul class="rows">${exp.map((d) => rowDoc(d, { sel: d.id === selId })).join("")}</ul>
      ${DOC_SECTIONS.map(([t, ids]) => `${sect(t, ids.length)}<ul class="rows">${ids.map((id) => rowDoc(docBy(id), { sel: id === selId })).join("")}</ul>`).join("")}
      ${sect("Other", other.length)}<ul class="rows">${other.map((d) => rowDoc(d)).join("")}</ul>`;
  }
  function screenDocuments() {
    if (S.vp === "desktop") {
      const pane = `<div class="empty-pane"><h2>Documents</h2><div class="stat-line"><div class="s"><b>${D.documents.length}</b><span>documents</span></div><div class="s"><b>2</b><span>expiring in 60 days</span></div><div class="s"><b>0</b><span>missing info</span></div><div class="s"><b>0</b><span>vehicle papers</span></div></div>
        <p class="muted">Select a document to see its number, files and sharing. ${kbd("↵")} on a row opens it here; ${kbd("Esc")} returns to the list.</p>
        <div style="display:flex;gap:8px"><button class="btn primary" data-act="noop">${icon("plus")}Add document</button><button class="btn" data-act="noop">${icon("list-checks")}Select documents</button><button class="btn" data-act="noop">${icon("share-2")}Share documents</button></div></div>`;
      return desktopShell("vault", `${topline("Documents", "Vault")}<div class="panes">${vaultListPane("documents", "Documents", "Add document", documentsList())}<section class="panel pane-detail" aria-label="Document details">${S.state === "default" ? pane : ""}</section></div>`);
    }
    return phoneShell({ title: "Documents", add: "Add document", tab: "vault", chrome: `<div class="pfilter"><div class="input">${icon("list-filter")}<input aria-label="Filter documents" placeholder="Filter documents (#tag)"></div></div>${vaultChips("documents")}`, body: documentsList() });
  }
  function docDetail(d, phone) {
    const key = `doc-num:${d.id}`;
    const masked = isMasked("S2", key);
    const v = d.values || {};
    const s4 = (k, val, f) => sv("S4", `doc-s4:${k}`, val, f);
    const body = `
      <div class="readout" role="group" aria-label="Document number">${frow("Number", `${sv("S2", key, d.number, "Passport number", { spell: true })}${keepShown(key)}`, `${revealBtn(key, "number", d.title)}${copyBtn("Copy", "number", d.title, d.number)}`)}${frow("Valid till", `<span class="sv shown">${fmtDate(d.expiresOn)}</span><span class="note">in ${Math.floor(daysUntil(d.expiresOn) / 365)} years</span>`, "")}</div>
      <div class="face" aria-label="Document face, generated from saved details">
        <div class="fh"><div><div class="iss">Republic of India · ${esc(d.issuer)}</div><div class="ty">Passport</div></div>${glyph("doc", "file-text")}</div>
        <div class="fnum">${sv("S2", key, d.number, "Passport number")}</div>
        <div class="fgrid"><div><div class="k">Holder</div><div class="v">${esc(d.holder)}</div></div><div><div class="k">Date of birth</div><div class="v">${s4("dob", fmtDate(v.dob), "Date of birth")}</div></div><div><div class="k">Nationality</div><div class="v">${esc(v.nationality)}</div></div>
          <div><div class="k">Issued</div><div class="v mono">${fmtDate(d.issuedOn)}</div></div><div><div class="k">Expires</div><div class="v mono">${fmtDate(d.expiresOn)}</div></div><div><div class="k">Place of birth</div><div class="v">${s4("pob", v.placeOfBirth, "Place of birth")}</div></div></div>
        <span class="note">${masked ? "One Show covers the face and the field" : "Shown"}</span>
      </div>
      <div><div class="block-title">Files<span class="n">0</span></div>
        <div class="readout" style="padding:10px 12px;display:flex;gap:12px;align-items:center"><span class="fileslot">${icon("file-image")}</span><div style="flex:1"><div style="font-weight:600">No files yet</div><div class="muted" style="font-size:12.5px">Add a photo or PDF of the front and back. The preview and full-screen view appear here.</div></div><button class="btn" data-act="noop">${icon("plus")}Add file</button></div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" data-act="noop">${icon("share-2")}Share…</button><button class="btn" aria-disabled="true" title="Add a file first">${icon("maximize-2")}Open full screen</button><button class="btn" aria-disabled="true">${icon("download")}Download</button></div>
      <div class="collapse-list">
        <button class="collapse-row" aria-expanded="false">${icon("chevron-right")}<b>Details</b><span class="s">Holder, date of birth, place of birth, file number</span><span class="sp"></span></button>
        <button class="collapse-row" aria-expanded="false">${icon("chevron-right")}<b>Dates & issuer</b><span class="s">${esc(d.issuer)}, issued ${fmtShort(d.issuedOn)} ${d.issuedOn.slice(0, 4)}</span><span class="sp"></span></button>
        <button class="collapse-row" aria-expanded="false">${icon("chevron-right")}<b>Sharing</b><span class="s">No active links</span><span class="sp"></span></button>
        <button class="collapse-row" aria-expanded="false">${icon("chevron-right")}<b>Related items</b><span class="s">None</span><span class="sp"></span></button>
      </div>`;
    const head = detailHeader({ ctx: "Vault › Documents", title: d.title, glyph: glyph("doc", "file-text"), sub: `<span>${esc(d.holder)}</span><span class="tag ok">Valid till ${fmtShort(d.expiresOn)} ${d.expiresOn.slice(0, 4)}</span>`, back: !phone });
    return { head, body };
  }
  function screenDocument() {
    const d = docBy("sample-doc-passport");
    const st = S.state;
    if (S.vp === "desktop") {
      let pane;
      if (st === "loading") pane = loadingBlock("Loading Passport", 6);
      else { const { head, body } = docDetail(d); pane = `${head}<div class="dbody">${st === "error" ? `<div class="alert danger" role="alert">${icon("circle-alert")}<div><b>The preview couldn't load</b><div style="font-size:12.5px">The details below are fine. Check your connection, then try again.</div></div><button class="btn" data-act="retry">Try again</button></div>` : ""}${body}</div>`; }
      return desktopShell("vault", `${topline("Documents", "Vault")}<div class="panes">${vaultListPane("documents", "Documents", "Add document", documentsList(d.id))}<section class="panel pane-detail" aria-label="Passport details">${pane}</section></div>`);
    }
    let body;
    if (st === "loading") body = loadingBlock("Loading", 6);
    else { const { head, body: b } = docDetail(d, true); body = head.replace('class="dhead"', 'class="dhead" style="border:0;padding-bottom:4px"').replace(/<div class="top">[\s\S]*?<\/div>\s*<div class="id">/, '<span class="ctx">Vault › Documents</span><div class="id">') + `<div class="dbody" style="overflow:visible">${st === "error" ? `<div class="alert danger" role="alert">${icon("circle-alert")}<div><b>The preview couldn't load</b></div><button class="btn sm" data-act="retry">Try again</button></div>` : ""}${b}</div>`; }
    return phoneShell({ back: "Documents", backNav: "vault", title: "", right: `<span style="flex:1"></span><button class="btn ghost sm" data-act="noop">Edit</button><button class="btn ghost icon" data-act="noop" aria-label="More actions">${icon("ellipsis")}</button>`, tab: "vault", body });
  }

  /* ================= Form ================= */
  function formBody() {
    const err = S.state === "error";
    const pwTools = `<button class="act-btn" data-act="noop">Paste</button><button class="act-btn" data-act="noop">${icon("refresh-cw")}<span>Generate</span></button>`;
    return `<div class="form">
      ${err ? `<div class="errsum" role="alert" tabindex="-1"><b>${icon("circle-alert")}2 things to fix before saving</b><a href="#f-site">Enter a website or a name</a><a href="#f-pw">Enter a password</a></div>` : ""}
      <p class="muted" style="font-size:12.5px">Enter a website or a name. Everything else is optional.</p>
      <div class="field"><label for="f-site">Website or app</label><div class="input ${err ? "err" : ""}">${icon("external-link")}<input id="f-site" value="${err ? "" : "netflix.com"}" placeholder="example.com" aria-describedby="f-site-h" ${err ? 'aria-invalid="true"' : ""}></div>${err ? `<span class="error" id="f-site-h">${icon("circle-alert", "sm")}Enter a website or a name</span>` : `<span class="hint" id="f-site-h">Saved as Netflix · category Entertainment, both editable below</span>`}</div>
      <div class="field"><label for="f-pw">Password <span class="req">Required</span></label><div class="input ${err ? "err" : ""}"><input id="f-pw" type="password" class="mono" value="${err ? "" : "sample-placeholder-1"}" autocomplete="new-password" ${err ? 'aria-invalid="true"' : ""}><button class="act-btn" aria-pressed="false" aria-label="Show password">${icon("eye")}<span>Show</span></button>${S.vp === "desktop" ? pwTools : ""}</div>${S.vp === "phone" ? `<div class="chiprow">${pwTools}</div>` : ""}${err ? `<span class="error">${icon("circle-alert", "sm")}Enter a password</span>` : `<div class="strength">${[1, 2, 3, 4].map((i) => `<i class="${i <= 3 ? "on" : ""}"></i>`).join("")}<span>Strong · not used by another login</span></div>`}</div>
      <div class="field"><label for="f-user">Username</label><div class="input"><input id="f-user" value="${err ? "" : "sample.personal@example.com"}" autocomplete="off"><button class="act-btn" data-act="noop" aria-label="Choose from saved emails and phones">${icon("mail")}<span>Saved</span></button></div><div class="chiprow"><button class="chip" data-act="noop">sample.personal@example.com · Personal</button><button class="chip" data-act="noop">+91 90000 00001</button></div></div>
      <div class="two"><div class="field"><label for="f-name">Name</label><div class="input"><input id="f-name" value="${err ? "" : "Netflix"}"></div></div><div class="field"><span class="flabel">Category</span><div class="seg" role="radiogroup" aria-label="Category" style="flex-wrap:wrap">${["Email", "Social", "Banking", "Work", "Other"].map((l) => `<button role="radio" aria-checked="${l === "Other"}">${l}</button>`).join("")}</div></div></div>
      <button class="check" role="checkbox" aria-checked="false" data-act="noop"><span class="box"></span>Pin to Home</button>
      <button class="collapse-row" aria-expanded="false">${icon("chevron-right")}<b>More details</b><span class="s">Recovery contact, notes, custom fields</span><span class="sp"></span></button>
    </div>`;
  }
  function screenForm() {
    const foot = `<div class="form-foot"><button class="btn" data-act="noop">Cancel</button><button class="btn primary" data-act="form-save">${icon("check")}Save login</button></div>`;
    if (S.vp === "desktop") {
      return desktopShell("vault", `${topline("Passwords", "Vault")}<div class="panes">${vaultListPane("passwords", "Passwords", "Add password", passwordsList(null))}<section class="panel pane-detail" aria-label="New login">${detailHeader({ ctx: "Vault › Passwords", title: "New login", glyph: glyph("login", "key-round"), sub: "<span>Saved to this vault only</span>", actions: `<button class="btn ghost" data-act="noop">${icon("x")}Cancel</button>` })}<div class="dbody">${formBody()}</div>${foot}</section></div>`);
    }
    return phoneShell({ top: `<div class="ptop detail"><button class="back" data-act="nav" data-nav="vault">${icon("x")}Cancel</button><h1 tabindex="-1">New login</h1><span style="width:64px"></span></div>`, noTabs: true, body: `<div style="padding:14px 16px 20px">${formBody()}</div>`, foot });
  }

  /* ================= Privacy (bank detail) ================= */
  function screenPrivacy() {
    const b = bankBy("sample-acc-hdfc");
    if (S.vp === "desktop") {
      const list = `${sect("Accounts", D.bankAccounts.length, `<span class="meta">No balances here · see Money</span>`)}<ul class="rows">${D.bankAccounts.map((x) => rowBank(x, { sel: x === b })).join("")}</ul>`;
      return desktopShell("vault", `${topline("Bank accounts", "Vault")}<div class="panes">${vaultListPane("bank", "Bank accounts", "Add bank account", list)}<section class="panel pane-detail" aria-label="${esc(b.bankName)} details">${bankDetail(b, "Vault › Bank accounts")}</section></div>`);
    }
    const d = bankDetail(b, "Vault › Bank accounts").replace('class="dhead"', 'class="dhead" style="border:0;padding-bottom:4px"').replace(/<div class="top">[\s\S]*?<\/div>\s*<div class="id">/, '<span class="ctx">Vault › Bank accounts</span><div class="id">');
    const banner = S.revealed ? `<div style="display:flex;gap:8px;align-items:center;padding:8px 16px;background:var(--accent-soft);color:var(--accent-text);font-size:13px;font-weight:600;border-bottom:1px solid var(--line)">${icon("eye")}1 value shown · hides in <span class="mono cd">${secsLeft()}</span><span style="flex:1"></span><button class="act-btn" data-act="hide-all" style="height:36px">Hide now</button></div>` : "";
    return phoneShell({ top: `<div class="ptop detail"><button class="back" data-act="nav" data-nav="vault">${icon("chevron-left")}Bank accounts</button><span style="flex:1"></span>${privacySwitch()}<button class="btn ghost icon" aria-label="More actions">${icon("ellipsis")}</button></div>`, chrome: banner, tab: "vault", body: d.replace('<div class="dbody">', '<div class="dbody" style="overflow:visible">') });
  }

  /* ================= Settings ================= */
  function settingsIndex(cur) {
    const items = [["shield-check", "Security", "Recovery key set"], ["lock-keyhole", "Privacy", S.privacy === "on" ? "On, this device" : "Off, this device"], ["bell", "Notifications", "Card reminders off"], ["palette", "Appearance", S.theme === "dark" ? "Dark" : "Light"], ["database", "Data & backup", "Export, restore, danger zone"], ["hard-drive-download", "Offline", "Ready"], ["info", "About", "Version and updates"]];
    return `<div class="acct"><span class="avatar" aria-hidden="true">AR</span><div><div style="font-weight:650">Asha Rao</div><div class="meta"><span>sample.personal@example.com</span><span>Vault ID <span class="mono">••••</span></span></div></div></div>
      <nav class="set-index" aria-label="Settings sections"><a href="#" data-act="noop">${glyph("contact", "user")}<span style="font-weight:600">My details</span><span class="s">Name, IDs, address</span>${icon("chevron-right", "chev")}</a>
      ${items.map(([i, l, s]) => `<a href="#" data-act="${l === "Data & backup" ? "set-data" : "noop"}" ${cur === l ? 'aria-current="page"' : ""}>${glyph("note", i)}<span style="font-weight:600">${l}</span><span class="s">${s}</span>${icon("chevron-right", "chev")}</a>`).join("")}</nav>`;
  }
  function dataSection() {
    return `<div class="dbody" style="gap:18px">
      <div><div class="block-title">Storage</div><div class="readout">${`<div class="set-line"><div><div style="font-weight:600">Vault on this device</div><div class="d">Encrypted · ${D.documents.length + creds.length + D.notes.length + 30} items · 0 files</div></div><span class="mono muted">1.2 MB</span></div>`}</div></div>
      <div><div class="block-title">Backup</div><div class="readout">
        <div class="set-line"><div><div style="font-weight:600">Export backup</div><div class="d">An encrypted file you can restore on any device.</div></div><button class="btn" data-act="noop">${icon("download")}Export backup</button></div>
        <div class="set-line"><div><div style="font-weight:600">Restore backup</div><div class="d">Merge or replace items from a backup file.</div></div><button class="btn" data-act="noop">Restore…</button></div>
        <div class="set-line"><div><div style="font-weight:600">Sample data</div><div class="d">Fictional items for trying RomOS out.</div></div><button class="btn" data-act="noop">Add sample data</button></div>
      </div></div>
      <div class="danger-zone" role="group" aria-labelledby="dz-h"><div class="dz-h" id="dz-h">${icon("triangle-alert")}Danger zone</div>
        <div class="set-line"><div><div style="font-weight:600">Erase vault data</div><div class="d">Removes every item and file on all devices. Keeps your profile, emails & phones and preferences.</div></div><button class="btn" data-act="open" data-screen="settings" data-v="erase" style="color:var(--danger)">Erase vault…</button></div>
        <div class="set-line"><div><div style="font-weight:600">Delete account</div><div class="d">Deletes your account and everything in it. You'll be signed out on every device.</div></div><button class="btn" data-act="noop" style="color:var(--danger)">Delete account…</button></div>
      </div>
    </div>`;
  }
  function erasePage() {
    const counts = [["Passwords", creds.length], ["Cards", D.creditCards.length + D.debitCards.length], ["Bank accounts", D.bankAccounts.length], ["Documents", D.documents.length], ["Notes", D.notes.length], ["Bills and dates", D.reminders.length], ["Vehicles", D.vehicles.length], ["Wallets & investments", D.holdings.length], ["Files (documents, vehicle papers, attachments)", 0], ["Share links that stop working", 0]];
    const items = counts.slice(0, 8).reduce((s, [, n]) => s + n, 0);
    return `<div class="dbody"><div class="erase">
      <p class="lede">This permanently erases your vault on every device. It can't be undone.</p>
      <div class="step"><span class="num">1</span><div><h3>What will be erased</h3><div class="counts">${counts.map(([l, n]) => `<div>${l}</div><div class="c">${n}</div>`).join("")}</div><p class="kept">Kept: your profile, your emails & phones (${D.contacts.length}) and your preferences.</p></div></div>
      <div class="step"><span class="num">2</span><div><h3>Back it up first</h3><button class="btn" data-act="noop">${icon("download")}Export backup</button><p class="kept">Opens the export here and brings you back to this page.</p></div></div>
      <div class="step"><span class="num">3</span><div><h3>Master password</h3><div class="field"><label for="er-pw" class="sr">Master password</label><div class="input"><input id="er-pw" type="password" autocomplete="current-password"><button class="act-btn" aria-pressed="false" aria-label="Show master password">${icon("eye")}<span>Show</span></button></div></div></div></div>
      <div class="step"><span class="num">4</span><div><h3><label for="er-phrase">Type ERASE to confirm</label></h3><div class="field"><div class="input"><input id="er-phrase" class="mono" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></div><span class="hint">Not case-sensitive.</span></div></div></div>
      <div class="erase-foot"><button class="btn danger" data-act="erase-press" style="height:${S.vp === "phone" ? 48 : 36}px;padding:0 16px">${icon("trash-2")}Erase ${items} items and 0 files</button></div>
    </div></div>`;
  }
  function screenSettings() {
    if (S.vp === "desktop") {
      const pane = S.v === "erase"
        ? `${detailHeader({ ctx: "Settings › Data & backup", title: "Erase vault data", glyph: `<span class="glyph bill">${icon("triangle-alert")}</span>`, sub: "<span>Danger zone</span>", actions: `<button class="btn" data-act="open" data-screen="settings" data-v="data">Cancel</button>` })}${erasePage()}`
        : `${detailHeader({ ctx: "Settings", title: "Data & backup", glyph: glyph("note", "database"), actions: " " })}${dataSection()}`;
      return desktopShell("settings", `${topline("Settings")}<div class="panes"><section class="panel pane-list" style="width:360px" aria-label="Settings sections"><div class="pbody">${settingsIndex("Data & backup")}</div></section><section class="panel pane-detail" aria-label="Data & backup">${pane}</section></div>`);
    }
    if (S.v === "erase") return phoneShell({ top: `<div class="ptop detail"><button class="back" data-act="open" data-screen="settings" data-v="data">${icon("chevron-left")}Cancel</button><h1 tabindex="-1">Erase vault data</h1><span style="width:70px"></span></div>`, noTabs: true, body: erasePage() });
    if (S.v === "data") return phoneShell({ back: "Settings", backNav: "settings", title: "Data & backup", right: `<span style="width:80px"></span>`, tab: "home", body: dataSection() });
    return phoneShell({ back: "Home", backNav: "home", title: "Settings", right: `<span style="width:64px"></span>`, tab: "home", body: settingsIndex(null) });
  }

  /* ================= Unlock ================= */
  function screenUnlock() {
    const err = S.state === "error";
    return `${S.vp === "phone" ? `<div class="osbar" aria-hidden="true" style="position:absolute;top:0;left:0;right:0"><span>9:41</span><span class="r"><span class="bat"></span></span></div>` : ""}<div class="unlock"><div class="unlock-card">
      <div class="lockmark"><span class="mark">${icon("lock-keyhole")}</span><div><h1 tabindex="-1">RomOS is locked</h1><div class="meta">Asha Rao · locked after 5 minutes idle</div></div></div>
      <div class="field"><label for="ul-pw">Master password</label><div class="input ${err ? "err" : ""}"><input id="ul-pw" type="password" autocomplete="current-password" ${err ? 'aria-invalid="true" aria-describedby="ul-e"' : ""} ${S.vp === "desktop" || true ? "autofocus" : ""}><button class="act-btn" aria-pressed="false" aria-label="Show master password">${icon("eye")}<span>Show</span></button></div>
      ${err ? `<span class="error" id="ul-e">${icon("circle-alert", "sm")}That password didn't unlock RomOS. Too many attempts: try again in <span class="mono">24 s</span>.</span>` : `<span class="hint">Values you revealed are hidden again after unlock.</span>`}</div>
      <button class="btn primary" style="height:${S.vp === "phone" ? 48 : 36}px" data-act="nav" data-nav="home" ${err ? 'aria-disabled="true"' : ""}>${icon("lock-keyhole")}Unlock${S.vp === "desktop" ? `<span class="kbd" style="margin-left:6px;background:transparent;color:inherit;border-color:currentColor;opacity:.7">↵</span>` : ""}</button>
      <div class="foot"><a href="#">Forgot master password?</a><a href="#" style="color:var(--muted);font-weight:500">Finished here? Sign out</a></div>
    </div></div>`;
  }

  /* ================= render ================= */
  const frame = () => document.getElementById("frame");
  function render() {
    for (const k in copyMap) delete copyMap[k];
    const f = frame();
    f.className = `frame vp-${S.vp}`;
    f.dataset.theme = S.theme;
    const map = { unlock: screenUnlock, home: screenHome, search: S.vp === "phone" ? screenSearchPhone : screenHome, results: S.vp === "phone" ? screenSearchPhone : screenHome, password: screenPassword, money: screenMoney, bills: screenBills, documents: screenDocuments, document: screenDocument, form: screenForm, privacy: screenPrivacy, settings: screenSettings };
    f.innerHTML = map[S.screen]() + `<div class="toast-wrap" id="toasts"></div><div class="sr" aria-live="polite" id="live"></div><div class="sr" aria-live="assertive" id="live-a"></div>`;
    renderToasts();
    if (S.screen === "privacy" && S.v === "revealed" && !S.toasts.length && !S._demoToastShown) {
      S._demoToastShown = true;
      toast({ msg: `Copied <b>IFSC</b> for HDFC Bank`, l2: "Clear your clipboard when you're done", ico: "check" });
    }
    if (S.screen === "bills" && S.v === "paid" && !S.toasts.length && !S._demoPaid) {
      S._demoPaid = true;
      toast({ msg: "<b>Electricity bill</b> marked paid", ico: "circle-check", undo: () => { delete S.paid["bill:sample-rem-electricity"]; render(); } });
    }
    if (S.screen === "bills" && S.vp === "phone" && S.v !== "card") { /* nothing */ }
    const pal = document.getElementById("pal-input");
    if (pal) { pal.focus(); pal.setSelectionRange(pal.value.length, pal.value.length); }
    const ps = document.getElementById("pscroll");
    if (ps && S.vp === "phone" && S._scroll) ps.scrollTop = S._scroll;
    syncViewer();
  }
  function renderToasts() {
    const w = document.getElementById("toasts");
    if (!w) return;
    w.innerHTML = S.toasts.map((t, i) => `<div class="toast" role="status"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${I[t.ico || "check"]}</svg><div class="m">${t.msg}${t.l2 ? `<div class="l2">${t.l2}</div>` : ""}</div><div class="ta">${t.undo ? `<button class="u" data-act="toast-undo" data-i="${i}">Undo</button>` : ""}${t.undo || t.persistent ? `<button class="x" data-act="toast-close" data-i="${i}" aria-label="Close">${icon("x")}</button>` : ""}</div></div>`).join("");
    // Phone: give the list bottom padding equal to the toast so no row action is covered (interaction-rules §8)
    const ps = document.getElementById("pscroll");
    if (ps) ps.style.paddingBottom = S.toasts.length && S.vp === "phone" ? w.offsetHeight + 8 + "px" : "";
  }
  function toast(t) {
    S.toasts = [t]; // one visible toast; a new one replaces it
    renderToasts();
    announce(t.msg.replace(/<[^>]+>/g, "") + (t.l2 ? ". " + t.l2 : "") + (t.undo ? ". Undo available, Alt+T" : ""));
    if (!t.undo && !t.persistent) {
      const mine = t;
      setTimeout(() => { if (S.toasts[0] === mine) { S.toasts = []; renderToasts(); } }, 4000);
    }
  }
  function announce(text, assertive) {
    const el = document.getElementById(assertive ? "live-a" : "live");
    if (!el) return;
    el.textContent = "";
    setTimeout(() => { el.textContent = text; }, 30);
  }

  /* ================= interactions ================= */
  function doCopy(btn) {
    const c = copyMap[btn.dataset.cid];
    if (!c) return;
    const done = () => {
      btn.classList.add("ok");
      const ic = btn.querySelector("svg");
      const prev = ic ? ic.innerHTML : "";
      if (ic) ic.innerHTML = I.check;
      setTimeout(() => { btn.classList.remove("ok"); if (ic) ic.innerHTML = prev; }, 1500);
      toast({ msg: `Copied <b>${esc(c.field)}</b> for ${esc(c.item)}`, l2: "Clear your clipboard when you're done", ico: "check" });
    };
    const fallback = () => {
      const ta = document.createElement("textarea");
      ta.value = c.raw; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      ta.remove();
      if (ok) done(); else toast({ msg: `Couldn't copy ${esc(c.field)}`, l2: "Your browser blocked the clipboard. Reveal the value and copy it by hand.", ico: "circle-alert", persistent: true });
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(c.raw).then(done, fallback);
    else fallback();
  }
  let revealTimer = null;
  function setReveal(key, field) {
    if (S.revealed === key) { S.revealed = null; announce(`${field} hidden`); }
    else { S.revealed = key; S.keep = false; S.revealUntil = Date.now() + 30000; announce(`${field} shown. Hides in 30 seconds`); }
    render();
  }
  function tick() {
    if (!S.revealed || S.keep) return;
    const left = S.revealUntil - Date.now();
    if (left <= 0) { S.revealed = null; render(); return; }
    document.querySelectorAll(".cd").forEach((el) => { el.textContent = secsLeft(); });
  }
  if (!revealTimer) revealTimer = setInterval(tick, 1000);

  function markPaid(key) {
    const b = allBills.find((x) => x.key === key);
    if (!b) return;
    if (b.kind === "card") { S.sheet = { key }; S.sheetAmountShown = false; S.setZero = true; render(); setTimeout(() => { const el = document.getElementById("mp-amt"); if (el) el.focus(); }, 0); return; }
    S.paid[key] = true; render();
    toast({ msg: `<b>${esc(b.title)}</b> marked paid`, ico: "circle-check", undo: () => { delete S.paid[key]; render(); announce(`Restored ${b.title}`); } });
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-act]");
    if (!t || !frame().contains(t)) return;
    const a = t.dataset.act;
    if (t.tagName === "A") e.preventDefault();
    if (t.getAttribute("aria-disabled") === "true") {
      if (a === "missing") announce(t.dataset.reason);
      return;
    }
    const ps = document.getElementById("pscroll"); S._scroll = ps ? ps.scrollTop : 0;
    switch (a) {
      case "copy": doCopy(t); break;
      case "reveal": setReveal(t.dataset.key, t.dataset.field); break;
      case "keep": S.keep = true; render(); break;
      case "hide-all": S.revealed = null; render(); announce("Shown values hidden"); break;
      case "privacy":
        S.privacy = S.privacy === "on" ? "off" : "on"; S.revealed = null; writeHash(); render();
        announce(S.privacy === "on" ? "Privacy on: numbers and amounts hidden. Passwords always stay hidden" : "Privacy off: numbers, amounts and personal details shown on this screen. Passwords and CVVs stay hidden");
        break;
      case "markpaid": markPaid(t.dataset.key); break;
      case "undo-paid": delete S.paid[t.dataset.key]; S.toasts = []; render(); break;
      case "close-sheet": S.sheet = null; render(); break;
      case "sheet-show": S.sheetAmountShown = !S.sheetAmountShown; render(); break;
      case "toggle-zero": S.setZero = !S.setZero; render(); break;
      case "sheet-save": {
        const key = S.sheet.key; const b = allBills.find((x) => x.key === key);
        S.sheet = null; S.paid[key] = true; render();
        toast({ msg: `<b>${esc(b.card.nickname)}</b> bill marked paid${S.setZero ? ". Owed set to ₹0" : ""}`, ico: "circle-check", undo: () => { delete S.paid[key]; render(); } });
        break;
      }
      case "toast-undo": { const tt = S.toasts[+t.dataset.i]; S.toasts = []; renderToasts(); if (tt && tt.undo) tt.undo(); break; }
      case "toast-close": S.toasts = []; renderToasts(); break;
      case "expand-exp": S.expandExpiring = !S.expandExpiring; render(); break;
      case "edit-row": S.editRow = t.dataset.key; render(); setTimeout(() => { const el = document.querySelector(`[data-row="${t.dataset.key}"]`); if (el) el.focus(); }, 0); break;
      case "cancel-row": S.editRow = null; render(); break;
      case "save-row": { const el = document.querySelector(`[data-row="${t.dataset.key}"]`); saveRow(t.dataset.key, el ? el.value : ""); break; }
      case "undo-row": delete S.upd[t.dataset.key]; render(); break;
      case "upd-nochange": updNoChange(t.dataset.key, +t.dataset.idx); break;
      case "upd-undo": delete S.upd[t.dataset.key]; render(); break;
      case "upd-done": {
        const ch = Object.values(S.upd).filter((u) => u.state === "saved").length; const nc = Object.values(S.upd).filter((u) => u.state === "nochange").length;
        toast({ msg: `<b>${ch} changed</b>, ${nc} checked`, l2: "Balances updated", ico: "circle-check" }); break;
      }
      case "palette": S.screen = "search"; S.state = "default"; S.v = ""; resetTransient(); writeHash(); render(); break;
      case "close-palette": S.screen = "home"; S.state = "default"; resetTransient(); writeHash(); render(); break;
      case "clear-search": S.query = ""; if (S.screen === "results") S.screen = "search"; writeHash(); render(); break;
      case "open": go(t.dataset.screen, t.dataset.v || ""); break;
      case "nav": {
        const n = t.dataset.nav;
        go({ home: "home", vault: "password", money: "money", search: "search", settings: "settings", unlock: "unlock" }[n] || "home");
        break;
      }
      case "set-data": go("settings", "data"); break;
      case "retry": S.state = "default"; writeHash(); render(); break;
      case "form-save": toast({ msg: "<b>Netflix</b> saved", ico: "circle-check" }); break;
      case "erase-press": {
        const pw = document.getElementById("er-pw"); const ph = document.getElementById("er-phrase");
        const errs = [];
        if (!pw.value) errs.push(["er-pw", "Enter your master password"]);
        if (ph.value.trim().toLowerCase() !== "erase") errs.push(["er-phrase", "Type ERASE to confirm"]);
        document.querySelectorAll(".erase .error").forEach((x) => x.remove());
        document.querySelectorAll(".erase .input").forEach((x) => x.classList.remove("err"));
        if (errs.length) {
          errs.forEach(([id, m]) => { const inp = document.getElementById(id); inp.closest(".input").classList.add("err"); inp.setAttribute("aria-invalid", "true"); inp.closest(".input").insertAdjacentHTML("afterend", `<span class="error">${icon("circle-alert", "sm")}${m}</span>`); });
          document.getElementById(errs[0][0]).focus();
          announce(errs.map((x) => x[1]).join(". "), true);
        } else {
          announce("Prototype: nothing is erased here.", true);
          toast({ msg: "Prototype only: the erase would run now", l2: "Nothing was erased.", ico: "info", persistent: true });
        }
        break;
      }
      case "open-site": toast({ msg: "Prototype: would open the site in a new tab", ico: "external-link" }); break;
      default: break;
    }
  });
  function go(screen, v) {
    S.screen = screen; S.state = "default"; S.v = v || ""; const vs = VARIANTS[screen]; if (vs && !vs.some(([k]) => k === S.v)) S.v = vs[0][0];
    resetTransient(); S._demoToastShown = true; S._demoPaid = true; S._scroll = 0; writeHash(); render();
  }
  function saveRow(key, val) {
    const v = val.replace(/[^\d.]/g, "");
    if (!v) { announce("Enter an amount, or cancel", true); return; }
    S.upd[key] = { state: "saved", value: Number(v).toLocaleString("en-IN") }; S.editRow = null; render();
  }
  function updNoChange(key, idx) {
    S.upd[key] = { state: "nochange" }; S.updActive = idx + 1; render();
    const next = document.querySelector(`[data-idx="${idx + 1}"]`); if (next) next.focus();
    announce("No change. Next row");
  }
  document.addEventListener("keydown", (e) => {
    const f = frame();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && S.vp === "desktop" && S.screen !== "unlock") {
      e.preventDefault();
      if (S.screen === "search" || S.screen === "results") { S.screen = "home"; resetTransient(); } else { S.screen = "search"; S.state = "default"; S.v = ""; resetTransient(); }
      writeHash(); render(); return;
    }
    const t = e.target;
    if (!f.contains(t)) return;
    if (t.id === "pal-input") return paletteKeys(e);
    if (t.dataset.upd && e.key === "Enter") {
      e.preventDefault();
      const idx = +t.dataset.idx;
      if (!t.value.trim()) return updNoChange(t.dataset.upd, idx);
      S.upd[t.dataset.upd] = { state: "saved", value: Number(t.value.replace(/[^\d.]/g, "")).toLocaleString("en-IN") }; S.updActive = idx + 1; render();
      const next = document.querySelector(`[data-idx="${idx + 1}"]`); if (next) next.focus();
      announce("Saved. Next row");
    }
    if (t.dataset.row && e.key === "Enter") { e.preventDefault(); saveRow(t.dataset.row, t.value); }
    if (t.dataset.row && e.key === "Escape") { S.editRow = null; render(); }
    if (e.key === "Escape" && S.sheet) { S.sheet = null; render(); }
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "pal-input") {
      S.query = e.target.value; S.activeRow = -1; S.activeCell = 0;
      S.screen = S.query ? "results" : "search"; writeHash();
      clearTimeout(S._qt); S._qt = setTimeout(render, 120);
    }
    if (e.target.dataset && e.target.dataset.act === "search-input") {
      S.query = e.target.value; S.screen = S.query ? "results" : "search"; writeHash();
      clearTimeout(S._qt); S._qt = setTimeout(() => { render(); const i = document.querySelector('[data-act="search-input"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 300);
    }
  });
  function paletteKeys(e) {
    const n = paletteRows.length;
    const cellsIn = (i) => 1 + (paletteRows[i] ? paletteRows[i].cells.length : 0);
    if (e.key === "ArrowDown") { e.preventDefault(); S.activeRow = Math.min(n - 1, S.activeRow + 1); S.activeCell = 0; render(); scrollActive(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); S.activeRow = Math.max(0, S.activeRow - 1); S.activeCell = 0; render(); scrollActive(); }
    else if (e.key === "ArrowRight" && S.activeRow >= 0) { e.preventDefault(); S.activeCell = Math.min(cellsIn(S.activeRow) - 1, S.activeCell + 1); render(); }
    else if (e.key === "ArrowLeft" && S.activeRow >= 0) { e.preventDefault(); S.activeCell = Math.max(0, S.activeCell - 1); render(); }
    else if (e.key === "Escape") {
      e.preventDefault();
      if (S.activeRow >= 0) { S.activeRow = -1; render(); }
      else if (S.query) { S.query = ""; S.screen = "search"; writeHash(); render(); }
      else { S.screen = "home"; resetTransient(); writeHash(); render(); }
    } else if (e.key === "Enter") {
      e.preventDefault();
      const row = S.activeRow >= 0 ? S.activeRow : 0;
      const el = document.getElementById(`pc-${row}-${S.activeRow >= 0 ? S.activeCell : 0}`) || (S.activeRow >= 0 ? document.querySelectorAll(`#pr-${row} .cells [role=gridcell]`)[S.activeCell - 1] : null);
      const target = S.activeRow >= 0 && S.activeCell > 0 ? document.querySelectorAll(`#pr-${row} .cells [role=gridcell]`)[S.activeCell - 1] : el;
      if (target) target.click();
    }
  }
  function scrollActive() { const el = document.getElementById(`pr-${S.activeRow}`); if (el) el.scrollIntoView({ block: "nearest" }); }

  /* ================= viewer ================= */
  function syncViewer() {
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    set("v-screen", S.screen); set("v-vp", S.vp); set("v-theme", S.theme); set("v-privacy", S.privacy);
    const st = document.getElementById("v-state");
    st.innerHTML = (STATES[S.screen] || ["default"]).map((s) => `<option value="${s}">${s}</option>`).join(""); st.value = S.state;
    const vv = document.getElementById("v-variant");
    const vs = VARIANTS[S.screen];
    vv.innerHTML = vs ? vs.map(([k, l]) => `<option value="${k}">${l}</option>`).join("") : `<option value="">—</option>`;
    vv.value = S.v; vv.disabled = !vs;
  }
  function initViewer() {
    document.getElementById("v-screen").innerHTML = SCREENS.map(([k, l]) => `<option value="${k}">${l}</option>`).join("");
    const on = (id, fn) => document.getElementById(id).addEventListener("change", (e) => { fn(e.target.value); writeHash(); readHash(); render(); });
    on("v-screen", (v) => { S.screen = v; S.state = "default"; S.v = ""; });
    on("v-vp", (v) => { S.vp = v; });
    on("v-theme", (v) => { S.theme = v; });
    on("v-privacy", (v) => { S.privacy = v; });
    on("v-state", (v) => { S.state = v; });
    on("v-variant", (v) => { S.v = v; });
  }
  window.addEventListener("hashchange", () => { readHash(); render(); });
  if (new URLSearchParams(location.search).has("shot")) document.body.classList.add("shot");
  initViewer();
  readHash();
  render();
})();
