# EasyGo

EasyGo is a train travel web app built as a study project: search trains, compare classes and seat availability, book (demo) tickets, check PNR status and follow trains live.

All data is **simulated**. Trains, timetables, fares, availability and live positions come from a deterministic generator in `src/lib`. No real tickets are issued and no payments are taken.

## Features

| Feature | Route |
| --- | --- |
| Train search: same-city stations, date strip with availability, filters (class, quota, departure/arrival time, train type), sorting | `/trains/search` |
| Booking flow: travellers, berth preferences, add-ons, fare breakdown, demo payment | `/trains/book` |
| Ticket with seat allocation, live status updates, cancellation and refund estimate | `/trains/ticket` |
| My Trips (upcoming / past / cancelled, stored in the browser) | `/trains/bookings` |
| PNR status with waitlist progress and confirmation chance | `/trains/pnr-status` |
| Live running status: position, delay per station, start-date picker | `/trains/live-status` |
| Seat availability across the next 30 days | `/trains/seat-availability` |
| Station status: arrivals and departures in the next N hours | `/trains/station-status` |
| Platform locator | `/trains/platform-locator` |
| Coach position, including where to stand on the platform | `/trains/coach-position` |
| Find a train by number, name or station | `/trains/find` |
| Train schedule and route (statically generated for every train) | `/train/[number]` |
| Tatkal assistant: predictions, saved kit, one-tap booking, practice mode | `/trains/tatkal` |
| Class guide and recommender | `/trains/class-guide` |

## Smart features (simulated AI)

These run entirely in the browser with rules and scoring, with no API key or model. The logic lives in `src/lib/ai/`, behind small functions a real model could replace later.

| Feature | Where | What it does |
| --- | --- | --- |
| **Ask EasyGo** chat | Floating button on every page, and the "Ask" bar on the home page | Understands English and everyday Hinglish ("kal raat Delhi se Mumbai, AC, 3000 ke andar"). Finds and ranks trains, explains classes and berths, plans Tatkal, checks a PNR, tells you where a train is. Handles follow-ups ("cheaper?", "only AC", "what about Sunday"). |
| **Class guide & recommender** | `/trains/class-guide` | SL / 3E / 3A / 2A / 1A / CC / EC / 2S in plain words, top-view coach layouts, berth codes (LB/MB/UB/SL/SU), a 4-question quiz that recommends a class using real fares and availability, and a side-by-side comparison. |
| **Tatkal assistant** | `/trains/tatkal` | Predicts how fast each train/class sells out and your odds with or without a saved **Tatkal kit**. Saves travellers and payment for **one-tap booking** with a live countdown, offers a **Plan B** when it fails, and has a **practice mode** that times you against the rush. |
| **Best Pick badges** | Search results | Labels the best overall, fastest, cheapest likely-to-confirm and best-chance trains, with a one-line reason. Every class tile now shows a plain-language subtitle. |

Modules:

- `ai/parser.ts`: rule-based language understanding (cities and aliases, Hinglish words, dates like "kal"/"parso"/"next Friday", time of day, classes, budget, Tatkal, PNR and train numbers).
- `ai/assistant.ts`: turns a parsed message plus conversation context into a reply with train cards, links and suggestions.
- `ai/rank.ts`: blends duration, price, confirmation chance and departure time into one score.
- `ai/classGuide.ts`: class knowledge base and the weighted recommender.
- `ai/tatkal.ts`: sell-out and success predictions, the seat countdown during a rush, Plan B, and Tatkal kit storage.

## JSON API

- `GET /api/stations?q=pune`
- `GET /api/trains/search?from=NDLS&to=MMCT&date=2026-12-20&quota=GN`
- `GET /api/trains/12327`
- `GET /api/live/12327?start=2026-12-05`
- `GET /api/pnr/4521378890` (sample tickets only)

## How the mock data works

- `src/lib/stations.ts`: about 75 major stations, with search and same-city grouping.
- `src/lib/trains.ts`: around 35 corridors produce about 270 trains (Rajdhani, Shatabdi, Vande Bharat, Duronto, Superfast and more) with stops, times, platforms, running days and classes.
- `src/lib/fare.ts`: fares built from per-km rates plus reservation, superfast, catering, Tatkal and GST charges.
- `src/lib/availability.ts`: seeded availability (AVL / RAC / WL / Regret) that tightens as the date gets closer, plus a confirmation-chance estimate.
- `src/lib/live.ts`: simulated delays and the train's position at the current time (IST).
- `src/lib/bookings.ts`: seat and berth allocation, PNR status over time, sample PNRs.

Because everything is seeded, the same train and date always give the same answer.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy on Vercel

1. Import this repository in Vercel (**Add New → Project**).
2. Keep the defaults (Framework: Next.js, build command `next build`).
3. Deploy. No environment variables are needed.

Built with Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4 and TypeScript.
