// Card Perks preview UI. Browser-only, synthetic data, persists to this browser's localStorage.
{
const E = globalThis.CardPerksEngine, D = globalThis.CardPerksData;
const KEY = globalThis.CardPerksStorageKey || 'cardperks.preview.wallet.v1', PKEY = 'cardperks.preview.prefs.v1';
const SEED = globalThis.CardPerksSeed || (d => D.demoWallet(d));
const $ = s => document.querySelector(s);
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = c => c == null ? '—' : (c / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 });
const dollars = c => (Math.round(c / 100)).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const centsInput = c => c == null ? '' : (c / 100).toFixed(2);
const uid = p => p + '-' + (crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
const fmtDate = (s, o = { month: 'short', day: 'numeric' }) => s ? new Date(s + 'T12:00:00Z').toLocaleDateString('en-US', { ...o, timeZone: 'UTC' }) : '';
const RESET_LABEL = { monthly: 'Monthly', quarterly: 'Quarterly', semiannual: 'Every half-year', 'calendar-year': 'Calendar year', 'cardmember-year': 'Card anniversary year', 'four-year': 'Every four years', 'one-time': 'One time' };
const TYPE_LABEL = { lounge: 'Lounges', protection: 'Protections', award: 'Awards and certificates', status: 'Status', perk: 'Other perks' };
const ICON = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
  points: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9 10h4.5a2 2 0 0 1 0 4H9"/>',
  review: '<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>',
  newcards: '<rect x="2" y="6" width="15" height="11" rx="2"/><path d="M2 10h15M20 4v6M17 7h6"/>',
  more: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
};
const svg = k => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[k] + '</svg>';
const TABS = [['home', 'Home'], ['wallet', 'Wallet'], ['points', 'Points'], ['newcards', 'New cards'], ['review', 'Review']];

let W = store.get(KEY);
let P = { theme: 'system', text: 'default', frame: 'off', asOf: '', homeMode: 'period', holder: 'all', q: '', archived: false, groupBy: 'person', sort: 'name', ...(store.get(PKEY) || {}) };
if (!W || !E.validateWallet(W).ok) W = SEED(E.localDate());
let undoSnap = null, toastTimer = 0;

const today = () => (E.isDate(P.asOf) ? P.asOf : E.localDate(W.settings.timezone));
const summary = () => E.summarize(W, today());
const holderName = id => (W.holders.find(h => h.id === id) || {}).name || 'Unassigned';
const entityName = id => (W.entities.find(e => e.id === id) || {}).name || '';
const cardOf = id => W.cards.find(c => c.id === id);
const tone = c => (c.status !== 'open' ? 't-arch ' : '') + (/gold card/i.test(c.name) ? 't-gold' : c.issuer === 'Chase' ? 't-chase' : c.issuer === 'American Express' ? 't-amex' : 't-other');
const ageDays = c => { const d = c.approvalDate || c.anniversary; return d ? E.diffDays(d, today()) : null; };
const ageLabel = c => { const n = ageDays(c); if (n == null) return 'Age unknown'; const m = Math.max(0, Math.floor(n / 30.44)); return m < 12 ? m + ' mo old' : Math.floor(m / 12) + ' yr' + (m % 12 ? ' ' + (m % 12) + ' mo' : '') + ' old'; };
const cardLabel = c => c.name + (c.entityId ? ' · ' + entityName(c.entityId) : '') + (c.nickname ? ' · ' + c.nickname : '');

function persist() { W.exportedAt = ''; store.set(KEY, W); }
function savePrefs() { store.set(PKEY, P); applyPrefs(); }
function change(fn, message) {
  undoSnap = JSON.stringify(W);
  fn(W);
  persist(); render();
  if (message) toast(message, true);
}
function toast(text, undo) {
  const t = $('#toast');
  t.innerHTML = '<span>' + esc(text) + '</span>' + (undo ? '<button type="button" data-act="undo">Undo</button>' : '');
  t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 6000);
}
function applyPrefs() {
  const r = document.documentElement;
  if (P.theme === 'system') r.removeAttribute('data-app-theme'); else r.setAttribute('data-app-theme', P.theme);
  r.style.fontSize = { default: '100%', large: '118.75%', xl: '137.5%' }[P.text] || '100%';
  document.body.classList.toggle('frame-360', P.frame === '360');
  document.body.classList.toggle('frame-430', P.frame === '430');
}

// ---------- shared row renderers ----------
function bar(u) {
  if (u.face == null || !u.face) return '';
  const pct = Math.round(100 * u.remainingCents / u.face);
  return '<div class="bar' + (pct <= 25 ? ' low' : '') + '" role="progressbar" aria-label="Remaining" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div>';
}
function endsLabel(r) {
  const w = r.u.win; if (!w.known) return 'Reset date unknown';
  const n = E.diffDays(today(), w.end);
  return 'Ends ' + fmtDate(w.end) + (n === 0 ? ' (today)' : n === 1 ? ' (tomorrow)' : n <= 45 ? ' (' + n + ' days)' : '');
}
function creditRow(r, o = {}) {
  const { b, card, u } = r;
  const tags = [];
  if (r.dueSoon) tags.push('<span class="tag warn">Due soon</span>');
  if (r.group === 'enroll') tags.push('<span class="tag warn">Not enrolled</span>');
  if (r.members.length > 1) tags.push('<span class="tag ok">Shared by ' + r.members.length + ' cards</span>');
  if (u.checkedOn) tags.push('<span class="tag ok">Balance checked ' + fmtDate(u.checkedOn) + '</span>');
  if (u.overCents) tags.push('<span class="tag amber">Logged ' + money(u.overCents) + ' over the limit</span>');
  if (b.custom) tags.push('<span class="tag">Custom</span>');
  if (u.win.estimated) tags.push('<span class="tag amber">Window estimated</span>');
  const enroll = b.enrollment === 'required' && o.enrollToggle !== false
    ? '<label class="chk"><input type="checkbox" data-act="enroll" data-id="' + esc(b.id) + '"' + (b.enrolled ? ' checked' : '') + '> Enrolled</label>' : '';
  const meta = o.onCard ? RESET_LABEL[b.reset] + ' · ' + endsLabel(r) : esc(card.name) + ' · ' + esc(holderName(card.holderId)) + (card.entityId ? ' · ' + esc(entityName(card.entityId)) : '') + ' · ' + endsLabel(r);
  return '<div class="row"><div><div class="nm">' + esc(b.name) + '</div><div class="meta">' + meta + '</div></div>' +
    '<div class="amt">' + money(u.remainingCents) + '<small>of ' + money(u.face) + ' left</small></div>' +
    '<div class="full">' + bar(u) + (tags.length ? '<div class="tags">' + tags.join('') + '</div>' : '') +
    '<div class="acts" style="margin-top:6px">' + enroll + (o.onCard ? '' : '<button class="btn sm link" data-go="card-' + esc(card.id) + '">Card</button>') +
    '<button class="btn sm" data-act="log" data-id="' + esc(b.id) + '">Log use</button></div></div></div>';
}
const reasonRow = r => '<div class="row"><div><div class="nm">' + esc(r.b.name) + '</div><div class="meta">' + esc(r.card ? r.card.name + ' · ' + holderName(r.card.holderId) : '') + '</div><div class="tags">' + r.reasons.map(x => '<span class="tag amber">' + esc(x) + '</span>').join('') + '</div></div><div class="acts">' + (r.card ? '<button class="btn sm" data-go="card-' + esc(r.card.id) + '">Fix</button>' : '') + '</div></div>';
const sec = (title, body, note = '', aside = '') => '<section class="sec"><h2>' + title + (aside ? '<small>' + aside + '</small>' : '') + '</h2>' + (note ? '<p class="note">' + note + '</p>' : '') + body + '</section>';
const list = rows => '<div class="list">' + rows.join('') + '</div>';
const emptyArt = '<svg viewBox="0 0 120 80" aria-hidden="true"><rect x="14" y="18" width="78" height="50" rx="8" fill="var(--rule)"/><rect x="28" y="10" width="78" height="50" rx="8" fill="var(--soft)" stroke="var(--teal)" stroke-width="2"/><rect x="38" y="24" width="14" height="10" rx="2" fill="var(--teal)" opacity=".5"/><path d="M38 46h40" stroke="var(--teal)" stroke-width="3" stroke-linecap="round" opacity=".5"/></svg>';
const empty = (h, p, btns = '') => '<div class="empty">' + emptyArt + '<h3>' + h + '</h3><p>' + p + '</p><div class="acts" style="justify-content:center;margin-top:12px">' + btns + '</div></div>';
const demoBanner = () => W.demo ? '<div class="banner"><span>Synthetic demo wallet. Nothing here is real account data.</span><button class="btn sm" data-go="more">Start empty</button></div>'
  : W.personal ? '<div class="banner"><span>Your household wallet, loaded from your private source. Anniversary dates and enrollments weren’t in it, so those show as things to confirm.</span></div>' : '';

// ---------- Home ----------
function home() {
  if (!W.cards.some(c => c.status === 'open')) return '<div class="wrap">' + empty('No cards yet', 'Add a card to see what to use before it resets. Nothing connects to a bank.', '<button class="btn pri" data-act="onboard">Set up my wallet</button><button class="btn" data-go="import">Upload a spreadsheet</button><button class="btn" data-act="demo">Load demo wallet</button>') + '</div>';
  const S = summary(), T = S.totals, year = P.homeMode === 'year';
  const notCounted = S.enroll.length + S.needsInfo.length + S.conditional.length;
  const counted = S.rows.filter(r => r.group === 'counted');
  const RESET_NOW = { monthly: 'This month', quarterly: 'This quarter', semiannual: 'This half-year', 'calendar-year': 'This calendar year', 'cardmember-year': 'Current card-anniversary years', 'four-year': 'Current four-year windows', 'one-time': 'One-time offers' };
  const windows = Object.keys(RESET_NOW).map(k => { const l = counted.filter(r => r.b.reset === k); if (!l.length) return null;
    const ends = [...new Set(l.map(r => r.u.win.end))].sort(), starts = [...new Set(l.map(r => r.u.win.start))];
    const span = ['monthly', 'quarterly', 'semiannual', 'calendar-year'].includes(k) ? fmtDate(starts[0]) + '–' + fmtDate(ends[0]) : k === 'one-time' ? 'until each offer ends' : ends.length === 1 ? 'through ' + fmtDate(ends[0], { month: 'short', day: 'numeric', year: 'numeric' }) : 'ends ' + fmtDate(ends[0]) + ' to ' + fmtDate(ends[ends.length - 1], { month: 'short', day: 'numeric', year: 'numeric' }) + ', by card';
    return [RESET_NOW[k], span, l.reduce((s2, r) => s2 + r.u.remainingCents, 0), l.length]; }).filter(Boolean);
  const PT = E.pointsSummary(W, today());
  const ptsFig = PT.knownN ? dollars(PT.lowCents) + '–' + dollars(PT.highCents) : 'Not entered';
  const hero = '<section class="hero" aria-label="Unredeemed value">' +
    '<div class="pair"><div><div class="big">' + money(year ? T.annualFaceCents : T.confirmedCents) + '</div><div class="cap">' + (year ? 'Benefit credits per year' : 'Unredeemed benefits right now') + '</div><div class="sub">' + (year ? money(T.annualEstimatedCents) + ' you’d realistically use' : money(T.estimatedCents) + ' you’d realistically use') + '</div></div>' +
    '<button type="button" class="ptsbox" data-go="points"><div class="big mid">' + ptsFig + '</div><div class="cap">Potential value of current points</div><div class="sub">' + PT.knownN + ' balances' + (PT.unknownN ? ' · ' + PT.unknownN + ' unknown' : '') + (PT.staleN ? ' · ' + PT.staleN + ' older than 45 days' : '') + '</div></button></div>' +
    '<div class="seg" role="group" aria-label="Time frame"><button type="button" data-act="mode" data-id="period" aria-pressed="' + !year + '">Right now</button><button type="button" data-act="mode" data-id="year" aria-pressed="' + year + '">Per year</button></div>' +
    (year
      ? '<div class="facts"><div><b>' + money(T.ytdUsedCents) + '</b><span>Credits used so far in ' + today().slice(0, 4) + '</span></div><div><b>' + money(T.oneTimeCents) + '</b><span>One-time offers, not annualized</span></div></div>'
      : '<div class="wins"><div class="winhead">“Right now” means each credit’s current window. Each resets on its own schedule:</div>' + windows.map(([a2, b2, c2, n]) => '<div class="win"><span><b>' + a2 + '</b><small>' + b2 + ' · ' + n + ' credit' + (n === 1 ? '' : 's') + '</small></span><em>' + money(c2) + '</em></div>').join('') + '</div>') +
    '<details><summary>How these numbers work</summary><ul>' +
    '<li>Unredeemed benefits: each statement credit’s limit for its current window, minus what you have logged, plus refunds. A balance check you enter replaces the estimate from that day. Future windows are never added in.</li>' +
    '<li>Only enrolled, confirmed credits count. Not counted: ' + notCounted + ' credits that are not enrolled, missing data, targeted or conditional, plus lounges, protections, status and free nights.</li>' +
    '<li>Per year multiplies each credit by how often it resets: monthly × 12, quarterly × 4, half-yearly × 2.</li>' +
    '<li>Points: your latest balance per person and program × a low and high cents-per-point range you can edit. Unknown balances are not counted as zero. Estimates, not cash.</li></ul></details></section>';
  const due = S.expiring.filter(r => r.dueSoon);
  const nextUp = (due.length ? due : S.expiring).slice(0, Math.max(4, due.length));
  const expIds = new Set(nextUp.map(r => r.b.id));
  const ready = S.redeemable.filter(r => !expIds.has(r.b.id));
  const nc = Object.keys(TYPE_LABEL).map(t => [t, S.noncash.filter(r => r.b.type === t)]).filter(([, l]) => l.length);
  const left = sec('Expires next', nextUp.length ? list(nextUp.map(r => creditRow(r))) : '<div class="list"><div class="row"><div class="meta">No counted credit has value left.</div></div></div>',
      due.length ? '' : 'Nothing ends in the next ' + S.lead + ' days. These end soonest.', due.length ? due.length + ' within ' + S.lead + ' days' : '') +
    sec('Ready to use', ready.length ? list(ready.slice(0, 6).map(r => creditRow(r))) + (ready.length > 6 ? '<details class="more"><summary>Show ' + (ready.length - 6) + ' more</summary>' + list(ready.slice(6).map(r => creditRow(r))) + '</details>' : '') : '<div class="list"><div class="row"><div class="meta">Everything counted is used up for this period.</div></div></div>', '', ready.length ? ready.length + ' credits' : '');
  const enrollRow = r => '<div class="row"><div><div class="nm">' + esc(r.b.name) + ' · ' + money(r.u.face) + '</div><div class="meta">' + esc(r.card.name + ' · ' + holderName(r.card.holderId)) + ' · ' + endsLabel(r) + '</div></div><label class="chk"><input type="checkbox" data-act="enroll" data-id="' + esc(r.b.id) + '"> Enrolled</label></div>';
  const right = (S.enroll.length ? sec('Enrollment to confirm', list(S.enroll.map(enrollRow)), 'Tick Enrolled once you have activated it with the issuer. Until then it stays out of the total.', S.enroll.length + ' credits') : '') +
    (S.needsInfo.length ? sec('Missing information', list(S.needsInfo.map(reasonRow)), 'Missing is not the same as zero. Add the detail to count these.') : '') +
    (S.conditional.length + S.inactive.length ? sec('Not counted', '<details class="more list"><summary>' + (S.conditional.length + S.inactive.length) + ' targeted, conditional or expired credits</summary>' + S.conditional.concat(S.inactive).map(reasonRow).join('') + '</details>') : '') +
    sec('Benefits that aren’t cash', nc.length ? list(nc.map(([t, l]) => '<div class="row"><div><div class="nm">' + TYPE_LABEL[t] + '</div><div class="meta">' + l.map(r => esc(r.b.name) + ' (' + esc(holderName(r.card.holderId)) + ')').join(' · ') + '</div></div></div>')) : '<p class="note">None recorded.</p>', 'Shown separately. They never add to the dollar totals.');
  const AL = E.alerts(W, today());
  const strip = AL.lapsing.length + AL.planAhead.length ? '<button class="alertbar" data-go="alerts"><b>' + AL.lapsing.length + ' lapsing within ' + AL.soon + ' days</b><span>' + money(AL.lapsing.reduce((s, r) => s + r.u.remainingCents, 0)) + ' at stake' + (AL.planAhead.length ? ' · ' + AL.planAhead.length + ' big credits to plan' : '') + '</span><i aria-hidden="true">›</i></button>' : '';
  return '<div class="wrap">' + demoBanner() + strip + '<div class="two"><div>' + hero + left + '</div><div>' + right + '</div></div></div>';
}

// ---------- Wallet ----------
function wallet() {
  const S = summary();
  const q = P.q.trim().toLowerCase();
  const shown = W.cards.filter(c => (P.archived || c.status === 'open') && (P.holder === 'all' || c.holderId === P.holder) &&
    (!q || [c.name, c.issuer, c.nickname, entityName(c.entityId), holderName(c.holderId)].join(' ').toLowerCase().includes(q)));
  const archivedN = W.cards.filter(c => c.status !== 'open').length;
  const head = '<div class="head"><div><h1 class="title">Wallet</h1><p class="lede">' + W.cards.filter(c => c.status === 'open').length + ' open cards across ' + W.holders.length + ' people and ' + W.entities.length + ' businesses.</p></div><div class="acts"><button class="btn" data-go="import">Import spreadsheet</button><button class="btn pri" data-act="add-card">Add card</button></div></div>';
  if (!W.cards.length) return '<div class="wrap">' + head + empty('Your wallet is empty', 'Add cards from the catalog or enter a custom card. Card numbers are never needed.', '<button class="btn pri" data-act="add-card">Add a card</button><button class="btn" data-act="demo">Load demo wallet</button>') + '</div>';
  const chips = '<div class="chips" role="group" aria-label="Filter by person">' + [['all', 'Everyone']].concat(W.holders.map(h => [h.id, h.name])).map(([id, n]) => '<button class="chip" data-act="holder" data-id="' + esc(id) + '" aria-pressed="' + (P.holder === id) + '">' + esc(n) + '</button>').join('') +
    (archivedN ? '<button class="chip" data-act="archived" aria-pressed="' + P.archived + '">Archived (' + archivedN + ')</button>' : '') + '</div>';
  const search = '<div class="search"><input type="search" id="q" placeholder="Search cards, people, businesses" aria-label="Search wallet" value="' + esc(P.q) + '"></div>';
  const keyOf = c => P.groupBy === 'business' ? (c.entityId ? entityName(c.entityId) : c.kind === 'business' ? 'Business, no entity set' : 'Personal cards')
    : P.groupBy === 'bank' ? (c.issuer || 'Other') : P.groupBy === 'none' ? 'All cards' : holderName(c.holderId);
  const sorter = { name: (a, b) => a.name.localeCompare(b.name), old: (a, b) => (ageDays(b) ?? -1) - (ageDays(a) ?? -1), new: (a, b) => (ageDays(a) ?? 1e9) - (ageDays(b) ?? 1e9), fee: (a, b) => (b.feeCents || 0) - (a.feeCents || 0) }[P.sort] || ((a, b) => a.name.localeCompare(b.name));
  const order = P.groupBy === 'person' ? W.holders.map(h => h.name) : null;
  const keys = [...new Set(shown.map(keyOf))].sort((a, b) => order ? order.indexOf(a) - order.indexOf(b) : a.localeCompare(b));
  const groups = keys.map(k => [k, shown.filter(c => keyOf(c) === k).sort(sorter)]);
  const controls = '<div class="search" style="margin-top:-4px">' + '<label class="ctl">Group by<select id="groupBy">' + [['person', 'Person'], ['business', 'Business'], ['bank', 'Bank'], ['none', 'No grouping']].map(([v, l]) => '<option value="' + v + '"' + (P.groupBy === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>' +
    '<label class="ctl">Sort<select id="sortBy">' + [['name', 'Card name'], ['old', 'Oldest card first'], ['new', 'Newest card first'], ['fee', 'Highest annual fee']].map(([v, l]) => '<option value="' + v + '"' + (P.sort === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label></div>';
  const body = groups.length ? groups.map(([k, l]) => sec(esc(k), '<div class="list">' + l.map(c => {
    const rows = S.rows.filter(r => r.b.cardId === c.id && (r.group === 'counted'));
    const left = rows.reduce((s, r) => s + (r.u.remainingCents || 0), 0);
    const flags = S.rows.filter(r => r.b.cardId === c.id && (r.group === 'enroll' || r.group === 'needs-info')).length;
    const metaBits = [P.groupBy !== 'person' ? holderName(c.holderId) : '', P.groupBy !== 'business' ? (c.entityId ? entityName(c.entityId) : '') : '', P.groupBy !== 'bank' ? c.issuer : '',
      c.nickname, c.feeCents == null ? 'Fee unknown' : c.feeCents ? money(c.feeCents) + ' fee' : 'No annual fee', ageLabel(c)].filter(Boolean);
    return '<button class="cardrow" data-go="card-' + esc(c.id) + '"><span class="mini ' + tone(c) + '"></span><span><span class="nm" style="display:block;font-weight:600">' + esc(c.name) + '</span><span class="meta" style="display:block;font-size:.8125rem;color:var(--muted)">' +
      esc(metaBits.join(' · ')) + '</span>' +
      (c.status !== 'open' ? '<span class="tag">' + esc(c.status) + '</span>' : flags ? '<span class="tag amber">' + flags + ' to check</span>' : '') + '</span>' +
      '<span class="amt" style="text-align:right;font-weight:600">' + (c.status === 'open' && rows.length ? money(left) + '<small style="display:block;color:var(--muted);font-weight:500;font-size:.75rem">left</small>' : '') + '</span></button>';
  }).join('') + '</div>', '', l.length + (l.length === 1 ? ' card' : ' cards'))).join('') : empty('No matches', 'Try another name, or clear the filters.', '<button class="btn" data-act="clear-filter">Clear filters</button>');
  return '<div class="wrap">' + demoBanner() + head + search + controls + chips + body + '</div>';
}

function cardPage(id) {
  const c = cardOf(id);
  if (!c) return '<div class="wrap">' + empty('Card not found', 'It may have been removed.', '<button class="btn" data-go="wallet">Back to wallet</button>') + '</div>';
  const S = summary(), rows = S.rows.filter(r => r.b.cardId === c.id);
  const credits = rows.filter(r => r.b.type === 'credit'), other = rows.filter(r => r.b.type !== 'credit');
  const next = E.nextAnniversary(c.anniversary, today());
  const evs = W.events.filter(e => !e.deleted && W.benefits.some(b => b.id === e.benefitId && b.cardId === c.id)).sort((a, b) => (b.transactionDate || b.postingDate).localeCompare(a.transactionDate || a.postingDate));
  const kindLabel = { redemption: 'Used', refund: 'Refund or reversal', correction: 'Correction', 'balance-check': 'Balance check' };
  const creditList = credits.map(r => r.group === 'counted' || r.group === 'enroll' ? creditRow(r, { onCard: true }) : reasonRow({ ...r, reasons: r.reasons.length ? r.reasons : ['Not counted'] }));
  return '<div class="wrap"><button class="btn link" data-go="wallet">‹ Wallet</button><div class="two"><div>' +
    '<div class="face ' + tone(c) + '"><small>' + esc(c.issuer) + ' · ' + (c.kind === 'business' ? 'Business' : 'Personal') + '</small><span class="chip-ic"></span><div><h2>' + esc(c.name) + '</h2><small>' + esc(holderName(c.holderId) + (c.entityId ? ' · ' + entityName(c.entityId) : '')) + '</small></div></div>' +
    '<dl class="facts"><dt>Holder</dt><dd>' + esc(holderName(c.holderId)) + '</dd><dt>Business</dt><dd>' + esc(entityName(c.entityId) || '—') + '</dd>' +
    '<dt>Approved</dt><dd>' + (c.approvalDate ? fmtDate(c.approvalDate, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Unknown') + '</dd>' +
    '<dt>Anniversary</dt><dd>' + (c.anniversary ? fmtDate(c.anniversary, { month: 'long', day: 'numeric' }) + ' · next ' + fmtDate(next, { month: 'short', day: 'numeric', year: 'numeric' }) : '<span style="color:var(--warn)">Add it to track anniversary credits</span>') + '</dd>' +
    '<dt>Annual fee</dt><dd>' + (c.feeCents == null ? 'Unknown' : c.feeCents ? money(c.feeCents) + (next ? ', expected near ' + fmtDate(next) : '') : 'None') + '</dd>' +
    '<dt>Rewards</dt><dd>' + esc(c.program || '—') + '</dd><dt>Status</dt><dd>' + esc(c.status[0].toUpperCase() + c.status.slice(1)) + '</dd></dl>' +
    '<div class="acts" style="justify-content:flex-start;margin-bottom:20px"><button class="btn" data-act="edit-card" data-id="' + esc(c.id) + '">Edit details</button><button class="btn" data-act="add-benefit" data-id="' + esc(c.id) + '">Add benefit</button><button class="btn' + (c.status === 'open' ? ' danger' : '') + '" data-act="archive" data-id="' + esc(c.id) + '">' + (c.status === 'open' ? 'Archive' : 'Restore') + '</button></div>' +
    valueSec(c) +
    sec('Activity', evs.length ? list(evs.map(e => { const b = W.benefits.find(x => x.id === e.benefitId); return '<div class="row"><div><div class="nm">' + esc(kindLabel[e.kind]) + ' · ' + esc(b.name) + '</div><div class="meta">' + fmtDate(e.transactionDate || e.postingDate, { month: 'short', day: 'numeric', year: 'numeric' }) + (e.postingDate && e.transactionDate ? ' · posted ' + fmtDate(e.postingDate) : '') + (e.note ? ' · ' + esc(e.note) : '') + '</div></div><div class="acts"><span class="amt">' + (e.kind === 'refund' ? '+' : e.kind === 'balance-check' ? '= ' : '') + money(Math.abs(e.amountCents)) + '</span><button class="btn sm" data-act="edit-event" data-id="' + esc(e.id) + '">Edit</button></div></div>'; })) : '<p class="note">No activity logged yet.</p>') +
    '</div><div>' +
    sec('Statement credits', credits.length ? list(creditList) : '<p class="note">' + (c.productKey ? 'No credits on this card.' : 'Custom card. In the full app, its benefits are looked up from the issuer\'s public card page and shown here for you to confirm. Add them by hand for now.') + '</p>', '', credits.length + ' total') +
    sec('Other benefits', other.length ? list(other.map(r => '<div class="row"><div><div class="nm">' + esc(r.b.name) + '</div><div class="meta">' + esc(TYPE_LABEL[r.b.type] || r.b.type) + (r.b.expires ? ' · through ' + fmtDate(r.b.expires, { month: 'short', year: 'numeric' }) : '') + (r.b.notes ? ' · ' + esc(r.b.notes) : '') + '</div></div>' + (r.b.enrollment === 'required' ? '<label class="chk"><input type="checkbox" data-act="enroll" data-id="' + esc(r.b.id) + '"' + (r.b.enrolled ? ' checked' : '') + '> Enrolled</label>' : '') + '</div>')) : '<p class="note">None recorded.</p>') +
    '<p class="note" style="font-size:.8125rem;color:var(--muted)">Terms come from a historical catalog' + (credits[0] && credits[0].b.verifiedOn ? ' last checked ' + fmtDate(credits[0].b.verifiedOn, { month: 'short', day: 'numeric', year: 'numeric' }) : ', not yet verified') + '. Confirm with the issuer. ' + (c.source ? '<a href="' + esc(c.source) + '" target="_blank" rel="noopener noreferrer">Issuer page</a>' : '') + '</p>' +
    '</div></div></div>';
}

function valueSec(c) {
  const V = E.cardValue(W, c, today(), D.lowCpp);
  const row = (a, b, note = '', strong = false) => '<div class="row"><div><div class="' + (strong ? 'nm' : 'meta') + '" style="' + (strong ? '' : 'color:var(--ink)') + '">' + a + '</div>' + (note ? '<div class="meta">' + note + '</div>' : '') + '</div><div class="amt">' + b + '</div></div>';
  const net = V.netFeeCents;
  return sec('Value', list([
    row('Annual fee', V.feeCents == null ? 'Unknown' : money(V.feeCents)),
    row('Recurring credits per year', money(V.annualFaceCents), 'Face value of monthly, quarterly and yearly credits'),
    row('You’d realistically use', money(V.realisticCents), 'Each credit × your realistic-use %'),
    row(net == null ? 'Net annual cost' : net <= 0 ? 'Net annual gain' : 'Net annual cost', net == null ? '—' : money(Math.abs(net)), 'Fee minus what you’d realistically use', true),
    row('Credits used so far in ' + today().slice(0, 4), money(V.usedYtdCents)),
    row('Sign-up bonus', V.subMinCents ? 'at least ' + money(V.subMinCents) : '—', V.subPoints ? V.subPoints.toLocaleString('en-US') + ' ' + esc(c.subProgram || c.program || 'points') + ' at ' + D.lowCpp(c.subProgram || c.program) + '¢ each' + (c.subCashCents ? ' + ' + money(c.subCashCents) + ' cash' : '') + (c.subReceivedOn ? ' · received ' + fmtDate(c.subReceivedOn, { month: 'short', year: 'numeric' }) : '') : c.subCashCents ? money(c.subCashCents) + ' cash bonus' : 'Add it under Edit details'),
    ...(V.subMinCents && V.firstYearNetCents != null ? [row('First-year net value', (V.firstYearNetCents < 0 ? '−' : '') + money(Math.abs(V.firstYearNetCents)), 'Bonus + realistic credits − fee', true)] : []),
  ]), '', ageLabel(c));
}

function alertRows(list, emptyText) { return list.length ? '<div class="list">' + list.map(r => creditRow(r)).join('') + '</div>' : '<div class="list"><div class="row"><div class="meta">' + emptyText + '</div></div></div>'; }
function alertsView() {
  const A = E.alerts(W, today());
  return '<div class="wrap"><div class="head"><div><h1 class="title">Alerts</h1><p class="lede">On a phone these arrive as notifications. This preview lists them here.</p></div><button class="btn" data-go="more">Alert settings</button></div><div class="two"><div>' +
    sec('Lapsing within ' + A.soon + ' days', alertRows(A.lapsing, 'Nothing with value left ends in the next ' + A.soon + ' days.'), 'Notify ' + A.soon + ' days before, then again 7 days and 1 day before. Monthly credits only alert in their last ' + A.monthly + ' days.', A.lapsing.length + ' credits') +
    '</div><div>' + sec('Plan ahead', alertRows(A.planAhead, 'No credits of ' + money(A.big) + ' or more end in the next ' + A.ahead + ' days.'), 'Credits of ' + money(A.big) + ' or more ending within ' + A.ahead + ' days, so there is time to book travel or plan a purchase.', A.planAhead.length + ' credits') + '</div></div></div>';
}

function reviewView() {
  const open = W.cards.filter(c => c.status === 'open');
  if (!open.length) return '<div class="wrap">' + empty('Nothing to review yet', 'Add cards to compare fees with the value you get.') + '</div>';
  const vals = open.map(c => [c, E.cardValue(W, c, today(), D.lowCpp)]).sort((a, b) => (b[1].netFeeCents ?? -1e9) - (a[1].netFeeCents ?? -1e9));
  const tot = k => vals.reduce((s, [, v]) => s + (v[k] || 0), 0);
  const fees = tot('feeCents'), real = tot('realisticCents');
  return '<div class="wrap"><div class="head"><div><h1 class="title">Review</h1><p class="lede">Each card’s annual fee against the credits you’d realistically use. Cards that cost the most sit at the top.</p></div></div>' +
    '<section class="hero"><div class="pair"><div><div class="big">' + money(fees) + '</div><div class="cap">Annual fees on open cards</div></div><div><div class="big mid">' + money(real) + '</div><div class="cap">Credits you’d realistically use per year</div><div class="sub">' + (real >= fees ? 'Your cards pay for themselves by ' + money(real - fees) : 'Net cost ' + money(fees - real) + ' a year before points earned') + '</div></div></div></section>' +
    sec('By card', '<div class="list">' + vals.map(([c, v]) => '<button class="cardrow" data-go="card-' + esc(c.id) + '"><span class="mini ' + tone(c) + '"></span><span><span class="nm" style="display:block;font-weight:600">' + esc(c.name) + '</span><span class="meta" style="display:block;font-size:.8125rem;color:var(--muted)">' + esc([holderName(c.holderId), entityName(c.entityId), ageLabel(c)].filter(Boolean).join(' · ')) + '<br>Fee ' + (v.feeCents == null ? 'unknown' : money(v.feeCents)) + ' · realistic credits ' + money(v.realisticCents) + (v.subMinCents ? ' · bonus ≥ ' + money(v.subMinCents) : '') + '</span></span>' +
      '<span class="amt" style="text-align:right;font-weight:600">' + (v.netFeeCents == null ? '—' : (v.netFeeCents > 0 ? money(v.netFeeCents) + '<small style="display:block;color:var(--warn);font-weight:600;font-size:.75rem">net cost</small>' : money(-v.netFeeCents) + '<small style="display:block;color:var(--teal);font-weight:600;font-size:.75rem">net gain</small>')) + '</span></button>').join('') + '</div>') +
    '<p class="note" style="color:var(--muted);font-size:.875rem">Coming next here: renewal reminders, keep or downgrade considerations, and issuer rule tracking. Points earned from spending are not included yet.</p></div>';
}

// ---------- Onboarding ----------
// Steps are computed from answers: people → businesses → how to add cards → banks → each person's personal
// and business cards → each person's personal and business points → done.
let OB = null;
const newOB = () => ({ i: 0, people: ['', ''], hasBiz: null, biz: [], method: '', banks: [], picks: [], points: {} });
function obSteps() {
  const st = ['welcome', 'how', 'people', 'biz', 'method'];
  if (OB.method === 'sheet') return [...st, 'sheet'];
  if (OB.method !== 'pick') return st;
  st.push('banks');
  const ppl = obPeople(), hasBiz = OB.hasBiz && obBiz().length;
  ppl.forEach((_, i) => { st.push('cards:' + i + ':personal'); if (hasBiz) st.push('cards:' + i + ':business'); });
  ppl.forEach((_, i) => ['personal', 'business'].forEach(lv => { if (OB.picks.some(p => p.holder === i && p.level === lv)) st.push('points:' + i + ':' + lv); }));
  st.push('done');
  return st;
}
const obPeople = () => { const n = OB.people.map(x => x.trim()); return [n[0] || 'Me', ...n.slice(1).filter(Boolean)]; };
const obBiz = () => OB.biz.filter(b => b.name.trim());
const poss = n => n + (/s$/i.test(n) ? '’' : '’s');
const obLabel = k => { const [t, i, lv] = k.split(':'); const n = obPeople()[+i]; return t === 'cards' ? poss(n) + ' ' + lv + ' cards' : t === 'points' ? poss(n) + ' ' + lv + ' points' : { welcome: 'Welcome', how: 'How it works', people: 'People', biz: 'Businesses', method: 'Add cards', sheet: 'Spreadsheet', banks: 'Banks', done: 'Done' }[t]; };
function onboarding() {
  OB = OB || newOB();
  const steps = obSteps(); OB.i = Math.min(OB.i, steps.length - 1);
  const key = steps[OB.i], [kind, pi, lv] = key.split(':'), ppl = obPeople(), biz = obBiz();
  const prog = '<div class="obprog"><div class="dots">' + steps.map((_, i) => '<i class="' + (i <= OB.i ? 'on' : '') + '"></i>').join('') + '</div><span>Step ' + (OB.i + 1) + ' of ' + steps.length + ' · ' + esc(obLabel(key)) + '</span></div>';
  let body = '', skip = false;
  if (kind === 'welcome') body = '<div class="ob-hero"><svg viewBox="0 0 220 140" aria-hidden="true"><rect x="20" y="30" width="150" height="95" rx="14" fill="var(--rule)"/><rect x="50" y="14" width="150" height="95" rx="14" fill="var(--teal)"/><rect x="66" y="36" width="26" height="19" rx="4" fill="var(--on-teal)" opacity=".7"/><path d="M66 84h70M66 96h44" stroke="var(--on-teal)" stroke-width="6" stroke-linecap="round" opacity=".55"/><circle cx="178" cy="98" r="22" fill="var(--soft)" stroke="var(--teal)" stroke-width="3"/><path d="M168 98l7 7 13-14" fill="none" stroke="var(--teal)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
    '<h1 class="title">Stop leaving card benefits on the table</h1><p class="lede">See what your credit cards owe you right now, get reminded before credits reset, and know whether each annual fee pays for itself.</p></div>';
  else if (kind === 'how') body = '<h1 class="title">Here’s how we help</h1>' + list([
    ['Add your household', 'Everyone whose cards you track, and any businesses with cards.'],
    ['Pick your cards', 'Choose banks and cards, or upload a spreadsheet. We load each card’s credits and reset dates.'],
    ['Log as you use', 'Tap to record a credit when it posts. Partial uses and refunds work too.'],
    ['Get nudged in time', '30 days before a credit lapses, and earlier for big ones you need to plan.'],
    ['No bank logins', 'We never ask for card numbers or bank passwords.'],
  ].map(([a, c], i) => '<div class="row"><div><div class="nm">' + (i + 1) + '. ' + a + '</div><div class="meta">' + c + '</div></div></div>'));
  else if (kind === 'people') body = '<h1 class="title">Who are you tracking cards for?</h1><p class="lede">Enter the names of everyone whose cards you manage.</p><div class="ob-form">' +
    OB.people.map((n, i) => '<label class="f">' + (i === 0 ? 'Your name' : i === 1 ? 'Spouse or partner (optional)' : 'Another person (optional)') + '<span class="inrow"><input data-obf="person" data-i="' + i + '" value="' + esc(n) + '" autocomplete="' + (i === 0 ? 'given-name' : 'off') + '" placeholder="' + (i === 0 ? 'e.g. Alex' : 'Name') + '">' + (i > 1 ? '<button type="button" class="btn sm link danger" data-act="ob-rmp" data-id="' + i + '">Remove</button>' : '') + '</span></label>').join('') +
    '<button type="button" class="btn" data-act="ob-addp">+ Add another person</button></div>';
  else if (kind === 'biz') {
    const names = ppl.length > 1 ? 'you or ' + ppl.slice(1).join(' or ') : 'you';
    body = '<h1 class="title">Do ' + esc(names) + ' have any businesses with credit cards?</h1><p class="lede">Business cards are tracked separately, so each business’s credits and caps stay apart.</p>' +
      '<div class="segs big2"><button type="button" class="opt" data-act="ob-hasbiz" data-id="yes" aria-pressed="' + (OB.hasBiz === true) + '">Yes</button><button type="button" class="opt" data-act="ob-hasbiz" data-id="no" aria-pressed="' + (OB.hasBiz === false) + '">No</button></div>' +
      (OB.hasBiz ? '<div class="ob-form" style="margin-top:16px">' + OB.biz.map((b, i) => '<div class="list"><div class="row"><div class="full grid3"><label class="f">Business name<input data-obf="bizname" data-i="' + i + '" value="' + esc(b.name) + '" placeholder="e.g. Main Street LLC or Sole proprietor"></label><label class="f">Owner<select data-obf="bizowner" data-i="' + i + '">' + ppl.map((n, j) => '<option value="' + j + '"' + (b.owner === j ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select></label></div><button type="button" class="btn sm link danger" data-act="ob-rmb" data-id="' + i + '">Remove</button></div></div>').join('') +
        '<button type="button" class="btn" data-act="ob-addb">+ Add a business</button></div>' : '');
  } else if (kind === 'method') body = '<h1 class="title">How do you want to add your cards?</h1><p class="lede">Either way you can add or change cards later.</p><div class="choice">' +
    '<button type="button" class="opt lg" data-act="ob-method" data-id="sheet" aria-pressed="' + (OB.method === 'sheet') + '"><b>Upload a spreadsheet</b><span>Fastest if you already track cards in Excel or Google Sheets. Match your columns to ours and import everything at once.</span><em>Best for 6+ cards</em></button>' +
    '<button type="button" class="opt lg" data-act="ob-method" data-id="pick" aria-pressed="' + (OB.method === 'pick') + '"><b>Pick cards one by one</b><span>Choose your banks, then each person’s personal and business cards. Takes a few minutes.</span></button></div>';
  else if (kind === 'sheet') body = '<h1 class="title">Upload your spreadsheet</h1><p class="lede">We’ll save your household and businesses, then open the importer. One row per card works; a Person column links each card to ' + esc(ppl.join(', ')) + '.</p>' +
    list(['Columns we understand: person, card, bank, business, open date, annual fee, notes, bonus points, used benefit, amount used, date used.', 'Card nicknames like CSR, Biz Plat or Ink Cash are recognized.', 'You’ll see a preview before anything is saved.'].map(x => '<div class="row"><div class="meta" style="color:var(--ink)">' + x + '</div></div>'));
  else if (kind === 'banks') body = '<h1 class="title">Which banks are your cards from?</h1><p class="lede">Select every bank anyone in your household has cards with, personal or business.</p><div class="bankgrid">' + D.BANKS.map(b => '<button type="button" class="bank" data-act="ob-bank" data-id="' + esc(b.name) + '" aria-pressed="' + OB.banks.includes(b.name) + '">' + esc(b.name) + '</button>').join('') + '</div>';
  else if (kind === 'cards') {
    skip = true;
    const who = ppl[+pi], level = lv;
    body = '<h1 class="title">' + esc(poss(who)) + ' ' + level + ' cards</h1><p class="lede">' + (level === 'business' ? 'Cards ' + esc(who) + ' holds for a business. Pick which business each one belongs to.' : 'Cards in ' + esc(poss(who)) + ' own name.') + ' Tap to add; tap again if there are two of the same card.</p>' +
      '<div class="hint"><b>Remember the sign-up bonus you got?</b> Add the points or miles (for example 60000) to see each card’s first-year value. Open date and bonus are both optional; leave them blank if you’re not sure.</div>' +
      OB.banks.map(bank => {
        const prods = D.CATALOG.filter(p => p.issuer === bank && p.kind === level);
        const mine = OB.picks.map((p, i) => [p, i]).filter(([p]) => p.issuer === bank && p.holder === +pi && p.level === level);
        return sec(esc(bank), '<div class="chips wrapchips">' + prods.map(p => '<button type="button" class="chip" data-act="ob-add" data-id="' + p.key + '">+ ' + esc(p.name) + '</button>').join('') +
          '<button type="button" class="chip" data-act="ob-add-other" data-id="' + esc(bank) + '">+ Other ' + esc(bank) + ' card</button></div>' +
          (mine.length ? '<div class="list">' + mine.map(([p, i]) => '<div class="row"><div class="full"><div class="nm" style="display:flex;justify-content:space-between;gap:8px;align-items:center">' +
            (p.key ? esc(D.CATALOG.find(x => x.key === p.key).name) : '<input data-obc="name" data-i="' + i + '" value="' + esc(p.name) + '" placeholder="Card name" aria-label="Card name">') +
            '<button type="button" class="btn sm link danger" data-act="ob-del" data-id="' + i + '">Remove</button></div><div class="grid3">' +
            (level === 'business' ? '<label class="f">Business<select data-obc="entity" data-i="' + i + '">' + biz.map((bz, j) => '<option value="' + j + '"' + (p.entity === j ? ' selected' : '') + '>' + esc(bz.name) + '</option>').join('') + '</select></label>' : '') +
            '<label class="f">Opened on (optional)<input type="date" data-obc="opened" data-i="' + i + '" value="' + esc(p.opened) + '" max="' + today() + '"></label>' +
            '<label class="f">Sign-up bonus (optional)<input type="text" inputmode="numeric" data-obc="sub" data-i="' + i + '" value="' + esc(p.sub || '') + '" placeholder="Don’t remember? Leave blank"></label></div></div></div>').join('') + '</div>' : ''));
      }).join('');
  } else if (kind === 'points') {
    const who = ppl[+pi];
    const banks = [...new Set(OB.picks.filter(p => p.holder === +pi && p.level === lv).map(p => p.issuer))];
    const k = pi + ':' + lv, store = OB.points[k] || (OB.points[k] = {});
    body = '<h1 class="title">' + esc(poss(who)) + ' ' + lv + ' points</h1><p class="lede">Enter balances the way you see them when you log in to each bank' + (lv === 'business' ? '. Business cards often keep their own points account until you combine them' : '') + '. Leave a box blank if you don’t know; blank is never counted as zero.</p>' +
      banks.map(bank => { const b = D.BANKS.find(x => x.name === bank) || { currency: bank + ' rewards', also: [] }; const vals = store[bank] || (store[bank] = {});
        return sec(esc(bank), '<div class="list">' + [b.currency, ...(lv === 'personal' ? b.also : [])].map(pr => '<div class="row"><label class="full f">' + esc(pr) + '<input type="text" inputmode="numeric" data-obp="' + esc(k) + '" data-bank="' + esc(bank) + '" data-prog="' + esc(pr) + '" value="' + esc(vals[pr] ?? '') + '" placeholder="Unknown"></label></div>').join('') + '</div>'); }).join('');
  } else {
    const per = ppl.map((n, i) => n + ': ' + OB.picks.filter(p => p.holder === i && p.level === 'personal').length + ' personal, ' + OB.picks.filter(p => p.holder === i && p.level === 'business').length + ' business');
    const pts = Object.values(OB.points).reduce((s, byBank) => s + Object.values(byBank).reduce((t, v) => t + Object.values(v).filter(x => String(x).trim() !== '').length, 0), 0);
    const subs = OB.picks.filter(p => p.sub).length;
    body = '<h1 class="title">You’re set</h1><p class="lede">' + OB.picks.length + ' cards, ' + subs + ' sign-up bonus' + (subs === 1 ? '' : 'es') + ' and ' + pts + ' points balances. Next, tick Enrolled on credits that need activation so they count toward your total.</p>' + list(per.map(x => '<div class="row"><div class="meta" style="color:var(--ink)">' + esc(x) + '</div></div>')) +
      (W.cards.length ? '<p class="note" style="margin-top:10px;color:var(--muted)">This replaces the wallet in this preview. You can undo right after.</p>' : '');
  }
  const last = OB.i === steps.length - 1;
  const nextLabel = kind === 'welcome' ? 'Get started' : kind === 'sheet' ? 'Open the importer' : last && kind === 'done' ? 'Open my wallet' : 'Continue';
  return '<div class="ob">' + prog + '<div class="ob-body">' + body + '<div class="err" id="ob-err" role="alert"></div></div><div class="ob-foot">' +
    (OB.i ? '<button class="btn" data-act="ob-back">Back</button>' : '<button class="btn" data-act="ob-exit">Not now</button>') +
    (skip ? '<button class="btn link" data-act="ob-next">Skip, add later</button>' : '') +
    '<button class="btn pri" data-act="ob-next">' + nextLabel + '</button></div></div>';
}
function obNext() {
  const steps = obSteps(), [kind] = steps[OB.i].split(':');
  const err = m => { $('#ob-err').textContent = m; };
  if (kind === 'biz' && OB.hasBiz === null) return err('Choose Yes or No.');
  if (kind === 'biz' && OB.hasBiz && !obBiz().length) return err('Add a business name, or choose No.');
  if (kind === 'method' && !OB.method) return err('Choose how to add your cards.');
  if (kind === 'banks' && !OB.banks.length) return err('Choose at least one bank.');
  if (kind === 'cards' && OB.picks.some(p => !p.key && !p.name.trim())) return err('Give each “Other” card a name, or remove it.');
  if (kind === 'cards' && OB.picks.some(p => p.sub && !/^\d[\d,]*$/.test(String(p.sub).trim()))) return err('Enter the bonus as a whole number of points, like 60000, or leave it blank.');
  if (kind === 'points') for (const byBank of Object.values(OB.points)) for (const v of Object.values(byBank)) for (const [pr, x] of Object.entries(v)) if (String(x).trim() !== '' && !/^\d[\d,]*$/.test(String(x).trim())) return err('Enter whole numbers for ' + pr + ', like 40000.');
  if (kind === 'sheet' || OB.i === steps.length - 1) return obFinish(kind === 'sheet');
  OB.i++; render(); $('#view').scrollTop = 0;
}
function obFinish(toSheet) {
  const ppl = obPeople(), bz = OB.hasBiz ? obBiz() : [];
  const holders = ppl.map(n => ({ id: uid('h'), name: n }));
  const entities = bz.map(b => ({ id: uid('e'), name: b.name.trim(), holderId: holders[b.owner || 0] ? holders[b.owner || 0].id : holders[0].id }));
  const cards = [], benefits = [], points = [];
  if (!toSheet) {
    for (const p of OB.picks) {
      const base = { holderId: holders[p.holder].id, entityId: p.level === 'business' && entities[p.entity || 0] ? entities[p.entity || 0].id : null, approvalDate: p.opened || '', anniversary: p.opened || '', subPoints: p.sub ? Number(String(p.sub).replace(/,/g, '')) : 0 };
      const id = uid('c');
      if (p.key) { cards.push(D.cardFrom(id, p.key, base)); benefits.push(...D.benefitsFor(id, p.key)); }
      else cards.push({ id, productKey: null, name: p.name.trim(), issuer: p.issuer, kind: p.level, feeCents: null, program: (D.BANKS.find(b => b.name === p.issuer) || {}).currency || '', nickname: '', status: 'open', ...base });
    }
    for (const [k, byBank] of Object.entries(OB.points)) {
      const [hi, lv] = k.split(':');
      for (const [bank, vals] of Object.entries(byBank)) for (const [program, raw] of Object.entries(vals)) {
        const txt = String(raw).trim(); if (!txt) continue;
        const [lo, hi2] = D.PROGRAMS[program] || [1, 1];
        points.push({ id: uid('pt'), holderId: holders[+hi].id, program, balance: Number(txt.replace(/,/g, '')), asOf: today(), lowCpp: lo, highCpp: hi2, source: 'Entered at setup', notes: lv === 'business' ? 'Business account' : '', bank, scope: lv });
      }
    }
  }
  const next = { schema: E.SCHEMA, onboarded: true, settings: { ...W.settings, creditLeadDays: 30, planAheadDays: 90, bigCreditCents: 20000 }, holders, entities, cards, benefits, events: [], points };
  const v = E.validateWallet(next);
  if (!v.ok) { $('#ob-err').textContent = 'Something didn’t add up: ' + v.errors[0]; return; }
  OB = null;
  change(() => { W = next; }, toSheet ? 'Household saved. Now import your sheet.' : 'Wallet created with ' + cards.length + ' cards');
  go(toSheet ? 'import' : 'home');
}

// ---------- Spreadsheet import ----------
let IM = { text: '', headers: [], rows: [], map: {}, result: '' };
const IM_FIELDS = [['holder', 'Person', /person|holder|owner|name of|who/], ['card', 'Card name *', /card|product/], ['bank', 'Bank', /bank|issuer/], ['business', 'Business', /business|entity|llc|company/],
  ['opened', 'Opened / approval date', /open|approv|since/], ['anniversary', 'Anniversary date', /anniv|renew/], ['fee', 'Annual fee', /fee/], ['notes', 'Notes', /note|comment/],
  ['subPoints', 'Sign-up bonus points', /bonus|sub/], ['benefit', 'Used benefit', /benefit|credit name|perk/], ['used', 'Amount used', /used|amount|redeem/], ['usedDate', 'Date used', /used on|date used|redeem.*date/]];
const SAMPLE_CSV = 'Person,Card,Bank,Business,Opened,Annual fee,Notes,Bonus points,Benefit used,Amount used,Date used\n' +
  'Jordan,CSR,Chase,,2024-05-14,795,Main travel card,60000,Annual travel credit,180,' + today().slice(0, 4) + '-03-02\n' +
  'Jordan,CSR,Chase,,2024-05-14,795,,,DoorDash restaurant offer,15,' + today().slice(0, 8) + '01\n' +
  'Jordan,Ink Cash,Chase,Lakeside Design LLC,3/9/2025,0,Office supplies,,,,\n' +
  'Riley,Amex Gold,American Express,,11/2023,325,,,Uber Cash,10,' + today().slice(0, 8) + '01\n' +
  'Riley,Biz Plat,American Express,Lakeside Design LLC,2025-08-20,895,Wireless bill,150000,,,\n' +
  'Riley,Venture X,Capital One,,2022-07-01,395,Custom card example,,,,';
function parseCSV(text) {
  const rows = []; let row = [], v = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { v += '"'; i++; } else q = false; } else v += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',' || ch === '\t') { row.push(v.trim()); v = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(v.trim()); v = ''; if (row.some(Boolean)) rows.push(row); row = []; }
    else v += ch;
  }
  row.push(v.trim()); if (row.some(Boolean)) rows.push(row);
  return rows;
}
function parseDateLoose(s) {
  s = String(s || '').trim(); if (!s) return ''; let m;
  if (E.isDate(s)) return s;
  if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/))) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; const d = y + '-' + m[1].padStart(2, '0') + '-' + m[2].padStart(2, '0'); return E.isDate(d) ? d : null; }
  if ((m = s.match(/^(\d{1,2})\/(\d{4})$/))) { const d = m[2] + '-' + m[1].padStart(2, '0') + '-01'; return E.isDate(d) ? d : null; }
  if ((m = s.match(/^(\d{4})-(\d{2})$/))) return E.isDate(s + '-01') ? s + '-01' : null;
  return null;
}
function imLoad(text) {
  const all = parseCSV(text);
  IM = { text, headers: all[0] || [], rows: all.slice(1), map: {}, result: '' };
  const used = new Set();
  for (const [k, , re] of IM_FIELDS) { const i = IM.headers.findIndex((h, j) => !used.has(j) && re.test(h.toLowerCase())); if (i >= 0) { IM.map[k] = i; used.add(i); } }
}
function imPlan() {
  const get = (r, k) => IM.map[k] == null ? '' : (r[IM.map[k]] || '').trim();
  const groups = new Map(), problems = [];
  IM.rows.forEach((r, n) => {
    const card = get(r, 'card'); if (!card) { problems.push('Row ' + (n + 2) + ': no card name'); return; }
    const opened = parseDateLoose(get(r, 'opened')), ann = parseDateLoose(get(r, 'anniversary'));
    if (opened === null) problems.push('Row ' + (n + 2) + ': can’t read open date “' + get(r, 'opened') + '”');
    if (ann === null) problems.push('Row ' + (n + 2) + ': can’t read anniversary “' + get(r, 'anniversary') + '”');
    const person = get(r, 'holder') || 'Me', key = [person.toLowerCase(), card.toLowerCase(), opened || ''].join('|');
    if (!groups.has(key)) {
      const prod = D.matchProduct(card), feeTxt = get(r, 'fee');
      const fee = feeTxt === '' ? (prod ? prod.fee * 100 : null) : E.parseCents(feeTxt);
      if (feeTxt !== '' && fee === null) problems.push('Row ' + (n + 2) + ': can’t read fee “' + feeTxt + '”');
      const dup = W.cards.some(c => holderName(c.holderId).toLowerCase() === person.toLowerCase() && (c.name.toLowerCase() === (prod ? prod.name : card).toLowerCase()) && (c.approvalDate || '') === (opened || ''));
      groups.set(key, { person, card, prod, bank: get(r, 'bank') || (prod ? prod.issuer : ''), business: get(r, 'business'), opened: opened || '', anniversary: ann || '', fee, notes: get(r, 'notes'), subPoints: Number(get(r, 'subPoints').replace(/,/g, '')) || 0, uses: [], dup, row: n + 2 });
    }
    const bName = get(r, 'benefit'), amt = get(r, 'used');
    if (bName || amt) {
      const cents = E.parseCents(amt), d = parseDateLoose(get(r, 'usedDate')) || today();
      if (!bName || cents === null) problems.push('Row ' + (n + 2) + ': used benefit needs a name and an amount');
      else groups.get(key).uses.push({ name: bName, cents, date: d, row: n + 2 });
    }
  });
  return { items: [...groups.values()], problems };
}
function importView() {
  const plan = IM.rows.length ? imPlan() : null;
  const mapUI = IM.headers.length ? '<div class="grid3">' + IM_FIELDS.map(([k, l]) => '<label class="f">' + l + '<select data-im="' + k + '"><option value="">Not in my sheet</option>' + IM.headers.map((h, i) => '<option value="' + i + '"' + (IM.map[k] === i ? ' selected' : '') + '>' + esc(h) + '</option>').join('') + '</select></label>').join('') + '</div>' : '';
  const prev = plan ? '<div class="scroll"><table class="pv"><thead><tr><th>Row</th><th>Person</th><th>Card</th><th>Matched to</th><th>Opened</th><th>Fee</th><th>Used benefits</th><th>Status</th></tr></thead><tbody>' + plan.items.map(it =>
    '<tr><td>' + it.row + '</td><td>' + esc(it.person) + '</td><td>' + esc(it.card) + '</td><td>' + (it.prod ? esc(it.prod.name) : '<span class="tag amber">Custom card</span>') + '</td><td>' + esc(it.opened || '—') + '</td><td>' + (it.fee == null ? '—' : money(it.fee)) + '</td><td>' + (it.uses.length ? it.uses.map(u => esc(u.name) + ' ' + money(u.cents)).join('<br>') : '—') + '</td><td>' + (it.dup ? '<span class="tag">Already in wallet, skip</span>' : '<span class="tag ok">New</span>') + '</td></tr>').join('') + '</tbody></table></div>' : '';
  const fresh = plan ? plan.items.filter(i => !i.dup).length : 0;
  return '<div class="wrap"><button class="btn link" data-go="wallet">‹ Wallet</button><div class="head"><div><h1 class="title">Import a spreadsheet</h1><p class="lede">For people with lots of cards. Export your tracker as CSV (or copy cells from Google Sheets or Excel), match your columns to ours, check the preview, then import. Benefits for recognized cards are added automatically.</p></div></div>' +
    sec('1. Your file', '<div class="list"><div class="row"><div class="full"><input type="file" id="im-file" accept=".csv,text/csv,.tsv,text/tab-separated-values" aria-label="Choose CSV file"><textarea id="im-text" placeholder="…or paste rows here, with a header row" aria-label="Paste spreadsheet rows" style="margin-top:8px">' + esc(IM.text) + '</textarea><div class="acts" style="justify-content:flex-start;margin-top:8px"><button class="btn" data-act="im-read">Read rows</button><button class="btn link" data-act="im-sample">Use a sample sheet</button></div></div></div></div>') +
    (IM.headers.length ? sec('2. Match your columns', '<div class="list"><div class="row"><div class="full">' + mapUI + '</div></div></div>', 'We guessed from your headers. Only Card name is required. One row per card; extra rows for the same person, card and open date add used benefits.') : '') +
    (plan ? sec('3. Check and import', prev + (plan.problems.length ? '<div class="err" style="margin-top:10px">Fix these before importing:<ul>' + plan.problems.slice(0, 12).map(p => '<li>' + esc(p) + '</li>').join('') + '</ul></div>' : '') +
      '<div class="acts" style="justify-content:flex-start;margin-top:12px"><button class="btn pri" data-act="im-go"' + (plan.problems.length || !fresh ? ' disabled' : '') + '>Import ' + fresh + ' card' + (fresh === 1 ? '' : 's') + '</button></div>' + (IM.result ? '<p class="preview" style="margin-top:10px">' + esc(IM.result) + '</p>' : ''), '', plan.items.length + ' cards found') : '') + '</div>';
}
function imCommit() {
  const plan = imPlan(); if (plan.problems.length) return;
  const next = JSON.parse(JSON.stringify(W));
  const hByName = n => { let h = next.holders.find(x => x.name.toLowerCase() === n.toLowerCase()); if (!h) { h = { id: uid('h'), name: n }; next.holders.push(h); } return h.id; };
  const eByName = (n, hid) => { if (!n) return null; let e = next.entities.find(x => x.name.toLowerCase() === n.toLowerCase()); if (!e) { e = { id: uid('e'), name: n, holderId: hid }; next.entities.push(e); } return e.id; };
  let cards = 0, used = 0, unmatched = 0;
  for (const it of plan.items.filter(i => !i.dup)) {
    const holderId = hByName(it.person), entityId = eByName(it.business, holderId), id = uid('c');
    const base = { holderId, entityId, approvalDate: it.opened, anniversary: it.anniversary || it.opened, feeCents: it.fee, nickname: it.notes.slice(0, 40), subPoints: it.subPoints };
    if (it.prod) { next.cards.push(D.cardFrom(id, it.prod.key, base)); next.benefits.push(...D.benefitsFor(id, it.prod.key)); }
    else next.cards.push({ id, productKey: null, name: it.card, issuer: it.bank || 'Other', kind: entityId ? 'business' : 'personal', program: '', status: 'open', ...base });
    cards++;
    for (const u of it.uses) {
      const b = next.benefits.find(x => x.cardId === id && (x.name.toLowerCase().includes(u.name.toLowerCase()) || u.name.toLowerCase().includes(x.name.toLowerCase())));
      if (!b) { unmatched++; continue; }
      next.events.push({ id: uid('ev'), benefitId: b.id, kind: 'redemption', amountCents: u.cents, transactionDate: u.date, postingDate: '', note: 'Imported', createdAt: new Date().toISOString() });
      used++;
    }
  }
  next.demo = false; next.onboarded = true;
  const v = E.validateWallet(next);
  if (!v.ok) { IM.result = 'Import stopped, nothing changed: ' + v.errors[0]; render(); return; }
  change(() => { W = next; }, 'Imported ' + cards + ' cards');
  IM.result = 'Imported ' + cards + ' cards and ' + used + ' used-benefit entries' + (unmatched ? '. ' + unmatched + ' used benefits didn’t match a benefit on that card; add them by hand.' : '.');
  render();
}

// ---------- New cards ----------
function newCardsView() {
  if (!W.holders.length) return '<div class="wrap">' + empty('Add your household first', 'Suggestions depend on who holds which cards.') + '</div>';
  const pid = W.holders.some(h => h.id === P.ncPerson) ? P.ncPerson : W.holders[0].id, who = holderName(pid);
  const mine = W.cards.filter(c => c.holderId === pid);
  const since = E.addDays(today(), -730);
  const recent = mine.filter(c => c.kind === 'personal' && c.approvalDate && c.approvalDate > since).length;
  const undated = mine.filter(c => c.kind === 'personal' && !c.approvalDate).length;
  const over = recent >= 5;
  const has = (key, ent) => mine.some(c => c.productKey === key && c.status === 'open' && (ent === undefined || c.entityId === ent));
  const had = key => mine.some(c => c.productKey === key);
  const holdsAny = keys => mine.filter(c => c.status === 'open' && keys.includes(c.productKey)).map(c => c.name);
  const elig = (p) => {
    if (p.rule === 'chase' || p.rule === 'chase-lifetime' || p.rule === 'chase-ink') {
      const t = [over ? '<span class="tag warn">Likely denied: ' + recent + '/24</span>' : '<span class="tag ok">Under 5/24 (' + recent + '/24)</span>'];
      if (p.rule === 'chase-lifetime' && had(p.key)) t.push('<span class="tag amber">Bonus is once per lifetime; you’ve had this card</span>');
      if (p.rule === 'chase-ink') t.push('<span class="tag">Chase checks 5/24 for Ink too, but Ink cards don’t add to it</span>');
      return t.join('');
    }
    if (p.rule === 'amex') return had(p.key) ? '<span class="tag amber">Amex bonus is usually once per lifetime; you’ve had this card</span>' : '<span class="tag">Amex shows a pop-up before any credit check if you’re not eligible for the bonus</span>';
    return '<span class="tag">Check the issuer’s current terms</span>' + (p.kind === 'personal' ? '<span class="tag">Adds to your 5/24 count</span>' : '');
  };
  const fit = (p, entName) => {
    const out = [];
    if (p.key === 'freedom-flex' || p.key === 'freedom-unl') { const x = holdsAny(['csr', 'csp', 'ink-pref']); if (x.length) out.push('Pairs with your ' + x[0] + ': its points can be moved over and transferred.'); }
    if (p.key === 'csp' && has('csr')) out.push('You hold the Reserve; the Preferred’s bonus is counted separately.');
    if (p.key === 'csr' && has('csp')) out.push('You hold the Preferred; the Reserve’s bonus is counted separately.');
    if (entName) out.push(entName + ' has no ' + p.name + ' yet.');
    if (p.program && !mine.some(c => c.status === 'open' && c.program === p.program)) out.push('Adds a new rewards currency: ' + p.program + '.');
    return out;
  };
  const card = (p, entName) => '<div class="row"><div class="full"><div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><div class="nm">' + esc(p.name) + '</div><div class="amt">' + (p.fee == null ? '<small>Fee: check</small>' : p.fee ? money(p.fee * 100) + '<small>per year</small>' : '$0<small>no annual fee</small>') + '</div></div>' +
    '<div class="meta">' + esc(p.issuer) + ' · ' + esc(p.why) + '</div>' + fit(p, entName).map(x => '<div class="meta" style="color:var(--teal);font-weight:600;margin-top:4px">' + esc(x) + '</div>').join('') +
    '<div class="tags">' + elig(p) + '</div><div class="meta" style="margin-top:6px">First year: depends on the current public or targeted bonus. Ongoing: the fee above against credits you’d use. <a href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">Issuer page</a></div></div></div>';
  const personal = D.PROSPECTS.filter(p => p.kind === 'personal' && !has(p.key));
  const ents = W.entities.filter(e => e.holderId === pid || mine.some(c => c.entityId === e.id));
  const chips = '<div class="chips" role="group" aria-label="Choose person">' + W.holders.map(h => '<button class="chip" data-act="ncp" data-id="' + esc(h.id) + '" aria-pressed="' + (h.id === pid) + '">' + esc(h.name) + '</button>').join('') + '</div>';
  return '<div class="wrap"><div class="head"><div><h1 class="title">New cards</h1><p class="lede">Cards ' + esc(who) + ' doesn’t hold yet, with what we can tell about eligibility. Suggestions, not offers: we never apply for you, and approval and bonuses are up to the issuer.</p></div></div>' + chips +
    '<section class="hero" style="padding:14px 16px"><div class="pair"><div><div class="big mid">' + recent + '/24</div><div class="cap">' + esc(poss(who)) + ' Chase 5/24 count</div><div class="sub">Personal cards from any bank opened in the last 24 months' + (undated ? '. ' + undated + ' card' + (undated === 1 ? ' has' : 's have') + ' no open date, so this may be low' : '') + '.</div></div><div><div class="big mid">' + (over ? 'At limit' : (5 - recent) + ' left') + '</div><div class="cap">' + (over ? 'Chase cards likely denied until a card ages out' : 'Room for Chase approvals under 5/24') + '</div><div class="sub">Business cards from most banks don’t count. Check your credit report to confirm.</div></div></div></section>' +
    sec('Personal', personal.length ? list(personal.map(p => card(p))) : '<p class="note">' + esc(who) + ' already holds every personal card we suggest.</p>', '', personal.length + ' suggestions') +
    ents.map(e => { const bp = D.PROSPECTS.filter(p => p.kind === 'business' && !has(p.key, e.id)); return bp.length ? sec(esc(e.name), list(bp.map(p => card(p, e.name))), 'Business cards for this entity', bp.length + ' suggestions') : ''; }).join('') +
    (ents.length ? '' : sec('Business', list(D.PROSPECTS.filter(p => p.kind === 'business').slice(0, 3).map(p => card(p))), 'Add a business in Settings or onboarding to tailor these.')) +
    '<p class="note" style="color:var(--muted);font-size:.8125rem">Eligibility rules summarized from issuer terms and public reporting, December 2026. Rules change; the issuer’s application page is the final word.</p></div>';
}

// ---------- Checkpoint placeholders and Settings ----------
const later = (title, lede, items) => '<div class="wrap"><div class="head"><div><h1 class="title">' + title + '</h1><p class="lede">' + lede + '</p></div></div>' + empty('Coming in the next preview checkpoint', 'This screen is planned but not built yet.') + sec('Planned for this screen', list(items.map(i => '<div class="row"><div class="meta" style="color:var(--ink)">' + esc(i) + '</div></div>'))) + '</div>';
function settings() {
  const tzs = [...new Set([W.settings.timezone, 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Phoenix', 'America/Los_Angeles', 'America/Anchorage', 'Pacific/Honolulu'])];
  const seg = (name, val, opts) => '<div class="segs" role="radiogroup" aria-label="' + name + '">' + opts.map(([v, l]) => '<label><input type="radio" name="' + name + '" value="' + v + '"' + (val === v ? ' checked' : '') + '>' + l + '</label>').join('') + '</div>';
  return '<div class="wrap"><div class="head"><div><h1 class="title">Settings</h1><p class="lede">Preview controls, reminders and your data. Everything stays in this browser.</p></div></div><div class="two"><div>' +
    sec('Appearance', '<div class="list"><div class="row"><div class="full"><div class="nm" style="margin-bottom:6px">Theme</div>' + seg('theme', P.theme, [['system', 'Match device'], ['light', 'Light'], ['dark', 'Dark']]) + '</div></div>' +
      '<div class="row"><div class="full"><div class="nm" style="margin-bottom:6px">Text size</div>' + seg('text', P.text, [['default', 'Default'], ['large', 'Large'], ['xl', 'Extra large']]) + '</div></div>' +
      '<div class="row"><div class="full"><div class="nm" style="margin-bottom:6px">Preview width</div>' + seg('frame', P.frame, [['off', 'Fill window'], ['360', 'Narrow phone 360'], ['430', 'Large phone 430']]) + '</div></div></div>') +
    sec('Dates and reminders', '<div class="list"><div class="row"><label class="full" style="display:grid;gap:4px;font-weight:600">Time zone used for "today"<select id="tz">' + tzs.map(z => '<option' + (z === W.settings.timezone ? ' selected' : '') + '>' + esc(z) + '</option>').join('') + '</select></label></div>' +
      '<div class="row"><label class="full" style="display:grid;gap:4px;font-weight:600">Lapsing alert: credits ending within (days)<input id="lead" type="number" inputmode="numeric" min="1" max="90" value="' + (W.settings.creditLeadDays ?? 30) + '"></label></div>' +
      '<div class="row"><label class="full" style="display:grid;gap:4px;font-weight:600">Plan-ahead alert for big credits (days out)<input id="ahead" type="number" inputmode="numeric" min="30" max="365" value="' + (W.settings.planAheadDays ?? 90) + '"></label></div>' +
      '<div class="row"><label class="full" style="display:grid;gap:4px;font-weight:600">A "big" credit is at least ($)<input id="bigc" type="number" inputmode="numeric" min="0" step="25" value="' + ((W.settings.bigCreditCents ?? 20000) / 100) + '"></label></div>' +
      '<div class="row"><label class="full" style="display:grid;gap:4px;font-weight:600">Preview as of a different date<small style="font-weight:500;color:var(--muted)">For testing resets. Clear it to use today.</small><input id="asof-in" type="date" value="' + esc(P.asOf) + '"></label></div></div>') +
    '</div><div>' +
    sec('Your data', '<div class="list"><div class="row"><div class="full"><div class="nm">Export</div><p class="note" style="color:var(--muted);font-size:.875rem">Versioned JSON (' + E.SCHEMA + '). Copy it somewhere safe; this preview cannot save files.</p><div class="acts" style="justify-content:flex-start;margin-top:8px"><button class="btn" data-act="export">Copy export</button><button class="btn" data-act="show-export">Show JSON</button></div><div id="export-out"></div></div></div>' +
      '<div class="row"><div class="full"><div class="nm">Import</div><p class="note" style="color:var(--muted);font-size:.875rem">Replaces this wallet only if the whole file is valid. Nothing is half-imported.</p><input type="file" id="imp-file" accept="application/json,.json" aria-label="Choose export file" style="margin:8px 0"><textarea id="imp-text" placeholder="…or paste exported JSON" aria-label="Paste exported JSON"></textarea><div id="imp-err" class="err" role="alert"></div><div class="acts" style="justify-content:flex-start;margin-top:8px"><button class="btn pri" data-act="import">Import</button></div></div></div>' +
      '<div class="row"><div class="full"><div class="nm">Add cards in bulk</div><div class="acts" style="justify-content:flex-start;margin-top:8px"><button class="btn" data-go="import">Import a spreadsheet</button><button class="btn" data-act="onboard">Preview new-user onboarding</button></div></div></div>' +
      '<div class="row"><div class="full"><div class="nm">Start over</div><div class="acts" style="justify-content:flex-start;margin-top:8px">' + (globalThis.CardPerksSeed ? '<button class="btn" data-act="mine">Reload my wallet</button>' : '') + '<button class="btn" data-act="demo">Load demo wallet</button><button class="btn danger" data-act="wipe">Start empty</button></div></div></div></div>') +
    '<p class="scope">Runtime scope: a browser prototype with synthetic data saved in this browser\'s local storage. No sign-in, no sync, no network calls, no notifications. Restart offline by reopening this page; your changes stay as long as this browser keeps site data.</p>' +
    '</div></div></div>';
}

function points() {
  const PS = E.pointsSummary(W, today()), known = { length: PS.knownN }, lo = PS.lowCents / 100, hi = PS.highCents / 100;
  const stale = p => p.asOf && E.diffDays(p.asOf, today()) > 45;
  return '<div class="wrap"><div class="head"><div><h1 class="title">Points</h1><p class="lede">Early read-only view. Editing, pooling and transfers come in the next checkpoint.</p></div></div>' +
    '<section class="hero"><div class="big">' + dollars(PS.lowCents) + '–' + dollars(PS.highCents) + '</div><div class="cap">Estimated value of the ' + known.length + ' balances you have entered</div><div class="facts"><div><b>' + known.length + ' of ' + W.points.length + '</b><span>Programs with a balance</span></div><div><b>' + PS.unknownN + '</b><span>Unknown, not counted as zero</span></div></div></section>' +
    W.holders.map(h => [h, W.points.filter(p => p.holderId === h.id)]).filter(([, l]) => l.length).map(([h, l]) => sec(esc(h.name), list(l.map(p => '<div class="row"><div><div class="nm">' + esc(p.program) + '</div><div class="meta">' + (p.bank ? 'Held at ' + esc(p.bank) + ' · ' : '') + (p.asOf ? 'As of ' + fmtDate(p.asOf, { month: 'short', day: 'numeric', year: 'numeric' }) + (p.source ? ' · ' + esc(p.source) : '') : 'No snapshot') + (p.notes ? ' · ' + esc(p.notes) : '') + '</div>' + (stale(p) ? '<div class="tags"><span class="tag amber">Older than 45 days</span></div>' : '') + '</div><div class="amt">' + (Number.isSafeInteger(p.balance) ? p.balance.toLocaleString('en-US') + '<small>' + p.lowCpp + '–' + p.highCpp + '¢ each</small>' : '<span style="color:var(--muted)">Unknown</span>') + '</div></div>')))).join('') +
    '<p class="note" style="color:var(--muted);font-size:.875rem">Values use editable cents-per-point ranges and are estimates, not cash. Snapshots are manual; nothing connects to an issuer.</p></div>';
}

// ---------- sheets ----------
const sheet = $('#sheet');
function openSheet(title, body, onSubmit, submitLabel = 'Save', extraFoot = '') {
  sheet.innerHTML = '<form novalidate><div class="sh"><h2 id="sheet-title">' + esc(title) + '</h2><button type="button" class="btn sm" data-act="close" aria-label="Close">Close</button></div><div class="sb">' + body + '<div class="err" role="alert" id="sheet-err"></div></div><div class="sf">' + extraFoot + '<button type="button" class="btn" data-act="close">Cancel</button>' + (onSubmit ? '<button class="btn pri">' + esc(submitLabel) + '</button>' : '') + '</div></form>';
  const f = sheet.querySelector('form');
  f.addEventListener('submit', e => { e.preventDefault(); if (!onSubmit) return; const msg = onSubmit(Object.fromEntries(new FormData(f)), f); if (msg) { $('#sheet-err').textContent = msg; } else sheet.close(); });
  sheet.showModal();
  return f;
}
const fieldEl = (label, name, value = '', type = 'text', attrs = '', hint = '') => '<label class="f">' + label + (hint ? '<small>' + hint + '</small>' : '') + '<input name="' + name + '" type="' + type + '" value="' + esc(value) + '" ' + attrs + '></label>';
const selectEl = (label, name, opts, val, attrs = '') => '<label class="f">' + label + '<select name="' + name + '" ' + attrs + '>' + opts.map(([v, l]) => '<option value="' + esc(v) + '"' + (String(v) === String(val ?? '') ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select></label>';

function logSheet(benefitId, eventId) {
  const ev = eventId && W.events.find(e => e.id === eventId);
  const S = summary();
  let bId = ev ? ev.benefitId : benefitId;
  const order = r => (r.u.remainingCents > 0 ? 0 : 1) + (r.u.win.end || '9999');
  const choices = S.rows.filter(r => r.b.type === 'credit' && r.card && r.card.status === 'open' && ['counted', 'enroll', 'shared'].includes(r.group)).sort((a, b) => order(a).localeCompare(order(b)));
  if (!bId && !choices.length) { toast('No active credits to log against.'); return; }
  const picker = !ev && !benefitId ? selectEl('Credit', 'benefit', choices.map(r => [r.b.id, r.b.name + ' — ' + cardLabel(r.card) + ' (' + holderName(r.card.holderId) + ')']), choices[0].b.id, 'id="lg-b"') : '';
  bId = bId || choices[0].b.id;
  const kinds = [['redemption', 'Used'], ['refund', 'Refund or reversal'], ['balance-check', 'Balance check'], ['correction', 'Correction']];
  const kind = ev ? ev.kind : 'redemption';
  const body = picker + '<div id="lg-ctx" class="preview"></div><div class="segs" role="radiogroup" aria-label="What happened">' + kinds.map(([v, l]) => '<label><input type="radio" name="kind" value="' + v + '"' + (v === kind ? ' checked' : '') + '>' + l + '</label>').join('') + '</div>' +
    fieldEl('<span id="lg-amt-l">Amount</span>', 'amount', ev ? centsInput(Math.abs(ev.amountCents)) : '', 'text', 'inputmode="decimal" autocomplete="off" required id="lg-amt"', '') +
    '<div class="grid2">' + fieldEl('Purchase date', 'transactionDate', ev ? ev.transactionDate : today(), 'date', 'max="' + today() + '"') + fieldEl('Credit posted (optional)', 'postingDate', ev ? ev.postingDate : '', 'date') + '</div>' +
    fieldEl('Note (optional)', 'note', ev ? ev.note : '', 'text', 'maxlength="140" autocomplete="off"') + '<div id="lg-after" class="preview" style="background:var(--surface);color:var(--ink)"></div>';
  const f = openSheet(ev ? 'Edit entry' : 'Log credit use', body, data => {
    const id = data.benefit || bId, b = W.benefits.find(x => x.id === id);
    let cents = E.parseCents(data.amount), sign = 1;
    if (data.kind === 'correction' && /^\s*-/.test(data.amount)) { cents = E.parseCents(data.amount.replace('-', '')); sign = -1; }
    if (cents === null || (cents === 0 && data.kind !== 'balance-check')) return 'Enter an amount like 15 or 6.40.';
    if (!E.isDate(data.transactionDate) && !E.isDate(data.postingDate)) return 'Enter the purchase date.';
    if (data.transactionDate > today()) return 'The purchase date can’t be in the future.';
    if (data.postingDate && data.transactionDate && data.postingDate < data.transactionDate) return 'The credit can’t post before the purchase.';
    if (data.kind === 'balance-check' && b.faceCents != null && cents > b.faceCents) return 'A balance can’t be more than the ' + money(b.faceCents) + ' limit.';
    const rec = { benefitId: id, kind: data.kind, amountCents: cents * sign, transactionDate: data.transactionDate, postingDate: data.postingDate || '', note: data.note.trim() };
    change(w => {
      if (ev) Object.assign(w.events.find(e => e.id === ev.id), rec, { updatedAt: new Date().toISOString() });
      else w.events.push({ id: uid('ev'), createdAt: new Date().toISOString(), ...rec });
    }, (ev ? 'Updated ' : data.kind === 'redemption' ? 'Logged ' : data.kind === 'refund' ? 'Added back ' : 'Saved ') + money(cents) + ' · ' + b.name);
  }, ev ? 'Save changes' : 'Save', ev ? '<button type="button" class="btn danger" data-act="del-event" data-id="' + esc(ev.id) + '" style="margin-right:auto">Delete</button>' : '');
  const upd = () => {
    const id = (f.benefit && f.benefit.value) || bId, b = W.benefits.find(x => x.id === id), card = cardOf(b.cardId);
    const r = S.rows.find(x => x.b.id === id), rep = r.sharedWith ? S.rows.find(x => x.b.id === r.sharedWith) : r;
    const u = rep.u, k = f.kind.value;
    $('#lg-ctx').textContent = b.name + ' · ' + card.name + ' · ' + holderName(card.holderId) + ' — ' + (u.win.known ? money(u.remainingCents) + ' of ' + money(u.face) + ' left, ' + fmtDate(u.win.start) + '–' + fmtDate(u.win.end) : 'reset window unknown');
    $('#lg-amt-l').textContent = { redemption: 'Amount credited', refund: 'Amount reversed (adds back)', 'balance-check': 'Balance the issuer shows as left', correction: 'Adjustment (use a minus sign to add value back)' }[k];
    if (!ev && k === 'redemption' && !f.amount.dataset.touched && u.remainingCents) f.amount.value = centsInput(u.remainingCents);
    const c = E.parseCents(String(f.amount.value).replace('-', '')), neg = /^\s*-/.test(f.amount.value);
    let after = u.remainingCents;
    if (c != null && u.win.known && !ev) after = k === 'redemption' ? after - c : k === 'refund' ? after + c : k === 'balance-check' ? c : after - (neg ? -c : c);
    $('#lg-after').textContent = ev ? 'Editing changes the balance after you save.' : !u.win.known ? 'Add the card anniversary to see the balance.' : after < 0 ? 'That is ' + money(-after) + ' more than is left. Check the amount.' : 'Left after this: ' + money(Math.min(u.face, after));
  };
  f.amount.addEventListener('input', () => { f.amount.dataset.touched = 1; upd(); });
  f.addEventListener('change', upd); upd();
}

function cardSheet(cardId) {
  const c = cardId && cardOf(cardId);
  if (!c) {
    const body = '<input type="search" id="cat-q" placeholder="Search the catalog" aria-label="Search the card catalog"><div class="pick" id="cat-list"></div><p class="note" style="font-size:.8125rem;color:var(--muted)">Catalog terms are a historical reference pending issuer verification.</p>';
    openSheet('Add a card', body, null, '', '<button type="button" class="btn" data-act="custom-card" style="margin-right:auto">Custom card</button>');
    const draw = () => { const q = $('#cat-q').value.toLowerCase(); $('#cat-list').innerHTML = D.CATALOG.filter(p => (p.name + ' ' + p.issuer).toLowerCase().includes(q)).map(p => '<button type="button" data-act="pick-product" data-id="' + p.key + '"><b>' + esc(p.name) + '</b><small>' + esc(p.issuer) + ' · ' + (p.kind === 'business' ? 'Business' : 'Personal') + ' · ' + p.benefits.length + ' benefits</small></button>').join('') || '<p class="note" style="padding:12px">No match. Use Custom card.</p>'; };
    $('#cat-q').addEventListener('input', draw); draw(); setTimeout(() => $('#cat-q').focus(), 50);
    return;
  }
  cardForm(c);
}
function cardForm(c, productKey) {
  const isNew = !c, p = productKey && D.CATALOG.find(x => x.key === productKey);
  const base = c || { id: uid('c'), name: p ? p.name : '', issuer: p ? p.issuer : '', kind: p ? p.kind : 'personal', feeCents: p ? p.fee * 100 : null, program: p ? p.program : '', holderId: W.holders[0] ? W.holders[0].id : '', entityId: null, nickname: '', approvalDate: '', anniversary: '', status: 'open', productKey: productKey || null };
  const body = (p ? '' : fieldEl('Card name', 'name', base.name, 'text', 'required maxlength="80"') + '<div class="grid2">' + fieldEl('Issuer', 'issuer', base.issuer, 'text', 'maxlength="60"') + selectEl('Type', 'kind', [['personal', 'Personal'], ['business', 'Business']], base.kind) + '</div>') +
    '<div class="grid2">' + selectEl('Card holder', 'holderId', W.holders.map(h => [h.id, h.name]).concat([['__new', 'Someone new…']]), base.holderId) + fieldEl('New holder name', 'newHolder', '', 'text', 'maxlength="40"', 'Only if you chose someone new') + '</div>' +
    '<div class="grid2">' + selectEl('Business', 'entityId', [['', 'None (personal use)']].concat(W.entities.map(e => [e.id, e.name])).concat([['__new', 'New business…']]), base.entityId || '') + fieldEl('New business name', 'newEntity', '', 'text', 'maxlength="60"', 'Only if you chose a new one') + '</div>' +
    fieldEl('Nickname (optional)', 'nickname', base.nickname, 'text', 'maxlength="40"') +
    '<div class="grid2">' + fieldEl('Approval date', 'approvalDate', base.approvalDate, 'date', '', 'From the approval notice') + fieldEl('Membership anniversary', 'anniversary', base.anniversary, 'date', '', 'Resets anniversary credits') + '</div>' +
    fieldEl('Annual fee', 'fee', centsInput(base.feeCents), 'text', 'inputmode="decimal"', 'Leave blank if unknown') +
    '<div class="grid2">' + fieldEl('Sign-up bonus points', 'subPoints', base.subPoints || '', 'number', 'min="0" step="1" inputmode="numeric"', 'Points or miles actually received') + selectEl('Bonus currency', 'subProgram', Object.keys(D.PROGRAMS).map(k => [k, k]), base.subProgram || base.program || 'Chase Ultimate Rewards') + '</div>' +
    '<div class="grid2">' + fieldEl('Cash bonus', 'subCash', centsInput(base.subCashCents || null), 'text', 'inputmode="decimal"', 'For cash-back bonuses') + fieldEl('Bonus received on', 'subReceivedOn', base.subReceivedOn || '', 'date') + '</div>';
  openSheet(isNew ? 'Add ' + (p ? p.name : 'custom card') : 'Edit card', body, d => {
    const fee = d.fee.trim() === '' ? null : E.parseCents(d.fee);
    if (!p && !d.name.trim()) return 'Enter the card name.';
    if (d.fee.trim() !== '' && fee === null) return 'Enter the fee like 95 or 795.00.';
    if (d.holderId === '__new' && !d.newHolder.trim()) return 'Enter the new holder’s name.';
    if (d.entityId === '__new' && !d.newEntity.trim()) return 'Enter the business name.';
    change(w => {
      let holderId = d.holderId, entityId = d.entityId || null;
      if (holderId === '__new') { holderId = uid('h'); w.holders.push({ id: holderId, name: d.newHolder.trim() }); }
      if (entityId === '__new') { entityId = uid('e'); w.entities.push({ id: entityId, name: d.newEntity.trim(), holderId }); }
      const next = { ...base, holderId, entityId, nickname: d.nickname.trim(), approvalDate: d.approvalDate, anniversary: d.anniversary, feeCents: fee, subPoints: Math.max(0, Math.round(Number(d.subPoints) || 0)), subProgram: d.subProgram, subCashCents: E.parseCents(d.subCash) || 0, subReceivedOn: d.subReceivedOn,
        ...(p ? {} : { name: d.name.trim(), issuer: d.issuer.trim(), kind: d.kind }) };
      if (isNew) { w.cards.push(next); if (p) w.benefits.push(...D.benefitsFor(next.id, p.key)); }
      else Object.assign(w.cards.find(x => x.id === base.id), next);
      if (isNew) location.hash = 'card-' + next.id;
    }, isNew ? 'Added ' + (p ? p.name : d.name.trim()) : 'Card updated');
  }, isNew ? 'Add card' : 'Save');
}
function benefitSheet(cardId) {
  const body = fieldEl('Benefit name', 'name', '', 'text', 'required maxlength="80"') +
    '<div class="grid2">' + selectEl('Type', 'type', [['credit', 'Statement credit'], ['lounge', 'Lounge'], ['protection', 'Protection'], ['award', 'Award or certificate'], ['status', 'Status'], ['perk', 'Other perk']], 'credit') + fieldEl('Limit per period', 'face', '', 'text', 'inputmode="decimal"', 'Blank if unknown') + '</div>' +
    '<div class="grid2">' + selectEl('Resets', 'reset', Object.entries(RESET_LABEL), 'monthly') + fieldEl('Ends on (optional)', 'expires', '', 'date') + '</div>' +
    '<div class="grid2">' + selectEl('Enrollment', 'enrollment', [['automatic', 'Automatic'], ['required', 'Required'], ['unknown', 'Not sure']], 'automatic') + fieldEl('Realistic use %', 'usablePct', '100', 'number', 'min="0" max="100" inputmode="numeric"', 'Feeds estimated usable value') + '</div>' +
    selectEl('Which date counts', 'dateBasis', [['transaction', 'Purchase date'], ['posting', 'Date the credit posts']], 'transaction') +
    '<label class="chk"><input type="checkbox" name="targeted"> Targeted offer I haven’t confirmed on this account</label>' + fieldEl('Notes', 'notes', '', 'text', 'maxlength="200"');
  openSheet('Add a benefit', body, d => {
    const face = d.face.trim() === '' ? null : E.parseCents(d.face);
    if (!d.name.trim()) return 'Enter a name.';
    if (d.face.trim() !== '' && face === null) return 'Enter the limit like 10 or 120.';
    if (d.reset === 'one-time' && !d.expires) return 'One-time offers need an end date.';
    change(w => w.benefits.push({ id: uid('b'), cardId, name: d.name.trim(), type: d.type, faceCents: d.type === 'credit' ? face : 0, reset: d.reset, expires: d.expires, enrollment: d.enrollment, enrolled: d.enrollment === 'required' ? false : null, usablePct: Math.min(100, Math.max(0, Number(d.usablePct) || 0)), dateBasis: d.dateBasis, targeted: !!d.targeted, targetedConfirmed: false, notes: d.notes.trim(), custom: true, source: '', verifiedOn: '' }), 'Benefit added');
  });
}
function confirmSheet(title, text, yes, label) { openSheet(title, '<p>' + esc(text) + '</p>', () => { yes(); }, label); }

// ---------- routing and render ----------
function route() { return (location.hash || '#home').slice(1); }
function render() {
  const r = route();
  const obMode = r === 'welcome' || (!W.cards.length && !W.onboarded && (r === 'home' || !location.hash));
  document.body.classList.toggle('ob-mode', obMode);
  const tab = r.startsWith('card-') || r === 'import' ? 'wallet' : r === 'alerts' ? 'home' : r === 'more' ? 'more' : TABS.some(t => t[0] === r) ? r : 'home';
  const nav = TABS.map(([k, l]) => '<button type="button" data-go="' + k + '"' + (k === tab ? ' aria-current="page"' : '') + '>' + svg(k) + '<span>' + l + '</span></button>').join('');
  document.querySelector('.tabs').innerHTML = nav;
  document.querySelector('.rail').innerHTML = '<div class="brand"><i aria-hidden="true"></i>Card Perks</div>' + nav + '<button type="button" data-go="more"' + (r === 'more' ? ' aria-current="page"' : '') + '>' + svg('more') + '<span>Settings</span></button>';
  const AL = W.cards.length ? E.alerts(W, today()) : { lapsing: [], planAhead: [] }, nAl = AL.lapsing.length + AL.planAhead.length;
  $('#asof').innerHTML = '<span>' + (P.asOf ? 'Previewing ' : '') + fmtDate(today(), { weekday: 'short', month: 'short', day: 'numeric' }) + ' · ' + esc(W.settings.timezone.split('/').pop().replace('_', ' ')) + '</span><button type="button" id="gear" data-go="more" aria-label="Settings">' + svg('more') + '</button><button type="button" id="bell" data-go="alerts" aria-label="Alerts, ' + nAl + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>' + (nAl ? '<b>' + nAl + '</b>' : '') + '</button>';
  $('#fab').hidden = obMode || r === 'import' || !(tab === 'home' || tab === 'wallet') || !W.cards.some(c => c.status === 'open');
  const v = $('#view');
  if (render.last !== r) { v.scrollTop = 0; render.last = r; }
  v.innerHTML = obMode ? onboarding() : r === 'newcards' ? newCardsView() : r === 'alerts' ? alertsView() : r === 'import' ? importView() : r === 'review' ? reviewView() : r.startsWith('card-') ? cardPage(r.slice(5)) : r === 'wallet' ? wallet() : r === 'points' && W.points && W.points.length ? points() : r === 'points'
    ? later('Points', 'Balances by person and program, with known zero kept apart from unknown.', ['Timestamped snapshots per owner, program and account', 'Pooled and transferred balances counted once', 'Ink Premier cash rewards kept separate from transferable Ultimate Rewards', 'Editable cents-per-point ranges with coverage and staleness', 'Certificates and transfer history'])
    : r === 'review' ? later('Review', 'Fee versus realized value, renewals and the actual issuer rules.', ['Net realized value against each annual fee', 'Renewal reminders and keep, downgrade or review considerations', '24-month milestone shown only as a review date, never as bonus eligibility', 'Issuer rule tracker with unknown terms called out', 'Card suggestions with first-year and ongoing value separated'])
    : r === 'more' ? settings() : home();
}
function go(r) { if (('#' + r) === location.hash) render(); else location.hash = r; $('#view').scrollTop = 0; $('#view').focus({ preventScroll: true }); }

document.addEventListener('click', e => {
  const t = e.target.closest('[data-go],[data-act]');
  if (!t) return;
  if (t.dataset.go) { go(t.dataset.go); return; }
  const { act, id } = t.dataset;
  if (act === 'enroll' || act === undefined) return;
  if (act === 'close') { sheet.close(); return; }
  if (act === 'undo' && undoSnap) { W = JSON.parse(undoSnap); undoSnap = null; persist(); render(); $('#toast').classList.remove('on'); toast('Undone'); return; }
  if (act === 'ncp') { P.ncPerson = id; savePrefs(); render(); return; }
  if (act === 'onboard') { OB = newOB(); go('welcome'); return; }
  if (act === 'ob-next') { obNext(); return; }
  if (act === 'ob-back') { OB.i = Math.max(0, OB.i - 1); render(); $('#view').scrollTop = 0; return; }
  if (act === 'ob-exit') { OB = null; if (!W.cards.length) { W.onboarded = true; persist(); } go('home'); return; }
  if (act === 'ob-addp') { OB.people.push(''); render(); return; }
  if (act === 'ob-rmp') { OB.people.splice(+id, 1); OB.picks = OB.picks.filter(p => p.holder !== +id).map(p => ({ ...p, holder: p.holder > +id ? p.holder - 1 : p.holder })); render(); return; }
  if (act === 'ob-hasbiz') { OB.hasBiz = id === 'yes'; if (OB.hasBiz && !OB.biz.length) OB.biz.push({ name: '', owner: 0 }); render(); return; }
  if (act === 'ob-addb') { OB.biz.push({ name: '', owner: 0 }); render(); return; }
  if (act === 'ob-rmb') { OB.biz.splice(+id, 1); render(); return; }
  if (act === 'ob-method') { OB.method = id; render(); return; }
  if (act === 'ob-bank') { OB.banks = OB.banks.includes(id) ? OB.banks.filter(b => b !== id) : [...OB.banks, id]; render(); return; }
  if (act === 'ob-add' || act === 'ob-add-other') { const [, pi, lv] = obSteps()[OB.i].split(':'); const pr = act === 'ob-add' ? D.CATALOG.find(x => x.key === id) : null; OB.picks.push({ key: pr ? id : null, issuer: pr ? pr.issuer : id, name: '', holder: +pi, level: lv, entity: 0, opened: '' }); render(); return; }
  if (act === 'ob-del') { OB.picks.splice(+id, 1); render(); return; }
  if (act === 'im-read') { imLoad($('#im-text').value); render(); return; }
  if (act === 'im-sample') { imLoad(SAMPLE_CSV); render(); return; }
  if (act === 'im-go') { imCommit(); return; }
  if (act === 'log') logSheet(id);
  else if (act === 'edit-event') logSheet(null, id);
  else if (act === 'del-event') { sheet.close(); change(w => { w.events.find(x => x.id === id).deleted = true; }, 'Entry deleted'); }
  else if (act === 'mode') { P.homeMode = id; savePrefs(); render(); }
  else if (act === 'holder') { P.holder = id; savePrefs(); render(); }
  else if (act === 'archived') { P.archived = !P.archived; savePrefs(); render(); }
  else if (act === 'clear-filter') { P.holder = 'all'; P.q = ''; savePrefs(); render(); }
  else if (act === 'add-card') cardSheet();
  else if (act === 'custom-card') { sheet.close(); cardForm(null); }
  else if (act === 'pick-product') { sheet.close(); cardForm(null, id); }
  else if (act === 'edit-card') cardSheet(id);
  else if (act === 'add-benefit') benefitSheet(id);
  else if (act === 'archive') { const c = cardOf(id); change(w => { w.cards.find(x => x.id === id).status = c.status === 'open' ? 'archived' : 'open'; }, c.status === 'open' ? 'Archived. Its history is kept.' : 'Restored'); }
  else if (act === 'demo') confirmSheet('Load the demo wallet?', 'This replaces what is in this browser with synthetic sample data.', () => { change(() => { W = D.demoWallet(E.localDate()); }, 'Demo wallet loaded'); go('home'); }, 'Load demo');
  else if (act === 'mine') confirmSheet('Reload your wallet?', 'This replaces changes in this browser with the wallet from your private source.', () => { change(() => { W = SEED(E.localDate()); }, 'Your wallet reloaded'); go('home'); }, 'Reload');
  else if (act === 'wipe') confirmSheet('Start with an empty wallet?', 'This clears the wallet in this browser. Undo is available for a few seconds.', () => { change(() => { W = { schema: E.SCHEMA, settings: { ...W.settings }, holders: [{ id: 'h-me', name: 'Me' }], entities: [], cards: [], benefits: [], events: [] }; }, 'Wallet cleared'); go('home'); }, 'Clear wallet');
  else if (act === 'export' || act === 'show-export') {
    const text = JSON.stringify({ ...W, exportedAt: new Date().toISOString() }, null, 2);
    if (act === 'show-export') { $('#export-out').innerHTML = '<textarea readonly aria-label="Exported JSON" style="margin-top:8px">' + esc(text) + '</textarea>'; return; }
    navigator.clipboard.writeText(text).then(() => toast('Export copied (' + Math.round(text.length / 1024) + ' KB)'), () => { $('#export-out').innerHTML = '<textarea readonly aria-label="Exported JSON" style="margin-top:8px">' + esc(text) + '</textarea>'; toast('Clipboard blocked. Select the text below to copy.'); });
  } else if (act === 'import') {
    let data; const txt = $('#imp-text').value.trim();
    try { data = JSON.parse(txt); } catch { $('#imp-err').textContent = txt ? 'That is not valid JSON. Nothing was imported.' : 'Choose a file or paste an export first.'; return; }
    const v = E.validateWallet(data);
    if (!v.ok) { $('#imp-err').innerHTML = 'Import stopped. Nothing was changed. Fix these and try again:<ul>' + v.errors.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>'; return; }
    change(() => { W = data; }, 'Imported ' + data.cards.length + ' cards'); go('home');
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.act === 'enroll') { const on = t.checked; change(w => { w.benefits.find(b => b.id === t.dataset.id).enrolled = on; }, on ? 'Marked enrolled' : 'Marked not enrolled'); return; }
  if (['theme', 'text', 'frame'].includes(t.name) && t.closest('#view')) { P[t.name] = t.value; savePrefs(); return; }
  if (t.id === 'tz') change(w => { w.settings.timezone = t.value; }, 'Time zone set to ' + t.value);
  if (t.id === 'lead') { const n = Math.round(Number(t.value)); if (n >= 1 && n <= 90) change(w => { w.settings.creditLeadDays = n; }); }
  if (t.id === 'ahead') { const n = Math.round(Number(t.value)); if (n >= 30 && n <= 365) change(w => { w.settings.planAheadDays = n; }); }
  if (t.id === 'bigc') { const n = E.parseCents(t.value); if (n != null) change(w => { w.settings.bigCreditCents = n; }); }
  if (t.id === 'groupBy' || t.id === 'sortBy') { P[t.id === 'groupBy' ? 'groupBy' : 'sort'] = t.value; savePrefs(); render(); }
  if (t.id === 'asof-in') { P.asOf = E.isDate(t.value) ? t.value : ''; savePrefs(); render(); }
  if (t.id === 'imp-file' && t.files[0]) t.files[0].text().then(s => { $('#imp-text').value = s; $('#imp-err').textContent = ''; });
});
document.addEventListener('input', e => {
  const t = e.target;
  if (!OB) return;
  if (t.dataset.obf === 'person') OB.people[+t.dataset.i] = t.value;
  if (t.dataset.obf === 'bizname') OB.biz[+t.dataset.i].name = t.value;
  if (t.dataset.obf === 'bizowner') OB.biz[+t.dataset.i].owner = +t.value;
  if (t.dataset.obc) { const p = OB.picks[+t.dataset.i]; if (p) p[t.dataset.obc] = t.dataset.obc === 'entity' ? +t.value : t.value; }
  if (t.dataset.obp) { const byBank = OB.points[t.dataset.obp] || (OB.points[t.dataset.obp] = {}); (byBank[t.dataset.bank] || (byBank[t.dataset.bank] = {}))[t.dataset.prog] = t.value; }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.obf || t.dataset.obc || t.dataset.obp) t.dispatchEvent(new Event('input', { bubbles: true }));
  if (t.dataset.im) { if (t.value === '') delete IM.map[t.dataset.im]; else IM.map[t.dataset.im] = Number(t.value); IM.result = ''; render(); }
  if (t.id === 'im-file' && t.files[0]) t.files[0].text().then(x => { imLoad(x); render(); });
});
document.addEventListener('input', e => { if (e.target.id === 'q') { P.q = e.target.value; savePrefs(); const pos = e.target.selectionStart; render(); const q = $('#q'); q.focus(); q.setSelectionRange(pos, pos); } });
sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
document.addEventListener('focusin', e => { if (e.target.closest('dialog') && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) setTimeout(() => e.target.scrollIntoView({ block: 'nearest' }), 250); });
window.addEventListener('hashchange', render);
applyPrefs(); persist(); render();
}
