// Run: node --test PREVIEW/test/
import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/engine.js';
const E = globalThis.CardPerksEngine;

const card = (o = {}) => ({ id: 'c1', name: 'Card', holderId: 'h1', status: 'open', anniversary: '', approvalDate: '', ...o });
const credit = (o = {}) => ({ id: 'b1', cardId: 'c1', type: 'credit', faceCents: 1500, reset: 'monthly', enrollment: 'automatic', ...o });
const ev = (kind, amountCents, transactionDate, o = {}) => ({ id: kind + transactionDate + amountCents, benefitId: 'b1', kind, amountCents, transactionDate, ...o });
const win = (b, c, d) => { const w = E.windowFor(b, c, d); return [w.start, w.end]; };

test('calendar resets: monthly, quarterly, semiannual, calendar year', () => {
  assert.deepEqual(win(credit(), card(), '2026-02-15'), ['2026-02-01', '2026-02-28']);
  assert.deepEqual(win(credit(), card(), '2028-02-29'), ['2028-02-01', '2028-02-29']);
  assert.deepEqual(win(credit({ reset: 'quarterly' }), card(), '2026-12-31'), ['2026-10-01', '2026-12-31']);
  assert.deepEqual(win(credit({ reset: 'quarterly' }), card(), '2027-01-01'), ['2027-01-01', '2027-03-31']);
  assert.deepEqual(win(credit({ reset: 'semiannual' }), card(), '2026-06-30'), ['2026-01-01', '2026-06-30']);
  assert.deepEqual(win(credit({ reset: 'semiannual' }), card(), '2026-07-01'), ['2026-07-01', '2026-12-31']);
  assert.deepEqual(win(credit({ reset: 'calendar-year' }), card(), '2026-12-09'), ['2026-01-01', '2026-12-31']);
});

test('anniversary resets use the membership anniversary, not the calendar', () => {
  const c = card({ anniversary: '2025-03-12' });
  const b = credit({ reset: 'cardmember-year', faceCents: 30000 });
  assert.deepEqual(win(b, c, '2026-03-11'), ['2025-03-12', '2026-03-11']);
  assert.deepEqual(win(b, c, '2026-03-12'), ['2026-03-12', '2027-03-11']);
  assert.equal(E.windowFor(b, card(), '2026-03-12').known, false, 'missing anniversary is unknown, not zero');
});

test('leap-day anniversary stays on Feb 29 in leap years (legacy drifted to Feb 28)', () => {
  const c = card({ anniversary: '2024-02-29' });
  const b = credit({ reset: 'cardmember-year' });
  assert.deepEqual(win(b, c, '2026-02-27'), ['2025-02-28', '2026-02-27']);
  assert.deepEqual(win(b, c, '2026-02-28'), ['2026-02-28', '2027-02-27']);
  assert.deepEqual(win(b, c, '2028-02-28'), ['2027-02-28', '2028-02-28']);
  assert.deepEqual(win(b, c, '2028-02-29'), ['2028-02-29', '2029-02-27']);
  assert.equal(E.nextAnniversary('2024-02-29', '2027-03-01'), '2028-02-29');
});

test('"today" follows the chosen time zone across a year boundary', () => {
  const instant = new Date('2027-01-01T07:30:00Z');
  assert.equal(E.localDate('America/Los_Angeles', instant), '2026-12-31');
  assert.equal(E.localDate('America/Denver', instant), '2027-01-01');
  assert.equal(E.localDate('America/New_York', instant), '2027-01-01');
  assert.equal(E.localDate('Pacific/Honolulu', instant), '2026-12-31');
});

test('partial use, refund and correction in integer cents', () => {
  const b = credit({ faceCents: 1000 });
  const day = '2026-12-20';
  let u = E.usage(b, card(), [ev('redemption', 640, '2026-12-02')], day);
  assert.equal(u.remainingCents, 360);
  u = E.usage(b, card(), [ev('redemption', 640, '2026-12-02'), ev('refund', 640, '2026-12-05')], day);
  assert.equal(u.remainingCents, 1000, 'a reversed charge puts the credit back');
  u = E.usage(b, card(), [ev('redemption', 710, '2026-12-02'), ev('redemption', 720, '2026-12-03', { id: 'x' }), ev('correction', -430, '2026-12-04')], day);
  assert.equal(u.remainingCents, 0);
  assert.equal(u.overCents, 0);
  u = E.usage(b, card(), [ev('redemption', 1500, '2026-12-02')], day);
  assert.deepEqual([u.remainingCents, u.overCents, u.usedCents], [0, 500, 1000], 'over-logging is flagged, never negative');
  assert.equal(E.usage(b, card(), [ev('redemption', 400, '2026-11-30')], day).remainingCents, 1000, 'last month does not count');
  assert.equal(E.usage(b, card(), [ev('redemption', 400, '2026-12-25')], day).remainingCents, 1000, 'future-dated use is ignored');
});

test('issuer balance check then later use', () => {
  const b = credit({ faceCents: 30000, reset: 'calendar-year' });
  const u = E.usage(b, card(), [ev('redemption', 5000, '2026-02-01'), ev('balance-check', 12000, '2026-06-01'), ev('redemption', 2000, '2026-07-01')], '2026-12-09');
  assert.equal(u.remainingCents, 10000);
  assert.equal(u.checkedOn, '2026-06-01');
});

test('posting date vs transaction date across a month boundary', () => {
  const e = ev('redemption', 1500, '2026-11-30', { postingDate: '2026-12-02' });
  assert.equal(E.usage(credit(), card(), [e], '2026-12-09').remainingCents, 1500, 'transaction basis: counts in November');
  assert.equal(E.usage(credit({ dateBasis: 'posting' }), card(), [e], '2026-12-09').remainingCents, 0, 'posting basis: counts in December');
});

test('money parsing rejects floats beyond cents and negatives', () => {
  assert.equal(E.parseCents('12.34'), 1234);
  assert.equal(E.parseCents('$1,250'), 125000);
  assert.equal(E.parseCents('0.1'), 10);
  assert.equal(E.parseCents('1.005'), null);
  assert.equal(E.parseCents('-5'), null);
  assert.equal(E.parseCents(''), null);
});

const wallet = () => ({
  schema: E.SCHEMA,
  settings: { creditLeadDays: 30 },
  holders: [{ id: 'h1', name: 'Avery' }, { id: 'h2', name: 'Sam' }],
  entities: [{ id: 'e1', name: 'Northwind', holderId: 'h1' }, { id: 'e2', name: 'Harbor', holderId: 'h2' }],
  cards: [
    card({ id: 'csrA', name: 'Sapphire Reserve', anniversary: '2025-03-12' }),
    card({ id: 'csrB', name: 'Sapphire Reserve', holderId: 'h2', anniversary: '2024-02-29' }),
    card({ id: 'inkA', name: 'Ink Business Cash', entityId: 'e1' }),
    card({ id: 'inkB', name: 'Ink Business Cash', holderId: 'h2', entityId: 'e2' }),
    card({ id: 'old', name: 'Archived card', status: 'archived' }),
  ],
  benefits: [
    credit({ id: 'travelA', cardId: 'csrA', faceCents: 30000, reset: 'cardmember-year' }),
    credit({ id: 'travelB', cardId: 'csrB', faceCents: 30000, reset: 'cardmember-year' }),
    credit({ id: 'icA', cardId: 'inkA', faceCents: 2000, bucket: 'instacart', enrollment: 'required', enrolled: true }),
    credit({ id: 'icB', cardId: 'inkB', faceCents: 2000, bucket: 'instacart', enrollment: 'required', enrolled: true }),
    credit({ id: 'tgt', cardId: 'csrA', faceCents: 5000, targeted: true }),
    credit({ id: 'spend', cardId: 'csrA', faceCents: 25000, reset: 'calendar-year', condition: '$75,000 calendar-year spend' }),
    credit({ id: 'enr', cardId: 'csrB', faceCents: 1000, enrollment: 'required', enrolled: false }),
    credit({ id: 'unk', cardId: 'inkA', faceCents: 1000, enrollment: 'unknown' }),
    credit({ id: 'noamt', cardId: 'inkA', faceCents: null }),
    credit({ id: 'expired', cardId: 'csrA', faceCents: 25000, reset: 'one-time', expires: '2026-06-30' }),
    credit({ id: 'onetime', cardId: 'csrA', faceCents: 25000, reset: 'one-time', expires: '2026-12-31' }),
    credit({ id: 'arch', cardId: 'old', faceCents: 9999 }),
    { id: 'lounge', cardId: 'csrA', type: 'lounge', faceCents: 0, reset: 'cardmember-year', enrollment: 'required' },
  ],
  events: [
    { id: 'ev1', benefitId: 'travelA', kind: 'redemption', amountCents: 18000, transactionDate: '2026-05-01' },
    { id: 'ev2', benefitId: 'icB', kind: 'redemption', amountCents: 1500, transactionDate: '2026-12-03' },
  ],
});

test('two same-product cards keep independent credits; shared buckets count once', () => {
  const s = E.summarize(wallet(), '2026-12-09');
  const row = id => s.rows.find(r => r.b.id === id);
  assert.equal(row('travelA').u.remainingCents, 12000);
  assert.equal(row('travelB').u.remainingCents, 30000);
  const ic = s.rows.filter(r => r.b.bucket === 'instacart');
  assert.equal(ic.filter(r => r.group === 'counted').length, 1);
  assert.equal(ic.filter(r => r.group === 'shared').length, 1);
  assert.equal(ic.find(r => r.group === 'counted').u.remainingCents, 500, 'use on either Ink reduces the shared offer');
});

test('headline excludes targeted, conditional, unenrolled, unknown, expired, archived and noncash', () => {
  const s = E.summarize(wallet(), '2026-12-09');
  const g = id => s.rows.find(r => r.b.id === id).group;
  assert.equal(g('tgt'), 'conditional');
  assert.equal(g('spend'), 'conditional');
  assert.equal(g('enr'), 'enroll');
  assert.equal(g('unk'), 'needs-info');
  assert.equal(g('noamt'), 'needs-info');
  assert.equal(g('expired'), 'inactive');
  assert.equal(g('arch'), 'inactive');
  assert.equal(g('lounge'), 'noncash');
  // counted: travelA 120 + travelB 300 + instacart 5 + one-time 250
  assert.equal(s.totals.confirmedCents, 12000 + 30000 + 500 + 25000);
  assert.equal(s.totals.annualFaceCents, 30000 + 30000 + 2000 * 12 + 0);
  assert.equal(s.totals.oneTimeCents, 25000);
  assert.equal(s.totals.ytdUsedCents, 19500);
  assert.ok(s.expiring.find(r => r.b.id === 'onetime').dueSoon, 'Dec 31 is within the 30-day lead');
  assert.ok(s.expiring.find(r => r.b.id === 'enr').dueSoon, 'unenrolled credits still remind');
  assert.equal(s.expiring.find(r => r.b.id === 'travelB').dueSoon, false);
  assert.ok(s.expiring.every((r, i, a) => i === 0 || a[i - 1].daysLeft <= r.daysLeft), 'sorted soonest first');
});

test('estimated usable value applies the per-credit usable percentage', () => {
  const w = wallet();
  w.benefits.find(b => b.id === 'travelB').usablePct = 50;
  const s = E.summarize(w, '2026-12-09');
  assert.equal(s.totals.estimatedCents, 12000 + 15000 + 500 + 25000);
});

test('corrupt import is rejected whole, with explicit paths', () => {
  assert.equal(E.validateWallet(wallet()).ok, true);
  const bad = wallet();
  bad.events.push({ id: 'ev1', benefitId: 'nope', kind: 'redemption', amountCents: 1.5, transactionDate: '2026-02-30' });
  bad.cards[0].feeCents = -1;
  const r = E.validateWallet(bad);
  assert.equal(r.ok, false);
  for (const s of ['events[2].id: duplicate', 'events[2].benefitId: unknown benefit', 'events[2].amountCents', 'transactionDate', 'cards[0].feeCents'])
    assert.ok(r.errors.some(e => e.includes(s)), 'expected error containing ' + s + '\n' + r.errors.join('\n'));
  assert.equal(E.validateWallet({ schema: 'x' }).ok, false);
});

test('points value: latest snapshot per holder+program, unknown kept apart from zero', () => {
  const w = { points: [
    { holderId: 'h1', program: 'Chase Ultimate Rewards', balance: 100000, asOf: '2026-11-01', lowCpp: 1, highCpp: 2 },
    { holderId: 'h1', program: 'chase ultimate rewards ', balance: 120000, asOf: '2026-12-01', lowCpp: 1, highCpp: 2 },
    { holderId: 'h2', program: 'Chase Ultimate Rewards', balance: null, asOf: '', lowCpp: 1, highCpp: 2 },
    { holderId: 'h1', program: 'Air Canada Aeroplan', balance: 0, asOf: '2026-11-29', lowCpp: 1, highCpp: 1.8 },
    { holderId: 'h1', program: 'Marriott Bonvoy', balance: 16462, asOf: '2026-08-01', lowCpp: 0.5, highCpp: 0.8 },
  ] };
  const s = E.pointsSummary(w, '2026-12-09');
  assert.equal(s.knownN, 3, 'known zero counts as known');
  assert.equal(s.unknownN, 1);
  assert.equal(s.staleN, 1);
  assert.equal(s.lowCents, 120000 + 0 + 8231);
  assert.equal(s.highCents, 240000 + 0 + 13170);
});

test('card value: fee minus realistic recurring credits, plus sign-up bonus at a conservative rate', () => {
  const w = wallet();
  const c = w.cards.find(x => x.id === 'csrA');
  Object.assign(c, { feeCents: 79500, subPoints: 60000, program: 'Chase Ultimate Rewards' });
  w.benefits.find(b => b.id === 'travelA').usablePct = 100;
  // csrA credits: travelA 300/yr (counted); tgt targeted (skip); spend conditional (skip); expired + onetime one-time (skip)
  const v = E.cardValue(w, c, '2026-12-09', () => 1);
  assert.equal(v.annualFaceCents, 30000);
  assert.equal(v.realisticCents, 30000);
  assert.equal(v.netFeeCents, 79500 - 30000);
  assert.equal(v.subMinCents, 60000);
  assert.equal(v.firstYearNetCents, 60000 + 30000 - 79500);
  assert.equal(v.usedYtdCents, 18000);
  // shared Instacart offer counts on one card only
  const a = E.cardValue(w, w.cards.find(x => x.id === 'inkA'), '2026-12-09');
  const b = E.cardValue(w, w.cards.find(x => x.id === 'inkB'), '2026-12-09');
  assert.equal(a.annualFaceCents + b.annualFaceCents, 2000 * 12 + 1000 * 12, 'Instacart once, plus the other monthly credit on Ink A');
});

test('alerts: lapsing within 30 days, big credits flagged up to 90 days out', () => {
  const w = wallet();
  w.settings = { creditLeadDays: 30, planAheadDays: 90, bigCreditCents: 20000 };
  w.benefits.push(credit({ id: 'bigQ', cardId: 'csrA', faceCents: 30000, reset: 'one-time', expires: '2027-02-15' }));
  w.benefits.push(credit({ id: 'smallQ', cardId: 'csrA', faceCents: 5000, reset: 'one-time', expires: '2027-02-15' }));
  const a = E.alerts(w, '2026-12-09');
  assert.ok(a.lapsing.some(r => r.b.id === 'onetime'), 'Dec 31 is 22 days away');
  assert.ok(a.planAhead.some(r => r.b.id === 'bigQ'), '$300 ending in 68 days');
  assert.ok(!a.planAhead.some(r => r.b.id === 'smallQ'), 'small credits wait for the 30-day alert');
  assert.ok(!a.lapsing.some(r => r.b.id === 'enr'), 'a monthly credit 22 days from reset is not an alert yet');
  assert.ok(E.alerts(w, '2026-12-26').lapsing.some(r => r.b.id === 'enr'), 'it alerts in its last 7 days');
  assert.ok(a.planAhead.some(r => r.b.id === 'travelB'), 'Sam\'s $300 anniversary credit ends Feb 27, 80 days out');
  assert.ok(!a.planAhead.some(r => r.b.id === 'travelA'), 'Avery\'s ends in March, beyond 90 days');
});
