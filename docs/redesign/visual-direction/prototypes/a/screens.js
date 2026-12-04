/* RomOS — Direction A "Ledger". The 12 prototype screens (phone and desktop). */
(function () {
  "use strict";
  const L = window.Ledger;
  const { st, esc, icon, days, inr, shortDate, longDate, host, plural, groupNum, sv, showBtn, countdown, copyBtn, sectionHead } = L;
  const P = () => st.vp === "phone";
  const byId = (arr, id, fallback) => arr.find((x) => x.id === id) || arr.find((x) => x.id === fallback) || arr[0];

  /* ------------------------------------------------------------ shared fragments */
  function vaultChips(active) {
    const types = [["My details", null], ["Passwords", L.passwords.length], ["Cards", L.credit.length + L.debit.length], ["Documents", L.docs.length], ["Bank accounts", L.banks.length], ["Notes", L.D.notes.length], ["Emails & phones", L.D.contacts.length], ["Dates", 2], ["Vehicles", L.D.vehicles.length]];
    const screenFor = { Passwords: "password", Documents: "documents", "Bank accounts": "privacy", Cards: "bills" };
    return `<nav class="chips" aria-label="Vault types">
      ${P() ? `<button class="fixed start" data-act="toast" data-msg="All types: every type with its count">All types</button>` : ""}
      <div class="scrollx">${P() ? "" : `<a href="#" class="chip" data-act="toast" data-msg="All">All</a>`}${types.map(([t, n]) => `<a href="#" class="chip" data-act="${screenFor[t] ? "go" : "toast"}" data-screen="${screenFor[t] || ""}" data-msg="${esc(t)} opens here" ${t === active ? 'aria-current="page"' : ""}>${t}${n != null ? ` <span class="n">${n}</span>` : ""}</a>`).join("")}</div>
      <button class="fixed end" data-act="toast" data-msg="Filters and sort for this view">Filters · 0</button>
    </nav>`;
  }
  const filterField = (ph) => `<div class="filter" role="search">${icon("search", "sm")}<input type="search" aria-label="${esc(ph)}" placeholder="${esc(ph)}">${P() ? "" : "<kbd>/</kbd>"}</div>`;
  const vaultHead = (ph, active) => `<div style="padding:4px var(--pad) 0">${filterField(ph)}${vaultChips(active)}</div>`;
  const deskVaultHead = (ph, active) => `<div style="padding:6px 28px 0">${filterField(ph)}${vaultChips(active)}</div>`;
  function split(list, detail, w = 500) {
    return `<div class="split"><section class="list-pane" style="width:${w}px" aria-label="List">${list}</section><section class="detail-pane" aria-label="Details">${detail}</section></div>`;
  }
  const field = (k, v, acts = "", note = "") => `<div class="field"><span class="k">${k}</span><span class="v">${v}</span><span class="acts">${acts}</span>${note ? `<div class="note">${note}</div>` : ""}</div>`;
  const disclose = (k, meta) => `<button class="disclose" data-act="toast" data-msg="${esc(k)} expands in place" aria-expanded="false"><span class="k">${esc(k)}</span><span class="meta">${meta}${icon("chevron-down", "sm")}</span></button>`;
  function detailHead(crumb, title, meta, tools = true) {
    return `<p class="crumb">${crumb}</p><div class="detail-head" style="margin-top:4px"><div class="grow"><h2 class="entry-title">${esc(title)}</h2>${meta ? `<p class="meta" style="margin-top:3px">${meta}</p>` : ""}</div>${tools && !P() ? `<div class="tools"><button class="tb" data-act="toast" data-msg="Edit opens in this pane">Edit</button><button class="icon-btn" data-act="toast" data-msg="More: Pin, Delete" aria-label="More actions">${icon("ellipsis")}</button></div>` : ""}</div>`;
  }
  const phoneDetailTools = () => `<button class="tb" data-act="toast" data-msg="Edit opens here">Edit</button><button class="icon-btn" data-act="toast" data-msg="More: Pin, Delete" aria-label="More actions">${icon("ellipsis")}</button>`;

  /* ------------------------------------------------------------ 1 Unlock */
  function unlock() {
    const err = st.state === "error", loading = st.state === "loading";
    const inner = loading
      ? `<div class="lock-inner" aria-busy="true"><div class="wordmark">RomOS</div><h1>Opening your vault…</h1><p class="meta">Decrypting on this device. This takes a moment.</p><div class="sk-pulse" style="margin-top:30px;display:grid;gap:12px" aria-hidden="true"><span class="sk" style="width:80%"></span><span class="sk" style="width:64%"></span><span class="sk" style="width:72%"></span></div></div>`
      : `<div class="lock-inner"><div class="lock-mast"><span class="wordmark">RomOS</span><span class="meta">Friday, 4 December 2026</span></div><h1>RomOS is locked</h1><p class="meta">Asha Rao · Personal vault</p>
        <form class="form" data-form="unlock" novalidate>
          <div class="fld ${err ? "invalid" : ""}"><label for="mp">Master password</label><div class="control"><input id="mp" type="password" autofocus autocomplete="current-password" ${err ? 'aria-invalid="true" aria-describedby="mp-err"' : ""} value=""><button type="button" class="tb" data-act="toast" data-msg="Password shown" aria-pressed="false" aria-label="Show master password">Show</button></div>
          ${err ? `<p class="err" id="mp-err">${icon("circle-alert", "sm")}That password didn't work. The field was cleared, try again.</p>` : ""}</div>
          <button class="btn solid wide" style="margin-top:18px" data-act="unlock">Unlock</button>
        </form>
        <div class="lock-foot"><button class="tb" data-act="toast" data-msg="Recovery opens here">Forgot master password?</button><button class="tb quiet" data-act="toast" data-msg="Signed out">Finished here? Sign out</button></div></div>`;
    return `<div class="app ${P() ? "phone" : "desktop"}" style="flex-direction:column">${P() ? `<div class="statusbar" aria-hidden="true"><span>9:41</span><span>5G · 82%</span></div>` : ""}<main class="lock">${inner}</main>${P() ? '<span class="home-indicator" aria-hidden="true"></span>' : ""}</div>`;
  }
  L.on("unlock", () => L.go("home"));

  /* ------------------------------------------------------------ 2 Home */
  const pinned = () => [L.passwords.find((p) => p.id === "sample-pw-instagram-personal"), L.passwords.find((p) => p.name === "Gmail (Personal)")];
  function noteRow(n) {
    const k = "note:" + n.id;
    const hidden = st.privacy && st.reveal !== k;
    return `<li class="row ${hidden ? "" : ""}"><span class="mark">${icon("sticky-note")}</span><span class="body"><a class="name" href="#" data-act="toast" data-msg="Home Wi-Fi opens here">${esc(n.title)}</a><span class="sub">${hidden ? "Note hidden" : esc(n.content.split("\n")[0])}</span></span><span class="status"></span>
      <div class="actions">${st.privacy ? showBtn(k, "S4", "note Home Wi-Fi", "Show note") : ""}${copyBtn("Copy text", "note text", n.title, n.content)}</div>${st.reveal === k ? `<div style="grid-column:2/4">${countdown(k, "note")}</div>` : ""}</li>`;
  }
  function moneyLine(compact) {
    const k = "net";
    const net = netWorth();
    const revealed = st.reveal === k;
    const masked = st.privacy && !revealed;
    return `<div class="total"><span class="label">Net after card dues ${st.privacy ? showBtn(k, "S3", "net after card dues", "Show amount") : ""}</span>
      <a href="#" data-act="go" data-screen="money" class="figure ${masked ? "is-masked" : ""} ${revealed ? "is-revealed" : ""}" ${masked ? 'aria-label="Net after card dues, hidden. Open Money"' : ""}>${figure(masked, net)}</a>
      ${countdown(k, "net after card dues")}
      <p class="meta" style="margin-top:8px">Last changed today, 10:00</p>
      <div class="actions" style="margin-top:4px"><button class="btn outline" data-act="go" data-screen="money" data-state="update" data-update="1">Update balances</button>${compact ? "" : `<a href="#" class="tb quiet" data-act="go" data-screen="money">Open Money</a>`}</div></div>`;
  }
  const figure = (masked, n) => `<span class="cur">₹</span>${masked ? "<span class=mask-dots>••••</span>" : Math.round(n).toLocaleString("en-IN")}`;
  function netWorth() {
    const acc = L.banks.reduce((s, b) => s + (st.balances[b.id] ?? b.balance), 0);
    const hold = L.holdings.reduce((s, h) => s + (st.balances[h.id] ?? h.amount), 0);
    const owed = L.credit.reduce((s, c) => s + (st.owedZero.has(c.id) ? 0 : st.balances[c.id] ?? c.outstanding), 0);
    return acc + hold - owed;
  }
  function quickAccess() {
    const [ig, gm] = pinned();
    const wifi = L.D.notes[0];
    return `${sectionHead("Quick access", `<button class="tb" data-act="toast" data-msg="Edit pins: unpin, or pin more from Passwords, Documents and Notes">Edit pins</button>`)}
      <h3 class="sub-head">Pinned</h3>
      <ul class="rows">${L.pwRow(ig, { noSite: true })}${L.pwRow(gm, { noSite: true })}${noteRow(wifi)}${L.bankRow(L.banks[0])}</ul>
      <h3 class="sub-head">Recently used</h3>
      <ul class="rows">${L.cardRow(L.credit[0])}${L.docRow(L.docs[1])}${L.pwRow(L.passwords.find((p) => p.name === "Netflix"), { noSite: true })}${L.docRow(L.docs[2])}</ul>`;
  }
  function needsYou() {
    if (st.state === "error") return `${sectionHead("Needs you")}${L.errorLine("Bills and renewals couldn't load. Everything else on Home still works.")}`;
    const overdue = L.allBills.filter((b) => b.d <= 0);
    const exp = [...L.expiring.map((d) => ({ title: d.title, date: d.expiresOn, mark: "file-text" })), ...L.vehiclePUC.map((v) => ({ title: v.title, date: v.date, mark: "car" }))];
    return `${sectionHead("Needs you")}
      <h3 class="sub-head red">Overdue and due today</h3>
      <ul class="rows">${overdue.map((b) => L.billRow(b)).join("")}</ul>
      <a href="#" class="tb" data-act="go" data-screen="bills">All bills in Money</a>
      <h3 class="sub-head">Expiring soon</h3>
      <ul class="rows">${exp.map((e) => `<li class="row single"><span class="mark">${icon(e.mark)}</span><span class="body"><a class="name" href="#" data-act="go" data-screen="preview">${esc(e.title)}</a></span><span class="status">Expires in ${days(e.date)} days</span></li>`).join("")}</ul>`;
  }
  function homeBody() {
    if (st.state === "loading") return `<div class="page">${L.sectionHead("Quick access")}${L.loadingBlock("Loading Home", 4)}<div class="section">${L.sectionHead("Needs you")}${L.skeleton(3)}</div></div>`;
    if (st.state === "empty") {
      return `<div class="page"><div class="section">${sectionHead("Start your vault")}
        <div class="empty"><p>Nothing saved yet. Add the things you reach for most, and they will appear here with one-tap copy.</p>
        <div class="actions"><span class="lead">add</span><button class="tb" data-act="go" data-screen="form">Login</button><button class="tb" data-act="toast" data-msg="New card">Card</button><button class="tb" data-act="toast" data-msg="New document">Document</button><button class="tb" data-act="toast" data-msg="New note">Note</button></div></div>
        <p class="meta" style="margin-top:12px">Exploring first? <button class="tb" data-act="toast" data-msg="Settings › Data › Add sample data">Add sample data</button></p></div>
        <div class="section">${sectionHead("Needs you")}<p class="meta" style="padding:12px 0;border-bottom:1px solid var(--rule)">Nothing needs you.</p></div></div>`;
    }
    if (P()) return `<div class="page"><section class="section">${quickAccess()}</section><section class="section">${needsYou()}</section><section class="section" id="money-anchor">${sectionHead("Money")}${moneyLine(false)}</section></div>`;
    return `<div class="page" style="display:grid;grid-template-columns:minmax(0,1fr) 392px;column-gap:48px;align-items:start"><section class="section">${quickAccess()}</section><div><section class="section">${needsYou()}</section><section class="section" id="money-anchor">${sectionHead("Money")}${moneyLine(false)}</section></div></div>`;
  }
  function home() {
    if (P()) return L.phoneShell({ title: "Home", body: homeBody(), foot: st.state === "default" || st.state === "error" ? `<div class="capture-strip"><button class="tb" data-act="toast" data-msg="Quick capture: write a note or choose a type" aria-label="Add: note, login, card, document or more">${icon("plus", "sm")}Add</button><span class="meta">Note, login, card, document…</span></div>` : "" });
    return L.desktopShell({ title: "Home", headExtra: `<span class="meta" style="margin-left:4px;padding-top:8px">Friday, 4 December</span>`, body: homeBody() });
  }

  /* ------------------------------------------------------------ 3 Search (empty query) and 4 results */
  function searchField(q) {
    return `<div class="searchbar" role="search"><div class="filter">${icon("search")}<input id="q" type="search" aria-label="Search everything" placeholder="Search everything" value="${esc(q)}" autocomplete="off"></div>${q ? `<button class="tb quiet" data-act="clearq">Clear</button>` : P() ? "" : `<button class="tb quiet" data-act="go" data-screen="home">Close</button>`}</div>`;
  }
  function zeroState() {
    return `<section class="section">${sectionHead("Go to")}<div class="goto">${["Passwords", "Cards", "Documents", "Bank accounts", "Money", "Notes", "More types"].map((t) => `<a href="#" class="tb" data-act="go" data-screen="${{ Passwords: "password", Documents: "documents", Money: "money", "Bank accounts": "privacy", Cards: "bills" }[t] || "documents"}">${t}</a>`).join("")}</div></section>
      <section class="section">${sectionHead("Recently used")}<ul class="rows">${L.cardRow(L.credit[0])}${L.bankRow(L.banks[0])}${L.docRow(L.docs[2])}</ul></section>
      <section class="section">${sectionHead("Commands")}<div class="goto">${["Update balances", "Add a password", "Generate password", "Undo last change", "Lock vault"].map((t) => `<button class="tb" data-act="toast" data-msg="${t}">${t}</button>`).join("")}</div>
      <p class="meta" style="margin-top:10px">RomOS keeps no search history.</p></section>`;
  }
  function search() {
    if (P()) return L.phoneShell({ title: "Search", body: `${searchField("")}<div class="page" style="padding-top:6px">${zeroState()}</div>` });
    const pal = `<div class="palette-scrim"><div class="palette" role="dialog" aria-modal="true" aria-label="Search RomOS">${searchField("")}<div class="p-body">${zeroState()}</div><div class="p-foot"><span><kbd>↓</kbd>results</span><span><kbd>→</kbd>actions</span><span><kbd>Enter</kbd>open or run</span><span><kbd>Ctrl ⇧ C</kbd>copy number</span><span><kbd>Esc</kbd>close</span></div></div></div>`;
    return L.desktopShell({ title: "Home", headExtra: `<span class="meta" style="margin-left:4px;padding-top:8px">Friday, 4 December</span>`, body: homeBody(), appOverlay: pal });
  }
  function results() {
    const q = st.state === "empty" ? "hdfx" : st.query || "hdfc";
    const ql = q.toLowerCase();
    const pw = L.passwords.filter((p) => (p.name + " " + p.url).toLowerCase().includes(ql));
    const cards = [...L.credit, ...L.debit].filter((c) => (c.bankName + c.short).toLowerCase().includes(ql));
    const banks = L.banks.filter((b) => b.bankName.toLowerCase().includes(ql));
    const bills = L.allBills.filter((b) => b.name.toLowerCase().includes(ql));
    const docs = L.docs.filter((d) => d.title.toLowerCase().includes(ql));
    const total = pw.length + cards.length + banks.length + bills.length + docs.length;
    let list;
    if (st.state === "loading") list = `<div class="page">${L.loadingBlock("Searching", 5)}</div>`;
    else if (st.state === "error") list = `<div class="page">${L.errorLine("Search couldn't finish. Your vault is unaffected.")}</div>`;
    else if (!total) list = `<div class="page"><div class="empty"><p>Nothing matches “${esc(q)}”.</p><p class="meta" style="font-family:var(--sans);font-size:14px;margin-top:6px">Try a name, a bank, a tag, the last 4 digits or a word from a note.</p><div class="actions"><button class="tb" data-act="toast" data-msg="Note added">Add “${esc(q)}” as a note</button><button class="tb quiet" data-act="clearq">Clear search</button></div></div></div>`;
    else {
      const chips = [["All", total], ["Passwords", pw.length], ["Cards", cards.length], ["Bank accounts", banks.length], ["Documents", docs.length], ["Bills", bills.length]].filter(([, n]) => n);
      list = `<div style="padding:0 ${P() ? "var(--pad)" : "28px"}"><div class="chips" role="group" aria-label="Result types"><div class="scrollx" style="padding:0">${chips.map(([t, n], i) => `<button class="chip" aria-pressed="${i === 0}" data-act="toast" data-msg="Showing ${t}">${t} <span class="n">${n}</span></button>`).join("")}</div></div><p class="sr" role="status">${total} results</p></div>
      <div class="page" style="padding-top:2px">
        ${pw.length ? `<section class="section">${sectionHead("Passwords", `${pw.length}`)}<ul class="rows">${pw.map((p, i) => L.pwRow(p, { selected: !P() && i === 0 })).join("")}</ul></section>` : ""}
        ${cards.length ? `<section class="section">${sectionHead("Cards", `${cards.length}`)}<ul class="rows">${cards.map((c) => L.cardRow(c)).join("")}</ul></section>` : ""}
        ${banks.length ? `<section class="section">${sectionHead("Bank accounts", `${banks.length}`)}<ul class="rows">${banks.map((b) => L.bankRow(b)).join("")}</ul></section>` : ""}
        ${docs.length ? `<section class="section">${sectionHead("Documents", `${docs.length}`)}<ul class="rows">${docs.map((d) => L.docRow(d)).join("")}</ul></section>` : ""}
        ${bills.length ? `<section class="section">${sectionHead("Bills · Money", `${bills.length}`)}<ul class="rows">${bills.map((b) => L.billRow(b)).join("")}</ul></section>` : ""}
        <section class="section">${sectionHead("Commands")}<div class="goto"><button class="tb" data-act="toast" data-msg="Note added">Add “${esc(q)}” as a note</button></div></section>
      </div>`;
    }
    if (P()) return L.phoneShell({ title: "Search", body: searchField(q) + list });
    const detail = total && st.state === "default"
      ? `<div class="pane-pad">${pw[0] ? passwordDetail(pw[0], "Search › “" + q + "”") : docs[0] ? docDetail(docs[0]) : `<p class="meta">Select a result to see it here.</p>`}</div>`
      : `<div class="pane-pad"><p class="meta">Select a result to see it here.</p></div>`;
    return L.desktopShell({ title: "Search results", body: split(`<div style="padding:8px 12px 0">${searchField(q)}</div>${list}`, detail, 560) });
  }
  L.on("clearq", () => { st.query = ""; L.go("search"); });

  /* ------------------------------------------------------------ 5 Password detail */
  function passwordDetail(p, crumb = "Vault › Passwords") {
    const k = "pw:" + p.id;
    const nk = "pwnote:" + p.id;
    const cat = { social: "Social", email: "Email", work: "Work", banking: "Banking", shopping: "Shopping", custom: "Other" }[p.category] || "Other";
    return `${detailHead(esc(crumb), p.name, `${esc(host(p.url))} · ${cat}`)}
      <div class="entry">
        ${field("Username", `<span class="mono">${esc(p.username)}</span>`, copyBtn("Copy", "username", p.name, p.username))}
        ${field("Password", sv(k, "S1", p.password, "Password"), `${showBtn(k, "S1", "password")}${copyBtn("Copy", "password", p.name, p.password)}`, `<span class="strength">Strength<span class="bar" aria-hidden="true"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i></span>strong · changed ${longDate(p.passwordChangedAt)}</span>${countdown(k, "password")}`)}
        ${field("Website", `<span class="mono">${esc(host(p.url)).replace(/\./g, ".<wbr>")}</span>`, `${copyBtn("Copy", "website", p.name, p.url)}<button class="tb quiet" data-act="toast" data-msg="Opening ${esc(host(p.url))}">Open site ${icon("external-link")}</button>`)}
      </div>
      <div style="margin-top:22px">
        ${disclose("Recovery contact", "Not added")}
        ${disclose("Custom fields", "None")}
        ${disclose("Notes", st.privacy && st.reveal !== nk ? "Hidden while privacy is on" : esc(p.notes))}
        ${disclose("Related items", "None")}
      </div>
      <p class="meta" style="margin-top:14px">Added ${longDate(p.createdAt)} · Updated ${longDate(p.updatedAt)}</p>`;
  }
  function passwordList(selId) {
    const fav = L.passwords.filter((p) => p.favorite);
    const rest = L.passwords.filter((p) => !p.favorite).sort((a, b) => a.name.localeCompare(b.name));
    return `${deskVaultHead("Filter passwords", "Passwords")}<div class="page" style="padding-top:8px">
      <section class="section">${sectionHead("Pinned", `${L.passwords.length} saved`)}<ul class="rows">${fav.map((p) => L.pwRow(p, { selected: p.id === selId, noSite: true })).join("")}</ul></section>
      <section class="section">${sectionHead("All passwords · A–Z")}<ul class="rows">${rest.slice(0, 14).map((p) => L.pwRow(p, { selected: p.id === selId, noSite: true })).join("")}</ul></section></div>`;
  }
  function password() {
    const p = byId(L.passwords, st.sel, "sample-pw-gmail-personal") ;
    const pp = L.passwords.find((x) => x.id === st.sel) || L.passwords.find((x) => x.name === "Gmail (Personal)");
    const body = st.state === "loading" ? `<div class="page">${L.loadingBlock("Loading password", 4)}</div>` : `<div class="${P() ? "page" : "pane-pad"}">${passwordDetail(pp)}</div>`;
    if (P()) return L.phoneShell({ back: ["Passwords", "documents"], noTools: true, right: phoneDetailTools(), body });
    return L.desktopShell({ title: "Passwords", headExtra: `<button class="tb" data-act="go" data-screen="form" >Add password</button>`, body: split(passwordList(pp.id), body, 540) });
  }

  /* ------------------------------------------------------------ 6 Money, 7 Bills & dues */
  function moneyRow(id, name, sub, amount, opts = {}) {
    const k = "amt:" + id;
    if (st.editing === id) {
      return `<li class="lrow" style="display:block"><span class="name">${esc(name)}</span>
        <div class="update-row" style="border:0;padding:4px 0 6px"><div class="control"><div class="fld"><label for="ed-${id}">New balance</label><div class="control"><input id="ed-${id}" class="mono" inputmode="decimal" data-edit="${id}" autocomplete="off"></div></div><button class="tb" data-act="save-edit" data-id="${id}">Save</button><button class="tb quiet" data-act="cancel-edit">Cancel</button></div><p class="hint meta">The current amount stays hidden while privacy is on. Type the new amount to replace it.</p></div></li>`;
    }
    return `<li class="lrow ${opts.selected ? "selected" : ""}" ${opts.anchor ? `id="${opts.anchor}"` : ""}>
      <a href="#" class="name" data-act="go" data-screen="${opts.screen || "money"}" data-id="${id}">${esc(name)}</a><span class="sub">${sub}</span>
      <span class="fig">${opts.prefix || ""}${sv(k, "S3", amount, `Amount for ${name}`)}${opts.suffix || ""}</span>
      <span class="fig-actions">${st.privacy ? showBtn(k, "S3", `amount for ${name}`) : ""}<button class="tb" data-act="edit" data-id="${id}" aria-label="Update ${esc(name)}">Update</button></span>
      ${st.reveal === k ? `<div style="grid-column:1/-1">${countdown(k, "amount")}</div>` : ""}
    </li>`;
  }
  function billsSection() {
    if (st.state === "error") return `<section class="section" id="due">${sectionHead("Bills & dues")}${L.errorLine("Bills couldn't load. Balances below are still up to date.")}</section>`;
    if (st.state === "empty" && st.screen === "bills") return `<section class="section" id="due">${sectionHead("Bills & dues", `<button class="tb" data-act="toast" data-msg="New bill">Add bill</button>`)}<div class="empty"><p>No bills due. Add a bill to see it here with its due date.</p><div class="actions"><button class="tb" data-act="toast" data-msg="New bill">Add bill</button></div></div></section>`;
    const groups = ["Overdue and due today", "Due in the next 7 days", "Later"];
    const by = {}; L.allBills.forEach((b) => (by[L.billGroup(b)] = by[L.billGroup(b)] || []).push(b));
    const done = L.allBills.filter((b) => st.paid.has(b.id)).length;
    return `<section class="section" id="due">${sectionHead("Bills & dues", `<span>${L.allBills.length} open</span><button class="tb" data-act="toast" data-msg="New bill">Add bill</button>`)}
      ${groups.filter((g) => by[g] || g.startsWith("Due in")).map((g) => !by[g] ? `<h3 class="sub-head">${g}</h3><p class="meta" style="padding:2px 0 8px;border-bottom:1px solid var(--rule)">Nothing due.</p>` : `<h3 class="sub-head ${g.startsWith("Overdue") ? "red" : ""}">${g}</h3><ul class="rows">${by[g].map((b) => L.billRow(b, { selected: !P() && st.screen === "bills" && b.id === "bill-sample-cc-hdfc" })).join("")}</ul>`).join("")}
            <button class="disclose" aria-expanded="false" data-act="toast" data-msg="Completed bills expand here"><span class="k">Completed</span><span class="meta">${done}${icon("chevron-down", "sm")}</span></button>
    </section>`;
  }
  function moneyList() {
    if (st.state === "loading") return `<div class="page">${L.loadingBlock("Loading Money", 6)}</div>`;
    if (st.state === "empty") return `<div class="page"><div class="empty"><p>Add a bank account or wallet to see your money in one place.</p><div class="actions"><button class="tb" data-act="toast" data-msg="New bank account">Add bank account</button><button class="tb" data-act="toast" data-msg="New wallet">Add wallet</button></div></div></div>`;
    const accTotal = L.banks.reduce((s, b) => s + (st.balances[b.id] ?? b.balance), 0);
    const holdTotal = L.holdings.reduce((s, h) => s + (st.balances[h.id] ?? h.amount), 0);
    const owed = L.credit.reduce((s, c) => s + (st.owedZero.has(c.id) ? 0 : c.outstanding), 0);
    const mask = (n, k) => sv(k, "S3", n, "Amount");
    const sel = st.screen === "money" ? (st.sel && st.sel.startsWith("sample-acc") ? st.sel : "sample-acc-hdfc") : null;
    const ccSel = st.screen === "bills" ? null : null;
    const balances = `
      <section class="section" id="bank">${sectionHead("Bank accounts", `<span>${mask(accTotal, "tot-acc")}</span><button class="tb" data-act="toast" data-msg="New bank account">Add</button>`)}
        <ul class="rows">${L.banks.map((b) => moneyRow(b.id, b.bankName, `${b.type} · Changed today`, st.balances[b.id] ?? b.balance, { selected: b.id === sel })).join("")}</ul></section>
      <section class="section" id="cards">${sectionHead("Credit cards · owed", `<span>${mask(owed, "tot-owed")}</span><button class="tb" data-act="toast" data-msg="New credit card">Add</button>`)}
        <ul class="rows">${L.credit.map((c) => moneyRow(c.id, `${c.short} ${c.tier}`, `of ${st.privacy && st.reveal !== "amt:" + c.id ? "₹ ••••" : inr(c.creditLimit)} limit · ${st.privacy && st.reveal !== "amt:" + c.id ? "••% used" : Math.round(((st.owedZero.has(c.id) ? 0 : c.outstanding) / c.creditLimit) * 100) + "% used"}`, st.owedZero.has(c.id) ? 0 : c.outstanding, { screen: "bills" })).join("")}</ul></section>
      <section class="section">${sectionHead("Wallets & cash", `<button class="tb" data-act="toast" data-msg="New wallet">Add</button>`)}
        <ul class="rows">${L.holdings.filter((h) => h.kind === "cash" || h.kind === "wallet").map((h) => moneyRow(h.id, h.name.replace("Sample ", ""), `${h.kind === "cash" ? "Cash" : "Wallet"} · Changed today`, h.amount)).join("")}</ul></section>
      <section class="section">${sectionHead("Investments", `<button class="tb" data-act="toast" data-msg="New investment">Add</button>`)}
        <ul class="rows">${L.holdings.filter((h) => h.invested).map((h) => moneyRow(h.id, h.name.replace("Sample ", ""), `${h.kind === "stock" ? "Stock" : "Mutual fund"} · invested ${st.privacy && st.reveal !== "amt:" + h.id ? "₹ ••••" : inr(h.invested)}`, h.amount)).join("")}</ul></section>`;
    const k = "net"; const revealed = st.reveal === k; const masked = st.privacy && !revealed;
    const head = `<div class="total"><span class="label">Net after card dues ${st.privacy ? showBtn(k, "S3", "net after card dues", "Show amount") : ""}</span>
        <span class="figure ${masked ? "is-masked" : ""} ${revealed ? "is-revealed" : ""}" ${masked ? 'aria-label="Net after card dues, hidden"' : ""}>${figure(masked, netWorth())}</span>${countdown(k, "net after card dues")}
        <div class="breakdown"><span>In accounts, wallets and investments</span><span>${mask(accTotal + holdTotal, "b1")}</span><span>Owed on cards</span><span>− ${mask(owed, "b2")}</span></div>
        <div class="actions" style="margin-top:14px;column-gap:18px"><button class="btn solid" data-act="go-update">Update all</button><button class="tb" data-act="toast" data-msg="Move money">Move money</button><button class="tb" data-act="toast" data-msg="Add to Money">Add</button></div></div>`;
    return `<div class="page wide-ledger">${head}${billsSection()}${balances}
      <p class="meta" style="margin-top:18px">Amounts are what you last recorded. RomOS doesn't connect to your bank.</p></div>`;
  }
  function bankDetailMoney(b) {
    const k = "acct:" + b.id, ak = "amt:" + b.id;
    return `${detailHead("Money › " + esc(b.bankName), b.bankName, `${esc(b.type)} account${b.primary ? " · Primary" : ""}`)}
      <div class="entry">
        ${field("Balance", sv(ak, "S3", st.balances[b.id] ?? b.balance, "Balance"), `${st.privacy ? showBtn(ak, "S3", "balance") : ""}<button class="tb" data-act="edit" data-id="${b.id}">Update</button>`, `<span class="meta">Changed today, 10:00</span>${countdown(ak, "balance")}`)}
        ${field("Account no.", sv(k, "S2", b.accountNumber, "Account number"), `${showBtn(k, "S2", "account number")}${copyBtn("Copy", "account number", b.bankName, b.accountNumber)}`, countdown(k, "account number"))}
        ${field("IFSC", `<span class="mono">${esc(b.ifsc)}</span>`, copyBtn("Copy", "IFSC", b.bankName, b.ifsc))}
      </div>
      <div class="actions" style="margin-top:10px">${copyBtn("Copy all details", "all details", b.bankName, b.accountNumber)}<button class="tb quiet" data-act="toast" data-msg="Share details">Share details</button></div>
      <div style="margin-top:18px">${disclose("Balance history", "Hidden while privacy is on")}${disclose("Linked cards", "1 debit card")}${disclose("Branch", esc(b.branch))}${disclose("Account info", "Customer ID, nominee, opened on")}</div>`;
  }
  function creditDetail(c) {
    const bill = L.cardBills.find((b) => b.cardId === c.id);
    const nk = "ccnum:" + c.id, ck = "cvv:" + c.id, ok = "amt:" + c.id;
    const paid = bill && st.paid.has(bill.id);
    return `${detailHead("Money › " + esc(c.short + " " + c.tier), `${c.short} ${c.tier}`, `${esc(c.bankName)} · Credit card`)}
      ${bill ? `<div class="entry" style="border-top-color:var(--red)">
        <div class="field"><span class="k" style="color:var(--red)">Bill</span><span class="v">${paid ? `<span class="saved">${icon("check", "sm")}Paid today</span>` : `<span class="ink-red" style="font-weight:500">Overdue by 9 days</span> <span class="meta">· due 25 Nov · no amount recorded</span>`}</span><span class="acts">${paid ? "" : `<button class="tb" data-act="markpaid" data-id="${bill.id}">Mark paid</button>`}<button class="tb quiet" data-act="toast" data-msg="Add bill">Add bill</button></span></div></div>` : ""}
      <div class="entry" style="${bill ? "margin-top:14px;" : ""}">
        ${field("Card number", sv(nk, "S2", groupNum(c.number), "Card number"), `${showBtn(nk, "S2", "card number")}${copyBtn("Copy", "card number", c.short + " credit card", c.number)}`, countdown(nk, "card number"))}
        ${field("Expiry", `<span class="mono">${c.expiry}</span>`, copyBtn("Copy", "expiry", c.short + " credit card", c.expiry))}
        ${field("Name on card", esc(c.holder.toUpperCase()), copyBtn("Copy", "name on card", c.short + " credit card", c.holder))}
        ${field("CVV", sv(ck, "S1", c.cvv, "CVV"), `${showBtn(ck, "S1", "CVV")}${copyBtn("Copy", "CVV", c.short + " credit card", c.cvv)}`, countdown(ck, "CVV"))}
      </div>
      <div class="actions" style="margin-top:10px">${copyBtn("Copy summary", "card summary", c.short + " credit card", `${c.bankName} •••• ${L.last4(c.number)} ${c.expiry}`)}</div>
      <div class="entry" style="margin-top:14px">
        ${field("Owed", sv(ok, "S3", st.owedZero.has(c.id) ? 0 : c.outstanding, "Amount owed"), `${st.privacy ? showBtn(ok, "S3", "amount owed") : ""}<button class="tb" data-act="edit" data-id="${c.id}">Update</button>`, `<span class="meta">of ${st.privacy && st.reveal !== ok ? "₹ ••••" : inr(c.creditLimit)} limit · statement on the 5th, due on the 25th</span>`)}
      </div>
      <div style="margin-top:14px">${disclose("Billing", "Statement 5th · due 25th · no autopay")}${disclose("Bill history", "None recorded")}${disclose("Benefits", "Not added")}</div>`;
  }
  function markPaidForm(b) {
    const k = "mp-amt";
    const masked = st.privacy && st.reveal !== k;
    return `<div class="sheet-head"><h2 id="mp-title">Record payment</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">${icon("x")}</button></div>
      <p class="meta">${esc(b.name)}. No bill is recorded for this cycle, so this saves one as paid.</p>
      <form class="form" style="margin-top:8px" data-form="markpaid">
        <div class="fld"><label for="mp-a">Amount paid</label><div class="control"><span class="faint mono">₹</span><input id="mp-a" class="mono ${masked ? "masked-input" : ""}" inputmode="decimal" value="${b.owed.toLocaleString("en-IN")}" autocomplete="off">${st.privacy ? showBtn(k, "S3", "amount paid") : ""}</div><span class="hint">Filled in from the amount owed${masked ? ", hidden while privacy is on" : ""}.</span></div>
        <div class="fld"><label for="mp-d">Paid on</label><div class="control"><input id="mp-d" value="4 Dec 2026"><button type="button" class="tb quiet" data-act="toast" data-msg="Date picker">Change</button></div></div>
        <label class="check"><input type="checkbox" checked id="mp-zero"> Also set amount owed to ₹0</label>
        <div class="actions" style="margin-top:10px;column-gap:20px"><button class="btn solid" data-act="save-paid" data-id="${b.id}">Save payment</button><button class="tb quiet" data-act="close-sheet">Cancel</button></div>
      </form>`;
  }
  function money() {
    if (st.state === "update") return updateAll();
    const sheetBill = st.sheet && L.allBills.find((b) => b.id === st.sheet);
    if (P()) {
      const overlay = sheetBill ? `<div class="sheet-scrim" data-act="close-sheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="mp-title"><div class="grab" aria-hidden="true"></div>${markPaidForm(sheetBill)}</div>` : "";
      return L.phoneShell({ title: "Money", body: moneyList(), overlay });
    }
    const isBills = st.screen === "bills";
    const detail = isBills ? creditDetail(L.credit.find((c) => c.id === st.sel) || L.credit[0]) : bankDetailMoney(L.banks.find((b) => b.id === st.sel) || L.banks[0]);
    const overlay = sheetBill ? `<div class="popover" role="dialog" aria-labelledby="mp-title" data-anchor="${sheetBill.id}">${markPaidForm(sheetBill)}</div>` : "";
    return L.desktopShell({ title: "Money", body: split(moneyList(), `<div class="pane-pad">${st.state === "loading" ? L.skeleton(5) : detail}</div>`, 560) + overlay });
  }
  function bills() { return money(); }
  L.on("go-update", () => L.go("money", { state: "update" }));
  L.on("markpaid", (el) => {
    const b = L.allBills.find((x) => x.id === el.dataset.id);
    if (b.kind === "Card") { st.sheet = b.id; L.render(); const f = document.getElementById("mp-a"); if (f) f.focus(); return; }
    st.paid.add(b.id); L.toast({ text: `${b.name} marked paid`, undo: true, last: b.id }); L.render();
  });
  L.on("close-sheet", () => { st.sheet = null; L.render(); });
  L.on("save-paid", (el) => {
    const b = L.allBills.find((x) => x.id === el.dataset.id);
    const zero = document.getElementById("mp-zero").checked;
    st.paid.add(b.id); if (zero) st.owedZero.add(b.cardId);
    st.sheet = null; L.clearReveal();
    L.toast({ text: `${b.name} marked paid${zero ? ". Owed set to ₹0" : ""}`, undo: true, last: b.id, card: b.cardId });
    L.render();
  });
  L.on("undo", () => {
    const t = st.toast;
    if (t && t.last) { st.paid.delete(t.last); if (t.card) st.owedZero.delete(t.card); }
    else if (t && t.balance) { delete st.balances[t.balance]; }
    else if (st.screen === "bills") { st.paid.clear(); st.owedZero.clear(); }
    st.toast = null; L.announce("Restored"); L.render();
  });
  L.on("toast-action", () => L.go("money", { state: "update" }));
  L.on("edit", (el) => { st.editing = el.dataset.id; L.clearReveal(); L.render(); const f = document.querySelector(`[data-edit="${el.dataset.id}"]`); if (f) f.focus(); });
  L.on("cancel-edit", () => { st.editing = null; L.render(); });
  L.on("save-edit", (el) => saveEdit(el.dataset.id));
  function saveEdit(id) {
    const f = document.querySelector(`[data-edit="${id}"]`);
    const n = Number(String(f.value).replace(/[^\d.]/g, ""));
    st.editing = null;
    if (f.value.trim() && Number.isFinite(n)) { st.balances[id] = n; L.toast({ text: "Balance saved", undo: true, balance: id }); }
    L.render();
  }

  /* Update all */
  function updateAll() {
    const items = [
      ...L.banks.map((b) => ({ id: b.id, name: b.bankName, amount: b.balance, group: "Bank accounts", label: "New balance" })),
      ...L.credit.map((c) => ({ id: c.id, name: `${c.short} ${c.tier}`, amount: st.owedZero.has(c.id) ? 0 : c.outstanding, group: "Credit cards · amount owed", label: "Amount owed" })),
      ...L.holdings.map((h) => ({ id: h.id, name: h.name.replace("Sample ", ""), amount: h.amount, group: h.invested ? "Investments" : "Wallets & cash", label: h.invested ? "Current value" : "New balance" })),
    ];
    const groups = [...new Set(items.map((i) => i.group))];
    const changed = Object.values(st.updateRows).filter((r) => r.saved != null).length;
    const checked = Object.values(st.updateRows).filter((r) => r.checked).length;
    const rowHtml = (it) => {
      const r = st.updateRows[it.id] || {};
      const k = "upd:" + it.id;
      const was = `<span class="meta">was ${sv(k, "S3", it.amount, "Previous amount")} · changed today</span>`;
      let ctl;
      if (r.saved != null) ctl = `<div class="control"><span class="mono" style="flex:1">${st.privacy ? "₹ ••••" : inr(r.saved)}</span><span class="saved">${icon("check", "sm")}Saved</span><button class="tb" data-act="upd-undo" data-id="${it.id}">Undo</button></div>`;
      else if (r.checked) ctl = `<div class="control"><span class="meta" style="flex:1">Checked · no change</span><button class="tb quiet" data-act="upd-undo" data-id="${it.id}">Change</button></div>`;
      else ctl = `<div class="control"><div class="fld"><label for="u-${it.id}">${it.label}</label><div class="control"><span class="faint mono">₹</span><input id="u-${it.id}" class="mono" inputmode="decimal" data-upd="${it.id}" autocomplete="off"></div></div><button class="tb" data-act="upd-nochange" data-id="${it.id}" aria-label="No change for ${esc(it.name)}">No change</button></div>`;
      return `<li class="update-row"><div class="top"><span class="name">${esc(it.name)}</span>${st.privacy && !r.saved ? showBtn(k, "S3", `previous amount for ${it.name}`) : ""}</div>${was}${ctl}</li>`;
    };
    const body = `<div class="page" style="padding-bottom:8px">
      ${P() ? `<h1 class="entry-title">Update balances</h1>` : ""}
      <p style="margin-top:8px;max-width:52ch;color:var(--ink-2)">Type the latest amount, or choose “No change”. RomOS records when a balance changes, not when you check it.</p>
      ${groups.map((g) => `<section class="section">${sectionHead(g)}<ul>${items.filter((i) => i.group === g).map(rowHtml).join("")}</ul></section>`).join("")}</div>`;
    const foot = `<div class="form-foot" style="justify-content:space-between"><span><span class="meta">Net after card dues</span><br>${sv("net-u", "S3", netWorth(), "Net after card dues")}</span>${P() ? "" : `<span class="meta">${changed} changed · ${checked} checked</span>`}<button class="btn solid" data-act="upd-done">Done</button></div>`;
    if (P()) return L.phoneShell({ back: ["Money", "money"], noTools: true, right: L.privacySwitch(), body, foot, tabbar: false });
    return L.desktopShell({ title: "Update balances", headExtra: `<button class="tb" data-act="go" data-screen="money" >Back to Money</button>`, body: `<div style="max-width:680px;margin:0 auto;display:flex;flex-direction:column;min-height:100%">${body}<div style="margin-top:auto">${foot}</div></div>` });
  }
  L.on("upd-nochange", (el) => { st.updateRows[el.dataset.id] = { checked: true }; L.announce("No change. Next row"); L.render(); focusNextUpd(); });
  L.on("upd-undo", (el) => { delete st.updateRows[el.dataset.id]; L.render(); });
  L.on("upd-done", () => {
    const changed = Object.values(st.updateRows).filter((r) => r.saved != null).length, checked = Object.values(st.updateRows).filter((r) => r.checked).length;
    Object.entries(st.updateRows).forEach(([id, r]) => { if (r.saved != null) st.balances[id] = r.saved; });
    L.go("money", { keepToast: true }); L.toast({ text: `${changed} changed, ${checked} checked` }); L.render();
  });
  function focusNextUpd() { const n = document.querySelector("[data-upd]"); if (n) n.focus(); }
  document.addEventListener("keydown", (e) => {
    const t = e.target;
    if (e.key !== "Enter" || !t.dataset) return;
    if (t.dataset.upd) {
      e.preventDefault();
      const id = t.dataset.upd; const v = t.value.trim();
      const n = Number(v.replace(/[^\d.]/g, ""));
      st.updateRows[id] = v && Number.isFinite(n) ? { saved: n } : { checked: true };
      L.render(); focusNextUpd();
    } else if (t.dataset.edit) { e.preventDefault(); saveEdit(t.dataset.edit); }
    else if (t.id === "q") { e.preventDefault(); st.query = t.value; L.go(t.value ? "results" : "search"); }
  });
  document.addEventListener("input", (e) => { if (e.target.id === "q" && e.target.value && st.screen === "search") { st.query = e.target.value; L.go("results"); const q = document.getElementById("q"); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } } });

  /* ------------------------------------------------------------ 8 Documents, 9 preview */
  function docList(selId) {
    if (st.state === "loading") return `<div class="page">${L.loadingBlock("Loading documents", 7)}</div>`;
    if (st.state === "error") return `<div class="page">${L.errorLine("Documents couldn't load. Your files are unaffected.")}</div>`;
    if (st.state === "empty") return `<div class="page"><div class="empty"><p>No documents yet. Photograph an ID, policy or certificate to keep it with its number.</p><div class="actions"><button class="tb" data-act="toast" data-msg="New document">Add document</button></div></div></div>`;
    const placed = new Set(); const groups = L.DOC_GROUPS.map(([name, test]) => { const items = L.docs.filter((d) => !placed.has(d.id) && test(d)); items.forEach((d) => placed.add(d.id)); return [name, items]; });
    return `<div class="page" style="padding-top:8px">
      <section class="section">${sectionHead("Expiring or missing info", `<span>${L.docs.length} documents</span><button class="tb" data-act="toast" data-msg="Selection mode">Select</button>`)}<ul class="rows">${L.expiring.map((d) => L.docRow(d, { selected: d.id === selId })).join("")}</ul></section>
      ${groups.map(([name, items]) => `<section class="section">${sectionHead(name, `${items.length}`)}<ul class="rows">${items.map((d) => L.docRow(d, { selected: d.id === selId })).join("")}</ul></section>`).join("")}
    </div>`;
  }
  function documents() {
    if (P()) return L.phoneShell({ title: "Documents", add: "Add document", body: vaultHead("Filter documents  #tag", "Documents") + docList() });
    const pane = st.state === "default" ? `<div class="pane-pad"><p class="crumb">Vault › Documents</p><h2 class="entry-title" style="margin-top:4px">25 documents</h2>
      <p style="margin-top:10px;max-width:46ch;color:var(--ink-2)">2 expire in the next 60 days: Health Insurance on 29 Dec and Rent Agreement on 13 Jan. Select a document to see its number, files and sharing.</p>
      <div class="entry" style="margin-top:22px">${field("Identity", "6 documents")}${field("Education", "3 documents")}${field("Health & insurance", "5 documents")}${field("Other", "11 documents")}${field("Vehicle papers", "None yet", `<button class="tb" data-act="toast" data-msg="Vehicles">Open Vehicles</button>`)}</div>
      <div class="actions" style="margin-top:14px;column-gap:20px"><button class="btn outline" data-act="toast" data-msg="New document">Add document</button><button class="tb" data-act="toast" data-msg="Selection mode">Select documents</button></div></div>` : "";
    return L.desktopShell({ title: "Documents", headExtra: `<button class="tb" data-act="toast" data-msg="New document" >Add document</button>`, body: split(deskVaultHead("Filter documents  #tag", "Documents") + docList(), pane, 540) });
  }
  function docDetail(d) {
    const k = "doc:" + d.id;
    const shown = !st.privacy || st.reveal === k;
    const v = d.values || {};
    return `${detailHead("Vault › Documents", d.title, `${esc(d.holder)}${d.expiresOn ? ` · valid till ${longDate(d.expiresOn)}` : ""}`)}
      <div class="entry">${field("Number", sv(k, "S2", d.number, d.title + " number"), `${showBtn(k, "S2", d.title + " number")}${copyBtn("Copy", "number", d.title, d.number)}`, countdown(k, d.title + " number"))}</div>
      <figure style="margin:0"><div class="preview-frame">
        <div class="facsimile" aria-label="${esc(d.title)}, page 1 preview"><div class="photo"></div><div class="lines"><span>${esc(d.title)}</span><span class="sk" style="width:70%"></span><span class="sk" style="width:55%"></span><span class="sk" style="width:62%"></span><span class="num" data-sv="${k}">${shown ? esc(d.number) : "•••• " + L.last4(d.number)}</span></div></div>
        <span style="position:absolute;left:8px;top:8px;font:500 10.5px/1.2 system-ui;color:#fff;background:#6b6b6b;padding:2px 6px;border-radius:3px">Illustrative file · the sample data has none</span>
      </div>
      <figcaption class="thumbs"><button class="thumb" aria-current="true" aria-label="Page 1">1</button><button class="thumb" aria-label="Page 2">2</button><span class="meta" style="margin-left:auto">2 files</span></figcaption></figure>
      <div class="actions" style="margin-top:6px;column-gap:18px"><button class="btn outline" data-act="toast" data-msg="Share ${esc(d.title)}">${icon("share-2", "sm")}Share…</button><button class="tb" data-act="toast" data-msg="Full screen viewer">Open full screen</button><button class="tb" data-act="toast" data-msg="Downloading">Download</button></div>
      <div style="margin-top:18px">
        ${disclose("Sharing", "No active links")}
        ${disclose("Details", st.privacy ? "Holder, date of birth, place of birth · hidden" : `${esc(d.holder)} · ${esc(v.placeOfBirth || "")}`)}
        ${disclose("Dates & issuer", `${d.issuedOn ? "Issued " + shortDate(d.issuedOn) + " " + d.issuedOn.slice(0, 4) + " · " : ""}${esc(d.issuer)}`)}
        ${disclose("Tags", (d.tags || []).map((t) => "#" + t).join(" "))}
        ${disclose("Related items", "None")}
      </div>`;
  }
  function preview() {
    const d = L.docs.find((x) => x.id === st.sel) || L.docs.find((x) => x.type === "passport");
    const body = st.state === "loading" ? `<div class="page">${L.loadingBlock("Loading document", 4)}</div>` : `<div class="${P() ? "page" : "pane-pad"}">${docDetail(d)}</div>`;
    if (P()) return L.phoneShell({ back: ["Documents", "documents"], noTools: true, right: phoneDetailTools(), body });
    return L.desktopShell({ title: "Documents", headExtra: `<button class="tb" data-act="toast" data-msg="New document" >Add document</button>`, body: split(deskVaultHead("Filter documents  #tag", "Documents") + docList(d.id), body, 540) });
  }

  /* ------------------------------------------------------------ 10 Add / edit: new login */
  function loginForm() {
    const err = st.state === "error";
    const pk = "form-pw";
    const masked = st.reveal !== pk;
    return `<form class="form" data-form="login" novalidate>
      ${err ? `<p class="error-line" role="alert" style="border:0;padding:4px 0 0">${icon("circle-alert")}<span>2 things to fix before saving.</span></p>` : ""}
      <div class="fld ${err ? "invalid" : ""}"><label for="f-site">Website or app</label><div class="control"><input id="f-site" value="${err ? "" : "netflix.com"}" autocomplete="off" ${err ? 'aria-invalid="true" aria-describedby="e-site"' : ""} class="${err ? "force-focus-target" : ""}"></div>${err ? `<p class="err" id="e-site">${icon("circle-alert", "sm")}Add a website or a name.</p>` : `<span class="hint">Saved as Netflix, in Other.</span>`}</div>
      <div class="fld ${err ? "invalid" : ""}"><label for="f-pw">Password</label><div class="control"><input id="f-pw" class="mono ${masked ? "masked-input" : ""}" value="${err ? "" : "Tq7#vR2m!Lp9xWc4"}" autocomplete="new-password" ${err ? 'aria-invalid="true" aria-describedby="e-pw"' : ""}><button type="button" class="tb" data-act="reveal" data-key="${pk}" aria-pressed="${!masked}" aria-label="Show password">Show</button><button type="button" class="tb quiet" data-act="toast" data-msg="Pasted">Paste</button><button type="button" class="tb" data-act="toast" data-msg="Generated a 16-character password">Generate</button></div>
        ${err ? `<p class="err" id="e-pw">${icon("circle-alert", "sm")}Add a password, or generate one.</p>` : `<span class="strength">Strength<span class="bar" aria-hidden="true"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i></span>strong · 16 characters</span>`}</div>
      <div class="fld"><label for="f-user">Username</label><div class="control"><input id="f-user" value="${err ? "" : "sample.personal@example.com"}" autocomplete="off"><button type="button" class="tb quiet" data-act="toast" data-msg="Pick from saved emails and mobiles">Saved</button></div>${err ? "" : ""}<span class="hint">Use <button type="button" class="tb" style="min-height:24px" data-act="toast" data-msg="Filled">sample.personal@example.com</button> from your profile</span></div>
      <div class="fld"><label for="f-name">Name</label><div class="control"><input id="f-name" value="${err ? "" : "Netflix"}"></div></div>
      <div class="fld"><label for="f-cat">Category</label><div class="control"><select id="f-cat"><option>Other</option><option>Social</option><option>Email</option><option>Work</option><option>Banking</option><option>Shopping</option></select></div></div>
      <label class="check"><input type="checkbox"> Pin to Home</label>
      ${disclose("Recovery, notes, custom fields", "Optional")}
    </form>`;
  }
  function form() {
    const body = `<div class="page">${P() ? `<h1 class="entry-title">New login</h1>` : `<p class="crumb">Vault › Passwords</p><h2 class="entry-title" style="margin-top:4px">New login</h2>`}${loginForm()}</div>`;
    const foot = `<div class="form-foot"><button class="btn solid ${P() ? "wide" : ""}" data-act="save-login">Save login</button>${P() ? "" : `<button class="tb quiet" data-act="go" data-screen="password">Cancel</button>`}</div>`;
    if (P()) return L.phoneShell({ back: ["Cancel", "home"], noTools: true, right: L.privacySwitch(), body, foot, tabbar: false });
    return L.desktopShell({ title: "Passwords", headExtra: `<span ></span>`, body: split(passwordList(null), `<div style="display:flex;flex-direction:column;min-height:100%"><div style="flex:1">${body}</div>${foot}</div>`, 540) });
  }
  L.on("save-login", () => {
    const site = document.getElementById("f-site"), pw = document.getElementById("f-pw");
    if (!site.value.trim() || !pw.value.trim()) { st.state = "error"; L.writeHash(); L.render(); document.getElementById("f-site").focus(); return; }
    L.go("password", { set: { sel: "sample-pw-netflix" } }); L.toast({ text: "Netflix saved" }); L.render();
  });

  /* ------------------------------------------------------------ 11 Privacy mode (bank account detail) */
  function bankDetailVault(b) {
    const k = "acct:" + b.id, uk = "upi:" + b.id, ck = "cust:" + b.id, ak = "amt:" + b.id;
    return `${detailHead("Vault › Bank accounts", b.bankName, `${esc(b.type)} account${b.primary ? " · Primary" : ""}`)}
      <div class="entry">
        ${field("Account no.", sv(k, "S2", groupNum(b.accountNumber), "Account number"), `${showBtn(k, "S2", "account number")}${copyBtn("Copy", "account number", b.bankName, b.accountNumber)}`, countdown(k, "account number"))}
        ${field("IFSC", `<span class="mono">${esc(b.ifsc)}</span>`, copyBtn("Copy", "IFSC", b.bankName, b.ifsc))}
        ${field("Holder", esc(b.holder), copyBtn("Copy", "holder", b.bankName, b.holder))}
        ${field("UPI ID", sv(uk, "S2", b.upiId, "UPI ID"), `${showBtn(uk, "S2", "UPI ID")}${copyBtn("Copy", "UPI ID", b.bankName, b.upiId)}`, countdown(uk, "UPI ID"))}
      </div>
      <div class="actions" style="margin-top:10px;column-gap:18px">${copyBtn("Copy all details", "all details", b.bankName, `${b.bankName}\n${b.holder}\n${b.accountNumber}\n${b.ifsc}\n${b.upiId}`)}<button class="tb quiet" data-act="toast" data-msg="Share details">Share details</button></div>
      <div class="entry" style="margin-top:16px">
        ${field("Balance", sv(ak, "S3", st.balances[b.id] ?? b.balance, "Balance"), `${st.privacy ? showBtn(ak, "S3", "balance") : ""}<button class="tb" data-act="go" data-screen="money">Update</button>`, `<span class="meta">Changed today</span>${countdown(ak, "balance")}`)}
        ${field("Customer ID", sv(ck, "S2", b.customerId, "Customer ID"), `${showBtn(ck, "S2", "customer ID")}${copyBtn("Copy", "customer ID", b.bankName, b.customerId)}`, countdown(ck, "customer ID"))}
      </div>
      <div style="margin-top:14px">${disclose("Linked cards", "1 debit card")}${disclose("Branch", esc(b.branch) + " · MICR, SWIFT not added")}${disclose("Account info", "Nominee, opened " + shortDate(b.openedOn) + " " + b.openedOn.slice(0, 4))}</div>`;
  }
  function privacy() {
    const b = L.banks.find((x) => x.id === st.sel) || L.banks[0];
    const body = `<div class="${P() ? "page" : "pane-pad"}">${bankDetailVault(b)}</div>`;
    if (P()) return L.phoneShell({ back: ["Bank accounts", "documents"], noTools: true, right: `${L.privacySwitch()}<button class="icon-btn" data-act="toast" data-msg="More: Edit, Make primary, Delete" aria-label="More actions">${icon("ellipsis")}</button>`, body });
    const list = `${deskVaultHead("Filter bank accounts", "Bank accounts")}<div class="page" style="padding-top:8px"><section class="section">${sectionHead("Bank accounts", `${L.banks.length}`)}<ul class="rows">${L.banks.map((x) => L.bankRow(x, { selected: x.id === b.id })).join("")}</ul></section></div>`;
    return L.desktopShell({ title: "Bank accounts", headExtra: `<button class="tb" data-act="toast" data-msg="New bank account" >Add bank account</button>`, body: split(list, body, 540) });
  }

  /* ------------------------------------------------------------ 12 Settings, Danger zone, erase page */
  const COUNTS = () => [["Passwords", L.passwords.length], ["Cards", L.credit.length + L.debit.length], ["Bank accounts", L.banks.length], ["Documents", L.docs.length], ["Notes", L.D.notes.length], ["Bills and dates", L.D.reminders.length], ["Vehicles", L.D.vehicles.length], ["Wallets, cash and investments", L.holdings.length]];
  const itemTotal = () => COUNTS().reduce((s, [, n]) => s + n, 0);
  function dataSection() {
    return `<p class="crumb">Settings</p><h2 class="entry-title" style="margin-top:4px">Data &amp; backup</h2>
      <section class="section">${sectionHead("Backup")}
        ${field("Export backup", `<span class="meta">An encrypted file you keep. Needs your master password.</span>`, `<button class="tb" data-act="toast" data-msg="Export backup">Export</button>`)}
        ${field("Restore backup", `<span class="meta">Add items from a backup file, or replace this vault.</span>`, `<button class="tb" data-act="toast" data-msg="Restore backup">Restore</button>`)}
      </section>
      <section class="section">${sectionHead("Storage")}
        ${field("In this vault", `<span class="mono">${itemTotal()}</span> items · <span class="mono">0</span> files`, "")}
        ${field("Sample data", `<span class="meta">Fictional items for trying RomOS.</span>`, `<button class="tb" data-act="toast" data-msg="Sample data is already added">Add sample data</button>`)}
      </section>
      <section class="danger-zone">${sectionHead("Danger zone")}
        <div class="field"><span class="k" style="color:var(--ink)">Erase vault data</span><span class="v meta">Permanently erases every item and file on all your devices. Your profile, emails &amp; phones and preferences are kept.</span><span class="acts"><button class="tb danger" data-act="erase-open">Erase vault data…</button></span></div>
        <div class="field"><span class="k" style="color:var(--ink)">Delete account</span><span class="v meta">Deletes your account and everything in it. Nothing is kept.</span><span class="acts"><button class="tb danger" data-act="toast" data-msg="Delete account opens a page like Erase vault data">Delete account…</button></span></div>
      </section>`;
  }
  function erasePage() {
    const err = st.state === "erase-error";
    if (st.state === "erased") return `<h2 class="entry-title">Your vault is empty</h2><p style="margin-top:10px;max-width:46ch">${itemTotal()} items were erased on every device. Your profile, emails &amp; phones and preferences were kept.</p><div class="actions" style="margin-top:16px"><button class="btn solid" data-act="go" data-screen="home">Go to Home</button></div>`;
    return `${P() ? "" : `<p class="crumb">Settings › Data &amp; backup</p>`}<h2 class="entry-title" style="margin-top:4px">Erase vault data</h2>
      <p style="margin-top:10px;max-width:48ch">This permanently erases your vault on every device. It can't be undone.</p>
      <div class="step"><span class="n">1</span><h2>What will be erased</h2><div class="body"><div class="count-list" style="margin-top:8px">${COUNTS().map(([k, n]) => `<span>${k}</span><span>${n}</span>`).join("")}<span>Files (documents, vehicle papers, attachments)</span><span>0</span></div>
        <p class="meta" style="margin-top:8px">No share links are active. Kept: your profile, your ${L.D.contacts.length} emails &amp; phones, and your preferences.</p></div></div>
      <div class="step"><span class="n">2</span><h2>Back it up first</h2><div class="body"><p class="meta" style="margin-top:4px">Optional. The backup file is the only way to get this data back.</p><button class="tb" data-act="toast" data-msg="Export backup opens as a dialog over this page">Export backup</button></div></div>
      <div class="step"><span class="n">3</span><h2><label for="e-pw">Master password</label></h2><div class="body"><div class="fld ${err ? "invalid" : ""}" style="padding-top:4px"><div class="control"><input id="e-pw" type="password" autocomplete="current-password" ${err ? 'aria-invalid="true" aria-describedby="e-pw-err"' : ""}><button type="button" class="tb" data-act="toast" data-msg="Shown" aria-label="Show master password">Show</button></div>${err ? `<p class="err" id="e-pw-err">${icon("circle-alert", "sm")}Enter your master password.</p>` : ""}</div></div></div>
      <div class="step"><span class="n">4</span><h2><label for="e-phrase">Type ERASE to confirm</label></h2><div class="body"><div class="fld ${err ? "invalid" : ""}" style="padding-top:4px"><div class="control"><input id="e-phrase" class="mono" value="${err ? "erse" : ""}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ${err ? 'aria-invalid="true" aria-describedby="e-ph-err"' : ""}></div>${err ? `<p class="err" id="e-ph-err">${icon("circle-alert", "sm")}Type ERASE exactly. Capitals don't matter.</p>` : ""}</div></div></div>
      <div style="margin-top:26px;padding-top:14px;border-top:1px solid var(--rule)"><button class="btn destructive ${P() ? "wide" : ""}" data-act="erase-run">Erase ${itemTotal()} items</button><p class="meta" style="margin-top:8px">Checks your password and the typed word when you press it. Nothing is erased until both are right.</p></div>`;
  }
  function settings() {
    const erase = st.state.startsWith("erase");
    if (P()) {
      const body = `<div class="page">${erase ? erasePage() : dataSection()}</div>`;
      return L.phoneShell({ back: erase ? ["Cancel", "settings"] : ["Settings", "settings"], noTools: true, right: erase ? "" : `${L.privacySwitch()}`, body, tabbar: !erase });
    }
    const idx = [["Security", "Recovery key set"], ["Privacy", st.privacy ? "On" : "Off"], ["Notifications", "Card reminders on"], ["Appearance", st.theme === "dark" ? "Dark" : "Light"], ["Data & backup", ""], ["Offline", "Ready"], ["About", "Version and updates"]];
    const index = `<div class="page"><div style="padding:4px 0 14px;border-bottom:1px solid var(--ink)"><strong style="font-weight:500">Asha Rao</strong><br><span class="meta">sample.personal@example.com</span><br><span class="meta">Member since Dec 2026 · Vault ID ••••</span></div>
      <a href="#" class="index-row" data-act="toast" data-msg="My details"><span class="k">My details</span><span class="meta"></span>${icon("chevron-right", "sm")}</a>
      ${idx.map(([k, m]) => `<a href="#" class="index-row" ${k === "Data & backup" ? 'aria-current="page"' : ""} data-act="toast" data-msg="${k}"><span class="k">${esc(k)}</span><span class="meta">${m}</span>${icon("chevron-right", "sm")}</a>`).join("")}</div>`;
    return L.desktopShell({ title: "Settings", body: split(index, `<div class="pane-pad" style="max-width:720px">${erase ? erasePage() : dataSection()}</div>`, 340) });
  }
  L.on("erase-open", () => L.go("settings", { state: "erase" }));
  L.on("erase-run", () => {
    const pw = document.getElementById("e-pw").value, ph = document.getElementById("e-phrase").value.trim().toLowerCase();
    if (!pw || ph !== "erase") { st.state = "erase-error"; L.writeHash(); L.render(); document.getElementById(!pw ? "e-pw" : "e-phrase").focus(); return; }
    st.state = "erased"; L.writeHash(); L.render();
  });

  /* ------------------------------------------------------------ registration */
  L.setScreens({ unlock, home, search, results, password, money, bills, documents, preview, form, privacy, settings });
  L.setAfter(() => {
    const p = new URLSearchParams(location.hash.slice(1));
    const sc = document.getElementById("scroll");
    const anchor = p.get("scroll") || (st.screen === "bills" && !st._scrolled ? "due" : null);
    if (anchor && sc && !st._anchorDone) {
      const el = document.getElementById(anchor);
      const pane = (el && el.closest(".list-pane")) || sc;
      if (el) pane.scrollTop += el.getBoundingClientRect().top - pane.getBoundingClientRect().top - 4;
      st._anchorDone = true;
    }
    document.querySelectorAll(".chips .scrollx").forEach((s) => { const c = s.querySelector("[aria-current=page]"); if (c && s.scrollWidth > s.clientWidth) s.scrollLeft = c.offsetLeft - s.offsetLeft - 24; });
    // position the desktop Mark paid popover under its row's button
    const pop = document.querySelector(".popover[data-anchor]");
    if (pop) {
      const btn = document.querySelector(`[data-bill="${pop.dataset.anchor}"] [data-act="markpaid"]`);
      const host = document.getElementById("scroll");
      if (btn && host) { const r = btn.getBoundingClientRect(), h = host.getBoundingClientRect(); pop.style.top = r.bottom - h.top + host.scrollTop + 4 + "px"; pop.style.left = Math.max(12, r.right - h.left - 360) + "px"; }
    }
    if (st.screen === "unlock" && st.state !== "loading") { const m = document.getElementById("mp"); if (m) { m.focus({ preventScroll: true }); m.classList.add("force-focus"); } }
    if (st.focus || st.state === "error" && st.screen === "form") {
      const target = st.focus === "copy" ? document.querySelector('[data-act="copy"]') : document.querySelector(".force-focus-target") || document.getElementById(st.focus);
      if (target && !document.activeElement.closest?.(".frame")) { target.focus({ preventScroll: true }); target.classList.add("force-focus"); target.addEventListener("blur", () => target.classList.remove("force-focus"), { once: true }); }
    }
  });
  // anchor scrolling happens once per navigation
  const _go = L.go;
  window.addEventListener("hashchange", () => (st._anchorDone = false));
  L.on("go", (el) => { st._anchorDone = false; _go(el.dataset.screen, { state: el.dataset.state === "update" ? "update" : "default", set: el.dataset.id ? { sel: el.dataset.id } : {} }); });
  if (st.screen === "money" && st.state === "sheet") st.state = "default";
  const origRead = location.hash;
  L.start();
  if (st.screen === "bills" && st.state === "sheet") { st.sheet = "bill-sample-cc-hdfc"; L.render(); }
})();
