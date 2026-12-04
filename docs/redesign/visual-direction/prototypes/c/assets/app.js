/* RomOS · Direction C "Pocket" · prototype logic (plain JS, local state only, fictional sample data). */
(() => {
  'use strict';
  const D = window.ROMOS_SAMPLE;
  const IC = window.LUCIDE || {};
  const TODAY = new Date('2026-12-04T12:00:00');

  /* ---------- Screens and viewer states ---------- */
  const SCREENS = [
    ['unlock', '1 Unlock', ['default', 'loading', 'error']],
    ['home', '2 Home', ['default', 'empty', 'loading', 'error']],
    ['search', '3 Search (empty query)', ['default', 'empty', 'loading']],
    ['results', '4 Search results', ['default', 'empty', 'loading', 'error']],
    ['password', '5 Password detail', ['default', 'loading', 'error']],
    ['money', '6 Money: accounts + Update all', ['default', 'update', 'empty', 'loading', 'error']],
    ['bills', '7 Cards, Bills & dues + Mark paid', ['default', 'sheet', 'undo', 'empty', 'loading']],
    ['documents', '8 Documents library', ['default', 'empty', 'loading', 'error']],
    ['document', '9 Document preview', ['default', 'loading', 'error']],
    ['form', '10 Add / edit form', ['default', 'error']],
    ['privacy', '11 Privacy mode', ['default', 'revealed']],
    ['settings', '12 Settings + erase vault', ['default', 'data', 'erase', 'error']],
  ];
  const STATE_LABEL = { default: 'Default', empty: 'Empty', loading: 'Loading', error: 'Error', update: 'Update all page', sheet: 'Mark paid sheet open', undo: 'Undo toast', revealed: 'One value revealed + copy toast', data: 'Data & backup (Danger zone)', erase: 'Erase vault page' };

  const S = {
    screen: 'home', vp: 'phone', theme: 'light', privacy: 'on', state: 'default',
    revealed: null, revealLeft: 30, keep: false, copied: null, toasts: [], sheet: null,
    paid: {}, owedZero: {}, balances: {}, editing: null, updRows: {}, query: null, searchType: 'all',
    formErrors: null, eraseErrors: null, unlockError: false, setOpen: {},
  };

  /* ---------- Helpers ---------- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = (name, cls = '') => {
    const node = IC[name];
    if (!node) return '';
    const inner = node.map(([tag, a]) => `<${tag} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('');
    return `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${inner}</svg>`;
  };
  const inr = n => '₹' + Number(n).toLocaleString('en-IN');
  const digits = v => String(v).replace(/[\s-]/g, '');
  const last4 = v => digits(v).slice(-4);
  const days = d => Math.round((new Date(d.slice(0, 10) + 'T12:00:00') - TODAY) / 864e5);
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fdate = (d, year) => { const x = new Date(d.slice(0, 10) + 'T12:00:00'); return `${x.getDate()} ${MON[x.getMonth()]}${year ? ' ' + x.getFullYear() : ''}`; };
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
  const group4 = v => digits(v).replace(/(.{4})/g, '$1 ').trim();
  const isPhone = () => S.vp === 'phone';
  const live = msg => { const el = document.getElementById('live'); el.textContent = ''; setTimeout(() => { el.textContent = msg; }, 30); };

  /* ---------- Data derivations (display only) ---------- */
  const creds = D.credentials;
  const credById = id => creds.find(c => c.id === id);
  const CAT = { social: 'Social', email: 'Email', work: 'Work', banking: 'Banking', shopping: 'Shopping', custom: 'Other' };
  const primaryAcct = D.bankAccounts[0]; // sample data has no primary flag; F-BANK rule: first account becomes primary
  const acctById = id => D.bankAccounts.find(a => a.id === id);
  const ccById = id => D.creditCards.find(c => c.id === id);
  const docById = id => D.documents.find(d => d.id === id);
  const allCards = [...D.creditCards.map(c => ({ ...c, kind: 'Credit' })), ...D.debitCards.map(c => ({ ...c, kind: 'Debit', bankName: acctById(c.accountId).bankName }))];
  const balanceOf = a => S.balances[a.id] ?? a.balance;
  const owedOf = c => (S.owedZero[c.id] ? 0 : (S.balances[c.id] ?? c.outstanding));
  const holdingAmt = h => S.balances[h.id] ?? h.amount;
  const totals = () => {
    const inAcc = D.bankAccounts.reduce((s, a) => s + balanceOf(a), 0) + D.holdings.reduce((s, h) => s + holdingAmt(h), 0);
    const owed = D.creditCards.reduce((s, c) => s + owedOf(c), 0);
    return { inAcc, owed, net: inAcc - owed };
  };
  // Card bills: sample cards have statement day 5 / due day 25 and no recorded statement, so the last cycle (due 25 Nov) shows as overdue with "No amount yet".
  const BILLS = [
    ...D.creditCards.filter(c => c.outstanding > 0).map(c => ({ id: 'bill-' + c.id, kind: 'Card', title: c.nickname + ' bill', card: c, due: '2026-11-25', amount: null })),
    ...D.reminders.filter(r => r.bill).map(r => ({ id: 'bill-' + r.id, kind: 'Bill', title: r.title, due: r.date, amount: r.bill.amount, repeat: r.repeat })),
  ].sort((a, b) => a.due.localeCompare(b.due));
  const billBucket = b => { const n = days(b.due); return n < 0 ? 'overdue' : n <= 7 ? 'soon' : 'later'; };
  const overdueCount = () => BILLS.filter(b => billBucket(b) === 'overdue' && !S.paid[b.id]).length;
  const DATES = D.reminders.filter(r => !r.bill);
  const docGroups = () => {
    const by = ids => ids.map(docById);
    return [
      ['Identity', by(['sample-doc-aadhaar', 'sample-doc-pan', 'sample-doc-passport', 'sample-doc-driving-licence', 'sample-doc-voter-id', 'sample-doc-ration-card'])],
      ['Education', by(['sample-doc-degree', 'sample-doc-marks-10', 'sample-doc-marks-12']), 'set'],
      ['Health & insurance', by(['sample-doc-abha', 'sample-doc-ayushman', 'sample-doc-covid', 'sample-doc-health-insurance', 'sample-doc-life-insurance'])],
      ['Other', by(['sample-doc-uan', 'sample-doc-pran', 'sample-doc-eshram', 'sample-doc-gst', 'sample-doc-property', 'sample-doc-rent', 'sample-doc-birth', 'sample-doc-caste', 'sample-doc-income', 'sample-doc-domicile', 'sample-doc-marriage'])],
    ];
  };
  const DOC_TYPE = { aadhaar: 'Aadhaar', pan: 'PAN', passport: 'Passport', 'driving-license': 'Driving licence', 'voter-id': 'Voter ID', certificate: 'Certificate', marksheet: 'Marksheet', medical: 'Medical', insurance: 'Insurance', custom: 'Card' };
  const docIcon = d => ({ insurance: 'shield', medical: 'shield-check', certificate: 'file-text', marksheet: 'file-text' }[d.type] || (['aadhaar', 'pan', 'passport', 'driving-license', 'voter-id'].includes(d.type) ? 'id-card' : 'file-text'));
  const expiring = () => [
    ...D.documents.filter(d => d.expiresOn && days(d.expiresOn) >= 0 && days(d.expiresOn) <= 30).map(d => ({ id: d.id, mark: 't-doc', icon: docIcon(d), title: d.title, sub: 'Document', n: days(d.expiresOn), go: 'document' })),
    ...D.vehicles.filter(v => v.puc && v.puc.validTill && days(v.puc.validTill) <= 60).map(v => ({ id: v.id, mark: 't-vehicle', icon: 'car', title: v.nickname + ' · PUC', sub: v.registrationNumber, n: days(v.puc.validTill) })),
  ];
  const RECENT = [{ t: 'card', id: 'sample-cc-hdfc' }, { t: 'doc', id: 'sample-doc-pan' }, { t: 'login', id: 'sample-pw-hdfc' }, { t: 'login', id: 'sample-pw-netflix' }, { t: 'doc', id: 'sample-doc-passport' }]; // sample data has no accessedAt; prototype order
  const COUNTS = { passwords: creds.length, cards: allCards.length, documents: D.documents.length, bank: D.bankAccounts.length, notes: D.notes.length, contacts: D.contacts.length, dates: DATES.length, vehicles: D.vehicles.length, shared: 0 };
  const VAULT_CHIPS = [['all', 'All'], ['me', 'My details'], ['passwords', 'Passwords'], ['cards', 'Cards'], ['documents', 'Documents'], ['bank', 'Bank accounts'], ['notes', 'Notes'], ['contacts', 'Emails & phones'], ['dates', 'Dates'], ['vehicles', 'Vehicles'], ['shared', 'Shared links']];

  /* ---------- Sensitive values ---------- */
  const isOpen = (key, cls) => S.revealed === key || (cls !== 'S1' && S.privacy === 'off');
  function sv(key, cls, value, label, size = '') {
    if (isOpen(key, cls)) {
      const rev = S.revealed === key;
      return `<span class="shown${rev ? ' rev' : ''}" data-sv="${key}">${esc(cls === 'S3' ? inr(value) : value)}</span>`;
    }
    const sz = size ? ' ' + size : '';
    if (cls === 'S1') return `<span class="seal${sz}" role="img" aria-label="${esc(label)}, hidden"><span class="dots" aria-hidden="true">••••••••</span></span>`;
    if (cls === 'S2') { const l4 = last4(value); return `<span class="seal${sz}" role="img" aria-label="${esc(label)}, hidden, ends in ${l4.split('').join(' ')}"><span class="dots" aria-hidden="true">••••</span><span aria-hidden="true">${esc(l4)}</span></span>`; }
    if (cls === 'S3') return `<span class="seal${sz}" role="img" aria-label="${esc(label)}, hidden"><span aria-hidden="true">₹</span><span class="dots" aria-hidden="true">••••</span></span>`;
    return `<span class="seal${sz}" role="img" aria-label="${esc(label)}, hidden"><span class="dots" aria-hidden="true">••••</span></span>`;
  }
  const needsShow = cls => cls === 'S1' || S.privacy === 'on';
  function showBtn(key, cls, field, item, label = 'Show') {
    if (!needsShow(cls)) return '';
    const on = S.revealed === key;
    return `<button class="pill sm" data-reveal="${key}" data-field="${esc(field)}" aria-pressed="${on}" aria-label="Show ${esc(field)} for ${esc(item)}">${ic(on ? 'eye-off' : 'eye')}${label}</button>`;
  }
  function copyBtn(field, item, label, opts = {}) {
    if (opts.missing) return `<button class="pill sm" aria-disabled="true" data-missing="${esc(opts.missing + ' for ' + item)}" aria-label="${esc(opts.missing)} for ${esc(item)}">${esc(opts.missingLabel || opts.missing)}</button>`;
    const key = field + '|' + item;
    const done = S.copied === key;
    return `<button class="pill sm${done ? ' copied' : ''}${opts.cls ? ' ' + opts.cls : ''}" data-copy="${esc(field)}" data-item="${esc(item)}" aria-label="Copy ${esc(field)} for ${esc(item)}">${ic(done ? 'check' : 'copy')}${label}</button>`;
  }
  function keepLine(key, field) {
    if (S.revealed !== key) return '';
    return `<div class="keep" id="keep-${key}">${ic('timer')}<span>${S.keep ? 'Shown until you leave this screen' : `Hides in <span class="num" id="keep-n">${S.revealLeft}</span> s`}</span>${S.keep ? '' : `<button data-keep="1">Keep shown</button>`}</div>`;
  }

  /* ---------- Row builders ---------- */
  const mark = (t, icon, cls = '') => `<span class="mark ${t} ${cls}" aria-hidden="true">${ic(icon)}</span>`;
  function row({ t, icon, title, sub = '', trail = '', strips = [], go = '', cls = '', titleTag = '', label = '' }) {
    const attrs = go ? `data-go="${go}" role="link" tabindex="0" aria-label="${esc(label || title)}"` : '';
    return `<div class="row ${cls}">
      <div class="row-main${go ? '' : ' static'}" ${attrs}>${mark(t, icon)}<span class="row-text"><span class="row-title"><span class="t">${esc(title)}</span>${titleTag}</span>${sub ? `<span class="row-sub${cls.includes('wrapsub') ? ' wrap' : ''}">${sub}</span>` : ''}</span>${trail ? `<span class="row-trail">${trail}</span>` : ''}</div>
      ${strips.map(s => `<div class="strip">${s}</div>`).join('')}
    </div>`;
  }
  function loginRow(c, opts = {}) {
    const strips = [copyBtn('Username', c.name, 'Username') + copyBtn('Password', c.name, 'Password')];
    if (c.url && !isPhone()) strips[0] += `<a class="pill sm ghost" href="#" data-site="${esc(host(c.url))}" aria-label="Open site for ${esc(c.name)}">${ic('external-link')}Open site</a>`;
    else if (c.url) strips.push(`<a class="pill sm ghost" href="#" data-site="${esc(host(c.url))}" aria-label="Open site for ${esc(c.name)}">${ic('external-link')}Open site</a>`);
    return row({ t: 't-login', icon: 'key-round', title: c.name, sub: `${esc(c.username)}<span class="dot"></span>${esc(host(c.url))}`, strips, go: opts.go || 'password', cls: opts.cls || '' });
  }
  function cardRow(c, opts = {}) {
    const k = 'num-' + c.id;
    const strip = copyBtn('Card number', c.nickname, 'Number') + copyBtn('Expiry', c.nickname, `Expiry <span class="val">${esc(c.expiry)}</span>`) + `<span class="sep-v" aria-hidden="true"></span>` + copyBtn('CVV', c.nickname, 'CVV');
    return row({ t: 't-card', icon: 'credit-card', title: c.nickname, sub: `${esc(c.bankName)}<span class="dot"></span>${sv(k, 'S2', c.number, 'Card number')}<span class="dot"></span>${c.kind}`, strips: [strip], go: opts.go || 'bills', cls: opts.cls || '' });
  }
  function bankRow(a, opts = {}) {
    const k = 'acct-' + a.id;
    const strip = copyBtn('Account number', a.bankName, 'Account no.') + copyBtn('IFSC', a.bankName, 'IFSC') + copyBtn('All details', a.bankName, 'All details');
    const prim = a === primaryAcct ? '<span class="tag ok">Primary</span>' : '';
    return row({ t: 't-bank', icon: 'landmark', title: a.bankName, titleTag: prim, sub: `${esc(a.type)}<span class="dot"></span>${sv(k, 'S2', a.accountNumber, 'Account number')}`, strips: [strip], go: opts.go || 'privacy', cls: opts.cls || '' });
  }
  function docRow(d, opts = {}) {
    const k = 'doc-' + d.id;
    const n = d.expiresOn ? days(d.expiresOn) : null;
    const tag = n !== null && n <= 30 ? `<span class="tag warn">Expires in ${n} days</span>` : '';
    const strip = showBtn(k, 'S2', 'number', d.title, 'Show number') + copyBtn('Number', d.title, 'Number');
    return row({ t: 't-doc', icon: docIcon(d), title: d.title, titleTag: tag, sub: `${esc(DOC_TYPE[d.type] || 'Document')}<span class="dot"></span>${esc(d.holder)}<span class="dot"></span>${sv(k, 'S2', d.number, 'Number')}`, strips: [strip], go: 'document', cls: opts.cls || '' });
  }
  function noteRow(n) {
    const prev = S.privacy === 'on' ? 'Note hidden' : esc((n.content || '').split('\n')[0]);
    return row({ t: 't-note', icon: 'sticky-note', title: n.title, sub: prev + (n.category ? `<span class="dot"></span>${esc(n.category)}` : ''), trail: n.pinned ? `<span class="tag">${ic('pin')}Pinned</span>` : '' });
  }
  function billRow(b, opts = {}) {
    const paid = S.paid[b.id];
    const n = days(b.due);
    let when = n < 0 ? `<span class="status-danger">Overdue ${-n} days</span>` : n === 0 ? '<span class="status-warn">Due today</span>' : n <= 7 ? `<span class="status-warn">Due in ${n} days</span>` : `Due ${fdate(b.due)}`;
    if (paid) when = 'Paid today';
    const amt = b.amount == null ? 'No amount yet' : sv('bill-' + b.id, 'S3', b.amount, 'Amount');
    const sub = `<span class="tag">${b.kind}</span>${amt}<span class="dot"></span>${when}`;
    const trail = paid ? `<span class="tag ok">${ic('check')}Paid</span>` : `<button class="pill sm tint" data-markpaid="${b.id}" aria-label="Mark paid: ${esc(b.title)}">${ic('check')}Mark paid</button>`;
    return row({ t: b.kind === 'Card' ? 't-card' : 't-date', icon: b.kind === 'Card' ? 'credit-card' : 'receipt', title: b.title, sub, trail, cls: 'wrapsub ' + (paid ? 'done ' : '') + (opts.cls || ''), go: opts.go || '' });
  }
  const moreRow = (label, go = '') => `<div class="more" ${go ? `data-go="${go}"` : ''} role="link" tabindex="0">${esc(label)}${ic('chevron-right')}</div>`;

  /* ---------- Shell pieces ---------- */
  function privacySwitch() {
    const on = S.privacy === 'on';
    return `<button class="switch" role="switch" aria-checked="${on}" data-privacy="1" aria-label="Privacy mode">${ic(on ? 'eye-off' : 'eye')}<span>${on ? 'Privacy on' : 'Privacy off'}</span><span class="track" aria-hidden="true"></span></button>`;
  }
  const avatarBtn = () => `<button class="avatar-btn" data-go="settings" aria-label="Account menu, Asha Rao"><span class="avatar">AR</span></button>`;
  const syncBtn = () => `<button class="icon-btn" aria-label="Sync: up to date">${ic('cloud-check')}</button>`;
  function tabbar(active) {
    const n = overdueCount();
    const tabs = [['home', 'Home', 'house'], ['vault', 'Vault', 'vault'], ['money', 'Money', 'wallet'], ['search', 'Search', 'search']];
    const go = { home: 'home', vault: 'documents', money: 'money', search: 'search' };
    return `<nav class="tabbar" aria-label="Main">${tabs.map(([id, l, i]) => `<a href="#" class="tab" data-go="${go[id]}" ${active === id ? 'aria-current="page"' : ''} aria-label="${l}${id === 'home' && n ? `, ${n} overdue bills` : ''}"><span class="ind">${ic(i)}</span>${l}${id === 'home' && n ? `<span class="badge" aria-hidden="true">${n}</span>` : ''}</a>`).join('')}</nav>`;
  }
  function statusbar() { return `<div class="statusbar" aria-hidden="true"><span>9:41</span><span class="sb-r"><span class="bars"><i style="height:4px"></i><i style="height:6px"></i><i style="height:8px"></i><i style="height:11px"></i></span><span class="batt"></span></span></div>`; }
  function toasts() {
    return `<div class="toasts" role="status" aria-live="polite">${S.toasts.map((t, i) => `<div class="toast"><span class="t-ic">${ic(t.icon || 'check')}</span><span class="t-body"><div class="t-title">${esc(t.title)}</div>${t.sub ? `<div class="t-sub">${esc(t.sub)}</div>` : ''}</span>${t.undo ? `<button data-undo="${i}">Undo</button>` : ''}${t.action ? `<button data-taction="${i}">${esc(t.action)}</button>` : ''}<button class="x" data-tclose="${i}" aria-label="Close">${ic('x')}</button></div>`).join('')}</div>`;
  }
  // Phone wrapper
  function phone({ tab = null, back = null, navTitle = '', navRight = '', largeTitle = '', largeRight = '', largeSub = '', content = '', footer = '', fab = '', overlay = '', alwaysTitle = false, noShell = false }) {
    const nav = `<header class="navbar${alwaysTitle ? ' always' : ''}" id="navbar">${back ? `<button class="back" data-go="${back[0]}">${ic('chevron-left')}${esc(back[1])}</button>` : syncBtn()}<span class="nav-title" aria-hidden="true">${esc(navTitle || largeTitle)}</span><span class="spacer"></span>${navRight}</header>`;
    const lt = largeTitle ? `<div class="large-title"><div><h1>${esc(largeTitle)}</h1>${largeSub ? `<div class="lt-sub">${largeSub}</div>` : ''}</div>${largeRight}</div>` : '';
    return { cls: `phone${tab ? ' has-tabs' : ''}${footer ? ' has-footer' : ''}${fab ? ' has-add' : ''}`, html: noShell ? content : `${statusbar()}<div class="scroll" id="scroll">${nav}<main class="content" id="main">${lt}${content}</main></div>${fab}${footer}${tab ? tabbar(tab) : ''}${toasts()}${overlay}<div class="home-ind" aria-hidden="true"></div>` };
  }
  function sidebar(active) {
    const n = overdueCount();
    const items = [['home', 'Home', 'house', 'home'], ['vault', 'Vault', 'vault', 'documents'], ['money', 'Money', 'wallet', 'money']];
    return `<aside class="sidebar"><div class="brand"><span class="b-mark">${ic('lock-keyhole')}</span>RomOS</div>
      <button class="side-search" data-go="search">${ic('search')}<span>Search</span><span class="kbd">Ctrl K</span></button>
      <button class="pill side-new primary">${ic('plus')}New</button>
      <nav class="side-nav" aria-label="Main">${items.map(([id, l, i, go]) => `<a href="#" class="side-item" data-go="${go}" ${active === id ? 'aria-current="page"' : ''}>${ic(i)}${l}${id === 'home' && n ? `<span class="s-badge" aria-label="${n} overdue bills">${n}</span>` : ''}</a>`).join('')}</nav>
      <div class="side-foot"><a href="#" class="side-item" data-go="settings" ${active === 'settings' ? 'aria-current="page"' : ''}>${ic('settings')}Settings</a><a href="#" class="side-item" data-go="unlock">${ic('lock')}Lock vault</a>
      <div class="side-user"><span class="avatar">AR</span><span>Asha Rao<div class="su-sub">sample.personal@example.com</div></span></div></div></aside>`;
  }
  function desktop({ nav = 'home', title = '', crumb = '', headRight = '', body = '', overlay = '', noShell = false }) {
    if (noShell) return { cls: 'desktop unlock-shell', html: body };
    return { cls: 'desktop', html: `${sidebar(nav)}<div class="main">${title ? `<header class="chead">${crumb ? `<span class="crumb">${esc(crumb)}</span>${ic('chevron-right')}` : ''}<h1>${esc(title)}</h1><span class="spacer"></span>${headRight}${privacySwitch()}<span class="sync-text">${ic('cloud-check')}Up to date</span></header>` : ''}<div class="panes">${body}</div>${toasts()}</div>${overlay}` };
  }

  /* ---------- Shared states ---------- */
  const skelRows = (n, strip = false) => `<div class="group" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<div class="sk-row"><span class="sk circle"></span><span style="flex:1;display:grid;gap:8px"><span class="sk line" style="width:${55 + (i * 13) % 35}%"></span><span class="sk line" style="width:${30 + (i * 17) % 30}%;height:10px"></span>${strip ? '<span style="display:flex;gap:8px;margin-top:4px"><span class="sk" style="width:92px;height:30px;border-radius:15px"></span><span class="sk" style="width:92px;height:30px;border-radius:15px"></span></span>' : ''}</span></div>`).join('')}</div>`;
  const loading = (label, blocks = [[2, true], [3, false]]) => `<div aria-busy="true"><span class="sr">${esc(label)}</span>${blocks.map(([n, s], i) => `<div class="ghead" aria-hidden="true"><span class="sk line" style="width:${90 + i * 30}px;height:12px"></span></div>${skelRows(n, s)}`).join('<div style="height:18px"></div>')}</div>`;
  const errorBlock = (title = 'This section couldn’t load', text = 'Your encrypted data is unaffected. Try again, or go to Home.') => `<div class="group"><div class="empty" role="alert"><div class="e-mark t-date">${ic('circle-alert')}</div><h2>${esc(title)}</h2><p>${esc(text)}</p><div class="pillrow"><button class="pill primary">${ic('refresh-cw')}Try again</button><button class="pill" data-go="home">${ic('house')}Go to Home</button></div></div></div>`;
  const emptyBlock = (t, icon, title, text, actions) => `<div class="group"><div class="empty"><div class="e-mark ${t}">${ic(icon)}</div><h2>${esc(title)}</h2><p>${esc(text)}</p>${actions ? `<div class="pillrow">${actions}</div>` : ''}</div></div>`;
  const section = (h2, inner, right = '', id = '') => `<section class="section" ${id ? `id="${id}"` : ''}><div class="h2row"><h2>${esc(h2)}</h2>${right}</div>${inner}</section>`;
  const ghead = (h3, right = '') => `<div class="ghead"><h3>${esc(h3)}</h3>${right}</div>`;

  /* ================= SCREENS ================= */

  /* 1 Unlock */
  function scrUnlock() {
    const st = S.state;
    const err = st === 'error' || S.unlockError;
    const body = st === 'loading'
      ? `<div class="unlock" aria-busy="true"><div class="u-mark">${ic('lock-keyhole')}</div><h1>Opening your vault…</h1><p class="u-who">Decrypting on this device</p><div style="margin-top:34px;display:grid;gap:12px" aria-hidden="true"><span class="sk" style="height:56px;border-radius:14px"></span><span class="sk" style="height:56px;border-radius:14px"></span><span class="sk" style="height:56px;width:70%;border-radius:14px"></span></div><div class="u-foot"><span class="spin-dots" aria-hidden="true"><i></i><i></i><i></i></span></div></div>`
      : `<div class="unlock"><div class="u-mark">${ic('lock-keyhole')}</div><h1>RomOS is locked</h1><p class="u-who">Asha Rao</p>
        <form data-form="unlock" novalidate>
          <div class="frow" style="padding:0"><label for="mp">Master password</label><div class="input${err ? ' err' : ''}"><input id="mp" type="password" autocomplete="current-password" ${err ? 'aria-invalid="true" aria-describedby="mp-err"' : ''} ${isPhone() ? '' : 'autofocus'}><button type="button" class="pill sm" aria-pressed="false" aria-label="Show master password">${ic('eye')}Show</button></div>${err ? `<div class="ferr" id="mp-err">${ic('circle-alert')}That password didn’t unlock RomOS. Check it and try again.</div>` : ''}</div>
          <button class="pill primary lg block" type="submit">${ic('lock-keyhole')}Unlock</button>
          <button class="pill ghost" type="button" style="justify-self:start">Forgot master password?</button>
        </form>
        <p class="u-foot">Finished here? <button class="pill ghost sm" style="display:inline-flex">Sign out</button></p></div>`;
    return isPhone() ? { cls: 'phone', html: statusbar() + body + toasts() + '<div class="home-ind" aria-hidden="true"></div>' } : desktop({ noShell: true, body: body + toasts() });
  }

  /* 2 Home */
  function homeQuick() {
    const pinned = [credById('sample-pw-gmail-personal'), credById('sample-pw-instagram-personal')];
    const wifi = D.notes.find(n => n.id === 'sample-nt-wifi');
    const recent = RECENT.slice(0, 3).map(r => r.t === 'card' ? cardRow({ ...ccById(r.id), kind: 'Credit' }) : r.t === 'doc' ? docRow(docById(r.id)) : loginRow(credById(r.id)));
    return ghead('Pinned', `<button class="pill ghost sm">${ic('pin')}Edit pins</button>`) +
      `<div class="group">${pinned.map(c => loginRow(c)).join('')}${noteRow(wifi)}${bankRow(primaryAcct)}</div>` +
      ghead('Recently used') + `<div class="group">${recent.join('')}</div>`;
  }
  function homeNeeds() {
    const od = BILLS.filter(b => billBucket(b) === 'overdue');
    const soon = BILLS.filter(b => billBucket(b) === 'soon');
    const ex = expiring();
    let h = '';
    if (od.length) h += ghead('Overdue and due today', `<span class="gmeta">${od.length} bills</span>`) + `<div class="group">${od.slice(0, 3).map(b => billRow(b)).join('')}${moreRow('Open Bills & dues in Money', 'bills')}</div>`;
    if (soon.length) h += ghead('Due in the next 7 days') + `<div class="group">${soon.slice(0, 3).map(b => billRow(b)).join('')}</div>`;
    if (ex.length) h += ghead('Expiring soon') + `<div class="group">${ex.map(e => row({ t: e.mark, icon: e.icon, title: e.title, sub: `${esc(e.sub)}<span class="dot"></span><span class="status-warn">Expires in ${e.n} days</span>`, trail: ic('chevron-right', 'chev'), go: e.go || '' })).join('')}</div>`;
    return h || `<div class="group"><div class="oneline">${ic('circle-check')}Nothing needs you</div></div>`;
  }
  function homeMoney() {
    const t = totals();
    return `<div class="group"><div class="headline"><div class="hl-label">Net after card dues</div><div class="hl-value">${sv('net', 'S3', t.net, 'Net after card dues', 'xl')}${showBtn('net', 'S3', 'amount', 'Net after card dues', 'Show amount')}</div><div class="hl-meta">Last changed today</div></div>
      <div class="breakdown" style="min-height:60px"><button class="pill tint" data-go="money" data-state="update">${ic('refresh-ccw')}Update balances</button><a href="#" class="pill ghost" data-go="money">Open Money${ic('chevron-right')}</a></div></div>`;
  }
  function scrHome() {
    const st = S.state;
    if (isPhone()) {
      let content;
      if (st === 'loading') content = loading('Loading Home', [[2, true], [2, false], [1, false]]);
      else if (st === 'error') content = errorBlock('Couldn’t load your vault', 'RomOS couldn’t open your vault on this device. Your encrypted data is unaffected.');
      else if (st === 'empty') content = emptyHome();
      else content = section('Quick access', homeQuick()) + section('Needs you', homeNeeds(), '', 'attention') + section('Money', homeMoney());
      return phone({ tab: 'home', largeTitle: 'Home', navRight: privacySwitch() + avatarBtn(), content, fab: st === 'default' || st === 'empty' ? `<div class="dock"><button class="pill primary lg" aria-label="Add">${ic('plus')}Add</button><span class="d-note">Note, password, card, document…</span></div>` : '' });
    }
    let body;
    if (st === 'loading') body = `<div class="pane full"><div class="cols"><div>${loading('Loading Home', [[3, true]])}</div><div>${loading('', [[3, false]])}</div></div></div>`;
    else if (st === 'error') body = `<div class="pane full"><div style="max-width:560px">${errorBlock('Couldn’t load your vault', 'RomOS couldn’t open your vault on this device. Your encrypted data is unaffected.')}</div></div>`;
    else if (st === 'empty') body = `<div class="pane full"><div style="max-width:620px">${emptyHome()}</div></div>`;
    else body = `<div class="pane full"><div class="cols"><div>${section('Quick access', homeQuick())}</div><div>${section('Needs you', homeNeeds())}${section('Money', homeMoney())}</div></div></div>`;
    return desktop({ nav: 'home', title: 'Home', body });
  }
  function emptyHome() {
    return `<div class="group"><div class="empty"><div class="e-mark t-bank">${ic('vault')}</div><h2>Your vault is empty</h2><p>Add the things you reach for most: a password, a card, an ID. They’ll show up here with one-tap copy.</p>
      <div class="pillrow"><button class="pill">${ic('key-round')}Password</button><button class="pill">${ic('credit-card')}Card</button><button class="pill">${ic('id-card')}Document</button><button class="pill">${ic('sticky-note')}Note</button></div>
      <p style="margin-top:16px"><a href="#" class="pill ghost sm" data-go="settings" data-state="data">Or add sample data in Settings</a></p></div></div>`;
  }

  /* 3 / 4 Search */
  function searchIndex() {
    return [
      ...creds.map(c => ({ type: 'Passwords', text: [c.name, c.url, c.username, CAT[c.category]].join(' '), html: () => loginRow(c) })),
      ...allCards.map(c => ({ type: 'Cards', text: [c.nickname, c.bankName, c.network, c.tier, c.number].join(' '), html: () => cardRow(c) })),
      ...D.bankAccounts.map(a => ({ type: 'Bank accounts', text: [a.bankName, a.nickname, a.type, a.ifsc, a.accountNumber, a.upiId].join(' '), html: () => bankRow(a) })),
      ...D.documents.map(d => ({ type: 'Documents', text: [d.title, d.holder, d.issuer, d.number, (d.tags || []).join(' ')].join(' '), html: () => docRow(d) })),
      ...D.notes.map(n => ({ type: 'Notes', text: [n.title, n.category, n.content].join(' '), html: () => noteRow(n) })),
      ...BILLS.map(b => ({ type: 'Bills (Money)', text: [b.title, b.kind].join(' '), html: () => billRow(b) })),
    ];
  }
  function runSearch(q) {
    const toks = q.toLowerCase().split(/\s+/).filter(Boolean);
    const groups = {};
    if (!toks.length) return groups;
    for (const e of searchIndex()) {
      const t = e.text.toLowerCase(); const td = digits(t);
      if (toks.every(k => t.includes(k) || (/^\d+$/.test(digits(k)) && td.includes(digits(k))))) (groups[e.type] = groups[e.type] || []).push(e);
    }
    return groups;
  }
  function searchField(q, autof) {
    return `<search><form class="searchbox" data-form="search" role="search"><label class="sr" for="q">Search everything</label>${ic('search')}<input id="q" type="search" placeholder="Search everything" value="${esc(q)}" autocomplete="off" ${autof ? 'data-autofocus="1"' : ''}>${q ? `<button type="button" class="clear" data-clear="1">${ic('x')}Clear</button>` : ''}</form></search>`;
  }
  function zeroState() {
    const go = [['Passwords', 'key-round', 't-login', 'password'], ['Cards', 'credit-card', 't-card', 'bills'], ['Documents', 'id-card', 't-doc', 'documents'], ['Bank accounts', 'landmark', 't-bank', 'privacy'], ['Notes', 'sticky-note', 't-note', ''], ['Money', 'wallet', 't-holding', 'money']];
    const recent = RECENT.map(r => r.t === 'card' ? cardRow({ ...ccById(r.id), kind: 'Credit' }) : r.t === 'doc' ? docRow(docById(r.id)) : loginRow(credById(r.id)));
    return section('Go to', `<div class="group">${go.map(([l, i, t, g]) => `<div class="set-row" data-go="${g}" role="link" tabindex="0">${mark(t, i, 'sm')}<span class="sr-title">${l}</span>${ic('chevron-right', 'chev')}</div>`).join('')}<div class="more">All Vault types${ic('chevron-right')}</div></div>`) +
      section('Recently used', `<div class="group">${recent.join('')}</div>`) +
      section('Commands', `<div class="group">${[['refresh-ccw', 'Update balances', 'money'], ['plus', 'Add a password', 'form'], ['key-round', 'Generate password', '']].map(([i, l, g]) => `<div class="set-row" data-go="${g}" role="link" tabindex="0">${mark('t-neutral', i, 'sm')}<span class="sr-title">${l}</span>${ic('chevron-right', 'chev')}</div>`).join('')}</div><p class="gfoot">RomOS doesn’t keep a search history.</p>`);
  }
  function resultsBlock(q) {
    if (S.state === 'loading') return `<p class="gfoot" style="padding:12px 4px">Your vault is still opening. Results appear when it’s ready.</p>` + loading('Loading results', [[3, true]]);
    if (S.state === 'error') return errorBlock('Search couldn’t run', 'Something went wrong while searching. Your data is unaffected. Try again.');
    const g = runSearch(q);
    const types = Object.keys(g);
    const total = types.reduce((s, t) => s + g[t].length, 0);
    if (!total) return `<div class="group"><div class="empty"><div class="e-mark t-neutral">${ic('search')}</div><h2>Nothing matches “${esc(q)}”</h2><p>Check the spelling, or try a name, bank, tag, last 4 digits or a word from a note.</p><div class="pillrow"><button class="pill">${ic('sticky-note')}Add “${esc(q)}” as a note</button><button class="pill" data-clear="1">${ic('x')}Clear search</button></div></div></div>`;
    const shown = S.searchType === 'all' ? types : types.filter(t => t === S.searchType);
    const chips = `<div class="chiprow wrap" role="group" aria-label="Filter results by type"><div class="scroller"><button class="chip" data-stype="all" aria-pressed="${S.searchType === 'all'}">All <span class="cnt">${total}</span></button>${types.map(t => `<button class="chip" data-stype="${esc(t)}" aria-pressed="${S.searchType === t}">${esc(t.replace(' (Money)', ''))} <span class="cnt">${g[t].length}</span></button>`).join('')}</div></div>`;
    return `${chips}<p class="sr" role="status">${total} results</p>` + shown.map(t => section(t, `<div class="group">${g[t].slice(0, 5).map(e => e.html()).join('')}${g[t].length > 5 ? moreRow(`Show all ${g[t].length} ${t.toLowerCase()}`) : ''}</div>`)).join('') +
      section('Commands', `<div class="group"><div class="set-row" role="button" tabindex="0">${mark('t-neutral', 'sticky-note', 'sm')}<span class="sr-title">Add “${esc(q)}” as a note</span></div></div>`);
  }
  function scrSearch() {
    const empty = S.state === 'empty';
    if (isPhone()) {
      let content = searchField('', true);
      if (S.state === 'loading') content += `<div style="height:18px"></div>` + loading('Loading', [[4, false]]);
      else if (empty) content += `<div style="height:22px"></div>` + emptyBlock('t-bank', 'vault', 'Your vault is empty', 'Search looks through passwords, cards, documents, notes and more once you add them.', `<button class="pill">${ic('plus')}Add a password</button><button class="pill">${ic('database')}Add sample data</button>`);
      else content += `<div style="height:6px"></div>` + zeroState();
      return phone({ tab: 'search', largeTitle: 'Search', navRight: privacySwitch() + avatarBtn(), content });
    }
    // Desktop: palette dialog over Home
    const base = scrHomeDesktopBase();
    const inner = S.state === 'loading' ? loading('Loading', [[4, false]]) : empty ? emptyBlock('t-bank', 'vault', 'Your vault is empty', 'Add something first, then search finds it by name, bank, number or tag.', `<button class="pill">${ic('plus')}Add a password</button>`) : zeroState();
    const overlay = `<div class="dialog-wrap"><div class="scrim"></div><div class="palette" role="dialog" aria-modal="true" aria-label="Search RomOS"><div class="p-top">${searchField('', true)}</div><div class="p-body">${inner}</div><div class="p-foot"><span><span class="kbd">↓</span>results</span><span><span class="kbd">→</span><span class="kbd">←</span>actions</span><span><span class="kbd">Enter</span>open / run</span><span><span class="kbd">Ctrl ⇧ C</span>copy number (never a password)</span><span><span class="kbd">Esc</span>close</span><span style="margin-left:auto">Ctrl K belongs to RomOS while it has focus</span></div></div></div>`;
    return { cls: base.cls, html: base.html + overlay };
  }
  function scrHomeDesktopBase() { const keep = S.state; S.state = 'default'; const r = scrHome(); S.state = keep; return r; }
  function scrResults() {
    const q = S.query ?? (S.state === 'empty' ? 'hdfx' : 'hdfc');
    if (isPhone()) return phone({ tab: 'search', navTitle: 'Search', navRight: privacySwitch() + avatarBtn(), content: searchField(q) + `<div style="height:4px"></div>` + resultsBlock(q) });
    const g = runSearch(q);
    const first = (g.Passwords || [])[0];
    const detail = S.state === 'default' && first ? `<div class="pane detail" role="region" aria-label="HDFC NetBanking details"><div class="detail-inner">${loginDetail(credById('sample-pw-hdfc'), 'Search › Passwords')}</div></div>` : `<div class="pane detail"></div>`;
    const list = `<div class="pane list" role="region" aria-label="Results" style="width:520px">${searchField(q)}<div style="height:2px"></div>${resultsBlock(q)}</div>`;
    return desktop({ nav: '', title: 'Search', body: list + detail });
  }

  /* 5 Password detail */
  function loginDetail(c, ctx = 'Vault › Passwords') {
    const pk = 'pw-' + c.id;
    const notes = c.notes ? (S.privacy === 'on' ? 'Hidden' : '1 line') : 'None';
    return `<div class="dhead">${mark('t-login', 'key-round', 'lg')}<div><div class="ctx">${esc(ctx)}</div><h1>${esc(c.name)}</h1><div class="dsub">${esc(host(c.url))}<span>·</span>${esc(CAT[c.category])}${c.favorite ? `<span class="tag">${ic('pin')}Pinned</span>` : ''}</div></div></div>
      <div class="group">
        <div class="field"><div class="f-body"><div class="f-label">Username · ${c.username.includes('@') ? 'Personal email' : 'User ID'}</div><div class="f-value">${esc(c.username)}</div></div><div class="f-actions">${copyBtn('Username', c.name, 'Copy')}</div></div>
        <div class="field"><div class="f-body"><div class="f-label">Password</div><div class="f-value">${sv(pk, 'S1', c.password, 'Password', 'lg')}</div><div class="f-help"><span class="tag ok">${ic('shield-check')}Strong</span> Changed ${fdate(c.passwordChangedAt || c.updatedAt, true)}</div>${keepLine(pk)}</div><div class="f-actions">${showBtn(pk, 'S1', 'password', c.name)}${copyBtn('Password', c.name, 'Copy')}</div></div>
        <div class="field"><div class="f-body"><div class="f-label">Website</div><div class="f-value">${esc(host(c.url))}</div></div><div class="f-actions">${copyBtn('Website', c.name, 'Copy')}<a href="#" class="pill sm ghost" aria-label="Open site for ${esc(c.name)}">${ic('external-link')}Open site</a></div></div>
      </div>
      <div class="group" style="margin-top:18px">
        <div class="disclose" role="button" tabindex="0" aria-expanded="false"><span class="d-title">Recovery</span><span class="d-sum">None saved</span>${ic('chevron-right')}</div>
        <div class="disclose" role="button" tabindex="0" aria-expanded="false"><span class="d-title">Custom fields</span><span class="d-sum">${(c.customFields || []).length || 'None'}</span>${ic('chevron-right')}</div>
        <div class="disclose" role="button" tabindex="0" aria-expanded="false"><span class="d-title">Notes</span><span class="d-sum">${notes}</span>${ic('chevron-right')}</div>
        <div class="disclose" role="button" tabindex="0" aria-expanded="false"><span class="d-title">Related items</span><span class="d-sum">${c.username.includes('@') ? '1 · Personal email' : 'None'}</span>${ic('chevron-right')}</div>
      </div>
      <p class="meta-line">Added ${fdate(c.createdAt, true)} · Updated ${fdate(c.updatedAt, true)}</p>`;
  }
  const samplePw = c => c.password;
  function vaultChips(active, phoneRow) {
    const items = VAULT_CHIPS.map(([id, l]) => { const n = COUNTS[id]; return { id, l, n }; }).filter(x => !phoneRow || x.n === undefined || x.n > 0);
    const chips = items.map(x => `<a href="#" class="chip" ${x.id === active ? 'aria-current="page"' : ''} data-go="${{ passwords: 'password', documents: 'documents', bank: 'privacy', cards: 'bills' }[x.id] || ''}">${esc(x.l)}${x.n !== undefined ? ` <span class="cnt">${x.n}</span>` : ''}</a>`).join('');
    if (phoneRow) return `<nav class="chiprow" aria-label="Vault types"><button class="chip fixed">${ic('layout-grid')}All types</button><div class="scroller">${chips}</div><button class="chip fixed">${ic('sliders-horizontal')}Filters · 0</button></nav>`;
    return `<nav class="chiprow wrap" aria-label="Vault types"><div class="scroller">${chips}<button class="chip fixed">${ic('sliders-horizontal')}Filters · 0</button></div></nav>`;
  }
  function filterField(type) { return `<div class="searchbox filterbox" style="margin-top:2px">${ic('list-filter')}<label class="sr" for="flt">Filter ${type}</label><input id="flt" placeholder="Filter ${type}" autocomplete="off">${isPhone() ? '' : '<span class="kbd">/</span>'}</div>`; }
  function scrPassword() {
    const c = credById('sample-pw-gmail-personal');
    const st = S.state;
    const det = st === 'loading' ? loading('Loading Gmail (Personal)', [[3, false], [4, false]]) : st === 'error' ? errorBlock() : loginDetail(c);
    if (isPhone()) return phone({ tab: 'vault', back: ['documents', 'Passwords'], navTitle: c.name, alwaysTitle: false, navRight: `<a href="#" class="pill ghost" data-go="form">Edit</a><button class="icon-btn" aria-label="More actions for ${esc(c.name)}">${ic('ellipsis')}</button>`, content: det });
    const pinned = creds.filter(x => x.favorite);
    const rest = creds.filter(x => !x.favorite).sort((a, b) => a.name.localeCompare(b.name)).slice(0, 8);
    const list = `<div class="pane list" role="region" aria-label="Passwords list">${filterField('passwords')}${vaultChips('passwords')}
      <div style="height:16px"></div>${ghead('Pinned', `<span class="gmeta">47 saved · 0 weak · 0 reused</span>`)}<div class="group">${pinned.map(x => loginRow(x, { cls: x.id === c.id ? 'selected' : '' })).join('')}</div>
      <div style="height:18px"></div>${ghead('All passwords · A')}<div class="group">${rest.map(x => loginRow(x)).join('')}</div></div>`;
    return desktop({ nav: 'vault', crumb: 'Vault', title: 'Passwords', headRight: `<button class="pill primary">${ic('plus')}Add password</button>`, body: list + `<div class="pane detail" role="region" aria-label="${esc(c.name)} details"><div class="detail-inner"><div style="display:flex;justify-content:flex-end;gap:8px;margin:-6px 0 4px"><a href="#" class="pill" data-go="form">${ic('pencil')}Edit</a><button class="pill" aria-label="More actions">${ic('ellipsis')}</button></div>${det}</div></div>` });
  }

  /* 6 / 7 Money */
  function moneyHeadline() {
    const t = totals();
    return `<div class="group"><div class="headline"><div class="hl-label">Net after card dues</div><div class="hl-value">${sv('net', 'S3', t.net, 'Net after card dues', 'xl')}${showBtn('net', 'S3', 'amount', 'Net after card dues', 'Show amount')}</div><div class="hl-meta">Last changed today</div></div>
      <div class="breakdown"><span class="b-l">In accounts, wallets and investments</span>${sv('in', 'S3', t.inAcc, 'In accounts, wallets and investments')}</div>
      <div class="breakdown"><span class="b-l">Owed on cards</span>${sv('owed', 'S3', t.owed, 'Owed on cards')}</div>
      <div class="breakdown" style="min-height:62px;justify-content:flex-start;gap:8px;flex-wrap:wrap;padding-top:8px;padding-bottom:10px"><button class="pill primary" data-state-go="update">${ic('refresh-ccw')}Update all</button><button class="pill">${ic('arrow-up-right')}Move money</button><button class="pill">${ic('plus')}Add</button></div></div>`;
  }
  function amountRow({ id, t, icon, title, sub, amount, label, go = '', extra = '', cls = '' }) {
    const editing = S.editing === id;
    const saved = S.updRows[id] === 'saved';
    const amt = `<span class="amount-col">${sv('amt-' + id, 'S3', amount, label)}</span>`;
    const trail = `${amt}${editing ? '' : `<button class="pill sm" data-update="${id}" aria-label="Update ${esc(title)} balance">${ic('pencil')}Update</button>`}`;
    let after = extra;
    if (editing) after += `<form class="inline-edit" data-form="balance" data-id="${id}"><div class="frow"><label for="nb-${id}">New balance</label><div class="input"><span class="num" style="color:var(--text-2)">₹</span><input id="nb-${id}" class="num" inputmode="decimal" autocomplete="off" data-autofocus="1"></div></div><button class="pill primary" type="submit">${ic('check')}Save</button><button class="pill" type="button" data-cancel-edit="1">Cancel</button></form>`;
    if (saved) after += `<div class="saved-line">${ic('circle-check')}Saved <button data-undo-bal="${id}">Undo</button></div>`;
    return `<div class="row wraptitle ${cls}"><div class="row-main${go ? '' : ' static'}" ${go ? `data-go="${go}" role="link" tabindex="0"` : ''}>${mark(t, icon)}<span class="row-text"><span class="row-title"><span class="t">${esc(title)}</span></span><span class="row-sub wrap">${sub}</span><span class="row-sub">Changed today</span></span><span class="row-trail">${trail}</span></div>${after}</div>`;
  }
  function moneyBills(opts = {}) {
    const buckets = [['overdue', 'Overdue'], ['soon', 'Due in the next 7 days'], ['later', 'Later']];
    let h = '';
    for (const [k, l] of buckets) {
      const list = BILLS.filter(b => billBucket(b) === k);
      if (!list.length) continue;
      h += ghead(l, k === 'overdue' ? `<span class="gmeta">${list.length}</span>` : '') + `<div class="group">${list.map(b => billRow(b, { cls: opts.sel === b.id ? 'selected' : '' })).join('')}</div>`;
    }
    h += `<div class="group" style="margin-top:18px"><div class="disclose" role="button" tabindex="0" aria-expanded="false"><span class="d-title">Completed</span><span class="d-sum">${Object.keys(S.paid).length || 'None this month'}</span>${ic('chevron-down')}</div></div>`;
    return h;
  }
  function moneyAccounts(sel) {
    return `<div class="group">${D.bankAccounts.map(a => amountRow({ id: a.id, t: 't-bank', icon: 'landmark', title: a.bankName, sub: `${esc(a.type)}${a === primaryAcct ? '<span class="dot"></span>Primary' : ''}`, amount: balanceOf(a), label: 'Balance', go: 'privacy', cls: sel === a.id ? 'selected' : '' })).join('')}</div>`;
  }
  function moneyCards(sel) {
    return `<div class="group">${D.creditCards.map(c => { const o = owedOf(c); const pct = Math.round(o / c.creditLimit * 100); return amountRow({ id: c.id, t: 't-card', icon: 'credit-card', title: c.nickname, sub: `Limit ${sv('lim-' + c.id, 'S3', c.creditLimit, 'Limit')}`, amount: o, label: 'Owed', go: 'bills', cls: sel === c.id ? 'selected' : '', extra: `<div style="padding:0 0 12px 48px;display:flex;align-items:center;gap:10px"><div class="util" aria-hidden="true"><i style="width:${S.privacy === 'on' && S.revealed !== 'util-' + c.id ? 0 : pct}%"></i></div><span style="font-size:12.5px;color:var(--text-2);white-space:nowrap">${S.privacy === 'on' ? 'Used ••%' : `Used <span class="num">${pct}%</span>`}</span></div>` }); }).join('')}</div>`;
  }
  function moneyHoldings() {
    const w = D.holdings.filter(h => h.kind === 'cash' || h.kind === 'wallet');
    const inv = D.holdings.filter(h => h.kind === 'mutual-fund' || h.kind === 'stock');
    const r = h => amountRow({ id: h.id, t: 't-holding', icon: h.kind === 'cash' ? 'banknote' : h.kind === 'wallet' ? 'wallet' : 'trending-up', title: h.name, sub: h.invested ? `Invested ${sv('inv-' + h.id, 'S3', h.invested, 'Invested')}` : (h.kind === 'cash' ? 'Cash' : 'Wallet'), amount: holdingAmt(h), label: 'Amount' });
    return [w.map(r).join(''), inv.map(r).join('')];
  }
  const secAdd = l => `<button class="pill ghost sm" aria-label="Add ${l}">${ic('plus')}Add</button>`;
  function moneyPage(focus) {
    const [w, inv] = moneyHoldings();
    return moneyHeadline() +
      section('Bills & dues', moneyBills(), secAdd('bill'), 'due') +
      section('Bank accounts', moneyAccounts(), secAdd('bank account'), 'accounts') +
      section('Credit cards', ghead('Amount owed') + moneyCards(), secAdd('credit card'), 'cards') +
      section('Wallets & cash', `<div class="group">${w}</div>`, secAdd('wallet')) +
      section('Investments', `<div class="group">${inv}</div>`, secAdd('investment'));
  }
  function updateAll() {
    const rows = [...D.bankAccounts.map(a => ({ id: a.id, title: a.bankName, sub: a.type, amount: balanceOf(a), lab: 'New balance', grp: 'Bank accounts' })),
      ...D.creditCards.map(c => ({ id: c.id, title: c.nickname, sub: 'Amount owed', amount: owedOf(c), lab: 'Amount owed', grp: 'Credit cards' })),
      ...D.holdings.map(h => ({ id: h.id, title: h.name, sub: h.kind, amount: holdingAmt(h), lab: 'New balance', grp: 'Wallets & investments' }))];
    const grps = [...new Set(rows.map(r => r.grp))];
    const fieldRow = r => { const st = S.updRows[r.id]; return `<div class="frow" style="padding-top:12px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px"><div><div style="font-weight:750;font-size:16px">${esc(r.title)}</div><div style="font-size:13.5px;color:var(--text-2);display:flex;gap:6px;align-items:center">was ${sv('was-' + r.id, 'S3', r.amount, 'Previous ' + r.lab.toLowerCase())}<span>· changed today</span></div></div>${showBtn('was-' + r.id, 'S3', 'amount', r.title, 'Show')}</div>
      ${st === 'saved' ? `<div class="saved-line" style="padding:0">${ic('circle-check')}Saved <button data-undo-bal="${r.id}">Undo</button></div>` : st === 'same' ? `<div class="saved-line" style="padding:0;color:var(--text-2)">${ic('check')}Checked · no change</div>` :
      `<form data-form="upd" data-id="${r.id}" style="display:flex;gap:8px;align-items:flex-end"><div style="flex:1;min-width:0"><label for="u-${r.id}" style="font-size:13px;font-weight:700;color:var(--text-2);display:block;margin-bottom:6px">${r.lab}</label><div class="input"><span class="num" style="color:var(--text-2)">₹</span><input id="u-${r.id}" class="num" inputmode="decimal" autocomplete="off"></div></div><button type="button" class="pill" data-nochange="${r.id}" style="height:46px">No change</button></form>`}</div>`; };
    const t = totals();
    const changed = Object.values(S.updRows).filter(v => v === 'saved').length, checked = Object.values(S.updRows).filter(v => v === 'same').length;
    const content = `<p style="color:var(--text-2);font-size:15px;line-height:21px;padding:0 4px 18px">Type the latest amount, or tap “No change”. RomOS records when a balance changes, not when you check it.</p>` +
      grps.map(g => ghead(g) + `<div class="group">${rows.filter(r => r.grp === g).map(fieldRow).join('')}</div><div style="height:18px"></div>`).join('');
    const footer = `<div class="footer-bar"><div class="fb-text"><div class="fb-label">Net after card dues</div><div>${sv('net-f', 'S3', t.net, 'Net after card dues', 'lg')}</div></div><button class="pill primary lg" data-done-upd="1">${ic('check')}Done${changed + checked ? ` · ${changed + checked}` : ''}</button></div>`;
    return { content, footer };
  }
  function bankDetail(a, ctx) {
    const k = 'acct-' + a.id, uk = 'upi-' + a.id, bk = 'amt-' + a.id;
    const debit = D.debitCards.filter(d => d.accountId === a.id);
    return `<div class="dhead">${mark('t-bank', 'landmark', 'lg')}<div><div class="ctx">${esc(ctx)}</div><h1>${esc(a.bankName)}</h1><div class="dsub">${esc(a.type)} account${a === primaryAcct ? '<span class="tag ok">Primary</span>' : ''}</div></div></div>
      <div class="group">
        <div class="field"><div class="f-body"><div class="f-label">Account number</div><div class="f-value">${sv(k, 'S2', group4(a.accountNumber), 'Account number', 'lg')}</div>${keepLine(k)}</div><div class="f-actions">${showBtn(k, 'S2', 'account number', a.bankName)}${copyBtn('Account number', a.bankName, 'Copy')}</div></div>
        <div class="field"><div class="f-body"><div class="f-label">IFSC</div><div class="f-value"><span class="shown">${esc(a.ifsc)}</span></div></div><div class="f-actions">${copyBtn('IFSC', a.bankName, 'Copy')}</div></div>
        <div class="field"><div class="f-body"><div class="f-label">Account holder</div><div class="f-value">${esc(a.holder)}</div></div><div class="f-actions">${copyBtn('Account holder', a.bankName, 'Copy')}</div></div>
        <div class="field"><div class="f-body"><div class="f-label">UPI ID</div><div class="f-value">${sv(uk, 'S2', a.upiId, 'UPI ID')}</div>${keepLine(uk)}</div><div class="f-actions">${showBtn(uk, 'S2', 'UPI ID', a.bankName)}${copyBtn('UPI ID', a.bankName, 'Copy')}</div></div>
        <div class="field" style="min-height:60px"><div class="pillrow">${copyBtn('All details', a.bankName, 'Copy all details', { cls: 'tint' })}<button class="pill sm">${ic('share-2')}Share details</button></div></div>
      </div>
      <div class="group" style="margin-top:18px">
        <div class="field"><div class="f-body"><div class="f-label">Balance</div><div class="f-value">${sv(bk, 'S3', balanceOf(a), 'Balance', 'lg')}</div><div class="f-help">Changed today</div>${keepLine(bk)}</div><div class="f-actions">${showBtn(bk, 'S3', 'balance', a.bankName)}<button class="pill sm" data-update="${a.id}">${ic('pencil')}Update</button></div></div>
        <div class="disclose" role="button" tabindex="0" aria-expanded="false"><span class="d-title">Balance history</span><span class="d-sum">${S.privacy === 'on' ? 'Hidden' : '1 entry'}</span>${ic('chevron-right')}</div>
      </div>
      <div class="group" style="margin-top:18px">
        <div class="disclose" role="button" tabindex="0" aria-expanded="false"><span class="d-title">Linked cards</span><span class="d-sum">${debit.map(d => d.nickname).join(', ') || 'None'}</span>${ic('chevron-right')}</div>
        <div class="disclose" role="button" tabindex="0" aria-expanded="false"><span class="d-title">Branch</span><span class="d-sum">${esc(a.branch)}</span>${ic('chevron-right')}</div>
        <div class="disclose" role="button" tabindex="0" aria-expanded="false"><span class="d-title">Account info</span><span class="d-sum">Customer ID, nominee</span>${ic('chevron-right')}</div>
      </div>`;
  }
  function cardDetail(c, ctx) {
    const bill = BILLS.find(b => b.card && b.card.id === c.id);
    const nk = 'num-' + c.id, ck = 'cvv-' + c.id;
    const paid = bill && S.paid[bill.id];
    const billBlock = bill ? `<div class="group" style="margin-bottom:18px"><div class="alert ${paid ? 'ok' : 'danger'}"><span class="a-ic">${ic(paid ? 'circle-check' : 'receipt')}</span><div style="flex:1"><div class="a-title">${paid ? 'Bill marked paid today' : `Bill overdue ${-days(bill.due)} days`}</div><div class="a-text">Due ${fdate(bill.due, true)} · No amount recorded for this statement</div><div class="pillrow" style="margin-top:12px">${paid ? '' : `<button class="pill primary sm" data-markpaid="${bill.id}" id="mp-anchor">${ic('check')}Mark paid</button>`}<button class="pill sm">${ic('plus')}Add bill amount</button></div></div></div></div>` : '';
    return `<div class="dhead">${mark('t-card', 'credit-card', 'lg')}<div><div class="ctx">${esc(ctx)}</div><h1>${esc(c.nickname)}</h1><div class="dsub">${esc(c.bankName)}<span>·</span>${esc(c.tier)} ${esc(c.network)}<span>·</span>Credit</div></div></div>
      ${billBlock}
      <div class="group">
        <div class="field"><div class="f-body"><div class="f-label">Card number</div><div class="f-value">${sv(nk, 'S2', group4(c.number), 'Card number', 'lg')}</div>${keepLine(nk)}</div><div class="f-actions">${showBtn(nk, 'S2', 'card number', c.nickname)}${copyBtn('Card number', c.nickname, 'Copy')}</div></div>
        <div class="field"><div class="f-body"><div class="f-label">Expiry</div><div class="f-value"><span class="shown">${esc(c.expiry)}</span></div></div><div class="f-actions">${copyBtn('Expiry', c.nickname, 'Copy')}</div></div>
        <div class="field"><div class="f-body"><div class="f-label">Name on card</div><div class="f-value">${esc(c.holder)}</div></div><div class="f-actions">${copyBtn('Name on card', c.nickname, 'Copy')}</div></div>
        <div class="field"><div class="f-body"><div class="f-label">CVV</div><div class="f-value">${sv(ck, 'S1', c.cvv, 'CVV')}</div>${keepLine(ck)}</div><div class="f-actions">${showBtn(ck, 'S1', 'CVV', c.nickname)}${copyBtn('CVV', c.nickname, 'Copy')}</div></div>
      </div>
      <div class="group" style="margin-top:18px">
        <div class="field"><div class="f-body"><div class="f-label">Owed</div><div class="f-value">${sv('amt-' + c.id, 'S3', owedOf(c), 'Owed', 'lg')}<span style="color:var(--text-2);font-size:14px;font-weight:600">of ${sv('lim-' + c.id, 'S3', c.creditLimit, 'Limit')}</span></div><div class="f-help">Changed today</div></div><div class="f-actions">${showBtn('amt-' + c.id, 'S3', 'owed', c.nickname)}<button class="pill sm">${ic('pencil')}Update</button></div></div>
        <div class="disclose" role="button" tabindex="0"><span class="d-title">Billing</span><span class="d-sum">Statement on ${c.statementDay}th, due ${c.dueDay}th</span>${ic('chevron-right')}</div>
        <div class="disclose" role="button" tabindex="0"><span class="d-title">Bill history</span><span class="d-sum">None yet</span>${ic('chevron-right')}</div>
      </div>`;
  }
  function markPaidPanel(b) {
    const c = b.card;
    return `<div class="sheet-head"><h2 id="mp-title">Record payment</h2><button class="icon-btn" data-close-sheet="1" aria-label="Close">${ic('x')}</button></div>
      <p class="s-sub">${esc(c ? c.nickname : b.title)} · due ${fdate(b.due)}. No statement amount is recorded, so enter what you paid.</p>
      <form data-form="markpaid" data-id="${b.id}"><div class="group">
        <div class="frow"><label for="mp-amt">Amount paid</label><div class="input"><span class="num" style="color:var(--text-2)">₹</span><input id="mp-amt" class="num" inputmode="decimal" value="${S.privacy === 'on' ? '' : (c ? owedOf(c) : b.amount)}" placeholder="${S.privacy === 'on' ? 'Amount owed (hidden)' : ''}" autocomplete="off"></div>${S.privacy === 'on' ? `<div class="fhelp">Prefilled from amount owed. Privacy is on, so it stays hidden until you type.</div>` : ''}</div>
        <div class="frow"><label for="mp-date">Paid on</label><div class="input"><input id="mp-date" value="Today, 4 Dec 2026"></div></div>
        <div class="checkrow" role="checkbox" aria-checked="true" tabindex="0" data-owed0="1"><span class="cbox on">${ic('check')}</span><span><span style="font-weight:700">Also set amount owed to ₹0</span><div style="font-size:13.5px;color:var(--text-2);margin-top:2px">Use this when you paid the full amount owed.</div></span></div>
      </div>
      <div style="display:flex;gap:10px;margin-top:16px"><button type="button" class="pill lg" data-close-sheet="1" style="flex:1">Cancel</button><button class="pill primary lg" type="submit" style="flex:2">${ic('check')}Mark paid</button></div></form>`;
  }
  function scrMoney() {
    const st = S.state;
    const phoneV = isPhone();
    if (st === 'update') {
      const u = updateAll();
      if (phoneV) return phone({ back: ['money', 'Money'], navTitle: 'Update balances', largeTitle: 'Update balances', navRight: `<button class="pill ghost" data-done-upd="1">Done</button>`, content: u.content, footer: u.footer });
      const footer = u.footer.replace('class="footer-bar"', 'class="footer-bar" style="position:static;padding:14px 28px"');
      return desktop({ nav: 'money', crumb: 'Money', title: 'Update balances', body: `<div style="flex:1;display:flex;flex-direction:column;min-height:0"><div class="pane full"><div style="max-width:620px">${u.content}</div></div>${footer}</div>` });
    }
    let content;
    if (st === 'loading') content = loading('Loading Money', [[1, false], [4, false], [3, false]]);
    else if (st === 'error') content = errorBlock();
    else if (st === 'empty') content = emptyBlock('t-holding', 'wallet', 'See your money in one place', 'Add a bank account or wallet to track balances and what you owe on cards. Bills you add show up here too.', `<button class="pill primary">${ic('landmark')}Add bank account</button><button class="pill">${ic('wallet')}Add wallet</button>`);
    if (phoneV) {
      if (!content) content = moneyPage();
      return phone({ tab: 'money', largeTitle: 'Money', navRight: privacySwitch() + avatarBtn(), content, anchor: st === 'default' ? 'accounts' : '' , ...{} });
    }
    if (content) return desktop({ nav: 'money', title: 'Money', body: `<div class="pane full"><div style="max-width:620px">${content}</div></div>` });
    const [w, inv] = moneyHoldings();
    const list = `<div class="pane list" id="mlist">${moneyHeadline()}${section('Bills & dues', moneyBills(), secAdd('bill'), 'due')}${section('Bank accounts', moneyAccounts(primaryAcct.id), secAdd('bank account'), 'accounts')}${section('Credit cards', moneyCards(), secAdd('credit card'))}${section('Wallets & cash', `<div class="group">${w}</div>`)}${section('Investments', `<div class="group">${inv}</div>`)}</div>`;
    return desktop({ nav: 'money', title: 'Money', headRight: '', body: list + `<div class="pane detail" role="region" aria-label="HDFC Bank details"><div class="detail-inner">${bankDetail(primaryAcct, 'Money › Bank accounts')}</div></div>` });
  }
  function scrBills() {
    const st = S.state;
    const cc = ccById('sample-cc-hdfc');
    const bill = BILLS.find(b => b.card && b.card.id === cc.id);
    const sheetOpen = S.sheet || st === 'sheet';
    const sheetBill = BILLS.find(b => b.id === (S.sheet || bill.id));
    if (isPhone()) {
      let content;
      if (st === 'loading') content = loading('Loading Bills & dues', [[2, false], [4, false]]);
      else if (st === 'empty') content = moneyHeadline() + section('Bills & dues', emptyBlock('t-date', 'receipt', 'No bills due', 'Card bills appear here from each card’s billing days. Add other bills, like rent or electricity, to see every due date in one list.', `<button class="pill primary">${ic('plus')}Add bill</button>`), '', 'due');
      else content = moneyHeadline() + section('Bills & dues', moneyBills(), secAdd('bill'), 'due') + section('Credit cards', ghead('Amount owed') + moneyCards(), secAdd('credit card'), 'cards') + section('Bank accounts', moneyAccounts(), '', 'accounts');
      const overlay = sheetOpen ? `<div class="scrim" data-close-sheet="1"></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="mp-title"><div class="grabber" aria-hidden="true"></div>${markPaidPanel(sheetBill)}</div>` : '';
      return phone({ tab: 'money', largeTitle: 'Money', navRight: privacySwitch() + avatarBtn(), content, overlay, anchor: st === 'loading' ? '' : 'due' });
    }
    if (st === 'loading') return desktop({ nav: 'money', title: 'Money', body: `<div class="pane list">${loading('Loading', [[2, false], [4, false]])}</div><div class="pane detail">${loading('', [[4, false]])}</div>` });
    if (st === 'empty') return desktop({ nav: 'money', title: 'Money', body: `<div class="pane list">${moneyHeadline()}${section('Bills & dues', emptyBlock('t-date', 'receipt', 'No bills due', 'Card bills appear here from each card’s billing days. Add other bills to see every due date in one list.', `<button class="pill primary">${ic('plus')}Add bill</button>`))}</div><div class="pane detail"></div>` });
    const list = `<div class="pane list" id="mlist">${moneyHeadline()}${section('Bills & dues', moneyBills({ sel: bill.id }), secAdd('bill'), 'due')}${section('Credit cards', ghead('Amount owed') + moneyCards(cc.id), secAdd('credit card'), 'cards')}</div>`;
    const pop = sheetOpen ? `<div class="popover" role="dialog" aria-modal="false" aria-labelledby="mp-title" style="left:${252 + 424 + 32}px;top:318px">${markPaidPanel(sheetBill)}</div>` : '';
    return desktop({ nav: 'money', title: 'Money', body: list + `<div class="pane detail" role="region" aria-label="${esc(cc.nickname)} details"><div class="detail-inner">${cardDetail(cc, 'Money › Credit cards')}</div></div>`, overlay: pop });
  }

  /* 8 / 9 Documents */
  function docsList(selId) {
    const ex = D.documents.filter(d => d.expiresOn && days(d.expiresOn) <= 30);
    let h = ghead('Expiring or missing info', `<button class="pill ghost sm">${ic('square-check')}Select</button>`) + `<div class="group">${ex.map(d => docRow(d, { cls: d.id === selId ? 'selected' : '' })).join('')}</div>`;
    for (const [name, list, kind] of docGroups()) {
      h += `<div style="height:18px"></div>` + ghead(name, `<span class="gmeta">${list.length}</span>`);
      if (kind === 'set') h += `<div class="group">${row({ t: 't-doc', icon: 'folder-open', title: 'Education', sub: `Set<span class="dot"></span>${list.length} documents<span class="dot"></span>${esc(list.map(d => d.title.replace(' Certificate', '').replace(' Marksheet', '')).join(', '))}`, trail: ic('chevron-down', 'chev'), go: '' })}</div>`;
      else h += `<div class="group">${list.map(d => docRow(d, { cls: d.id === selId ? 'selected' : '' })).join('')}</div>`;
    }
    return h;
  }
  function scrDocuments() {
    const st = S.state;
    let content;
    if (st === 'loading') content = loading('Loading documents', [[1, true], [4, true]]);
    else if (st === 'error') content = errorBlock();
    else if (st === 'empty') content = emptyBlock('t-doc', 'id-card', 'No documents yet', 'Photograph an ID, policy or certificate to keep it with its number. Copy or read the number out whenever you need it.', `<button class="pill primary">${ic('plus')}Add document</button><button class="pill">${ic('scan-line')}Scan with camera</button>`);
    const chrome = filterField('documents') + vaultChips('documents', isPhone()) + `<div style="height:18px"></div>`;
    if (isPhone()) return phone({ tab: 'vault', largeTitle: 'Documents', navTitle: 'Documents', navRight: `<button class="pill primary sm" aria-label="Add document">${ic('plus')}Add</button>` + privacySwitch() + avatarBtn(), content: chrome + (content || docsList()) });
    const passport = docById('sample-doc-passport');
    const detail = content ? `<div class="pane detail"></div>` : `<div class="pane detail" role="region" aria-label="Passport details"><div class="detail-inner">${docDetail(passport)}</div></div>`;
    return desktop({ nav: 'vault', crumb: 'Vault', title: 'Documents', headRight: `<button class="pill primary">${ic('plus')}Add document</button>`, body: `<div class="pane list" role="region" aria-label="Documents list">${chrome}${content || docsList(passport.id)}</div>${detail}` });
  }
  function docDetail(d) {
    const k = 'doc-' + d.id;
    const dob = 'dob-' + d.id, pob = 'pob-' + d.id;
    const v = d.values || {};
    return `<div class="dhead">${mark('t-doc', docIcon(d), 'lg')}<div><div class="ctx">Vault › Documents</div><h1>${esc(d.title)}</h1><div class="dsub">${esc(d.holder)}<span>·</span>${d.expiresOn ? `Valid till ${fdate(d.expiresOn, true)}` : 'No expiry'}</div></div></div>
      <div class="group">
        <div class="field"><div class="f-body"><div class="f-label">Passport number</div><div class="f-value">${sv(k, 'S2', d.number, 'Passport number', 'lg')}</div>${keepLine(k)}</div><div class="f-actions">${showBtn(k, 'S2', 'number', d.title)}${copyBtn('Number', d.title, 'Copy')}</div></div>
        <div class="field" style="display:block;padding-bottom:14px"><div class="f-label" style="margin-bottom:10px">Preview</div>
          <div class="docface" role="img" aria-label="Document face: ${esc(d.title)}, ${esc(d.holder)}, number ${isOpen(k, 'S2') ? esc(d.number) : 'hidden'}">
            <div class="df-top"><span>${esc(DOC_TYPE[d.type])}</span>${ic('id-card')}</div>
            <div class="df-holder">${esc(d.holder)}</div>
            <div class="df-grid"><div><div class="k">Number</div><div class="v">${sv(k, 'S2', d.number, 'Passport number')}</div></div><div><div class="k">Valid till</div><div class="v num">${d.expiresOn ? fdate(d.expiresOn, true) : '—'}</div></div><div><div class="k">Issued at</div><div class="v">${esc(d.issuer)}</div></div><div><div class="k">Date of birth</div><div class="v">${sv(dob, 'S4', v.dob ? fdate(v.dob, true) : '', 'Date of birth')}</div></div></div>
          </div>
          <div class="fhelp" style="margin-top:12px">${ic('file-image')}No photos or PDFs attached yet. The face above is built from the saved details.</div>
          <div class="pillrow" style="margin-top:12px"><button class="pill sm">${ic('file-plus')}Add photo or PDF</button><button class="pill sm" aria-disabled="true" aria-label="Open full screen: add a file first">${ic('maximize-2')}Open full screen</button><button class="pill sm" aria-disabled="true" aria-label="Share: add a file first">${ic('share-2')}Share…</button></div>
          <div class="fhelp">Open full screen and Share need a file.</div>
        </div>
      </div>
      <div class="group" style="margin-top:18px">
        <div class="field"><div class="f-body"><div class="f-label">Date of birth</div><div class="f-value">${sv(dob, 'S4', v.dob ? fdate(v.dob, true) : '', 'Date of birth')}</div></div><div class="f-actions">${showBtn(dob, 'S4', 'date of birth', d.title)}</div></div>
        <div class="field"><div class="f-body"><div class="f-label">Place of birth</div><div class="f-value">${sv(pob, 'S4', v.placeOfBirth || '', 'Place of birth')}</div></div><div class="f-actions">${showBtn(pob, 'S4', 'place of birth', d.title)}</div></div>
        <div class="disclose" role="button" tabindex="0"><span class="d-title">Dates & issuer</span><span class="d-sum">Issued ${d.issuedOn ? fdate(d.issuedOn, true) : '—'} · ${esc(d.issuer)}</span>${ic('chevron-right')}</div>
        <div class="disclose" role="button" tabindex="0"><span class="d-title">Sharing</span><span class="d-sum">No active links</span>${ic('chevron-right')}</div>
        <div class="disclose" role="button" tabindex="0"><span class="d-title">Tags</span><span class="d-sum">${esc((d.tags || []).join(', '))}</span>${ic('chevron-right')}</div>
      </div>
      <p class="meta-line">Updated ${fdate(d.updatedAt, true)}</p>`;
  }
  function scrDocument() {
    const d = docById('sample-doc-passport');
    const st = S.state;
    const det = st === 'loading' ? loading('Loading Passport', [[2, false], [3, false]]) : st === 'error' ? errorBlock('This document couldn’t open', 'Your encrypted data is unaffected. Try again, or go back to Documents.') : docDetail(d);
    if (isPhone()) return phone({ tab: 'vault', back: ['documents', 'Documents'], navTitle: d.title, navRight: `<a href="#" class="pill ghost">Edit</a><button class="icon-btn" aria-label="More actions for Passport">${ic('ellipsis')}</button>`, content: det });
    return desktop({ nav: 'vault', crumb: 'Vault › Documents', title: 'Passport', headRight: `<a href="#" class="pill">${ic('pencil')}Edit</a><button class="pill" aria-label="More actions">${ic('ellipsis')}</button>`, body: `<div class="pane full"><div style="max-width:680px">${det}</div></div>` });
  }

  /* 10 Form */
  function scrForm() {
    const c = credById('sample-pw-netflix');
    const err = S.state === 'error' || S.formErrors;
    const fld = (id, label, val, opts = {}) => `<div class="frow"><label for="${id}"><span>${esc(label)}</span>${opts.req ? '<span class="req">Required</span>' : ''}</label><div class="input${opts.err ? ' err' : ''}"><input id="${id}" value="${esc(val)}" ${opts.type ? `type="${opts.type}"` : ''} ${opts.ac ? `autocomplete="${opts.ac}"` : ''} ${opts.err ? `aria-invalid="true" aria-describedby="${id}-e"` : ''} ${opts.cls ? `class="${opts.cls}"` : ''}>${opts.after || ''}</div>${opts.err ? `<div class="ferr" id="${id}-e">${ic('circle-alert')}${esc(opts.err)}</div>` : ''}${opts.help || ''}</div>`;
    const summary = err ? `<div class="err-summary" role="alert" tabindex="-1"><h2>${ic('circle-alert')}Fix 1 thing to save</h2><a href="#f-site">Enter a website or a name</a></div>` : '';
    const body = `${summary}
      ${ghead('Sign-in')}<div class="group">
        ${fld('f-site', 'Website or app', err ? '' : 'netflix.com', { req: true, ac: 'url', err: err ? 'Enter a website or a name' : '', help: err ? '' : '<div class="fhelp">Saved as netflix.com</div>' })}
        ${fld('f-pw', 'Password', c.password, { req: true, type: 'password', ac: 'new-password', cls: 'num', after: `<button type="button" class="pill sm" aria-pressed="false" aria-label="Show password">${ic('eye')}Show</button><button type="button" class="pill sm" aria-label="Generate password">${ic('refresh-ccw')}Generate</button>`, help: `<div class="fhelp"><span class="meter" aria-hidden="true"><i class="on"></i><i class="on"></i><i class="on"></i><i></i></span>Strength: good</div><div class="fhelp">${ic('info')}Change it on the site first. RomOS doesn’t keep the old password.</div>` })}
        ${fld('f-user', 'Username', c.username, { ac: 'username', help: `<div class="fhelp"><button type="button" class="suggest">${ic('at-sign')}Personal · sample.personal@example.com</button></div>` })}
      </div>
      <div style="height:18px"></div>${ghead('Details')}<div class="group">
        ${fld('f-name', 'Name', err ? '' : c.name, {})}
        <div class="frow"><label for="f-cat">Category</label><div class="input"><select id="f-cat">${Object.values(CAT).map(v => `<option ${v === 'Other' ? 'selected' : ''}>${v}</option>`).join('')}</select>${ic('chevron-down')}</div></div>
        <div class="toggle-row"><span><span style="font-weight:700">Pin to Home</span><div style="font-size:13.5px;color:var(--text-2)">Shows in Quick access</div></span><button type="button" class="mini-switch" role="switch" aria-checked="false" aria-label="Pin to Home"></button></div>
        <div class="disclose" role="button" tabindex="0" aria-expanded="false"><span class="d-title">Recovery, notes, custom fields</span><span class="d-sum">None</span>${ic('chevron-down')}</div>
      </div>`;
    if (isPhone()) return phone({ back: ['password', 'Cancel'], navTitle: 'Edit Netflix', alwaysTitle: true, content: `<form data-form="login" novalidate>${body}</form>`, footer: `<div class="footer-bar"><button class="pill primary lg block" data-submit-login="1">${ic('check')}Save login</button></div>` });
    return desktop({ nav: 'vault', crumb: 'Vault › Passwords', title: 'Edit Netflix', body: `<div class="pane full"><form data-form="login" novalidate style="max-width:600px">${body}<div style="display:flex;gap:10px;justify-content:flex-end;margin-top:22px"><button type="button" class="pill lg" data-go="password">Cancel</button><button class="pill primary lg" data-submit-login="1">${ic('check')}Save login</button></div></form></div>` });
  }

  /* 11 Privacy mode (D-BANK) */
  function scrPrivacy() {
    const a = primaryAcct;
    const det = bankDetail(a, 'Vault › Bank accounts');
    if (isPhone()) return phone({ tab: 'vault', back: ['documents', 'Bank accounts'], navTitle: a.bankName, navRight: privacySwitch() + `<button class="icon-btn" aria-label="More actions for HDFC Bank">${ic('ellipsis')}</button>`, content: det });
    const list = `<div class="pane list" role="region" aria-label="Bank accounts list">${filterField('bank accounts')}${vaultChips('bank')}<div style="height:16px"></div>${ghead('Bank accounts', `<span class="gmeta">${D.bankAccounts.length}</span>`)}<div class="group">${D.bankAccounts.map(x => bankRow(x, { cls: x === a ? 'selected' : '' })).join('')}</div></div>`;
    return desktop({ nav: 'vault', crumb: 'Vault', title: 'Bank accounts', headRight: `<button class="pill primary">${ic('plus')}Add bank account</button>`, body: list + `<div class="pane detail" role="region" aria-label="HDFC Bank details"><div class="detail-inner">${det}</div></div>` });
  }

  /* 12 Settings */
  const SETS = [['shield-check', 'Security', 'Recovery key set'], ['eye-off', 'Privacy', () => S.privacy === 'on' ? 'On' : 'Off'], ['bell', 'Notifications', 'Card reminders'], ['palette', 'Appearance', () => S.theme === 'dark' ? 'Dark' : 'Light'], ['database', 'Data & backup', ''], ['wifi-off', 'Offline', 'Ready'], ['info', 'About', '']];
  function settingsIndex(active) {
    return `<div class="group"><div class="set-row" style="min-height:72px;cursor:default"><span class="avatar" style="width:44px;height:44px;font-size:15px">AR</span><span class="sr-title">Asha Rao<div style="font-size:14px;color:var(--text-2);font-weight:600">sample.personal@example.com</div></span></div><div class="set-row">${mark('t-contact', 'user', 'sm')}<span class="sr-title">My details</span>${ic('chevron-right', 'chev')}</div></div>
      <div class="group" style="margin-top:18px">${SETS.map(([i, l, v]) => `<div class="set-row" role="link" tabindex="0" ${l === 'Data & backup' ? 'data-state-go="data"' : ''} ${active === l ? 'aria-current="page"' : ''}>${mark('t-neutral', i, 'sm')}<span class="sr-title">${l}</span><span class="sr-val">${typeof v === 'function' ? v() : v}</span>${ic('chevron-right', 'chev')}</div>`).join('')}</div>
      <p class="gfoot">Settings for this device and your account. Vault ID <span class="seal" role="img" aria-label="Vault ID, hidden"><span class="dots" aria-hidden="true">••••</span></span></p>`;
  }
  function dataSection() {
    return ghead('Backup') + `<div class="group"><div class="set-row">${mark('t-neutral', 'download', 'sm')}<span class="sr-title">Export backup</span>${ic('chevron-right', 'chev')}</div><div class="set-row">${mark('t-neutral', 'history', 'sm')}<span class="sr-title">Restore backup</span>${ic('chevron-right', 'chev')}</div></div>` +
      `<div style="height:18px"></div>` + ghead('Storage') + `<div class="group"><div class="set-row" style="cursor:default">${mark('t-neutral', 'database', 'sm')}<span class="sr-title">Files stored</span><span class="sr-val num">0</span></div><div class="set-row">${mark('t-neutral', 'plus', 'sm')}<span class="sr-title">Add sample data</span>${ic('chevron-right', 'chev')}</div></div>` +
      `<div style="height:34px"></div>` + ghead('Danger zone') + `<div class="group"><div class="set-row danger" role="link" tabindex="0" data-state-go="erase">${mark('t-date', 'trash-2', 'sm')}<span class="sr-title">Erase vault data</span>${ic('chevron-right', 'chev')}</div><div class="set-row danger" role="link" tabindex="0">${mark('t-date', 'user', 'sm')}<span class="sr-title">Delete account</span>${ic('chevron-right', 'chev')}</div></div><p class="gfoot">Both are permanent and ask for your master password first.</p>`;
  }
  function erasePage() {
    const e = S.state === 'error' ? { pw: 'Enter your master password', phrase: 'Type ERASE to confirm' } : S.eraseErrors;
    const counts = [['Passwords', creds.length], ['Cards', allCards.length], ['Bank accounts', D.bankAccounts.length], ['Documents', D.documents.length], ['Notes', D.notes.length], ['Bills and dates', D.reminders.length], ['Vehicles', D.vehicles.length], ['Wallets & investments', D.holdings.length], ['Files (documents, vehicle papers, attachments)', 0], ['Share links', 0]];
    const items = counts.slice(0, 8).reduce((s, [, n]) => s + n, 0);
    return `<div class="lead-warn" role="note">${ic('triangle-alert')}<p>This permanently erases your vault on every device. It can’t be undone.</p></div>
      ${e ? `<div class="err-summary" role="alert"><h2>${ic('circle-alert')}Nothing was erased</h2>${e.pw ? `<a href="#e-pw">${e.pw}</a><br>` : ''}${e.phrase ? `<a href="#e-phrase">${e.phrase}</a>` : ''}</div>` : ''}
      <div class="step-h"><span class="n">1</span><h3>What will be erased</h3></div>
      <div class="group"><div class="count-list">${counts.map(([l, n]) => `<div>${esc(l)}</div><div class="c-n">${n}</div>`).join('')}</div></div>
      <p class="gfoot">Kept: your profile, your ${D.contacts.length} emails & phones, and your preferences.</p>
      <div style="height:24px"></div><div class="step-h"><span class="n">2</span><h3>Back it up first</h3></div>
      <div class="group"><div class="set-row">${mark('t-neutral', 'download', 'sm')}<span class="sr-title">Export backup</span>${ic('chevron-right', 'chev')}</div></div>
      <div style="height:24px"></div><div class="step-h"><span class="n">3</span><h3>Confirm it’s you</h3></div>
      <form data-form="erase" novalidate><div class="group">
        <div class="frow"><label for="e-pw">Master password</label><div class="input${e && e.pw ? ' err' : ''}"><input id="e-pw" type="password" autocomplete="current-password" ${e && e.pw ? 'aria-invalid="true" aria-describedby="e-pw-e"' : ''}><button type="button" class="pill sm" aria-pressed="false" aria-label="Show master password">${ic('eye')}Show</button></div>${e && e.pw ? `<div class="ferr" id="e-pw-e">${ic('circle-alert')}${e.pw}</div>` : ''}</div>
        <div class="frow"><label for="e-phrase">Type ERASE to confirm</label><div class="input${e && e.phrase ? ' err' : ''}"><input id="e-phrase" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ${e && e.phrase ? 'aria-invalid="true" aria-describedby="e-ph-e"' : ''}></div>${e && e.phrase ? `<div class="ferr" id="e-ph-e">${ic('circle-alert')}${e.phrase}</div>` : ''}</div>
      </div>
      <div style="height:22px"></div><button class="pill danger-solid lg block" type="submit">${ic('trash-2')}Erase ${items} items</button>
      <p class="gfoot" style="text-align:center;margin-top:6px">Nothing happens until both fields are right.</p></form>`;
  }
  function scrSettings() {
    const st = S.state;
    const erase = st === 'erase' || st === 'error';
    if (isPhone()) {
      if (erase) return phone({ back: ['settings', 'Cancel'], navTitle: 'Erase vault data', largeTitle: 'Erase vault data', content: erasePage() });
      if (st === 'data') return phone({ tab: 'home', back: ['settings', 'Settings'], navTitle: 'Data & backup', largeTitle: 'Data & backup', content: dataSection() });
      return phone({ tab: 'home', back: ['home', 'Home'], navTitle: 'Settings', largeTitle: 'Settings', content: settingsIndex() });
    }
    const right = erase ? `<div class="pane detail"><div style="max-width:560px"><div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><button class="back" data-state-go="data">${ic('chevron-left')}Data & backup</button></div><h2 style="font-size:24px;font-weight:800;letter-spacing:-.01em;margin:0 4px 16px">Erase vault data</h2>${erasePage()}</div></div>` : `<div class="pane detail"><div style="max-width:560px"><h2 style="font-size:22px;font-weight:800;margin:0 4px 16px">Data & backup</h2>${dataSection()}</div></div>`;
    return desktop({ nav: 'settings', title: 'Settings', body: `<div class="pane list" style="width:380px">${settingsIndex('Data & backup')}</div>${right}` });
  }

  /* ================= RENDER ================= */
  const RENDER = { unlock: scrUnlock, home: scrHome, search: scrSearch, results: scrResults, password: scrPassword, money: scrMoney, bills: scrBills, documents: scrDocuments, document: scrDocument, form: scrForm, privacy: scrPrivacy, settings: scrSettings };
  let lastAnchor = null;
  function render(opts = {}) {
    const dev = document.getElementById('device');
    const scrollEls = [...dev.querySelectorAll('#scroll, .pane')].map(el => el.scrollTop);
    const focusId = document.activeElement && document.activeElement.id;
    const r = RENDER[S.screen]();
    dev.className = `device ${r.cls} ${S.theme}`;
    dev.innerHTML = r.html;
    document.body.classList.toggle('viewer-dark', S.theme === 'dark');
    document.title = `${SCREENS.find(s => s[0] === S.screen)[1]} · RomOS Pocket prototype`;
    const anchorKey = S.screen + S.vp + S.state;
    if (opts.keepScroll) [...dev.querySelectorAll('#scroll, .pane')].forEach((el, i) => { el.scrollTop = scrollEls[i] || 0; });
    else if (lastAnchor !== anchorKey) {
      const target = { money: S.state === 'default' ? 'accounts' : '', bills: S.state === 'loading' ? '' : 'due' }[S.screen];
      if (target) {
        const el = dev.querySelector('#' + target);
        const sc = isPhone() ? dev.querySelector('#scroll') : dev.querySelector('#mlist');
        if (el && sc && S.vp === 'phone') sc.scrollTop = el.offsetTop - 58;
        if (el && sc && S.vp === 'desktop' && S.screen === 'bills') sc.scrollTop = el.offsetTop - 18;
      }
    }
    lastAnchor = anchorKey;
    const sc = dev.querySelector('#scroll');
    if (sc) { const nb = dev.querySelector('#navbar'); const upd = () => nb && nb.classList.toggle('scrolled', sc.scrollTop > 30); sc.addEventListener('scroll', upd, { passive: true }); upd(); }
    if (focusId) { const f = document.getElementById(focusId); if (f) { f.focus({ preventScroll: true }); if (f.setSelectionRange && f.type === 'search') f.setSelectionRange(f.value.length, f.value.length); } }
    const af = dev.querySelector('[data-autofocus]'); if (af && opts.autofocus) af.focus({ preventScroll: true });
    syncViewer();
  }

  /* ---------- Viewer + hash ---------- */
  const $ = id => document.getElementById(id);
  function syncViewer() {
    $('v-screen').value = S.screen; $('v-vp').value = S.vp; $('v-theme').value = S.theme; $('v-privacy').value = S.privacy;
    const states = SCREENS.find(s => s[0] === S.screen)[2];
    $('v-state').innerHTML = states.map(s => `<option value="${s}">${STATE_LABEL[s]}</option>`).join('');
    $('v-state').value = S.state;
    const h = `#screen=${S.screen}&vp=${S.vp}&theme=${S.theme}&privacy=${S.privacy}&state=${S.state}`;
    if (location.hash !== h) history.replaceState(null, '', h);
  }
  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1));
    const scr = p.get('screen'); if (scr && RENDER[scr]) S.screen = scr;
    if (['phone', 'desktop'].includes(p.get('vp'))) S.vp = p.get('vp');
    if (['light', 'dark'].includes(p.get('theme'))) S.theme = p.get('theme');
    if (['on', 'off'].includes(p.get('privacy'))) S.privacy = p.get('privacy');
    const states = SCREENS.find(s => s[0] === S.screen)[2];
    S.state = states.includes(p.get('state')) ? p.get('state') : 'default';
    applyStatePresets();
  }
  function resetRuntime() { S.revealed = null; S.keep = false; S.toasts = []; S.sheet = null; S.editing = null; S.formErrors = null; S.eraseErrors = null; S.query = null; S.searchType = 'all'; stopTimer(); }
  function applyStatePresets() {
    resetRuntime();
    if (S.screen === 'privacy' && S.state === 'revealed') { S.revealed = 'acct-' + primaryAcct.id; S.revealLeft = 24; S.toasts = [{ title: 'Copied IFSC for HDFC Bank', sub: 'Clear your clipboard when you’re done.' }]; }
    if (S.screen === 'bills' && S.state === 'undo') { const b = BILLS[0]; S.paid[b.id] = true; S.owedZero[b.card.id] = true; S.toasts = [{ title: `${b.title} marked paid`, sub: 'Owed set to ₹0', undo: true, undoBill: b.id }]; }
    else if (S.screen !== 'bills') { /* keep paid state across screens */ }
  }
  function go(screen, state = 'default') {
    S.screen = screen; const states = SCREENS.find(s => s[0] === screen)[2]; S.state = states.includes(state) ? state : 'default';
    applyStatePresets(); render({ autofocus: screen === 'search' });
  }

  /* ---------- Timers ---------- */
  let timer = null;
  function stopTimer() { if (timer) clearInterval(timer); timer = null; }
  function startTimer() {
    stopTimer(); S.revealLeft = 30; S.keep = false;
    timer = setInterval(() => {
      if (S.keep) return;
      S.revealLeft -= 1;
      const n = document.getElementById('keep-n'); if (n) n.textContent = S.revealLeft;
      if (S.revealLeft === 20) live('Value hides in 20 seconds. Keep shown is available.');
      if (S.revealLeft <= 0) { S.revealed = null; stopTimer(); render({ keepScroll: true }); }
    }, 1000);
  }
  function toast(t, ms = 5000) {
    S.toasts = [t]; render({ keepScroll: true }); live(t.title + (t.sub ? '. ' + t.sub : ''));
    clearTimeout(toast._t); if (ms) toast._t = setTimeout(() => { S.toasts = []; render({ keepScroll: true }); }, ms);
  }

  /* ---------- Events ---------- */
  document.addEventListener('click', e => {
    const t = e.target.closest('button, a, [data-go], [role="checkbox"], [role="link"]');
    if (!t || !document.getElementById('device').contains(t)) return;
    const ds = t.dataset;
    if (t.tagName === 'A' || ds.go !== undefined || ds.stateGo) e.preventDefault();
    if (t.getAttribute('aria-disabled') === 'true') { e.preventDefault(); live(ds.missing || t.getAttribute('aria-label')); return; }
    if (ds.privacy) { S.privacy = S.privacy === 'on' ? 'off' : 'on'; S.revealed = null; stopTimer(); render({ keepScroll: true }); live(S.privacy === 'on' ? 'Privacy on: numbers and amounts hidden. Passwords always stay hidden.' : 'Privacy off: numbers, amounts and personal details shown on this screen. Passwords and CVVs stay hidden.'); return; }
    if (ds.reveal) { if (S.revealed === ds.reveal) { S.revealed = null; stopTimer(); live(`${ds.field} hidden`); } else { S.revealed = ds.reveal; startTimer(); live(`${ds.field} shown`); } render({ keepScroll: true }); return; }
    if (ds.keep) { S.keep = true; render({ keepScroll: true }); return; }
    if (ds.copy) { S.copied = ds.copy + '|' + ds.item; toast({ title: `Copied ${ds.copy.toLowerCase()} for ${ds.item}`, sub: 'Clear your clipboard when you’re done.' }, 4500); setTimeout(() => { S.copied = null; render({ keepScroll: true }); }, 1500); return; }
    if (ds.markpaid) {
      const b = BILLS.find(x => x.id === ds.markpaid);
      if (b.kind === 'Card') { S.sheet = b.id; render({ keepScroll: true }); setTimeout(() => { const f = document.getElementById('mp-amt'); if (f) f.focus({ preventScroll: true }); }, 0); }
      else { S.paid[b.id] = true; toast({ title: `${b.title} marked paid`, undo: true, undoBill: b.id }, 10000); }
      return;
    }
    if (ds.closeSheet) { S.sheet = null; if (S.state === 'sheet') S.state = 'default'; render({ keepScroll: true }); return; }
    if (ds.owed0) { const on = t.getAttribute('aria-checked') === 'true'; t.setAttribute('aria-checked', String(!on)); t.querySelector('.cbox').classList.toggle('on', !on); t.querySelector('.cbox').innerHTML = !on ? ic('check') : ''; return; }
    if (ds.undo !== undefined) { const tt = S.toasts[+ds.undo]; if (tt && tt.undoBill) { delete S.paid[tt.undoBill]; const b = BILLS.find(x => x.id === tt.undoBill); if (b.card) delete S.owedZero[b.card.id]; } S.toasts = []; render({ keepScroll: true }); live('Undone'); return; }
    if (ds.tclose !== undefined) { S.toasts = []; render({ keepScroll: true }); return; }
    if (ds.update) { S.editing = ds.update; render({ keepScroll: true }); const f = document.getElementById('nb-' + ds.update); if (f) f.focus({ preventScroll: true }); return; }
    if (ds.cancelEdit) { S.editing = null; render({ keepScroll: true }); return; }
    if (ds.undoBal) { delete S.balances[ds.undoBal]; delete S.updRows[ds.undoBal]; render({ keepScroll: true }); live('Balance change undone'); return; }
    if (ds.nochange) { S.updRows[ds.nochange] = 'same'; render({ keepScroll: true }); live('No change. Next row.'); return; }
    if (ds.doneUpd) { const ch = Object.values(S.updRows).filter(v => v === 'saved').length, ck = Object.values(S.updRows).filter(v => v === 'same').length; S.updRows = {}; go('money'); toast({ title: `${ch} changed, ${ck} checked`, sub: 'Balances updated' }); return; }
    if (ds.stype) { S.searchType = ds.stype; render({ keepScroll: true }); return; }
    if (ds.clear) { S.query = ''; if (S.screen === 'results') { go('search'); } else render(); return; }
    if (ds.submitLogin) { e.preventDefault(); const site = document.getElementById('f-site'), nm = document.getElementById('f-name'); if (!site.value.trim() && !nm.value.trim()) { S.formErrors = true; render({ keepScroll: true }); document.querySelector('.err-summary').focus(); } else { go('password'); toast({ title: 'Netflix saved' }); } return; }
    if (ds.stateGo) { go(S.screen === 'home' && ds.stateGo === 'update' ? 'money' : S.screen, ds.stateGo); return; }
    if (ds.go !== undefined) { if (!ds.go) return; go(ds.go, ds.state || 'default'); return; }
  });
  document.addEventListener('keydown', e => {
    const t = e.target;
    if ((e.key === 'Enter' || e.key === ' ') && t.getAttribute && (t.getAttribute('role') === 'link' || t.getAttribute('role') === 'checkbox' || t.getAttribute('role') === 'button') && t.tagName !== 'BUTTON' && t.tagName !== 'A') { e.preventDefault(); t.click(); }
    if (e.key === 'Escape' && S.sheet) { S.sheet = null; render({ keepScroll: true }); }
  });
  document.addEventListener('submit', e => {
    const f = e.target; if (!document.getElementById('device').contains(f)) return;
    e.preventDefault();
    const kind = f.dataset.form;
    if (kind === 'unlock') { const v = document.getElementById('mp').value; if (!v) { S.unlockError = true; render(); document.getElementById('mp').focus(); return; } S.unlockError = false; go('home'); live('RomOS unlocked'); }
    if (kind === 'search') { /* live search handles it */ }
    if (kind === 'balance' || kind === 'upd') {
      const id = f.dataset.id; const inp = f.querySelector('input'); const raw = inp.value.replace(/[,₹\s]/g, '');
      if (!raw) { if (kind === 'upd') { S.updRows[id] = 'same'; render({ keepScroll: true }); } else { S.editing = null; render({ keepScroll: true }); } return; }
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0) { inp.closest('.input').classList.add('err'); live('Enter an amount like 84250'); return; }
      S.balances[id] = n; S.updRows[id] = 'saved'; S.editing = null; render({ keepScroll: true }); live('Saved');
    }
    if (kind === 'markpaid') {
      const b = BILLS.find(x => x.id === f.dataset.id);
      const zero = f.querySelector('[data-owed0]').getAttribute('aria-checked') === 'true';
      S.paid[b.id] = true; if (zero && b.card) S.owedZero[b.card.id] = true; S.sheet = null; if (S.state === 'sheet') S.state = 'default';
      toast({ title: `${b.title} marked paid`, sub: zero ? 'Owed set to ₹0' : '', undo: true, undoBill: b.id }, 10000);
    }
    if (kind === 'login') document.querySelector('[data-submit-login]').click();
    if (kind === 'erase') {
      const pw = document.getElementById('e-pw').value, ph = document.getElementById('e-phrase').value.trim().toLowerCase();
      const errs = {}; if (!pw) errs.pw = 'Enter your master password'; if (ph !== 'erase') errs.phrase = 'Type ERASE to confirm';
      if (Object.keys(errs).length) { S.eraseErrors = errs; render({ keepScroll: true }); document.getElementById(errs.pw ? 'e-pw' : 'e-phrase').focus(); }
      else { S.eraseErrors = null; toast({ title: 'Prototype: erase not performed', sub: 'In the app this shows “Your vault is empty” and Go to Home.' }, 6000); }
    }
  });
  let qTimer = null;
  document.addEventListener('input', e => {
    if (e.target.id !== 'q') return;
    const v = e.target.value;
    clearTimeout(qTimer);
    qTimer = setTimeout(() => { S.query = v; if (S.screen === 'search' && v) { S.screen = 'results'; S.state = 'default'; } else if (S.screen === 'results' && !v) { S.screen = 'search'; } render(); const g = runSearch(v); const n = Object.values(g).reduce((s, x) => s + x.length, 0); if (v) live(n ? `${n} results` : 'No results'); }, 300);
  });

  /* ---------- Init ---------- */
  $('v-screen').innerHTML = SCREENS.map(([id, l]) => `<option value="${id}">${l}</option>`).join('');
  $('v-screen').addEventListener('change', e => { S.screen = e.target.value; S.state = 'default'; applyStatePresets(); render(); });
  $('v-vp').addEventListener('change', e => { S.vp = e.target.value; render(); });
  $('v-theme').addEventListener('change', e => { S.theme = e.target.value; render({ keepScroll: true }); });
  $('v-privacy').addEventListener('change', e => { S.privacy = e.target.value; S.revealed = null; render({ keepScroll: true }); });
  $('v-state').addEventListener('change', e => { S.state = e.target.value; applyStatePresets(); render(); });
  window.addEventListener('hashchange', () => { readHash(); render(); });
  readHash();
  render();
  window.__pocketReady = true;
})();
