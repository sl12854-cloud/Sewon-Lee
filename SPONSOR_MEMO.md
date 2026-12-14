# Sponsor Memo: Kill EventStay

**Due:** Monday, Dec 14, 2026 · **Product:** EventStay ([live app](https://sl12854-cloud.github.io/Sewon-Lee/prototype/) · [Product Page](https://sl12854-cloud.github.io/Sewon-Lee/)) · **Builder:** Sewon Lee

## 1. Executive call: KILL (sunset)

EventStay works as a prototype: it explains why a trip costs what it does, shows crowds and festivals night by night, and suggests better dates. I recommend killing it. The value depends on live flight, hotel and home prices that a small product can only get through corporate partnerships. Even with that data, the revenue would be a small share of commissions that Booking, Expedia and Google already own.

## 2. Real usage and evidence

- **Users and sessions (PostHog):** [fill in: number of outside users and sessions from PostHog]. PostHog tracks `trip_search`, `view_better_dates`, `choose_alternative`, `pick_trip_length` and `outbound_click`.
- **What worked:** an outside traveler completed a search unassisted. The Track A eval scored 36 → 40/40 on v1 and 39 → 40/40 on v2 (10 cases, 4 rules).
- **Where they got stuck:** the reviewer couldn't tell why a stay was "Quiet" (fixed with a crowd breakdown). They also wanted to book hotels and flights on the site, which needs exactly the partnerships described below.

## 3. Total cost of ownership

| Cost category | Actual spend | Notes |
| :--- | :--- | :--- |
| Coding agent / build tokens | $0 extra | Claude Pro subscription, extra usage off |
| Runtime inference / API calls | $0 | Keyless public APIs: Open-Meteo, Nager.Date, NYC Open Data. No LLM at runtime |
| Hosting and infrastructure | $0 | GitHub Pages; deploy about 43 s, rollback tested at 36 s |
| Builder hours | [__ hrs] | Build 4: 1.5 hrs |
| **Total sprint cost** | **$0 extra + [__ hrs]** | Plus the fixed subscription |

It costs $0 per search only because every price is an estimate.

## 4. What broke (and how I recovered)

Evals caught confident but wrong output: "lowest cost" picked New Year's Eve in New York, "Incheon" silently became INC (Yinchuan), and a "Cheapest" card wasn't the cheapest. Each was fixed and re-scored. The gap I couldn't fix is data: prices, hotels and airlines are estimates and examples.

## 5. Why kill, and what to archive

**1. Live data needs corporate partnerships.** Airbnb has no public API and isn't accepting new partners. Amadeus closed its self-service flight API on July 17, 2026 (enterprise contracts only). Real-time hotel inventory and event ticketing also run through partner programs or paid keys behind a server. Without them, "save $1,020" stays an estimate that a traveler can't trust or book.

**2. The incumbents own the traffic and the economics.** Google Flights and Hotels, Booking, Expedia and Kayak already offer flexible-date price views. EventStay would earn a slice of their affiliate commission and would have to buy traffic from them. Even with optimistic assumptions (10,000 visitors a month, 20% click out, 3% book, $800 average stay, ~4% commission), that is about $1,900 a month: not enough to fund partnerships, support and marketing.

**3. The novel part is a feature, not a company.** Explaining price with events, holidays and crowds would fit inside an existing travel site better than as a standalone product.

**Archive:** keep the repo and the static site live as a portfolio piece ($0 to host), along with the eval harnesses (`docs/prototype/eval.js`, `v1/eval.js`), the PRD and the demo video. **Lesson:** check data access and distribution before building the interface. Here, the two questions I answered last decided the outcome.
