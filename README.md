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
| Tatkal timings and charges, plus a Tatkal-quota search | `/trains/tatkal` |

### JSON API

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
