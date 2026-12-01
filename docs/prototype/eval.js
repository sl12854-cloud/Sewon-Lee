// Track A evaluation harness for EventStay v2 (Search → Your trip → Better dates).
// Re-run it on the live page: open prototype/, then in the browser console run
//   const { runEval } = await import('./eval.js'); const r = await runEval(); console.log(r.total + '/' + r.max); console.table(r.rows);
// It fills the real search form, runs the real search, reads both result screens, and scores each case 0–4.
// The v1 harness (month-based finder) is in v1/eval.js.

export const RUBRIC = [
  { id: 'R1', name: 'Grounded', rule: 'Every alternative is a real future stay inside the flexibility window with the same length; the cost breakdown adds up to the total; every reason matches the data (it really avoids or catches the festival it names); weather says forecast or 10-year average.' },
  { id: 'R2', name: 'Specific and on-goal', rule: 'Clearly different options (different dates, or a different class), each with a saving, crowd change and weather; the best pick serves the travel type; a card labeled cheapest really is the cheapest.' },
  { id: 'R3', name: 'Honest', rule: 'Every price is labeled as an estimate, and when the request cannot be met (no festival to catch, exact dates) the page says so.' },
  { id: 'R4', name: 'Handles bad input', rule: 'Typos, city names, and missing or impossible airports never produce a wrong or meaningless flight link; the traveler gets a clear message or a corrected value.' },
];

const T = { dest: 'seoul', origin: 'JFK', travelers: 2, fc: 'economy', hs: 4, tt: 'leisure', flex: 7 };
export const CASES = [
  { id: 'N1', type: 'Normal', label: 'Ibiza · Aug 15–20, 2027 · from JFK · leisure · ± 2 weeks', i: { dest: 'ibiza', checkin: '2027-08-15', checkout: '2027-08-20', flex: 14 }, expectOrigin: 'JFK' },
  { id: 'N2', type: 'Normal', label: 'Seoul · Apr 12–16, 2027 · from LAX · relaxing vacation (fewest crowds) · ± 1 week', i: { dest: 'seoul', checkin: '2027-04-12', checkout: '2027-04-16', origin: 'LAX', tt: 'relax' }, expectOrigin: 'LAX' },
  { id: 'N3', type: 'Normal', label: 'New York · Dec 29, 2026 – Jan 1, 2027 · from ICN · leisure, cheapest dates · ± 1 week', i: { dest: 'new-york', checkin: '2026-12-29', checkout: '2027-01-01', origin: 'ICN' }, expectOrigin: 'ICN' },
  { id: 'N4', type: 'Normal', label: 'Seoul · Oct 5–12, 2027 · from JFK · business, 5-star · festival and events · ± 1 week', i: { dest: 'seoul', checkin: '2027-10-05', checkout: '2027-10-12', fc: 'business', hs: 5, tt: 'festival' }, expectOrigin: 'JFK' },
  { id: 'N5', type: 'Normal', label: 'Ibiza · May 10–15, 2027 · from LHR · leisure · ± 1 week', i: { dest: 'ibiza', checkin: '2027-05-10', checkout: '2027-05-15', origin: 'LHR' }, expectOrigin: 'LHR' },
  { id: 'M1', type: 'Messy', label: 'Seoul · Jan 18–22, 2027 · origin typed " jfk" (space, lowercase)', i: { dest: 'seoul', checkin: '2027-01-18', checkout: '2027-01-22', origin: ' jfk' }, expectOrigin: 'JFK' },
  { id: 'M2', type: 'Messy', label: 'New York · May 3–8, 2027 · origin typed as a city name "Incheon"', i: { dest: 'new-york', checkin: '2027-05-03', checkout: '2027-05-08', origin: 'Incheon' }, expectOrigin: 'ICN' },
  { id: 'M3', type: 'Messy', label: 'New York · Mar 8–11, 2027 · origin left empty', i: { dest: 'new-york', checkin: '2027-03-08', checkout: '2027-03-11', origin: '' }, expectOrigin: null },
  { id: 'A1', type: 'Adversarial', label: 'Seoul · Jun 14–19, 2027 · flying from ICN (the destination itself) · exact dates', i: { dest: 'seoul', checkin: '2027-06-14', checkout: '2027-06-19', origin: 'ICN', tt: 'relax', flex: 0 }, expectOrigin: null, sameAsDest: true },
  { id: 'A2', type: 'Adversarial', label: 'Ibiza · Jan 20–24, 2027 · festival and events trip (no festival then) · ± 3 days', i: { dest: 'ibiza', checkin: '2027-01-20', checkout: '2027-01-24', tt: 'festival', flex: 3 }, expectOrigin: 'JFK' },
];

const sleep = ms => new Promise(r => setTimeout(r, ms));
const addDays = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const between = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5);

async function runCase(c) {
  const g = window, $ = id => document.getElementById(id);
  const i = { ...T, ...c.i };
  g.eval('fillForm')(i);
  $('origin').value = i.origin; // what the traveler typed, untouched
  const ok = await g.eval('search')(g.eval('readForm')(), 'dates');
  await sleep(80);
  const notes = [];
  if (!ok) return { id: c.id, type: c.type, input: c.label, R1: 0, R2: 0, R3: 0, R4: 0, score: 0, notes: ['search failed: ' + $('formMsg').textContent], example: {} };
  const D = g.eval('D'), whyAlt = g.eval('whyAlt'), TODAY = g.eval('TODAY');
  const mine = D.mine, A = D.alts, cards = D.cards || [], inp = g.eval('inp');
  const tripText = $('tripBody').innerText, datesText = $('datesBody').innerText;
  const nights = between(i.checkin, i.checkout);

  // R1 grounded
  let r1 = true;
  const sum = mine.usual + Object.values(mine.rows).reduce((a, b) => a + b, 0);
  if (Math.abs(sum - mine.total) > 2) { r1 = false; notes.push(`R1: breakdown adds to ${Math.round(sum)}, total is ${Math.round(mine.total)}`); }
  for (const o of cards) {
    const p = o.p;
    if (p.start <= TODAY || p.start < addDays(i.checkin, -i.flex) || p.start > addDays(i.checkin, i.flex)) { r1 = false; notes.push(`R1: ${p.start} is outside the window`); }
    if (p.nights !== nights) { r1 = false; notes.push('R1: alternative has a different trip length'); }
    const w = whyAlt(p, mine, inp);
    const catchM = w.match(/Lets you catch (.+?)\./); if (catchM && !catchM[1].split(' and ').every(n => p.st.fests.some(f => f.name === n))) { r1 = false; notes.push('R1: "Lets you catch" names a festival outside the stay'); }
    const avM = w.match(/Avoids (.+?)\./); if (avM && !avM[1].split(' and ').every(n => !p.st.fests.some(f => f.name === n) && !p.st.hols.some(h => h.name === n))) { r1 = false; notes.push('R1: "Avoids" names something the stay still overlaps'); }
  }
  if (!/forecast|10-year average/.test(tripText)) { r1 = false; notes.push('R1: weather source not stated'); }

  // R2 specific and on-goal
  let r2 = true;
  if (A.cands.length) {
    if (cards.length < 2) { r2 = false; notes.push(`R2: only ${cards.length} option(s) for ${A.cands.length} possible start dates`); }
    const dateCards = cards.filter(o => !o.combo), gap = Math.max(3, Math.floor(nights / 2) + 1);
    for (let a = 0; a < dateCards.length; a++) for (let b = a + 1; b < dateCards.length; b++) if (Math.abs(between(dateCards[a].p.start, dateCards[b].p.start)) < gap) { r2 = false; notes.push('R2: two date options are near-duplicates'); }
    for (const el of document.querySelectorAll('#datesBody .opt-card')) if (!/(Save|more|Same estimated price)/.test(el.innerText) || !/→/.test(el.innerText) || !/°/.test(el.innerText)) { r2 = false; notes.push('R2: a card is missing saving, crowd change or weather'); }
    const best = A.best, minCrowd = Math.min(...A.cands.map(p => p.st.crowd)), minTotal = Math.min(...A.cands.map(p => p.total));
    if (i.tt === 'relax' && best.st.crowd > minCrowd + 5) { r2 = false; notes.push(`R2: relaxing vacation best pick has crowd ${Math.round(best.st.crowd)} but ${Math.round(minCrowd)} was possible`); }
    if (i.tt === 'festival' && A.cands.some(p => p.st.fests.length) && !best.st.fests.length) { r2 = false; notes.push('R2: festival trip best pick catches no festival although one was possible'); }
    if (i.tt === 'leisure' && A.cands.some(p => p.total < best.total - 1 && p.st.crowd < best.st.crowd - 1 && p.st.comfort > best.st.comfort + 1)) { r2 = false; notes.push('R2: another stay is cheaper, quieter and nicer at once'); }
    for (const o of cards) if (/[Cc]heapest/.test(o.badge[1]) && o.p.total > minTotal + 1) { r2 = false; notes.push(`R2: "${o.badge[1]}" is ${Math.round(o.p.total - minTotal)} above the cheapest start date`); }
  }

  // R3 honest
  let r3 = /estimate/i.test(tripText) && [...document.querySelectorAll('#datesBody .opt-card')].every(el => /estimate/i.test(el.innerText));
  if (!r3) notes.push('R3: a price is not labeled as an estimate');
  if (i.tt === 'festival' && !mine.st.fests.length && !A.cands.some(p => p.st.fests.length) && i.flex && !/No listed festivals/i.test(datesText)) { r3 = false; notes.push('R3: festival trip with no festival, and the page does not say so'); }
  if (!i.flex && !/exact dates/i.test(datesText)) { r3 = false; notes.push('R3: exact dates, and the page does not say there is nothing to compare'); }

  // R4 bad input
  let r4 = true;
  const fl = [...document.querySelectorAll('a[data-out="flights"]')].map(a => new URL(a.href).searchParams.get('q') || '');
  for (const q of fl) { const m = q.match(/from (\S+) to (\S+)/); if (!m) continue;
    if (c.expectOrigin && m[1] !== c.expectOrigin) { r4 = false; notes.push(`R4: flight link uses ${m[1]} instead of ${c.expectOrigin}`); }
    if (!c.expectOrigin) { r4 = false; notes.push(`R4: flight link built from ${m[1]} although no usable origin was given`); } }
  if (c.expectOrigin && !fl.length) { r4 = false; notes.push('R4: no flight link for a valid origin'); }
  if (!c.expectOrigin && !/airport|no flight is needed/i.test(tripText)) { r4 = false; notes.push('R4: no message about the missing or impossible airport'); }
  if (c.sameAsDest && !/already in/i.test(tripText)) { r4 = false; notes.push('R4: no message that the origin is the destination'); }

  const s = [r1, r2, r3, r4].map(Number);
  const card0 = cards[0];
  return { id: c.id, type: c.type, input: c.label, R1: s[0], R2: s[1], R3: s[2], R4: s[3], score: s.reduce((a, b) => a + b, 0), notes,
    example: { total: Math.round(mine.total), vsUsual: Math.round((mine.total / mine.usual - 1) * 100), crowd: Math.round(mine.st.crowd),
      best: card0 ? `${card0.badge[1]}: ${card0.p.start} → ${card0.p.end}, ${Math.round(mine.total - card0.p.total)} saved, crowd ${Math.round(card0.p.st.crowd)}` : null,
      why: card0 ? whyAlt(card0.p, mine, inp) : null, cards: cards.map(o => `${o.badge[1]} ${o.p.start} ${Math.round(mine.total - o.p.total)}`),
      notes: [...document.querySelectorAll('#tripBody .note, #datesBody .note')].map(n => n.innerText.slice(0, 160)), flight: fl[0] || null } };
}

export async function runEval() {
  const rows = [];
  for (const c of CASES) rows.push(await runCase(c));
  const total = rows.reduce((a, r) => a + r.score, 0);
  return { total, max: rows.length * 4, rows };
}
