# Changelog

## 2026-12-30 — Brand Identity & PWA Icons

### Added
- **Atlaslyft App Icons & Favicon (`public/`, `index.html`, `vite.config.ts`)**: Added custom Atlas + Barbell PWA icons (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png` with 80% safe-zone padding, `apple-touch-icon.png`), chamfered `AL` `favicon.svg`, and iOS web-app meta tags; removed `public/vite.svg`.

## 2026-12-29 — Industrial Telemetry UI & UX Polish

### Added
- **Industrial Telemetry Design System (`src/index.css`, `src/components/ui.tsx`, `index.html`, `vite.config.ts`)**: Matte graphite (`#131415` / `#1b1c1e` / `#222426`) and Safety Orange (`#f15a29`) theme, `Oxanium` + `Chakra Petch` + `JetBrains Mono` typography, chamfered top-left corners (`.chamfer-tl`, `.chamfer-tl-sm`), `TelemetryHeader` with hazard stripes, and `CrosshairDivider` motifs.
- **Floating Confirmation Dialogs (`src/components/ui.tsx`, `src/components/ActiveWorkout.tsx`)**: Added centered `ConfirmDialog` modals for both **Finish** and **Discard** workout actions.
- **Smooth RPE Scroller (`src/components/ActiveWorkout.tsx`, `src/index.css`)**: Replaced native `<select>` with a chamfered `RpePicker` horizontal scroller featuring smooth scroll and hidden scrollbars (`.no-scrollbar`).
- **Sample History Seeder (`src/db/seedHistory.ts`, `src/pages/ProfilePage.tsx`, `src/db/db.test.ts`)**: Added 1-click **Load Sample Data** (9 workouts over 3 weeks) and **Clear History** controls in Profile, with unit test coverage.

### Changed
- **Route Code Splitting (`src/App.tsx`)**: Lazy-loaded all 5 route pages with `React.lazy` and `Suspense`.
- **Responsive Active Workout & Clean Set Actions (`src/components/ActiveWorkout.tsx`)**: Adjusted set table columns for viewports `<= 470px` so inline `Prev` values stay visible, and replaced set trash icons with `X`.
- **Animated Expandable Cards (`src/pages/RoutinesPage.tsx`, `src/pages/HistoryPage.tsx`)**: Extracted `RoutineCard` with click-to-expand exercise lists and added Framer Motion height/opacity expansion animations to both `RoutineCard` and `HistoryCard`.

## 2026-12-28 — Atlaslyft v1 (Clean-Slate Rebuild)

### Added
- **1-Click Workout Lifecycle (`src/db/db.ts`, `src/pages/WorkoutPage.tsx`, `src/components/ActiveWorkout.tsx`)**: Explicit `active` / `completed` workout states with 1-click **Start Empty Workout**, 1-click **Quick Start Routine**, **Finish**, **Discard**, live completion progress bar, and a floating **Resume** mini-bar (`src/components/ActiveWorkoutMiniBar.tsx`) across tabs.
- **Hevy-Inspired Seed Library (`src/db/seed.ts`)**: Idempotently seeds 70+ starter exercises and 5 starter routines on first launch.
- **Muscle & Equipment Taxonomy (`src/lib/muscles.ts`, `src/components/ExercisePickerModal.tsx`)**: Specific `primaryMuscle` stored per exercise, mapped to 7 broad categories (`Chest`, `Back`, `Shoulders`, `Arms`, `Legs`, `Core`, `Cardio & Full Body`), plus 8 equipment filters.
- **Set Logging & Analytics (`src/components/ActiveWorkout.tsx`, `src/db/db.ts`)**: Set types (`normal`, `warmup`, `drop`, `failure`), completion checkboxes, inline **Previous** set comparison by order, per-exercise notes (160 char limit), per-exercise rest timer overrides, and **Average Working RPE**.
- **Routines, History, Progress, Profile & Backup**: Custom routine builder (`src/pages/RoutinesPage.tsx`), expandable workout history (`src/pages/HistoryPage.tsx`), e1RM trend chart & calculator (`src/pages/ProgressPage.tsx`), global unit/rest preferences (`src/pages/ProfilePage.tsx`), and JSON/CSV export & restore (`src/lib/export.ts`).
- **Unit Tests (`src/db/db.test.ts`)**: Vitest + `fake-indexeddb` tests covering seeding, workout lifecycle, previous-set lookup, Average Working RPE, PRs, and JSON backup round-trip.

### Changed
- Replaced the earlier prototype with `AtlaslyftDB` v1 and deferred bodyweight tracking for a future user-data phase.
