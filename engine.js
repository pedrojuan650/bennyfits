// Card Perks calculation engine — pure functions, no DOM, no network.
// Dates are ISO "YYYY-MM-DD" strings in the user's (or issuer's) local calendar.
// Money is integer cents. Synthetic preview code; port to TypeScript for production.
(function (root) {
  'use strict';

  const SCHEMA = 'cardperks.wallet/1';
  const RESETS = ['monthly', 'quarterly', 'semiannual', 'calendar-year', 'cardmember-year', 'four-year', 'one-time'];
  const PERIOD_MONTHS = { monthly: 1, quarterly: 3, semiannual: 6, 'calendar-year': 12 };
  const PER_YEAR = { monthly: 12, quarterly: 4, semiannual: 2, 'calendar-year': 1, 'cardmember-year': 1, 'four-year': 0.25, 'one-time': 0 };
  const BENEFIT_TYPES = ['credit', 'lounge', 'protection', 'award', 'status', 'perk'];
  const EVENT_KINDS = ['redemption', 'refund', 'correction', 'balance-check'];
  const ENROLLMENT = ['automatic', 'required', 'unknown'];

  // ---------- dates ----------
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const ymd = (y, m, d) => pad(y, 4) + '-' + pad(m) + '-' + pad(d); // m is 1-12
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return { y, m, d }; };
  const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  function isDate(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const { y, m, d } = parse(s);
    return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
  }
  function addDays(s, n) {
    const { y, m, d } = parse(s);
    const t = new Date(Date.UTC(y, m - 1, d + n));
    return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  }
  function diffDays(a, b) { // b minus a, in whole days
    const A = parse(a), B = parse(b);
    return Math.round((Date.UTC(B.y, B.m - 1, B.d) - Date.UTC(A.y, A.m - 1, A.d)) / 864e5);
  }
  // The anchor's month/day in a given year. Feb 29 falls back to Feb 28 only in non-leap years.
  function anniversaryIn(anchor, year) {
    const { m, d } = parse(anchor);
    return ymd(year, m, Math.min(d, daysInMonth(year, m)));
  }
  function nextAnniversary(anchor, day) {
    if (!isDate(anchor)) return '';
    const y = parse(day).y;
    let n = anniversaryIn(anchor, y);
    if (n < day) n = anniversaryIn(anchor, y + 1);
    return n < anchor ? anchor : n;
  }
  // "Today" in an explicit IANA time zone. Never hardcode one zone for everyone.
  function localDate(tz, instant) {
    const opts = { year: 'numeric', month: '2-digit', day: '2-digit' };
    try { return new Intl.DateTimeFormat('en-CA', { ...opts, timeZone: tz || undefined }).format(instant || new Date()); }
    catch { return new Intl.DateTimeFormat('en-CA', opts).format(instant || new Date()); }
  }

  // ---------- money ----------
  function parseCents(input) {
    const s = String(input ?? '').trim().replace(/[$,\s]/g, '');
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
    const [whole, frac = ''] = s.split('.');
    const cents = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
    return Number.isSafeInteger(cents) ? cents : null;
  }
  const isCents = n => Number.isSafeInteger(n) && n >= 0;

  // ---------- benefit windows ----------
  function windowFor(b, card, day) {
    let w;
    const r = b.reset;
    if (PERIOD_MONTHS[r]) {
      const span = PERIOD_MONTHS[r], { y, m } = parse(day);
      const first = Math.floor((m - 1) / span) * span + 1, last = first + span - 1;
      w = { start: ymd(y, first, 1), end: ymd(y, last, daysInMonth(y, last)) };
    } else if (r === 'cardmember-year') {
      const a = card && card.anniversary;
      if (!isDate(a)) return { known: false, reason: 'Add the card’s membership anniversary date' };
      let s;
      if (day < a) s = a;
      else { const y = parse(day).y; s = anniversaryIn(a, y); if (s > day) s = anniversaryIn(a, y - 1); }
      w = { start: s, end: addDays(anniversaryIn(a, parse(s).y + 1), -1) };
    } else if (r === 'four-year') {
      const a = b.anchor || (card && (card.approvalDate || card.anniversary));
      if (!isDate(a)) return { known: false, reason: 'Add the card approval date or the last use date' };
      const ay = parse(a).y;
      let k = day < a ? 0 : Math.floor((parse(day).y - ay) / 4);
      if (anniversaryIn(a, ay + 4 * k) > day && k > 0) k--;
      w = { start: anniversaryIn(a, ay + 4 * k), end: addDays(anniversaryIn(a, ay + 4 * k + 4), -1), estimated: true };
    } else if (r === 'one-time') {
      if (!isDate(b.expires)) return { known: false, reason: 'Add the offer end date' };
      w = { start: isDate(b.startsOn) ? b.startsOn : '0000-01-01', end: b.expires };
    } else {
      return { known: false, reason: 'Choose how this benefit resets' };
    }
    if (isDate(b.startsOn) && b.startsOn > w.start) w.start = b.startsOn;
    if (isDate(b.expires) && b.expires < w.end) w.end = b.expires;
    w.known = true;
    w.state = day < w.start ? 'not-started' : day > w.end ? 'expired' : 'active';
    return w;
  }

  // Which date decides the window: the purchase (transaction) or the statement credit (posting).
  const effectiveDate = (e, b) => (b.dateBasis === 'posting'
    ? (e.postingDate || e.transactionDate)
    : (e.transactionDate || e.postingDate)) || '';

  // Remaining value in the active window, replaying events in date order.
  function usage(b, card, events, day) {
    const win = windowFor(b, card, day);
    const face = isCents(b.faceCents) ? b.faceCents : null;
    const out = { win, face, usedCents: 0, remainingCents: null, checkedOn: '', overCents: 0, events: [] };
    if (!win.known || face === null) return out;
    const inWin = events
      .filter(e => !e.deleted)
      .map(e => ({ e, d: effectiveDate(e, b) }))
      .filter(x => isDate(x.d) && x.d >= win.start && x.d <= win.end && x.d <= day)
      .sort((p, q) => (p.d < q.d ? -1 : p.d > q.d ? 1 : String(p.e.createdAt || '').localeCompare(String(q.e.createdAt || ''))));
    let rem = face;
    for (const { e, d } of inWin) {
      if (e.kind === 'redemption') rem -= e.amountCents;
      else if (e.kind === 'refund') rem += e.amountCents;              // reversal puts value back
      else if (e.kind === 'correction') rem -= e.amountCents;           // signed: + means more used
      else if (e.kind === 'balance-check') { rem = e.amountCents; out.checkedOn = d; }
    }
    out.overCents = Math.max(0, -rem);
    out.remainingCents = Math.min(face, Math.max(0, rem));
    out.usedCents = face - out.remainingCents;
    out.events = inWin.map(x => x.e);
    return out;
  }

  // Decide whether a benefit belongs in the dollar headline, and if not, why.
  function classify(b, card, u) {
    if (!card || card.status !== 'open') return { group: 'inactive', reasons: ['Card is ' + (card ? card.status : 'missing')] };
    if (b.type !== 'credit') return { group: 'noncash', reasons: [] };
    const win = u.win;
    if (win.known && win.state === 'expired') return { group: 'inactive', reasons: ['Ended ' + win.end] };
    if (win.known && win.state === 'not-started') return { group: 'inactive', reasons: ['Starts ' + win.start] };
    const missing = [];
    if (!win.known) missing.push(win.reason);
    if (u.face === null) missing.push('Add the credit amount');
    if (b.enrollment === 'unknown') missing.push('Confirm whether enrollment is required');
    if (missing.length) return { group: 'needs-info', reasons: missing };
    if (b.targeted && !b.targetedConfirmed) return { group: 'conditional', reasons: ['Targeted offer not confirmed for this account'] };
    if (b.condition && !b.conditionMet) return { group: 'conditional', reasons: [b.condition] };
    if (b.enrollment === 'required' && !b.enrolled) return { group: 'enroll', reasons: ['Enrollment not confirmed'] };
    return { group: 'counted', reasons: [] };
  }

  // Whole-wallet summary for one day.
  function summarize(w, day) {
    const cards = new Map(w.cards.map(c => [c.id, c]));
    const holders = new Map((w.holders || []).map(h => [h.id, h]));
    const evBy = new Map();
    for (const e of w.events || []) { if (!evBy.has(e.benefitId)) evBy.set(e.benefitId, []); evBy.get(e.benefitId).push(e); }
    const rows = w.benefits.map(b => {
      const card = cards.get(b.cardId);
      const u = usage(b, card, evBy.get(b.id) || [], day);
      return { b, card, holder: card && holders.get(card.holderId), u, ...classify(b, card, u), members: [b] };
    });
    // Shared buckets (e.g. one household-wide offer across several cards) count once.
    const buckets = new Map();
    for (const r of rows) if (r.group === 'counted' && r.b.bucket) {
      if (!buckets.has(r.b.bucket)) buckets.set(r.b.bucket, []);
      buckets.get(r.b.bucket).push(r);
    }
    for (const list of buckets.values()) {
      if (list.length < 2) continue;
      const rep = list.reduce((a, r) => ((r.u.face || 0) > (a.u.face || 0) ? r : a), list[0]);
      const evs = list.flatMap(r => evBy.get(r.b.id) || []);
      rep.u = usage(rep.b, rep.card, evs, day);
      rep.members = list.map(r => r.b);
      for (const r of list) if (r !== rep) { r.group = 'shared'; r.reasons = ['Counted once with ' + rep.card.name]; r.sharedWith = rep.b.id; }
    }
    const counted = rows.filter(r => r.group === 'counted');
    const pct = r => (Number.isFinite(r.b.usablePct) ? Math.min(100, Math.max(0, r.b.usablePct)) : 100);
    const sum = (list, f) => list.reduce((s, r) => s + f(r), 0);
    const year = day.slice(0, 4);
    const ytd = (w.events || []).filter(e => !e.deleted).reduce((s, e) => {
      const b = w.benefits.find(x => x.id === e.benefitId);
      if (!b || b.type !== 'credit') return s;
      const d = effectiveDate(e, b);
      if (!d.startsWith(year) || d > day) return s;
      return s + (e.kind === 'redemption' ? e.amountCents : e.kind === 'refund' ? -e.amountCents : e.kind === 'correction' ? e.amountCents : 0);
    }, 0);
    const lead = (w.settings && w.settings.creditLeadDays) ?? 14;
    const live = rows.filter(r => (r.group === 'counted' || r.group === 'enroll') && r.u.remainingCents > 0);
    live.forEach(r => { r.daysLeft = diffDays(day, r.u.win.end); });
    return {
      day, rows,
      totals: {
        confirmedCents: sum(counted, r => r.u.remainingCents),
        estimatedCents: sum(counted, r => Math.round(r.u.remainingCents * pct(r) / 100)),
        periodFaceCents: sum(counted, r => r.u.face),
        annualFaceCents: sum(counted, r => Math.round(r.u.face * PER_YEAR[r.b.reset])),
        annualEstimatedCents: sum(counted, r => Math.round(r.u.face * PER_YEAR[r.b.reset] * pct(r) / 100)),
        oneTimeCents: sum(counted.filter(r => r.b.reset === 'one-time'), r => r.u.remainingCents),
        ytdUsedCents: ytd,
        countedN: counted.length,
      },
      // Soonest-ending credits with value left; `dueSoon` marks those inside the reminder lead time.
      expiring: live.sort((a, b) => a.daysLeft - b.daysLeft || b.u.remainingCents - a.u.remainingCents).map(r => Object.assign(r, { dueSoon: r.daysLeft <= lead })),
      lead,
      redeemable: rows.filter(r => r.group === 'counted' && r.u.remainingCents > 0).sort((a, b) => a.u.win.end.localeCompare(b.u.win.end)),
      enroll: rows.filter(r => r.group === 'enroll'),
      needsInfo: rows.filter(r => r.group === 'needs-info'),
      conditional: rows.filter(r => r.group === 'conditional'),
      inactive: rows.filter(r => r.group === 'inactive' && r.card && r.card.status === 'open'),
      noncash: rows.filter(r => r.group === 'noncash'),
    };
  }

  // ---------- card value ----------
  // Fee vs. recurring credits, plus the sign-up bonus. `lowCpp(program)` gives a conservative cents-per-point.
  function cardValue(w, card, day, lowCpp = () => 1) {
    const open = w.cards.filter(c => c.status === 'open').map(c => c.id);
    const seenBucket = new Map(); // shared offers count on the first open card that has them
    for (const b of w.benefits) if (b.bucket && open.includes(b.cardId) && !seenBucket.has(b.bucket)) seenBucket.set(b.bucket, b.id);
    let annualFaceCents = 0, realisticCents = 0;
    const credits = w.benefits.filter(b => b.cardId === card.id && b.type === 'credit');
    for (const b of credits) {
      if (!isCents(b.faceCents) || b.reset === 'one-time') continue;
      if (b.targeted && !b.targetedConfirmed) continue;
      if (b.condition && !b.conditionMet) continue;
      if (b.bucket && seenBucket.get(b.bucket) !== b.id) continue;
      const win = windowFor(b, card, day);
      if (win.known && win.state === 'expired') continue;
      const f = Math.round(b.faceCents * (PER_YEAR[b.reset] || 0));
      const pct = Number.isFinite(b.usablePct) ? Math.min(100, Math.max(0, b.usablePct)) : 100;
      annualFaceCents += f; realisticCents += Math.round(f * pct / 100);
    }
    const ids = new Set(credits.map(b => b.id)), year = day.slice(0, 4);
    const usedYtdCents = (w.events || []).filter(e => !e.deleted && ids.has(e.benefitId)).reduce((s, e) => {
      const b = credits.find(x => x.id === e.benefitId), d = effectiveDate(e, b);
      if (!d.startsWith(year) || d > day) return s;
      return s + (e.kind === 'redemption' ? e.amountCents : e.kind === 'refund' ? -e.amountCents : e.kind === 'correction' ? e.amountCents : 0);
    }, 0);
    const fee = isCents(card.feeCents) ? card.feeCents : null;
    const subPoints = Number.isSafeInteger(card.subPoints) && card.subPoints > 0 ? card.subPoints : 0;
    const subMinCents = Math.round(subPoints * (subPoints ? lowCpp(card.subProgram || card.program) : 0)) + (isCents(card.subCashCents) ? card.subCashCents : 0);
    return {
      feeCents: fee, annualFaceCents, realisticCents, usedYtdCents, subPoints, subMinCents,
      netFeeCents: fee === null ? null : fee - realisticCents,        // negative = the card pays you
      firstYearNetCents: fee === null ? null : subMinCents + realisticCents - fee,
    };
  }

  // ---------- alerts ----------
  // Lapsing soon: anything with value left ending within `alertDays`.
  // Plan ahead: big balances ending later, inside `planAheadDays`, so there is time to book travel etc.
  function alerts(w, day) {
    const s = summarize(w, day), st = w.settings || {};
    const soon = st.creditLeadDays ?? 30, ahead = st.planAheadDays ?? 90, big = st.bigCreditCents ?? 20000, monthly = st.monthlyLeadDays ?? 7;
    // Monthly credits always end within 30 days, so they only alert in their last week.
    return {
      lapsing: s.expiring.filter(r => r.daysLeft <= (r.b.reset === 'monthly' ? Math.min(monthly, soon) : soon)),
      monthly,
      planAhead: s.expiring.filter(r => r.daysLeft > soon && r.daysLeft <= ahead && r.u.remainingCents >= big),
      soon, ahead, big,
    };
  }

  // ---------- points ----------
  // One row per holder + program (latest snapshot wins). Unknown balances are counted apart from zero.
  function pointsSummary(w, day, staleDays = 45) {
    const latest = new Map();
    for (const p of w.points || []) {
      const k = p.holderId + '|' + String(p.program).trim().toLowerCase();
      const prev = latest.get(k);
      const known = Number.isSafeInteger(p.balance) && p.balance >= 0;
      const prevKnown = prev && Number.isSafeInteger(prev.balance) && prev.balance >= 0;
      if (!prev || (known && (!prevKnown || String(p.asOf) >= String(prev.asOf)))) latest.set(k, p);
    }
    const rows = [...latest.values()];
    const known = rows.filter(p => Number.isSafeInteger(p.balance) && p.balance >= 0);
    return {
      rows,
      knownN: known.length,
      unknownN: rows.length - known.length,
      staleN: known.filter(p => p.asOf && diffDays(p.asOf, day) > staleDays).length,
      // balance × cents-per-point = cents
      lowCents: known.reduce((s, p) => s + Math.round(p.balance * (Number(p.lowCpp) || 0)), 0),
      highCents: known.reduce((s, p) => s + Math.round(p.balance * (Number(p.highCpp) || 0)), 0),
    };
  }

  // ---------- import validation: all or nothing ----------
  function validateWallet(w) {
    const errors = [];
    const err = (path, msg) => { if (errors.length < 50) errors.push(path + ': ' + msg); };
    if (!w || typeof w !== 'object') return { ok: false, errors: ['File is not a JSON object'] };
    if (w.schema !== SCHEMA) err('schema', 'expected "' + SCHEMA + '", found ' + JSON.stringify(w.schema));
    for (const k of ['holders', 'entities', 'cards', 'benefits', 'events']) if (!Array.isArray(w[k])) err(k, 'must be a list');
    if (errors.length) return { ok: false, errors };
    const ids = new Set();
    const uniq = (path, id) => { if (typeof id !== 'string' || !id) err(path + '.id', 'missing'); else if (ids.has(id)) err(path + '.id', 'duplicate "' + id + '"'); else ids.add(id); };
    const optDate = (path, v) => { if (v && !isDate(v)) err(path, 'not a valid date "' + v + '"'); };
    const holderIds = new Set(), entityIds = new Set(), cardIds = new Set(), benefitIds = new Set();
    w.holders.forEach((h, i) => { uniq('holders[' + i + ']', h.id); holderIds.add(h.id); if (!h.name) err('holders[' + i + '].name', 'missing'); });
    w.entities.forEach((e, i) => { uniq('entities[' + i + ']', e.id); entityIds.add(e.id); if (!e.name) err('entities[' + i + '].name', 'missing'); });
    w.cards.forEach((c, i) => {
      const p = 'cards[' + i + ']'; uniq(p, c.id); cardIds.add(c.id);
      if (!c.name) err(p + '.name', 'missing');
      if (!holderIds.has(c.holderId)) err(p + '.holderId', 'unknown holder "' + c.holderId + '"');
      if (c.entityId && !entityIds.has(c.entityId)) err(p + '.entityId', 'unknown business "' + c.entityId + '"');
      if (!['open', 'archived', 'closed'].includes(c.status)) err(p + '.status', 'must be open, archived or closed');
      if (c.feeCents !== null && c.feeCents !== undefined && !isCents(c.feeCents)) err(p + '.feeCents', 'must be whole cents or null');
      ['approvalDate', 'anniversary'].forEach(k => optDate(p + '.' + k, c[k]));
    });
    w.benefits.forEach((b, i) => {
      const p = 'benefits[' + i + ']'; uniq(p, b.id); benefitIds.add(b.id);
      if (!cardIds.has(b.cardId)) err(p + '.cardId', 'unknown card "' + b.cardId + '"');
      if (!BENEFIT_TYPES.includes(b.type)) err(p + '.type', 'unknown type "' + b.type + '"');
      if (!RESETS.includes(b.reset)) err(p + '.reset', 'unknown reset "' + b.reset + '"');
      if (b.faceCents !== null && b.faceCents !== undefined && !isCents(b.faceCents)) err(p + '.faceCents', 'must be whole cents or null');
      if (!ENROLLMENT.includes(b.enrollment)) err(p + '.enrollment', 'must be automatic, required or unknown');
      ['expires', 'startsOn', 'anchor', 'verifiedOn'].forEach(k => optDate(p + '.' + k, b[k]));
    });
    w.events.forEach((e, i) => {
      const p = 'events[' + i + ']'; uniq(p, e.id);
      if (!benefitIds.has(e.benefitId)) err(p + '.benefitId', 'unknown benefit "' + e.benefitId + '"');
      if (!EVENT_KINDS.includes(e.kind)) err(p + '.kind', 'unknown kind "' + e.kind + '"');
      if (e.kind === 'correction' ? !Number.isSafeInteger(e.amountCents) : !isCents(e.amountCents)) err(p + '.amountCents', 'must be whole cents');
      if (!isDate(e.transactionDate) && !isDate(e.postingDate)) err(p, 'needs a transaction or posting date');
      optDate(p + '.transactionDate', e.transactionDate); optDate(p + '.postingDate', e.postingDate);
    });
    return { ok: errors.length === 0, errors };
  }

  const api = { SCHEMA, RESETS, PER_YEAR, BENEFIT_TYPES, EVENT_KINDS, isDate, addDays, diffDays, anniversaryIn, nextAnniversary, localDate, parseCents, windowFor, effectiveDate, usage, classify, summarize, pointsSummary, cardValue, alerts, validateWallet };
  root.CardPerksEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
