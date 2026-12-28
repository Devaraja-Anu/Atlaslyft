# Atlaslyft

An offline-first, client-side strength & workout tracker built with React, TypeScript, Vite, Tailwind CSS v4, and IndexedDB (Dexie.js). All training data stays on your device with JSON/CSV export and restore.

## Features

- **Workout (`/`)**: 1-click **Start Empty Workout** or **Quick Start Routine**, live elapsed timer, workout completion progress bar, per-exercise notes (up to 160 chars) and rest timer overrides, set types (`normal`, `warmup`, `drop`, `failure`), RPE tracking with Average Working RPE, and inline **Previous** set comparison by order.
- **Exercise Library**: 70+ pre-seeded exercises modeled on common barbell, dumbbell, cable, machine, bodyweight, kettlebell, and band movements, filterable by 7 broad muscle categories (`Chest`, `Back`, `Shoulders`, `Arms`, `Legs`, `Core`, `Cardio & Full Body`) and equipment, plus custom exercise creation.
- **Routines (`/routines`)**: Starter programs (`Push Day`, `Pull Day`, `Leg Day`, `Upper Body`, `Full Body Express`) and custom routine builder.
- **History (`/history`)**: Expandable reverse-chronological log of completed workouts, duration, total volume, and Average Working RPE.
- **Progress (`/progress`)**: Summary stats, per-exercise Estimated 1RM trend chart, and a 1RM calculator.
- **Profile (`/profile`)**: Global weight unit (`kg` / `lbs`), default rest timer setting, and local **JSON / CSV export & restore**.
- **Offline PWA**: Installable web app with service worker precaching (`vite-plugin-pwa`).

## Tech Stack

- **UI**: React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide React
- **Routing**: `react-router-dom` (`HashRouter`)
- **Storage**: `dexie` + `dexie-react-hooks` (`AtlaslyftDB` in IndexedDB)
- **Charts & Dates**: `recharts`, `date-fns`
- **Build & Test**: Vite, `vite-plugin-pwa`, Vitest, `fake-indexeddb`, ESLint

## Scripts

```bash
npm run dev      # Start Vite dev server
npm run build    # Type-check and build production bundle + PWA assets
npm run lint     # Run ESLint
npx vitest run   # Run unit tests
```
