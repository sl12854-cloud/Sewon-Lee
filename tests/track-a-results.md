# Build 4 · Track A results (Nov 29, 2026)

The rubric, scorecard and before/after examples are published on the Product Page (`docs/index.html#eval`). This file records how the evaluation was run and what it can't show.

## How to re-run

1. Serve `docs/` (for example `python3 -m http.server` inside `docs/`) or open the live site, then go to `prototype/`.
2. In the browser console, run:

   ```js
   const { runEval } = await import('./eval.js'); const r = await runEval(); console.log(r.total + '/' + r.max); console.table(r.rows);
   ```

`docs/prototype/eval.js` holds the rubric (R1–R4), the 10 cases and the checks. It drives the real page the way a user would, including the input field's own limits (the old 3-character limit on "Flying from").

## Scores

| Case | Before (R1 R2 R3 R4) | After |
|---|---|---|
| N1 Ibiza Aug, balanced | 1 1 1 1 | 1 1 1 1 |
| N2 Seoul Apr, fewest crowds | 1 1 1 1 | 1 1 1 1 |
| N3 NYC Dec, lowest cost | **0** 1 1 1 (manual review) | 1 1 1 1 |
| N4 Seoul Oct, catch a festival | 1 1 1 1 | 1 1 1 1 |
| N5 Ibiza May, balanced | 1 1 1 1 | 1 1 1 1 |
| M1 origin " jfk" | 1 1 1 1 | 1 1 1 1 |
| M2 origin "Incheon" | 1 1 1 **0** | 1 1 1 1 |
| M3 origin empty | 1 1 1 1 | 1 1 1 1 |
| A1 origin = destination (ICN → Seoul) | 1 1 1 **0** | 1 1 1 1 |
| A2 1 day left, no festival to catch | 1 1 **0** 1 | 1 1 1 1 |
| **Total** | **36/40** | **40/40** |

The automated run gave 37/40 before. N3 was failed by hand: the top "lowest cost" pick checked in on New Year's Eve in New York.

## Notes

- The first harness version had a bug: Google Flights URLs encode spaces as `+`, so the R4 check never matched and passed every case (38/40). It was fixed before the baseline was recorded.
- M1 passed before only because the page rejected " jf" with a message. After the fix, it resolves to JFK.
- The rubric checks consistency with EventStay's own estimates, not real prices. The 10-year rain frequency can run high (52% of May days in New York).
- Outside target-user review (Nov 29): the reviewer couldn't tell why a stay was "Quiet". Each card now shows a crowd breakdown (season level plus weekend, festival, holiday and permit effects), and the eval still scores 40/40. They also asked for in-site booking, which stays out of scope; showing real prices on the page is the next step.

## Re-score on v2 (Dec 1, 2026)

v2 (Search → Your trip → Better dates) starts from dates, so the same 10 cases were mapped to dates and travel types. "Fewest crowds" became Relaxing vacation and "Catch a festival" became Festival and events. The harness is `docs/prototype/eval.js`. The v1 harness stays in `docs/prototype/v1/eval.js` and still scores v1 40/40.

New checks on v2: the cost breakdown must add up to the total (R1), and a card labeled "cheapest" must be the cheapest start date (R2).

| | Before | After |
|---|---|---|
| Total | 39/40 | 40/40 |

- N2 failed R2: a card labeled "Cheapest" was $36 above the cheapest start date, because the real cheapest was too close to the best-overall dates to show separately. The label now says "Cheapest" only for the true minimum, otherwise "Also cheaper", or "Same lowest price" on a tie.
- M1 passed, but read "Save $0"; it now says "Same estimated price". The harness accepts that as a saving line.
- Manual read: New York over New Year's Eve recommends Jan 5–8 (avoids NYE), Seoul festival trips catch the fireworks, and the bad-input notes are clear.
- After adding the festival list and the Itinerary step the same day, the eval still scores 40/40.
