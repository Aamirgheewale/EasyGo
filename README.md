# 🚆 EasyGo: Train travel, made easy

EasyGo is a train travel web app for Indian Railways passengers. It helps you **find the right train, understand which class to book, get through Tatkal, and follow your journey**, all in one place, with a smart assistant you can talk to in English or Hinglish.

> 🎓 **This is a NxtWave project, to understandt RE (REVERSE ENGINEERING) & REA (REVERSE ENGINEERING ANYTHING), LevelX offline meetup.**
> It is a learning and demo project: all train data is simulated, and no real tickets or payments are involved.

---

## 📌 The problem

Booking trains in India is harder than it should be:

- **Class codes are confusing.** SL, 3A, 2A, 3E, CC, EC… First-time travellers don't know what they're paying for, or which one suits them.
- **Tatkal is a race.** Seats on popular trains sell out within a minute of opening, and most people lose because they're still typing traveller details.
- **Waitlists are a guessing game.** Is WL 40 likely to confirm? Should you book a different train or class instead?
- **Information is scattered.** PNR status, live train position, platform numbers and coach positions usually live in different places.

## 💡 What EasyGo does about it

| Problem | EasyGo's answer |
| --- | --- |
| Confusing classes | A **Class Guide** that explains every class in plain words, with coach layout drawings, berth codes (LB/MB/UB/SL/SU), and a 4-question quiz that recommends the right class for *your* trip |
| Tatkal rush | A **Tatkal Assistant** that predicts which train/class gives you the best odds, keeps a saved **Tatkal kit** for **one-tap booking** with a live countdown, suggests a **Plan B**, and lets you **practise the rush** against a timer |
| Waitlist uncertainty | A **confirmation chance** on every waitlisted ticket, and **Best Pick** badges in search results that weigh speed, price and confirmation odds |
| Too many places to look | One app for search, booking, PNR status, live running status, station boards, platforms and coach positions, plus **Ask EasyGo**, a chat assistant that answers questions like *"kal raat Delhi se Mumbai, AC, 3000 ke andar"* |

---

## ✨ Features

### Core train features
- **Train search**: includes all stations in a city (e.g. every Mumbai terminal), a 60-day date strip coloured by availability, filters (class, quota, departure/arrival time, train type) and sorting.
- **Booking flow**: travellers, berth preferences, add-ons, full fare breakdown and a demo payment step. Seats and berths are allocated on the ticket.
- **My Trips**: upcoming, past and cancelled tickets, with cancellation and refund estimates.
- **PNR status**: booking vs current status, waitlist movement and chart status.
- **Live running status**: where the train is now and the delay at every station.
- **Seat availability** for the next 30 days on any train.
- **Station status & platform locator**: arrivals, departures and platforms for the next few hours.
- **Coach position**: coach order and where to stand on the platform.
- **Find a train** by number, name or station, and a **schedule page** for every train.

### Smart features (AI FEATURES)
- **Ask EasyGo**: a chat assistant on every page. It understands English and everyday Hinglish (*kal*, *parso*, *subah*, *raat*, *se*, *jana hai*, *ke andar*), finds and ranks trains, explains classes, plans Tatkal, checks PNRs and live status, and remembers context for follow-ups like *"cheaper?"* or *"only AC"*.
- **Class recommender**: scores each class against your answers (overnight or day, budget vs comfort, travelling with kids or elderly parents, AC preference) using real fares and availability.
- **Tatkal predictor**: estimates how fast each train/class sells out and your chance of success with and without a saved kit.
- **Best Pick ranking**: highlights the best overall, fastest, cheapest likely-to-confirm and best-chance trains, with a one-line reason.

> The "AI" is rule-based and runs entirely in the browser, with **no API keys and no external services**. It's built as dictionaries, patterns and scoring functions in `src/lib/ai/`, kept behind small functions so a real language model could replace it later.

---

## 🛠️ Tech stack

- **Next.js 16** (App Router, Cache Components) + **React 19**
- **TypeScript**
- **Tailwind CSS 4**
- No database or backend services. Data is generated deterministically, and bookings and your Tatkal kit are saved in the browser (localStorage).
- Deployable on **Vercel** with zero configuration.

## 📂 Project structure

```
src/
├── app/                    # Pages (App Router) and JSON API routes
│   ├── page.tsx            # Home: search, Ask bar, tools, popular routes
│   ├── train/[number]/     # Train schedule pages
│   ├── trains/             # search, book, ticket, bookings, pnr-status, live-status,
│   │                       # seat-availability, station-status, platform-locator,
│   │                       # coach-position, find, tatkal, class-guide
│   └── api/                # /api/stations, /api/trains/search, /api/trains/[number],
│                           # /api/live/[number], /api/pnr/[pnr]
├── components/             # Header, search form, train cards, chat assistant, layouts…
└── lib/
    ├── stations.ts         # ~75 major stations
    ├── trains.ts           # ~270 trains generated from 35 corridors
    ├── fare.ts             # Fare rules (reservation, superfast, Tatkal, GST…)
    ├── availability.ts     # AVL / RAC / WL / Regret + confirmation chance
    ├── live.ts             # Simulated delays and live position
    ├── bookings.ts         # Seat allocation, PNR status, cancellation
    └── ai/                 # parser, assistant, ranking, class guide, Tatkal predictor
```

## 🔌 JSON API

| Endpoint | Returns |
| --- | --- |
| `GET /api/stations?q=pune` | Matching stations |
| `GET /api/trains/search?from=NDLS&to=MMCT&date=2026-12-20` | Trains with fares and availability |
| `GET /api/trains/12327` | Train details, timetable and coach order |
| `GET /api/live/12327` | Simulated live running status |
| `GET /api/pnr/4521378890` | A sample PNR status |

---

## 🚀 Getting started

**Prerequisites:** Node.js 20 or newer, and Git.

```bash
git clone https://github.com/Aamirgheewale/EasyGo.git
cd EasyGo
npm install
npm run dev
```

Open **http://localhost:3000**.

Other commands:

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Run the production build |
| `npm run lint` | Check the code with ESLint |

### Try these
- Ask the assistant: *"kal subah Pune jana hai Mumbai se"*, *"SL vs 3A?"*, *"Tatkal Delhi to Lucknow"*, *"Where is 12327?"*
- Open **Class Guide** and take the quiz.
- Open **Tatkal**: pick a route, save a kit, then hit *"Demo: simulate a fresh window opening"* and book in one tap, or try **Practice the rush**.

## ☁️ Deploy on Vercel

1. In Vercel, choose **Add New → Project** and import this repository.
2. Keep the defaults (framework: Next.js). No environment variables are needed.
3. Click **Deploy**. Every push to `main` then deploys automatically.

---

## ⚠️ Disclaimer

EasyGo is a **learning project** and is not affiliated with Indian Railways, IRCTC or any booking platform. Trains, timetables, fares, seat availability, live positions and PNRs are **simulated**. No real tickets are issued and no payments are taken.

## 🙏 Acknowledgements

Built as part of the **NxtWave LevelX offline meetup**.
