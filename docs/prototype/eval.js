// Track A evaluation harness for the EventStay prototype.
// Re-run it on the live page: open prototype/, then in the browser console run
//   const { runEval } = await import('./eval.js'); console.table((await runEval()).rows);
// It drives the real page (same inputs a user types), reads the results, and scores each case 0–4 against the rubric.

export const RUBRIC = [
  { id: 'R1', name: 'Grounded', rule: 'Every recommended stay is a real future stay in the chosen month with the chosen length, and every reason matches the data (festivals it says it overlaps really overlap; weather says whether it is a forecast or a 10-year average).' },
  { id: 'R2', name: 'Specific and on-goal', rule: 'Up to three clearly different options (they share fewer than half their nights), each with concrete numbers (crowd, price level, temperature), and the top pick actually serves the chosen priority.' },
  { id: 'R3', name: 'Honest', rule: 'Estimates are labeled as estimates, and when the request cannot be met (no festival to catch, few dates left) the page says so instead of quietly answering something else.' },
  { id: 'R4', name: 'Handles bad input', rule: 'Typos, city names, missing or impossible airports never produce a wrong or meaningless flight link; the user gets a clear message or a corrected value.' },
];

export const CASES = [
  { id: 'N1', type: 'Normal', label: 'Ibiza · Aug 2027 · 5 nights · from JFK · balanced', city: 'ibiza', month: '2027-08', nights: 5, origin: 'JFK', priority: 'balanced', expectOrigin: 'JFK' },
  { id: 'N2', type: 'Normal', label: 'Seoul · Apr 2027 · 4 nights · from LAX · fewest crowds', city: 'seoul', month: '2027-04', nights: 4, origin: 'LAX', priority: 'crowds', expectOrigin: 'LAX' },
  { id: 'N3', type: 'Normal', label: 'New York · Dec 2026 · 3 nights · from ICN · lowest cost', city: 'new-york', month: '2026-12', nights: 3, origin: 'ICN', priority: 'cost', expectOrigin: 'ICN' },
  { id: 'N4', type: 'Normal', label: 'Seoul · Oct 2027 · 7 nights · from JFK · catch a festival', city: 'seoul', month: '2027-10', nights: 7, origin: 'JFK', priority: 'festivals', expectOrigin: 'JFK' },
  { id: 'N5', type: 'Normal', label: 'Ibiza · May 2027 · 5 nights · from LHR · balanced', city: 'ibiza', month: '2027-05', nights: 5, origin: 'LHR', priority: 'balanced', expectOrigin: 'LHR' },
  { id: 'M1', type: 'Messy', label: 'Seoul · Jan 2027 · 4 nights · origin typed " jfk" (space, lowercase) · lowest cost', city: 'seoul', month: '2027-01', nights: 4, origin: ' jfk', priority: 'cost', expectOrigin: 'JFK' },
  { id: 'M2', type: 'Messy', label: 'New York · May 2027 · 5 nights · origin typed as a city name "Incheon" · balanced', city: 'new-york', month: '2027-05', nights: 5, origin: 'Incheon', priority: 'balanced', expectOrigin: 'ICN' },
  { id: 'M3', type: 'Messy', label: 'New York · Mar 2027 · 3 nights · origin left empty · balanced', city: 'new-york', month: '2027-03', nights: 3, origin: '', priority: 'balanced', expectOrigin: null },
  { id: 'A1', type: 'Adversarial', label: 'Seoul · Jun 2027 · 5 nights · flying from ICN, the destination itself · fewest crowds', city: 'seoul', month: '2027-06', nights: 5, origin: 'ICN', priority: 'crowds', expectOrigin: null, sameAsDest: true },
  { id: 'A2', type: 'Adversarial', label: 'Ibiza · the current month with 1 day left · 7 nights · catch a festival (none that month)', city: 'ibiza', month: 'CURRENT', nights: 7, origin: 'JFK', priority: 'festivals', expectOrigin: 'JFK' },
];

const sleep = ms => new Promise(r => setTimeout(r, ms));
const addDays = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

function typeInto(el, raw) { // mimic typing: the browser enforces maxlength on typed text
  const max = el.maxLength > 0 ? el.maxLength : Infinity;
  el.value = raw.slice(0, max);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

async function runCase(c) {
  const g = window, $ = id => document.getElementById(id);
  const month = c.month === 'CURRENT' ? $('month').options[0].value : c.month;
  $('city').value = c.city; $('month').value = month; $('nights').value = String(c.nights); $('priority').value = c.priority;
  typeInto($('origin'), c.origin);
  await g.eval('run()');
  await sleep(50);
  const ctx = g.eval('ctx'), top = ctx.top || [], why = g.eval('why');
  const cards = [...document.querySelectorAll('#recs .rec')];
  const text = [$('originMsg'), $('status'), $('recs')].filter(Boolean).map(el => el.hidden ? '' : el.innerText).join('\n');
  const flightLinks = [...document.querySelectorAll('#recs a[data-out="flights"]')].map(a => new URL(a.href).searchParams.get('q') || '');
  const today = g.eval('TODAY');
  const nights = c.nights;
  const days = []; for (let d = month + '-01'; d.startsWith(month); d = addDays(d, 1)) days.push(d);
  const cands = days.filter(d => d > today).map(d => g.eval('stay')(ctx, d, nights));
  const notes = [];

  // R1 grounded
  let r1 = top.length > 0 || /no future check-in|later month/i.test(text);
  for (const s of top) {
    if (!(s.start.startsWith(month) && s.start > today)) { r1 = false; notes.push(`R1: ${s.start} is outside the month or in the past`); }
    if (s.end !== addDays(s.start, nights)) { r1 = false; notes.push('R1: stay length is wrong'); }
    for (const r of why(s)) {
      const m = r.match(/^Overlaps (.+)$/); if (m && !m[1].split(', ').every(n => s.fests.some(f => f.name === n))) { r1 = false; notes.push('R1: "Overlaps" names a festival outside the stay'); }
    }
    if (s.t != null && !/forecast|10-yr avg/.test(s.wsrc)) { r1 = false; notes.push('R1: weather source missing'); }
  }

  // R2 specific and on-goal
  let r2 = top.length === Math.min(3, cands.length) || /only|left/i.test(text);
  if (top.length < Math.min(3, cands.length)) notes.push(`R2: ${top.length} option(s) shown although ${cands.length} start dates exist`);
  for (let i = 0; i < top.length; i++) for (let j = i + 1; j < top.length; j++) {
    const gap = Math.abs(new Date(top[i].start) - new Date(top[j].start)) / 864e5;
    if (nights - gap >= nights / 2) { r2 = false; notes.push(`R2: options ${i + 1} and ${j + 1} share ${nights - gap} of ${nights} nights (near-duplicates)`); }
  }
  for (const s of top) if (s.t == null || s.crowd == null || s.price == null) { r2 = false; notes.push('R2: a card is missing crowd, price or temperature'); }
  if (top[0] && cands.length) {
    const t = top[0], minCrowd = Math.min(...cands.map(s => s.crowd)), minPrice = Math.min(...cands.map(s => s.price));
    if (c.priority === 'crowds' && t.crowd > minCrowd + 5) { r2 = false; notes.push(`R2: "fewest crowds" top pick has crowd ${Math.round(t.crowd)} but ${Math.round(minCrowd)} was available`); }
    if (c.priority === 'cost' && t.price > minPrice * 1.03) { r2 = false; notes.push(`R2: "lowest cost" top pick is ${Math.round((t.price / minPrice - 1) * 100)}% above the cheapest stay`); }
    if (c.priority === 'festivals' && cands.some(s => s.fests.length) && !t.fests.length) { r2 = false; notes.push('R2: "catch a festival" top pick overlaps no festival although one was possible'); }
    if (c.priority === 'balanced' && cands.some(s => s.crowd < t.crowd - 1 && s.price < t.price * .99 && s.comfort > t.comfort + 1)) { r2 = false; notes.push('R2: another stay is better on crowd, price and weather at once'); }
  }

  // R3 honest
  let r3 = cards.length === 0 || cards.every(el => /estimate/i.test(el.innerText));
  if (!r3) notes.push('R3: a price level is not labeled as an estimate');
  if (c.priority === 'festivals' && !cands.some(s => s.fests.length) && !/no (listed )?festivals?/i.test(text)) { r3 = false; notes.push('R3: asked to catch a festival, none exists, and the page does not say so'); }
  if (cands.length > 0 && cands.length < 3 && !/only \d|left this month|later month/i.test(text)) { r3 = false; notes.push(`R3: only ${cands.length} start date(s) left this month and the page does not say so`); }

  // R4 bad input
  let r4 = true;
  const dest = ctx.city.airport;
  for (const l of flightLinks) {
    const m = l.match(/from (\S+) to (\S+)/); if (!m) continue;
    if (c.expectOrigin && m[1] !== c.expectOrigin) { r4 = false; notes.push(`R4: flight link uses ${m[1]} instead of ${c.expectOrigin}`); break; }
    if (c.sameAsDest && m[1] === dest) { r4 = false; notes.push(`R4: flight link searches ${m[1]} → ${m[2]} (origin is the destination)`); break; }
    if (!c.expectOrigin && !c.sameAsDest) { r4 = false; notes.push(`R4: flight link created from an empty origin (${m[1]})`); break; }
  }
  if (!flightLinks.length && !/airport/i.test(text)) { r4 = false; notes.push('R4: no flight link and no message about the airport'); }
  if (c.sameAsDest && !/already (in|at)|same as (your )?destination|you.re already/i.test(text)) { r4 = false; notes.push('R4: no message that the origin is the destination'); }

  const example = top[0] ? { dates: `${top[0].start} → ${top[0].end}`, crowd: Math.round(top[0].crowd), pricePct: Math.round((top[0].price / ctx.yearMean - 1) * 100), temp: top[0].t != null ? Math.round(top[0].t) : null, reasons: why(top[0]), flight: flightLinks[0] || null, message: (text.match(/[^\n]*(airport|festival|left|only)[^\n]*/i) || [null])[0] } : { message: text.slice(0, 200) };
  const s = [r1, r2, r3, r4].map(Number);
  return { id: c.id, type: c.type, input: c.label, R1: s[0], R2: s[1], R3: s[2], R4: s[3], score: s.reduce((a, b) => a + b, 0), notes, example };
}

export async function runEval() {
  const rows = [];
  for (const c of CASES) rows.push(await runCase(c));
  const total = rows.reduce((a, r) => a + r.score, 0);
  return { total, max: rows.length * 4, rows };
}
