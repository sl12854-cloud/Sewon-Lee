# Sponsor Memo: Pause EventStay

**Product:** EventStay ([live app](https://sl12854-cloud.github.io/Sewon-Lee/prototype/) · [Product Page](https://sl12854-cloud.github.io/Sewon-Lee/)) · **Builder:** Sewon Lee

## 1. Executive call: PAUSE

EventStay works as a prototype: it explains why a trip costs what it does, shows crowds and festivals night by night, and suggests better dates. I recommend pausing, not continuing. Live prices would need corporate partnerships, the large travel sites already own most of the traffic and commission, and I have not yet shown which travelers need this enough to change how they plan. AI is not the bottleneck. Data access and market validation are.

## 2. Real usage and evidence

- **Users and sessions (PostHog):** PostHog runs on the Product Page and the app and tracks `trip_search`, `view_better_dates`, `choose_alternative`, `pick_trip_length` and `outbound_click`. Outside use so far is one unassisted traveler test.
- **What worked:** an outside traveler completed a search without help. The Track A eval scored 36 → 40/40 (v1) and 39 → 40/40 (v2).
- **Where they got stuck:** they couldn't tell why a stay was "Quiet" (fixed with a crowd breakdown), and they wanted to book on the site, which requires partnerships.

## 3. Total cost of ownership

| Cost category | Actual spend | Notes |
| :--- | :--- | :--- |
| Coding agent / build tokens | $0 extra | Claude Pro subscription, extra usage off |
| Runtime inference / API calls | $0 | Free keyless APIs; no LLM at runtime |
| Hosting | $0 | GitHub Pages; rollback tested at 36 s |
| Builder hours | 10 hrs | Across Builds 1–5 |

It costs $0 per search only because every price is an estimate.

## 4. Why pause

1. **Live data needs corporate partnerships.** Airbnb has no public API and isn't accepting new partners. Amadeus closed its self-service flight API in July 2026. Real hotel and event inventory runs through partner programs.
2. **The incumbents own the traffic and economics.** Google, Booking, Expedia and Kayak already offer flexible-date price views. As an affiliate, EventStay would earn a slice of their commission. Even optimistic assumptions give about $1,900 a month (illustrative, not measured).
3. **The target market is not yet proven.** I built for "travelers with flexible dates," which is too broad. I still need to learn which segment feels this pain most: festival and event travelers, students on a budget, families planning around school breaks, or groups. I also need to learn whether they would switch from tools they already use.

## 5. What would restart it (next 30 days of work, when resumed)

- **Market research:** size the segments, and study how existing tools handle flexible dates and events.
- **User discovery:** interview 10–15 travelers per candidate segment about how they choose dates and what made them overpay.
- **Evidence to resume:** a clear segment that repeatedly uses "better dates" (PostHog `choose_alternative`) and says it changed their booking, plus one realistic data path (an affiliate or partner program) that fits that segment.
