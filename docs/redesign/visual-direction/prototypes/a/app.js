/* RomOS — Direction A "Ledger". Prototype core: state, data model, helpers, shells, events.
   Fictional sample data only (window.ROMOS_SAMPLE, ../shared/data.js). */
(function () {
  "use strict";
  const D = window.ROMOS_SAMPLE;
  const ICONS = window.LEDGER_ICONS;
  const TODAY = new Date("2026-12-04T00:00:00");

  /* ------------------------------------------------------------ helpers */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const icon = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[n] || ""}</svg>`;
  const days = (iso) => Math.round((new Date(iso.slice(0, 10) + "T00:00:00") - TODAY) / 864e5);
  const inr = (n) => "₹ " + Math.round(n).toLocaleString("en-IN");
  const last4 = (s) => String(s).replace(/\s/g, "").slice(-4);
  const shortDate = (iso) => new Date(iso.slice(0, 10) + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const longDate = (iso) => new Date(iso.slice(0, 10) + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const host = (url) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch (e) { return url; } };
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const groupNum = (s) => String(s).replace(/\s/g, "").replace(/(.{4})(?=.)/g, "$1 ");

  /* ------------------------------------------------------------ derived model (presentation only) */
  const banks = D.bankAccounts.map((b, i) => ({ ...b, short: b.bankName.replace(" Bank", "").replace("State Bank of India", "SBI").replace("Kotak Mahindra", "Kotak").replace("Punjab National", "PNB"), primary: i === 0 }));
  const credit = D.creditCards.map((c) => ({ ...c, kind: "Credit", short: c.bankName.replace(" Bank", "").replace("American Express", "Amex") }));
  const debit = D.debitCards.map((c) => { const b = banks.find((x) => x.id === c.accountId); return { ...c, kind: "Debit", bankName: b.bankName, short: b.short }; });
  const passwords = D.credentials;
  const docs = D.documents;
  const DOC_GROUPS = [
    ["Identity", (d) => ["aadhaar", "pan", "passport", "driving-license", "voter-id"].includes(d.type) || /Ration/.test(d.title)],
    ["Education", (d) => d.type === "marksheet" || /Degree/.test(d.title)],
    ["Health & insurance", (d) => d.type === "insurance" || d.type === "medical" || /ABHA|Ayushman/.test(d.title)],
    ["Other", () => true],
  ];
  const expiring = docs.filter((d) => d.expiresOn && days(d.expiresOn) <= 60 && days(d.expiresOn) >= 0).sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
  const vehiclePUC = D.vehicles.filter((v) => v.puc && v.puc.validTill && days(v.puc.validTill) <= 60).map((v) => ({ id: v.id, title: `${v.make} ${v.model} · PUC`, date: v.puc.validTill }));

  // Card bills: derived exactly as lib/card-bills.ts would for this sample (statement day 5, due day 25, no statements recorded, today 4 Dec):
  // HDFC and ICICI have an expected cycle (statement 5 Nov, due 25 Nov) with an outstanding balance, so they read "Overdue by 9 days" with no amount yet.
  const cardBills = credit.filter((c) => c.outstanding > 0).map((c) => ({ id: "bill-" + c.id, kind: "Card", cardId: c.id, name: `${c.short} credit card bill`, due: "2026-11-25", amount: null, owed: c.outstanding }));
  const reminderBills = D.reminders.filter((r) => r.bill).map((r) => ({ id: "bill-" + r.id, kind: "Bill", name: r.title, due: r.date, amount: r.bill.amount, repeat: r.repeat && r.repeat.every }));
  const allBills = [...cardBills, ...reminderBills].map((b) => ({ ...b, d: days(b.due) }));
  const billGroup = (b) => (b.d <= 0 ? "Overdue and due today" : b.d <= 7 ? "Due in the next 7 days" : "Later");
  const holdings = D.holdings;

  /* ------------------------------------------------------------ state */
  const SCREENS_META = [
    ["unlock", "01 Unlock"], ["home", "02 Home"], ["search", "03 Search · empty query"], ["results", "04 Search results"],
    ["password", "05 Password detail"], ["money", "06 Money · balances"], ["bills", "07 Cards and Bills & dues"],
    ["documents", "08 Documents library"], ["preview", "09 Document preview"], ["form", "10 Add / edit (new login)"],
    ["privacy", "11 Privacy mode"], ["settings", "12 Settings · Danger zone"],
  ];
  const STATES = {
    unlock: ["default", "error", "loading"], home: ["default", "empty", "loading", "error"], search: ["default", "loading"],
    results: ["default", "empty", "loading", "error"], password: ["default", "loading"], money: ["default", "update", "empty", "loading", "error"],
    bills: ["default", "sheet", "paid", "empty"], documents: ["default", "empty", "loading", "error"], preview: ["default", "loading"],
    form: ["default", "error"], privacy: ["default", "revealed"], settings: ["default", "erase", "erase-error", "erased"],
  };
  const st = {
    screen: "home", vp: "phone", theme: "light", privacy: true, state: "default",
    reveal: null, revealLeft: 30, keepShown: false, toast: null, sheet: null, menu: false,
    paid: new Set(), balances: {}, updateRows: {}, query: "hdfc", focus: null, done: {}, owedZero: new Set(),
  };

  /* ------------------------------------------------------------ sensitive values */
  // cls: S1 secret (always masked), S2 identifier (last 4), S3 money, S4 personal
  function sv(key, cls, raw, label, extra = "") {
    const revealed = st.reveal === key;
    let shown;
    if (cls === "S1") shown = revealed ? raw : "••••••••";
    else if (cls === "S2") shown = !st.privacy || revealed ? raw : "•••• " + last4(raw);
    else if (cls === "S3") shown = !st.privacy || revealed ? inr(raw) : "₹ ••••";
    else shown = !st.privacy || revealed ? raw : "••••";
    const plain = cls === "S3" ? inr(raw) : raw;
    const masked = shown !== plain;
    const sr = masked ? (cls === "S2" ? `${label}, hidden, ends in ${last4(raw).split("").join(" ")}` : `${label}, hidden`) : "";
    return `<span class="sv ${cls === "S3" ? "amount" : ""} ${masked ? "is-masked" : ""} ${revealed ? "is-revealed" : ""} ${extra}" data-sv="${esc(key)}"${sr ? ` aria-label="${esc(sr)}"` : ""}>${esc(shown)}</span>`;
  }
  const canShow = (cls) => cls === "S1" || st.privacy;
  function showBtn(key, cls, fieldLabel, text = "Show") {
    if (!canShow(cls)) return "";
    return `<button class="tb" data-act="reveal" data-key="${esc(key)}" aria-pressed="${st.reveal === key}" aria-label="Show ${esc(fieldLabel)}">${text}</button>`;
  }
  function countdown(key, fieldLabel) {
    if (st.reveal !== key) return "";
    return `<div class="countdown" role="status">${icon("eye", "sm")}<span data-countdown>${st.keepShown ? "Shown until you leave this screen" : `Hides in ${st.revealLeft} s`}</span>${st.keepShown ? "" : `<button class="tb" data-act="keep" aria-label="Keep ${esc(fieldLabel)} shown">Keep shown</button>`}<button class="tb quiet" data-act="hide">Hide now</button></div>`;
  }
  function copyBtn(text, what, item, raw) {
    const k = `${what}|${item}`;
    const done = st.done[k];
    return `<button class="tb ${done ? "is-done" : ""}" data-act="copy" data-what="${esc(what)}" data-item="${esc(item)}" data-raw="${esc(raw ?? "")}" aria-label="Copy ${esc(what)} for ${esc(item)}">${done ? icon("check") : ""}${esc(text)}</button>`;
  }
  const missingBtn = (text, why) => `<button class="tb" aria-disabled="true" data-act="noop" data-why="${esc(why)}" aria-label="${esc(why)}">${esc(text)}</button>`;

  /* ------------------------------------------------------------ row builders (shared by screens) */
  const markFor = { password: "key-round", card: "credit-card", bank: "landmark", doc: "file-text", note: "sticky-note", bill: "receipt-text", vehicle: "car", contact: "mail" };
  function pwRow(p, opts = {}) {
    const h = host(p.url);
    return `<li class="row ${opts.selected ? "selected" : ""}">
      <span class="mark">${icon(markFor.password)}</span>
      <span class="body"><a class="name" href="#" data-act="go" data-screen="password" data-id="${p.id}">${esc(p.name)}</a><span class="sub">${esc(p.username)} · ${esc(h)}</span></span>
      <span class="status">${opts.status || ""}</span>
      <div class="actions"><span class="lead" aria-hidden="true">copy</span>${copyBtn("Username", "username", p.name, p.username)}${copyBtn("Password", "password", p.name, p.password)}${opts.noSite ? "" : `<button class="tb quiet" data-act="toast" data-msg="Opening ${esc(h)} in your browser" aria-label="Open site for ${esc(p.name)}">Open site ${icon("external-link")}</button>`}</div>
    </li>`;
  }
  function cardRow(c, opts = {}) {
    const k = `ccnum:${c.id}`;
    return `<li class="row ${opts.selected ? "selected" : ""}">
      <span class="mark">${icon(markFor.card)}</span>
      <span class="body"><a class="name" href="#" data-act="go" data-screen="bills" data-id="${c.id}">${esc(c.short)} ${esc(c.tier)} · ${c.kind}</a><span class="sub">${esc(c.network === "amex" ? "Amex" : c.network[0].toUpperCase() + c.network.slice(1))}<span class="gap"></span>${sv(k, "S2", groupNum(c.number), "Card number")}</span></span>
      <span class="status">${opts.status || ""}</span>
      <div class="actions"><span class="lead" aria-hidden="true">copy</span>${copyBtn("Number", "card number", `${c.short} ${c.kind.toLowerCase()} card`, c.number)}${copyBtn("Expiry " + c.expiry, "expiry", `${c.short} ${c.kind.toLowerCase()} card`, c.expiry)}<span class="sep" aria-hidden="true"></span>${c.cvv ? copyBtn("CVV", "CVV", `${c.short} ${c.kind.toLowerCase()} card`, c.cvv) : missingBtn("No CVV", `No CVV saved for ${c.short}`)}</div>
    </li>`;
  }
  function bankRow(b, opts = {}) {
    const k = `acct:${b.id}`;
    return `<li class="row ${opts.selected ? "selected" : ""}">
      <span class="mark">${icon(markFor.bank)}</span>
      <span class="body"><a class="name" href="#" data-act="go" data-screen="privacy" data-id="${b.id}">${esc(b.bankName)}${b.primary ? ` <span class="sc" style="font-size:14px;margin-left:4px">primary</span>` : ""}</a><span class="sub">${esc(b.type)}<span class="gap"></span>${sv(k, "S2", b.accountNumber, "Account number")}</span></span>
      <span class="status">${opts.status || ""}</span>
      <div class="actions"><span class="lead" aria-hidden="true">copy</span>${copyBtn("Account no.", "account number", b.bankName, b.accountNumber)}${copyBtn("IFSC", "IFSC", b.bankName, b.ifsc)}${copyBtn("All details", "all details", b.bankName, `${b.bankName}\n${b.holder}\n${b.accountNumber}\n${b.ifsc}\n${b.upiId || ""}`)}</div>
    </li>`;
  }
  function docRow(d, opts = {}) {
    const k = `doc:${d.id}`;
    const e = d.expiresOn ? days(d.expiresOn) : null;
    const status = e !== null && e <= 60 ? `<span>Expires in ${e} days</span>` : "";
    return `<li class="row ${opts.selected ? "selected" : ""}">
      <span class="mark">${icon(markFor.doc)}</span>
      <span class="body"><a class="name" href="#" data-act="go" data-screen="preview" data-id="${d.id}">${esc(d.title)}</a><span class="sub">${esc(d.holder)}<span class="gap"></span>${sv(k, "S2", d.number, d.title + " number")}</span></span>
      <span class="status">${status}</span>
      <div class="actions">${showBtn(k, "S2", d.title + " number", "Show number")}${copyBtn("Copy number", "number", d.title, d.number)}</div>
      ${st.reveal === k ? `<div style="grid-column:2/4">${countdown(k, d.title + " number")}</div>` : ""}
    </li>`;
  }
  function billRow(b, opts = {}) {
    const paid = st.paid.has(b.id);
    const late = b.d < 0 ? `<span class="ink-red">Overdue by ${plural(-b.d, "day")}</span>` : b.d === 0 ? `<span class="ink-red">Due today</span>` : `Due ${shortDate(b.due)}`;
    const amt = b.amount == null ? `<span class="faint" style="font-family:var(--sans);font-size:13px">No amount yet</span>` : sv("amt:" + b.id, "S3", b.amount, "Bill amount");
    const showAmt = b.amount != null && st.privacy ? showBtn("amt:" + b.id, "S3", `amount for ${b.name}`) : "";
    const act = paid ? `<span class="saved">${icon("check", "sm")}Paid</span>` : `<button class="tb" data-act="markpaid" data-id="${b.id}" aria-label="Mark ${esc(b.name)} paid">Mark paid</button>`;
    return `<li class="lrow ${paid ? "is-paid" : ""} ${opts.selected ? "selected" : ""}" data-bill="${b.id}">
      <span class="name">${esc(b.name)}</span><span class="sub">${b.kind} · ${late}${b.repeat ? ` · ${b.repeat}` : ""}</span>
      <span class="fig">${amt}</span>
      <span class="fig-actions">${showAmt}${act}</span>
    </li>`;
  }

  /* ------------------------------------------------------------ chrome pieces */
  const privacySwitch = () => `<button class="privacy" role="switch" aria-checked="${st.privacy}" data-act="privacy" aria-label="Privacy mode">${st.privacy ? icon("eye-off", "sm") : icon("eye", "sm")}<span>${st.privacy ? "Privacy on" : "Privacy off"}</span><span class="track" aria-hidden="true"></span></button>`;
  const avatar = () => `<button class="avatar-btn" data-act="menu" aria-label="Account menu, Asha Rao" aria-expanded="${st.menu}"><span class="avatar">AR</span></button>`;
  const syncIcon = () => `<button class="icon-btn" data-act="toast" data-msg="Up to date. Last synced 2 minutes ago" aria-label="Sync status: up to date">${icon("cloud-check")}</button>`;
  const TABS = [["home", "Home", "house"], ["vault", "Vault", "library-big"], ["money", "Money", "wallet"], ["search", "Search", "search"]];
  const tabOf = (s) => ({ home: "home", search: "search", results: "search", money: "money", bills: "money", settings: "none", unlock: "none" }[s] || "vault");
  const overdueCount = () => (st.state === "empty" && st.screen === "home") ? 0 : allBills.filter((b) => b.d <= 0 && !st.paid.has(b.id)).length;

  function phoneShell(v) {
    // v: { title, back, add, body, tabbar (bool), foot, noTopTools }
    const tools = v.noTools ? (v.right || "") : `${v.add ? `<button class="tb" data-act="toast" data-msg="${esc(v.add)} form opens here" aria-label="${esc(v.add)}">Add</button>` : ""}${privacySwitch()}${v.sync === false ? "" : syncIcon()}${avatar()}`;
    const head = v.back
      ? `<header class="topbar"><button class="back" data-act="go" data-screen="${v.back[1]}">${icon("chevron-left")}${esc(v.back[0])}</button>${tools}</header>`
      : `<header class="topbar"><h1 class="title">${esc(v.title)}</h1>${tools}</header>`;
    const tab = v.tabbar === false ? "" : `<nav class="tabbar" aria-label="Main">${TABS.map(([id, label, ic]) => {
      const cur = tabOf(st.screen) === id;
      const badge = id === "home" && overdueCount() ? `<span class="badge" aria-hidden="true">${overdueCount()}</span>` : "";
      const name = id === "home" && overdueCount() ? `Home, ${overdueCount()} overdue bills` : label;
      return `<a href="#" data-act="tab" data-tab="${id}" ${cur ? 'aria-current="page"' : ""} aria-label="${name}">${icon(ic)}${label}${badge}</a>`;
    }).join("")}</nav>`;
    return `<div class="app phone">
      <div class="statusbar" aria-hidden="true"><span>9:41</span><span>5G · 82%</span></div>
      ${head}
      <main class="scroll ${st.toast ? "has-toast" : ""}" id="scroll">${v.body}</main>
      ${v.foot || ""}
      ${toastHtml(v.tabbar === false ? 24 : 80)}
      ${tab}
      ${v.overlay || ""}
      ${menuHtml()}
      <span class="home-indicator" aria-hidden="true"></span>
    </div>`;
  }
  function desktopShell(v) {
    const nav = [["home", "Home", "house"], ["vault", "Vault", "library-big"], ["money", "Money", "wallet"]];
    const cur = tabOf(st.screen);
    return `<div class="app desktop">
      <aside class="sidebar" aria-label="Sidebar">
        <div class="wordmark">RomOS</div>
        <button class="side-search" data-act="go" data-screen="search">${icon("search", "sm")}Search…<kbd>Ctrl K</kbd></button>
        <button class="side-new" data-act="go" data-screen="form">${icon("plus", "sm")}New</button>
        <nav class="side-nav" aria-label="Main">${nav.map(([id, label, ic]) => `<a href="#" data-act="tab" data-tab="${id}" ${cur === id ? 'aria-current="page"' : ""}>${icon(ic)}${label}${id === "home" && overdueCount() ? `<span class="count" aria-label="${overdueCount()} overdue bills">${overdueCount()} overdue</span>` : ""}</a>`).join("")}</nav>
        <div class="side-foot">
          <a href="#" data-act="go" data-screen="settings" ${st.screen === "settings" ? 'aria-current="page"' : ""}>${icon("settings")}Settings</a>
          <button data-act="go" data-screen="unlock">${icon("lock")}Lock vault</button>
          <div class="who"><span class="avatar">AR</span><span>Asha Rao<br><span class="meta">Personal vault</span></span></div>
        </div>
      </aside>
      <div class="main">
        <header class="content-head"><h1 class="page-title">${esc(v.title)}</h1>${v.headExtra || ""}${privacySwitch()}<span class="sync">${icon("cloud-check", "sm")}Up to date</span></header>
        <main class="content" id="scroll">${v.body}${v.overlay || ""}${toastHtml()}</main>
      </div>${v.appOverlay || ""}
    </div>`;
  }
  function toastHtml(bottom) {
    const t = st.toast;
    if (!t) return "";
    const style = st.vp === "phone" ? ` style="bottom:${bottom}px"` : "";
    return `<div class="toast-wrap"${style}><div class="toast" role="status"><span>${esc(t.text)}${t.sub ? `<span class="t-sub">${esc(t.sub)}</span>` : ""}</span><span class="t-acts">${t.undo ? `<button class="tb" data-act="undo">Undo</button>` : ""}${t.action ? `<button class="tb" data-act="toast-action">${esc(t.action)}</button>` : ""}<button class="tb quiet" data-act="close-toast" aria-label="Close notification">Close</button></span></div></div>`;
  }
  function menuHtml() {
    if (!st.menu) return "";
    return `<div class="menu" role="menu" aria-label="Account">
      <div style="padding:8px 16px 6px"><strong style="font-weight:500">Asha Rao</strong><br><span class="meta">Personal vault</span></div>
      <a role="menuitem" href="#" class="index-row" style="padding:0 16px;grid-template-columns:18px 1fr" data-act="go" data-screen="unlock">${icon("lock", "sm")}<span>Lock vault</span></a>
      <a role="menuitem" href="#" class="index-row" style="padding:0 16px;grid-template-columns:18px 1fr" data-act="toast" data-msg="My details opens here">${icon("user-round", "sm")}<span>My details</span></a>
      <a role="menuitem" href="#" class="index-row" style="padding:0 16px;grid-template-columns:18px 1fr" data-act="go" data-screen="settings">${icon("settings", "sm")}<span>Settings</span></a>
      <a role="menuitem" href="#" class="index-row" style="padding:0 16px;grid-template-columns:18px 1fr;border:0" data-act="toast" data-msg="Signed out">${icon("log-out", "sm")}<span>Sign out</span></a>
    </div>`;
  }

  /* shared states */
  const skeleton = (n = 5) => `<div class="sk-pulse" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<div class="sk-row"><span class="sk box"></span><span class="lines"><span class="sk" style="width:${[62, 48, 70, 55, 66, 44][i % 6]}%"></span><span class="sk" style="width:${[38, 52, 30, 44, 36, 50][i % 6]}%;height:9px"></span></span><span class="sk" style="width:60px;justify-self:end"></span></div>`).join("")}</div>`;
  const loadingBlock = (label, n) => `<div aria-busy="true"><p class="sr" role="status">${esc(label)}</p>${skeleton(n)}</div>`;
  const errorLine = (msg) => `<div class="error-line" role="alert">${icon("circle-alert")}<div><p>${esc(msg)}</p><button class="tb" data-act="retry">Try again</button></div></div>`;
  const sectionHead = (title, aside = "") => `<div class="section-head"><h2 class="sc">${esc(title)}</h2>${aside ? `<span class="aside">${aside}</span>` : ""}</div>`;

  /* ------------------------------------------------------------ toasts and timers */
  let toastTimer = null;
  function toast(t) {
    st.toast = t;
    clearTimeout(toastTimer);
    if (!t.undo && !t.sticky) toastTimer = setTimeout(() => { st.toast = null; render(); }, 5000);
    announce(t.text + (t.sub ? ". " + t.sub : ""));
  }
  function announce(msg) { const a = document.getElementById("announcer"); a.textContent = ""; setTimeout(() => (a.textContent = msg), 30); }
  let revealTimer = null;
  function startReveal(key) {
    st.reveal = key; st.revealLeft = 30; st.keepShown = false;
    clearInterval(revealTimer);
    revealTimer = setInterval(() => {
      if (st.keepShown || !st.reveal) return;
      if (frameEl.matches(":hover") && frameEl.querySelector(`[data-sv="${CSS.escape(st.reveal)}"]:hover`)) return; // pause on hover of the value
      st.revealLeft -= 1;
      if (st.revealLeft <= 0) { st.reveal = null; clearInterval(revealTimer); render(); announce("Value hidden"); return; }
      const c = frameEl.querySelector("[data-countdown]");
      if (c) c.textContent = `Hides in ${st.revealLeft} s`;
      if (st.revealLeft === 20) announce("Value hides in 20 seconds. Keep shown is available.");
    }, 1000);
  }
  function clearReveal() { st.reveal = null; clearInterval(revealTimer); }

  /* ------------------------------------------------------------ hash <-> state */
  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1));
    if (p.get("screen") && SCREENS_META.some(([id]) => id === p.get("screen"))) st.screen = p.get("screen");
    if (p.get("vp")) st.vp = p.get("vp") === "desktop" ? "desktop" : "phone";
    if (p.get("theme")) st.theme = p.get("theme") === "dark" ? "dark" : "light";
    if (p.get("privacy")) st.privacy = p.get("privacy") !== "off";
    st.state = STATES[st.screen].includes(p.get("state")) ? p.get("state") : "default";
    st.reveal = p.get("reveal") || null;
    st.focus = p.get("focus") || null;
    if (p.get("q") !== null) st.query = p.get("q");
    st.toast = null; st.menu = false; st.done = {};
    if (p.get("toast") === "copy") st.toast = { text: p.get("toastText") || "Copied IFSC for HDFC Bank", sub: "Clear your clipboard when you're done" };
    if (p.get("toast") === "undo") st.toast = { text: "HDFC credit card bill marked paid. Owed set to ₹0", undo: true, sticky: true };
    if (p.get("motion") === "reduce") frameEl.classList.add("reduce-motion");
    st.paid = new Set(); st.updateRows = {}; st.balances = {}; st.owedZero = new Set();
    if (st.screen === "bills" && st.state === "paid") { st.paid.add("bill-sample-cc-hdfc"); st.owedZero.add("sample-cc-hdfc"); st.toast = { text: "HDFC credit card bill marked paid. Owed set to ₹0", undo: true, sticky: true }; }
    if (st.screen === "money" && st.state === "update") { st.updateRows = { "sample-acc-hdfc": { saved: 84250 }, "sample-acc-sbi": { checked: true } }; }
    st.sheet = st.screen === "bills" && st.state === "sheet" ? "bill-sample-cc-hdfc" : null; st.editing = null;
    frameEl.classList.toggle("shot", p.get("shot") === "1");
    if (st.reveal) startReveal(st.reveal);
    if (st.screen === "privacy" && st.state === "revealed" && !st.reveal) { startReveal("acct:sample-acc-hdfc"); st.toast = { text: "Copied IFSC for HDFC Bank", sub: "Clear your clipboard when you're done" }; }
  }
  function writeHash() {
    const p = new URLSearchParams({ screen: st.screen, vp: st.vp, theme: st.theme, privacy: st.privacy ? "on" : "off", state: st.state });
    history.replaceState(null, "", "#" + p.toString());
  }

  /* ------------------------------------------------------------ render */
  const frameEl = document.getElementById("frame");
  let SCREENS = {};
  function render() {
    const active = document.activeElement && frameEl.contains(document.activeElement) ? document.activeElement.dataset.fid : null;
    const scrollEl = frameEl.querySelector("#scroll");
    const scrollTop = scrollEl ? scrollEl.scrollTop : 0;
    const listPane = frameEl.querySelector(".list-pane");
    const listTop = listPane ? listPane.scrollTop : 0;
    frameEl.dataset.vp = st.vp; frameEl.dataset.theme = st.theme;
    const fn = SCREENS[st.screen];
    frameEl.innerHTML = fn ? fn() : "";
    // stable focus ids so re-renders keep keyboard focus
    const seen = {};
    frameEl.querySelectorAll("[data-act],input,select").forEach((el) => {
      const base = [el.dataset.act || el.tagName, el.dataset.key || el.dataset.id || el.dataset.what || el.dataset.screen || el.name || "", el.dataset.item || ""].join("|");
      seen[base] = (seen[base] || 0) + 1; el.dataset.fid = base + "#" + seen[base];
    });
    if (active) { const el = frameEl.querySelector(`[data-fid="${CSS.escape(active)}"]`); if (el) el.focus({ preventScroll: true }); }
    const sc = frameEl.querySelector("#scroll"); if (sc && keepScroll) sc.scrollTop = scrollTop;
    const lp = frameEl.querySelector(".list-pane"); if (lp && keepScroll) lp.scrollTop = listTop;
    keepScroll = true;
    syncViewer();
    document.title = `${(SCREENS_META.find(([id]) => id === st.screen) || [])[1]} · RomOS Ledger`;
    if (typeof afterRender === "function") afterRender();
  }
  let keepScroll = false;
  let afterRender = null;

  /* ------------------------------------------------------------ viewer */
  const $ = (id) => document.getElementById(id);
  function syncViewer() {
    $("v-screen").value = st.screen; $("v-vp").value = st.vp; $("v-theme").value = st.theme; $("v-privacy").value = st.privacy ? "on" : "off";
    $("v-state").innerHTML = STATES[st.screen].map((s) => `<option value="${s}">${s}</option>`).join("");
    $("v-state").value = st.state;
  }
  function initViewer() {
    $("v-screen").innerHTML = SCREENS_META.map(([id, l]) => `<option value="${id}">${l}</option>`).join("");
    const go = () => { writeHash(); readHash(); keepScroll = false; render(); };
    $("v-screen").onchange = (e) => { st.screen = e.target.value; st.state = "default"; go(); };
    $("v-vp").onchange = (e) => { st.vp = e.target.value; go(); };
    $("v-theme").onchange = (e) => { st.theme = e.target.value; go(); };
    $("v-privacy").onchange = (e) => { st.privacy = e.target.value === "on"; go(); };
    $("v-state").onchange = (e) => { st.state = e.target.value; go(); };
    window.addEventListener("hashchange", () => { readHash(); keepScroll = false; render(); });
  }

  /* ------------------------------------------------------------ events */
  const handlers = {};
  function on(act, fn) { handlers[act] = fn; }
  frameEl.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el || !frameEl.contains(el)) { if (st.menu && !e.target.closest(".menu")) { st.menu = false; render(); } return; }
    if (el.tagName === "A" || el.tagName === "BUTTON") e.preventDefault();
    const fn = handlers[el.dataset.act];
    if (fn) fn(el, e);
  });
  frameEl.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (st.sheet) { st.sheet = null; render(); }
      else if (st.menu) { st.menu = false; render(); }
      else if (st.screen === "search" && st.vp === "desktop") { go("home"); }
    }
  });
  function go(screen, extra = {}) {
    clearReveal(); st.screen = screen; st.state = extra.state || "default"; st.sheet = null; st.menu = false;
    if (!extra.keepToast) st.toast = null;
    Object.assign(st, extra.set || {});
    writeHash(); keepScroll = false; render();
    const sc = frameEl.querySelector("#scroll"); if (sc) sc.scrollTop = 0;
  }

  on("go", (el) => go(el.dataset.screen, { set: el.dataset.id ? { sel: el.dataset.id } : {} }));
  on("tab", (el) => go({ home: "home", vault: "documents", money: "money", search: "search" }[el.dataset.tab]));
  on("privacy", () => {
    st.privacy = !st.privacy; clearReveal();
    announce(st.privacy ? "Privacy on: numbers and amounts hidden. Passwords always stay hidden" : "Privacy off: numbers, amounts and personal details shown on this screen. Passwords and CVVs stay hidden");
    writeHash(); render();
  });
  on("reveal", (el) => {
    const k = el.dataset.key;
    if (st.reveal === k) { clearReveal(); announce("Hidden"); } else { startReveal(k); announce("Shown"); }
    render();
  });
  on("keep", () => { st.keepShown = true; render(); });
  on("hide", () => { clearReveal(); render(); });
  on("copy", (el) => {
    const what = el.dataset.what, item = el.dataset.item, raw = el.dataset.raw;
    const k = `${what}|${item}`;
    if (navigator.clipboard && raw) navigator.clipboard.writeText(raw).catch((err) => console.warn("Clipboard unavailable in this context; toast shown for demonstration.", err));
    st.done[k] = true;
    toast({ text: `Copied ${what} for ${item}`, sub: "Clear your clipboard when you're done" });
    render();
    setTimeout(() => { delete st.done[k]; render(); }, 1500);
  });
  on("noop", (el) => { announce(el.dataset.why); toast({ text: el.dataset.why }); render(); });
  on("toast", (el) => { toast({ text: el.dataset.msg }); render(); });
  on("close-toast", () => { st.toast = null; render(); });
  on("menu", () => { st.menu = !st.menu; render(); });
  on("retry", () => { st.state = "default"; writeHash(); render(); });

  window.Ledger = {
    D, st, esc, icon, days, inr, last4, shortDate, longDate, host, plural, groupNum,
    banks, credit, debit, passwords, docs, DOC_GROUPS, expiring, vehiclePUC, allBills, billGroup, holdings, cardBills, reminderBills,
    sv, showBtn, countdown, copyBtn, missingBtn, canShow, pwRow, cardRow, bankRow, docRow, billRow, markFor,
    phoneShell, desktopShell, privacySwitch, sectionHead, skeleton, loadingBlock, errorLine,
    toast, announce, startReveal, clearReveal, go, on, render, writeHash,
    setScreens: (s) => (SCREENS = s), setAfter: (f) => (afterRender = f),
    start() { initViewer(); readHash(); render(); },
    STATES,
  };
})();
