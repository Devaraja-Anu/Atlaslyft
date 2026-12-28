# Changelog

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
