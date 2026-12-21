// Card catalog (historical reference, pending issuer verification) and the synthetic demo wallet.
// Benefit terms come from the reference package's catalog.js and seed.js. Nothing here is a live offer.
(function (root) {
  'use strict';
  const E = root.CardPerksEngine;
  const C = (name, type, face, reset, o = {}) => ({ name, type, faceCents: face == null ? null : Math.round(face * 100), reset, enrollment: 'automatic', ...o });
  const REQ = { enrollment: 'required' };
  const HIST = '2026-12-09'; // date the reference package says its Chase audit was checked

  const CATALOG = [
    { key: 'csr', name: 'Sapphire Reserve', issuer: 'Chase', kind: 'personal', fee: 795, program: 'Chase Ultimate Rewards', verifiedOn: HIST,
      source: 'https://creditcards.chase.com/rewards-credit-cards/sapphire/reserve', benefits: [
      C('Annual travel credit', 'credit', 300, 'cardmember-year', { usablePct: 100 }),
      C('Exclusive Tables dining credit', 'credit', 150, 'semiannual', { usablePct: 60, notes: 'Eligible Exclusive Tables restaurants only. Count only if you would go anyway.' }),
      C('The Edit hotel credit', 'credit', 500, 'calendar-year', { usablePct: 50, notes: 'Up to $250 per eligible prepaid booking of two or more nights; $500 annual cap.' }),
      C('Select Chase Travel hotel credit', 'credit', 250, 'one-time', { expires: '2026-12-31', usablePct: 50, notes: 'One-time promo, separate from The Edit.' }),
      C('StubHub and viagogo credit', 'credit', 150, 'semiannual', { ...REQ, expires: '2027-12-31', usablePct: 40 }),
      C('DoorDash restaurant offer', 'credit', 15, 'monthly', { ...REQ, condition: 'Active DashPass membership', conditionMet: true, usablePct: 80 }),
      C('DoorDash nonrestaurant offers', 'credit', 20, 'monthly', { ...REQ, condition: 'Active DashPass membership', conditionMet: true, usablePct: 50 }),
      C('Lyft in-app credit', 'credit', 10, 'monthly', { ...REQ, expires: '2027-09-30', usablePct: 70 }),
      C('Peloton membership credit', 'credit', 10, 'monthly', { ...REQ, expires: '2027-12-31', usablePct: 0 }),
      C('Global Entry, TSA PreCheck or NEXUS', 'credit', 120, 'four-year', { usablePct: 100 }),
      C('Shops at Chase spend reward', 'credit', 250, 'calendar-year', { ...REQ, condition: '$75,000 in eligible calendar-year spend' }),
      C('Priority Pass access', 'lounge', 0, 'cardmember-year', REQ),
      C('Chase Sapphire Lounge access', 'lounge', 0, 'cardmember-year'),
      C('Primary rental collision coverage', 'protection', 0, 'cardmember-year'),
      C('Trip cancellation coverage', 'protection', 0, 'cardmember-year'),
      C('IHG One Rewards Platinum Elite', 'status', 0, 'cardmember-year', { ...REQ, expires: '2027-12-31' }),
    ] },
    { key: 'csp', name: 'Sapphire Preferred', issuer: 'Chase', kind: 'personal', fee: 95, program: 'Chase Ultimate Rewards', verifiedOn: '',
      source: 'https://creditcards.chase.com/rewards-credit-cards/sapphire/preferred', benefits: [
      C('Chase Travel hotel credit', 'credit', 50, 'cardmember-year', { usablePct: 80, notes: 'Not in the reference catalog. Verify the amount and terms with Chase.' }),
      C('Primary rental collision coverage', 'protection', 0, 'cardmember-year'),
    ] },
    { key: 'ink-cash', name: 'Ink Business Cash', issuer: 'Chase', kind: 'business', fee: 0, program: 'Chase Ultimate Rewards', verifiedOn: HIST,
      source: 'https://creditcards.chase.com/business-credit-cards/ink/cash', benefits: [
      C('Monthly Instacart offer', 'credit', 20, 'monthly', { ...REQ, bucket: 'instacart-household', condition: 'Active Instacart+ membership', conditionMet: true, expires: '2027-12-31', usablePct: 75, notes: 'One offer per household across eligible cards; not multiplied across Ink accounts.' }),
      C('Purchase protection', 'protection', 0, 'cardmember-year'),
    ] },
    { key: 'ink-unl', name: 'Ink Business Unlimited', issuer: 'Chase', kind: 'business', fee: 0, program: 'Chase Ultimate Rewards', verifiedOn: HIST,
      source: 'https://creditcards.chase.com/business-credit-cards/ink/unlimited', benefits: [
      C('Monthly Instacart offer', 'credit', 20, 'monthly', { ...REQ, bucket: 'instacart-household', condition: 'Active Instacart+ membership', conditionMet: true, expires: '2027-12-31', usablePct: 75, notes: 'One offer per household across eligible cards.' }),
      C('Purchase protection', 'protection', 0, 'cardmember-year'),
    ] },
    { key: 'ink-pref', name: 'Ink Business Preferred', issuer: 'Chase', kind: 'business', fee: 95, program: 'Chase Ultimate Rewards', verifiedOn: HIST,
      source: 'https://creditcards.chase.com/business-credit-cards/ink/business-preferred', benefits: [
      C('DoorDash nonrestaurant offer', 'credit', 10, 'monthly', { ...REQ, condition: 'Active DashPass membership', conditionMet: true, usablePct: 50, notes: 'One redemption per person per month; check existing Sapphire enrollment.' }),
      C('Cell phone protection', 'protection', 0, 'cardmember-year', { notes: 'Pay the eligible bill on this account. Check deductible and claim limits.' }),
    ] },
    { key: 'ink-prem', name: 'Ink Business Premier', issuer: 'Chase', kind: 'business', fee: 195, program: 'Ink Premier cash rewards (not transferable)', verifiedOn: HIST,
      source: 'https://creditcards.chase.com/business-credit-cards/ink/premier', benefits: [
      C('Business travel and shopping protections', 'protection', 0, 'cardmember-year'),
    ] },
    { key: 'amex-bizplat', name: 'Business Platinum Card', issuer: 'American Express', kind: 'business', fee: 895, program: 'Amex Membership Rewards', verifiedOn: '2026-12-08',
      source: 'https://global.americanexpress.com/card-benefits/terms/business-platinum', benefits: [
      C('Amex Travel lodging credit', 'credit', 300, 'semiannual', { usablePct: 60 }),
      C('Airline incidental credit', 'credit', 200, 'calendar-year', { ...REQ, usablePct: 70, notes: 'Choose the airline first. Airfare does not qualify.' }),
      C('Hilton credit', 'credit', 50, 'quarterly', { ...REQ, usablePct: 50 }),
      C('Wireless credit', 'credit', 10, 'monthly', { ...REQ, usablePct: 100 }),
      C('Indeed credit', 'credit', 90, 'quarterly', { ...REQ, usablePct: 0 }),
      C('Dell direct purchase credit', 'credit', 150, 'calendar-year', { ...REQ, usablePct: 50 }),
      C('Adobe subscription credit', 'credit', 250, 'calendar-year', { ...REQ, condition: '$600 eligible direct Adobe spend this year' }),
      C('CLEAR+ membership credit', 'credit', 209, 'calendar-year', { ...REQ, usablePct: 100 }),
      C('Centurion Lounge access', 'lounge', 0, 'cardmember-year'),
      C('Hotel elite status', 'status', 0, 'cardmember-year', REQ),
    ] },
    { key: 'amex-gold', name: 'American Express Gold Card', issuer: 'American Express', kind: 'personal', fee: 325, program: 'Amex Membership Rewards', verifiedOn: '2026-12-08',
      source: 'https://www.americanexpress.com/en-us/account/get-started/gold/explore-benefits', benefits: [
      C('Dining credit', 'credit', 10, 'monthly', { ...REQ, usablePct: 80 }),
      C('Uber Cash', 'credit', 10, 'monthly', { usablePct: 90 }),
      C('Resy credit', 'credit', 50, 'semiannual', { ...REQ, usablePct: 80 }),
      C('Dunkin’ credit', 'credit', 7, 'monthly', { ...REQ, usablePct: 30 }),
    ] },
    { key: 'boundless', name: 'Marriott Bonvoy Boundless', issuer: 'Chase', kind: 'personal', fee: 95, program: 'Marriott Bonvoy', verifiedOn: '2026-12-08',
      source: 'https://creditcards.chase.com/travel-credit-cards/marriott-bonvoy/boundless', benefits: [
      C('Anniversary free night award', 'award', 0, 'cardmember-year', { notes: 'Check issue date and expiration in the holder’s Marriott account.' }),
      C('15 elite night credits', 'status', 0, 'calendar-year'),
    ] },
    { key: 'delta-gold-biz', name: 'Delta SkyMiles Gold Business Card', issuer: 'American Express', kind: 'business', fee: 150, program: 'Delta SkyMiles', verifiedOn: '2026-12-08',
      source: 'https://www.americanexpress.com/us/credit-cards/business/business-credit-cards/delta-skymiles-gold-business-american-express-card/', benefits: [
      C('Delta Stays credit', 'credit', 150, 'calendar-year', { usablePct: 40 }),
      C('First checked bag', 'perk', 0, 'cardmember-year'),
    ] },
    { key: 'freedom-unl', name: 'Freedom Unlimited', issuer: 'Chase', kind: 'personal', fee: 0, program: 'Chase Ultimate Rewards', verifiedOn: '2026-12-08',
      source: 'https://creditcards.chase.com/cash-back-credit-cards/freedom/unlimited', benefits: [
      C('Purchase protection', 'protection', 0, 'cardmember-year'),
      C('Extended warranty', 'protection', 0, 'cardmember-year'),
    ] },
  ];

  // Banks shown in onboarding, and the points currencies each one manages (its own plus co-brands often seen there).
  const BANKS = [
    { name: 'Chase', currency: 'Chase Ultimate Rewards', also: ['Marriott Bonvoy', 'World of Hyatt', 'United MileagePlus', 'Southwest Rapid Rewards', 'IHG One Rewards'] },
    { name: 'American Express', currency: 'Amex Membership Rewards', also: ['Delta SkyMiles', 'Hilton Honors', 'Marriott Bonvoy'] },
    { name: 'Citi', currency: 'Citi ThankYou Points', also: ['American AAdvantage'] },
    { name: 'Capital One', currency: 'Capital One Miles', also: [] },
    { name: 'Bank of America', currency: 'Bank of America Points', also: ['Alaska/Hawaiian Atmos Rewards'] },
    { name: 'U.S. Bank', currency: 'U.S. Bank Rewards', also: [] },
    { name: 'Wells Fargo', currency: 'Wells Fargo Rewards', also: [] },
    { name: 'Barclays', currency: 'Barclays Points', also: ['JetBlue TrueBlue', 'American AAdvantage'] },
    { name: 'Discover', currency: 'Discover Cashback', also: [] },
  ];
  // Editable planning ranges in cents per point (low, high) — estimates, not offers.
  const PROGRAMS = {
    'Chase Ultimate Rewards': [1, 2], 'Amex Membership Rewards': [0.6, 2], 'Citi ThankYou Points': [1, 1.6], 'Capital One Miles': [0.5, 1.6],
    'Marriott Bonvoy': [0.5, 0.8], 'Hilton Honors': [0.4, 0.6], 'World of Hyatt': [1, 1.8], 'IHG One Rewards': [0.4, 0.6],
    'Delta SkyMiles': [1, 1.3], 'United MileagePlus': [1, 1.4], 'American AAdvantage': [1, 1.5], 'Southwest Rapid Rewards': [1.1, 1.4],
    'Alaska/Hawaiian Atmos Rewards': [1, 1.5], 'JetBlue TrueBlue': [1, 1.4], 'Air Canada Aeroplan': [1, 1.8], 'BreezePoints': [1, 1],
    'Bank of America Points': [0.6, 1], 'U.S. Bank Rewards': [1, 1.5], 'Wells Fargo Rewards': [1, 1], 'Barclays Points': [1, 1], 'Discover Cashback': [1, 1],
    'Ink Premier cash rewards (not transferable)': [1, 1],
  };
  const lowCpp = p => (PROGRAMS[p] || [1, 1])[0];
  // Spreadsheet nicknames people actually type.
  const ALIASES = { csr: 'csr', 'sapphire reserve': 'csr', csp: 'csp', 'sapphire preferred': 'csp', 'ink cash': 'ink-cash', cic: 'ink-cash', 'ink unlimited': 'ink-unl', ciu: 'ink-unl',
    'ink preferred': 'ink-pref', 'ink business preferred': 'ink-pref', cip: 'ink-pref', 'ink premier': 'ink-prem', 'biz plat': 'amex-bizplat', 'business platinum': 'amex-bizplat',
    'amex gold': 'amex-gold', 'gold card': 'amex-gold', boundless: 'boundless', 'marriott boundless': 'boundless', 'delta gold business': 'delta-gold-biz', 'freedom unlimited': 'freedom-unl', cfu: 'freedom-unl' };
  function matchProduct(text) {
    const t = String(text || '').toLowerCase().replace(/[®™]/g, '').replace(/\s+/g, ' ').trim();
    if (!t) return null;
    const exact = CATALOG.find(p => p.name.toLowerCase() === t);
    if (exact) return exact;
    const key = Object.keys(ALIASES).sort((a, b) => b.length - a.length).find(k => t === k || t.includes(k));
    return key ? CATALOG.find(p => p.key === ALIASES[key]) : CATALOG.find(p => t.includes(p.name.toLowerCase())) || null;
  }

  // Cards to suggest. Fees only where the reference package listed one; everything else says "check".
  // rule: how bonus eligibility is judged. Rules are summaries to verify, never a promise of approval or a bonus.
  const PROSPECTS = [
    { key: 'csp', name: 'Sapphire Preferred', issuer: 'Chase', kind: 'personal', fee: 95, program: 'Chase Ultimate Rewards', rule: 'chase-lifetime', url: 'https://creditcards.chase.com/rewards-credit-cards/sapphire/preferred', why: 'Entry Sapphire with transferable points. Its bonus is separate from the Reserve’s, and you can hold both.' },
    { key: 'csr', name: 'Sapphire Reserve', issuer: 'Chase', kind: 'personal', fee: 795, program: 'Chase Ultimate Rewards', rule: 'chase-lifetime', url: 'https://creditcards.chase.com/rewards-credit-cards/sapphire/reserve', why: 'Premium travel card. Worth it only if you would use the travel, dining and hotel credits anyway.' },
    { key: 'freedom-flex', name: 'Freedom Flex', issuer: 'Chase', kind: 'personal', fee: null, program: 'Chase Ultimate Rewards', rule: 'chase', url: 'https://creditcards.chase.com/cash-back-credit-cards/freedom/flex', why: 'Rotating bonus categories. Points become transferable when combined with a Sapphire or Ink Preferred.' },
    { key: 'freedom-unl', name: 'Freedom Unlimited', issuer: 'Chase', kind: 'personal', fee: 0, program: 'Chase Ultimate Rewards', rule: 'chase', url: 'https://creditcards.chase.com/cash-back-credit-cards/freedom/unlimited', why: '1.5× on everyday spending that your other cards don’t reward.' },
    { key: 'ink-cash', name: 'Ink Business Cash', issuer: 'Chase', kind: 'business', fee: 0, program: 'Chase Ultimate Rewards', rule: 'chase-ink', url: 'https://creditcards.chase.com/business-credit-cards/ink/cash', why: '5× on office supplies, internet, cable and phone, up to a yearly cap per account.' },
    { key: 'ink-unl', name: 'Ink Business Unlimited', issuer: 'Chase', kind: 'business', fee: 0, program: 'Chase Ultimate Rewards', rule: 'chase-ink', url: 'https://creditcards.chase.com/business-credit-cards/ink/unlimited', why: '1.5× on all business spending with no annual fee.' },
    { key: 'ink-pref', name: 'Ink Business Preferred', issuer: 'Chase', kind: 'business', fee: 95, program: 'Chase Ultimate Rewards', rule: 'chase-ink', url: 'https://creditcards.chase.com/business-credit-cards/ink/business-preferred', why: '3× on travel, shipping, telecom and ads, plus transferable points and cell phone protection.' },
    { key: 'amex-gold', name: 'American Express Gold Card', issuer: 'American Express', kind: 'personal', fee: 325, program: 'Amex Membership Rewards', rule: 'amex', url: 'https://www.americanexpress.com/us/credit-cards/card/gold-card/', why: '4× at restaurants and U.S. supermarkets, with monthly dining and Uber credits.' },
    { key: 'amex-bbp', name: 'Blue Business Plus', issuer: 'American Express', kind: 'business', fee: 0, program: 'Amex Membership Rewards', rule: 'amex', url: 'https://www.americanexpress.com/us/credit-cards/business/business-credit-cards/american-express-blue-business-plus-credit-card-amex/', why: '2× Membership Rewards on everyday business purchases up to a yearly cap, no annual fee.' },
    { key: 'amex-bizplat', name: 'Business Platinum Card', issuer: 'American Express', kind: 'business', fee: 895, program: 'Amex Membership Rewards', rule: 'amex', url: 'https://www.americanexpress.com/us/credit-cards/business/business-credit-cards/american-express-business-platinum-credit-card-amex/', why: 'Lounge access and many business credits. Only worth the fee if the credits match spending you already have.' },
    { key: 'venture-x', name: 'Venture X', issuer: 'Capital One', kind: 'personal', fee: 395, program: 'Capital One Miles', rule: 'other', url: 'https://www.capitalone.com/credit-cards/venture-x/', why: 'A different transfer program and 2× on everyday spending. Counts against Chase 5/24.' },
    { key: 'strata', name: 'Strata Premier', issuer: 'Citi', kind: 'personal', fee: 95, program: 'Citi ThankYou Points', rule: 'other', url: 'https://www.citi.com/credit-cards/citi-strata-premier-credit-card', why: 'Lower-fee way to add Citi’s transfer partners with 3× on groceries, gas and dining.' },
  ];

  // Deterministic ids keep a reloaded demo stable for export and test comparisons.
  function benefitsFor(cardId, product, overrides = {}) {
    const p = CATALOG.find(x => x.key === product);
    return p.benefits.map((t, i) => ({
      id: cardId + '-b' + (i + 1), cardId, catalogKey: product + '/' + i, ...t,
      source: p.source, verifiedOn: p.verifiedOn, custom: false, dateBasis: 'transaction',
      enrolled: t.enrollment === 'required' ? false : null, ...(overrides[i] || {}),
    }));
  }
  function cardFrom(id, product, o) {
    const p = CATALOG.find(x => x.key === product);
    return { id, productKey: product, name: p.name, issuer: p.issuer, kind: p.kind, feeCents: p.fee * 100, program: p.program,
      nickname: '', entityId: null, approvalDate: '', anniversary: '', status: 'open', ...o };
  }

  function demoWallet(today) {
    const y = today.slice(0, 4), m = today.slice(5, 7), dd = Number(today.slice(8));
    const thisMonth = d => y + '-' + m + '-' + String(Math.min(d, dd)).padStart(2, '0');
    const cards = [
      cardFrom('c-avery-csr', 'csr', { holderId: 'h-avery', approvalDate: '2025-02-20', anniversary: '2025-03-12', subPoints: 60000, subReceivedOn: '2025-05-02' }),
      cardFrom('c-sam-csr', 'csr', { holderId: 'h-sam', approvalDate: '2024-02-10', anniversary: '2024-02-29' }),
      cardFrom('c-avery-gold', 'amex-gold', { holderId: 'h-avery', approvalDate: '2023-06-05', anniversary: '2023-06-01' }),
      cardFrom('c-avery-bizplat', 'amex-bizplat', { holderId: 'h-avery', entityId: 'e-northwind', approvalDate: '2025-07-18', anniversary: '2025-08-01', subPoints: 150000, subReceivedOn: '2025-10-20' }),
      cardFrom('c-avery-inkcash', 'ink-cash', { holderId: 'h-avery', entityId: 'e-northwind', approvalDate: '2024-04-02', anniversary: '2024-04-02' }),
      cardFrom('c-sam-inkcash', 'ink-cash', { holderId: 'h-sam', entityId: 'e-harbor', approvalDate: '2025-01-15', anniversary: '', subCashCents: 75000, subReceivedOn: '2025-04-01' }),
      cardFrom('c-avery-inkpref', 'ink-pref', { holderId: 'h-avery', entityId: 'e-northwind', approvalDate: '2024-09-09', anniversary: '2024-09-01' }),
      cardFrom('c-sam-inkunl', 'ink-unl', { holderId: 'h-sam', entityId: 'e-harbor', approvalDate: '2025-01-15', anniversary: '2025-01-15' }),
      cardFrom('c-avery-premier', 'ink-prem', { holderId: 'h-avery', entityId: 'e-cedar', approvalDate: '2026-03-03', anniversary: '2026-03-01' }),
      cardFrom('c-sam-boundless', 'boundless', { holderId: 'h-sam', approvalDate: '2022-10-10', anniversary: '2022-10-01' }),
      cardFrom('c-sam-delta', 'delta-gold-biz', { holderId: 'h-sam', entityId: 'e-harbor', approvalDate: '', anniversary: '' }),
      cardFrom('c-sam-csp', 'csp', { holderId: 'h-sam', approvalDate: '2019-05-01', anniversary: '2019-05-01', status: 'archived', nickname: 'Product changed' }),
    ];
    const en = { enrolled: true };
    const benefits = [
      ...benefitsFor('c-avery-csr', 'csr', { 4: en, 5: en, 6: en, 7: en, 11: en }),
      ...benefitsFor('c-sam-csr', 'csr', { 5: en, 7: en }),
      { id: 'c-sam-csr-custom1', cardId: 'c-sam-csr', name: 'Synthetic targeted hotel offer', type: 'credit', faceCents: 5000, reset: 'one-time', expires: y + '-12-31', enrollment: 'required', enrolled: false, targeted: true, targetedConfirmed: false, custom: true, usablePct: 50, dateBasis: 'transaction', notes: 'Seen in a forum post. Not confirmed on this account, so it stays out of the totals.', source: '', verifiedOn: '' },
      ...benefitsFor('c-avery-gold', 'amex-gold', { 0: en, 2: en }),
      ...benefitsFor('c-avery-bizplat', 'amex-bizplat', { 1: en, 2: en, 3: en, 7: en, 4: { enrollment: 'unknown' } }),
      ...benefitsFor('c-avery-inkcash', 'ink-cash', { 0: en }),
      ...benefitsFor('c-sam-inkcash', 'ink-cash', { 0: en }),
      ...benefitsFor('c-avery-inkpref', 'ink-pref', { 0: en }),
      ...benefitsFor('c-sam-inkunl', 'ink-unl'),
      ...benefitsFor('c-avery-premier', 'ink-prem'),
      ...benefitsFor('c-sam-boundless', 'boundless', { 0: { notes: 'Synthetic: award issued, expires in about a year. Check the Marriott account.' } }),
      ...benefitsFor('c-sam-delta', 'delta-gold-biz'),
      ...benefitsFor('c-sam-csp', 'csp'),
      { id: 'c-avery-gold-custom1', cardId: 'c-avery-gold', name: 'Synthetic custom: streaming credit', type: 'credit', faceCents: 700, reset: 'monthly', enrollment: 'automatic', custom: true, usablePct: 100, dateBasis: 'posting', notes: 'User-added benefit carried over from a legacy wallet.', source: '', verifiedOn: '' },
    ];
    const ev = (id, benefitId, kind, amount, txDate, extra = {}) => ({ id, benefitId, kind, amountCents: Math.round(amount * 100), transactionDate: txDate, postingDate: '', note: '', createdAt: txDate + 'T12:00:00Z', ...extra });
    const events = [
      ev('ev-1', 'c-avery-csr-b6', 'redemption', 15, thisMonth(3), { note: 'Synthetic dinner order' }),
      ev('ev-2', 'c-avery-csr-b8', 'redemption', 6.4, thisMonth(4), { note: 'Partial Lyft ride' }),
      ev('ev-3', 'c-avery-gold-b2', 'redemption', 10, thisMonth(1)),
      ev('ev-4', 'c-avery-gold-b1', 'redemption', 4.25, thisMonth(2), { note: 'Partial' }),
      ev('ev-5', 'c-avery-bizplat-b4', 'redemption', 10, thisMonth(1)),
      ev('ev-6', 'c-avery-bizplat-b3', 'redemption', 50, thisMonth(2), { note: 'Hotel incidentals' }),
      ev('ev-7', 'c-avery-bizplat-b3', 'refund', 50, thisMonth(5), { note: 'Charge reversed, credit clawed back' }),
      ev('ev-8', 'c-sam-csr-b1', 'redemption', 180, y + '-03-05', { note: 'Airfare' }),
      ev('ev-9', 'c-sam-csr-b1', 'balance-check', 120, y + '-04-01', { note: 'Checked in issuer account' }),
      ev('ev-10', 'c-avery-csr-b3', 'redemption', 250, y + '-05-20', { note: 'Two-night prepaid stay' }),
      ev('ev-11', 'c-sam-inkcash-b1', 'redemption', 12, thisMonth(2), { note: 'Shared household Instacart offer' }),
      ev('ev-12', 'c-avery-gold-custom1', 'redemption', 7, thisMonth(1), { postingDate: thisMonth(1) }),
    ];
    return {
      schema: E.SCHEMA, exportedAt: '', demo: true,
      settings: { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Denver', creditLeadDays: 30, planAheadDays: 90, bigCreditCents: 20000, feeLeadDays: 45 }, onboarded: true,
      holders: [{ id: 'h-avery', name: 'Avery' }, { id: 'h-sam', name: 'Sam' }],
      entities: [
        { id: 'e-northwind', name: 'Northwind Studio LLC', holderId: 'h-avery' },
        { id: 'e-cedar', name: 'Cedar Lane Rentals LLC', holderId: 'h-avery' },
        { id: 'e-harbor', name: 'Harbor Analytics LLC', holderId: 'h-sam' },
      ],
      cards, benefits, events,
      points: [
        ['h-avery', 'Chase Ultimate Rewards', 84200, 6, 1, 2, 'Synthetic snapshot'],
        ['h-avery', 'Amex Membership Rewards', 61500, 12, 0.6, 2, 'Synthetic snapshot', 'American Express'],
        ['h-avery', 'World of Hyatt', 12000, 130, 1, 1.8, 'Synthetic, older snapshot'],
        ['h-sam', 'Chase Ultimate Rewards', null, 0, 1, 2, ''],
        ['h-sam', 'Marriott Bonvoy', 0, 20, 0.5, 0.8, 'Synthetic: confirmed zero'],
        ['h-sam', 'Delta SkyMiles', 23400, 3, 1, 1.3, 'Synthetic snapshot', 'American Express'],
      ].map(([holderId, program, balance, ago, lowCpp, highCpp, source, bank = ''], i) => ({ id: 'pt-' + (i + 1), holderId, program, balance, asOf: balance == null ? '' : E.addDays(today, -ago), lowCpp, highCpp, source, notes: '', bank })),
    };
  }

  root.CardPerksData = { CATALOG, BANKS, PROGRAMS, PROSPECTS, lowCpp, matchProduct, demoWallet, benefitsFor, cardFrom };
})(typeof globalThis !== 'undefined' ? globalThis : this);
