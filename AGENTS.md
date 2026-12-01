
# EventStay AI — AGENTS.md

## Project Overview

EventStay AI helps travelers understand how local events
may influence hotel prices and compare accommodation
options across different travel dates.

## Primary User

Travelers searching for affordable hotel accommodations.

## Core Workflow

Select destination, month and trip length → See the best check-in dates →
Compare crowd levels, weather, festivals and price levels day by day →
Open flights and hotels with the chosen dates.

## Tech Stack

- HTML
- CSS
- JavaScript
- NYC Open Data API
- PostHog Analytics
- GitHub Pages

## Project Structure

- docs/index.html: Product Page and PRD
- docs/prototype/index.html: Interactive application (v2: Search → Your trip → Better dates → Itinerary, one page; steps are #search, #trip, #dates, #itinerary and the search lives in the URL query). The booking assistant on #itinerary is a scripted demo with mock data: it must never collect real names, passport or card details, or send anything.
- docs/prototype/eval.js: Track A harness for v2 (run in the browser console on prototype/)
- docs/prototype/v1/: The version evaluated in Build 4, with its eval harness (v1/eval.js)
- docs/*.jpg, docs/eval/: Screenshots used on the Product Page
- AGENTS.md: Project instructions

## Run Locally

1. Clone or download the repository.
2. Open docs/prototype/index.html in Chrome or Safari.
3. Select a city and travel dates.
4. Click Compare stays.
5. Test the NYC Open Data API if available.

## Deployment

1. Open the GitHub repository.
2. Update docs/prototype/index.html.
3. Commit changes to the main branch.
4. Go to Settings > Pages.
5. Set Source to Deploy from a branch.
6. Select main and /docs.
7. Save and wait for deployment.
8. Visit the public URL and test the application.

## Data sources (all keyless, called from the browser)

The prototype (docs/prototype/index.html) plans a trip to Seoul, Ibiza, New York City or Las Vegas from the traveler's own dates, explains the cost, and compares better dates. The data engine (CITIES, loaders, festivals, daily crowd and price model) is shared with v1.

- Weather: Open-Meteo. Forecast API for the next 16 days; Archive API (2016–2025, ±3-day window) for the 10-year average of later dates.
- Public holidays: Nager.Date (https://date.nager.at/api/v3/PublicHolidays/{year}/{ES|KR|US}). Ibiza also uses the Balearic regional holidays (county ES-IB).
- NYC events: NYC Open Data. Live permits (tvpp-9vvx, about the next month) and historical permits (bkfu-528j, the same weekday last year) are counted per day for permits with street closures or large public formats.
- Festivals: a curated list in the CITIES object. Las Vegas has no keyless events API, so its list adds the big conventions (CES, SEMA, AWS re:Invent) and events (F1 Grand Prix, EDC); its weekend price effect is larger (+30%, set per city with `weekend`). Recurring dates are marked "Typical dates" and must be confirmed each year.
- Flight and hotel prices are estimates: flights = $100 + $0.10 per km round trip (airport coordinates in LL) × class multiplier (CLASSES) × half the price-index change; hotels = HOTEL_BASE by city and stars × price index per night × rooms (2 travelers per room). Deep links to Google Flights and Booking.com carry the dates, travelers, class and stars. Real prices need a paid API with a secret key behind a server-side proxy.
- Stays: hs is 3, 4, 5 (hotel stars) or 'room' / 'home' (Airbnb-style). Homes use HOME_BASE plus HOME_FEE (cleaning) per unit; an entire home sleeps 4, a room or hotel room 2. Airbnb has no public API, so homes link to an Airbnb search with dates and guests.
- Curated examples (keep them labeled as examples): HOTELS (named hotels by city and stars), HOMES (home descriptions), carriers() (airlines that typically fly each route, by origin region), PICKS (places for shopping, eating, nightlife, coffee). Never show fake flight numbers.
- Travel types (TYPES) set the weights for ranking alternatives: crowds, cost, weather comfort, festivals and weekend nights.
- Crowd and hotel price levels are EventStay estimates (season tables per city × weekend, festival, holiday and NYC permit effects). Keep them labeled as estimates.
- Serve over http (for example `python3 -m http.server` in docs/) rather than opening the file directly.

## Engineering Rules

- Never expose API keys or private credentials.
- Keep hotel prices labeled as illustrative data.
- Test the application after each deployment.
- Keep changes small and easy to review.
- Document known limitations and failures.

## Limitations

Hotel prices are illustrative rather than real-time.
NYC Open Data does not include every local event.
The application does not support hotel booking or payments.
