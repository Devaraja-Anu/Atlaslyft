# Changelog

## 2027-01-01 — Post-Workout Summary, Share Card & Feature Matrix

### Added
- **Post-Workout Summary Modal (`src/components/WorkoutSummaryModal.tsx`, `src/providers/WorkoutUIProvider.tsx`, `src/providers/WorkoutUIContext.ts`, `src/components/ActiveWorkout.tsx`, `src/db/db.ts`, `src/types.ts`, `src/db/db.test.ts`)**: Added `computeWorkoutSummary`, `getPostWorkoutContext`, and `WorkoutSummaryModal` displayed on workout finish (sequenced before any routine-update prompt) showing total workouts completed, duration, volume moved with previous-session delta, sets & total reps, Average Working RPE, Top Set highlight, e1RM/bodyweight PRs, weekly streak & workouts-this-week, and muscle group focus with set counts and percentage share.
- **Session Feel Rating (`src/types.ts`, `src/db/db.ts`, `src/components/WorkoutSummaryModal.tsx`, `src/pages/HistoryPage.tsx`)**: Added 1-tap post-workout `Easy` / `Solid` / `Brutal` rating persisted via `updateWorkoutRating` and displayed as a badge on `HistoryPage`.
- **Shareable Workout Card (`src/lib/shareCard.ts`, `src/components/WorkoutSummaryModal.tsx`)**: Added zero-dependency HTML5 `<canvas>` PNG card renderer (`renderWorkoutShareCard`, `shareOrDownloadWorkoutCard`) with Web Share API support and PNG download fallback.
- **Feature Comparison Matrix (`FEATURES.md`)**: Documented implemented Atlaslyft features alongside common paid-app capabilities.

## 2026-12-31 — PR Tracking & Expanded Stats Analytics

### Added
- **e1RM PR Tracking & Live Indicators (`src/types.ts`, `src/db/db.ts`, `src/components/ActiveWorkout.tsx`, `src/pages/HistoryPage.tsx`, `src/db/db.test.ts`)**: Added chronological e1RM-based PR evaluation (`getExercisePRBaselines`, `findWorkoutExercisePRSetId`, `evaluateWorkoutPRs`, `doesSetBeatPR`) with `0`-weight bodyweight rep-PR fallback and warmup exclusion. Added prior `PR` targets, peak-set `PR` trophy badges, and live `NEW PR` toast alerts in `ActiveWorkout`, plus PR count badges and highlighted PR sets in `HistoryPage`.
- **Expanded Stats Analytics (`src/db/db.ts`, `src/pages/ProfilePage.tsx`, `src/db/db.test.ts`)**: Added `calcWeeklyStreak`, `calcWeeklyVolumeSeries`, `calcMuscleSetDistribution`, and `getCompletedWorkoutsHydrated`. Added **Week Streak**, **Weekly Volume (8W)** bar chart, **Sets per Muscle Group** (`7D` / `30D` / `ALL`), per-exercise PR summary cards (`Best e1RM`, `Best Weight`, `Best Set Vol`), and **Est. 1RM** / **Volume** / **Max Weight** chart toggles in `/profile/stats`.

## 2026-12-30 — Unified Pages, Minimizable Workout & Mid-Workout Program Updates

### Added
- **Minimizable Active Workout (`src/providers/WorkoutUIContext.ts`, `src/providers/WorkoutUIProvider.tsx`, `src/hooks/useWorkoutUI.ts`, `src/components/ActiveWorkout.tsx`, `src/components/ActiveWorkoutMiniBar.tsx`)**: Added a minimize button (`ChevronDown`) to `ActiveWorkout`, lifted `useRestTimer` into `WorkoutUIProvider` so rest countdowns continue in the background, and enabled `ActiveWorkoutMiniBar` on `/` when minimized.
- **Exercise Removal Confirmation (`src/components/ActiveWorkout.tsx`)**: Added a `ConfirmDialog` before removing an exercise and its sets from an active session.
- **Mid-Workout Program Update Prompt (`src/db/db.ts`, `src/providers/WorkoutUIProvider.tsx`, `src/components/ActiveWorkout.tsx`, `src/components/ui.tsx`, `src/db/db.test.ts`)**: Detecting changes to exercises, order, set counts, or rest timers in routine-backed workouts (`hasRoutineChanged`, `buildRoutineExercisesFromWorkout`, `updateRoutineExercises`) and prompting after finishing to save the modified version back to the routine.

### Changed
- **Merged Workout & Routines (`src/pages/WorkoutPage.tsx`, `src/components/BottomNav.tsx`, `src/App.tsx`)**: Combined `RoutinesPage` (custom routines, starter programs, expandable `RoutineCard`, and routine creator `Sheet`) into `WorkoutPage`, redirected `/routines` to `/`, and deleted `src/pages/RoutinesPage.tsx`.
- **Merged Profile & Progress (`src/pages/ProfilePage.tsx`, `src/components/BottomNav.tsx`, `src/App.tsx`)**: Consolidated `ProgressPage` into `ProfilePage` as a hub (`/profile`) with sub-views (`/profile/stats`, `/profile/preferences`, `/profile/data`), redirected `/progress` to `/profile/stats`, reduced `BottomNav` to 3 tabs (`Workout`, `History`, `Profile`), and deleted `src/pages/ProgressPage.tsx`.

## 2026-12-30 — Exercise Reordering, Mobile Pickers & Icon Cleanup

### Added
- **Touch & Drag Exercise Reordering (`src/components/ActiveWorkout.tsx`, `src/db/db.ts`, `src/db/db.test.ts`)**: Added `Reorder.Group` / `Reorder.Item` exercise reordering with both the `GripVertical` handle and exercise title header draggable, immediate light Safety Orange press-and-hold highlight (`useGrabHighlight`), `reorderWorkoutExercises` persistence, and unit test coverage.
- **Set Type Picker Drawer (`src/components/ActiveWorkout.tsx`)**: Replaced tap-to-cycle set types with `SetTypePicker` using `Sheet` to display **Normal**, **Warmup**, **Drop Set**, and **Failure** with clear descriptions.

### Changed
- **Portal-Backed Mobile Drawers (`src/components/ui.tsx`, `src/components/ActiveWorkout.tsx`)**: Rendered `Sheet` and `RpePicker` into `document.body` via `createPortal` with `safe-area-inset-bottom` padding so drawers/modals anchor to the viewport instead of transformed `Reorder.Item` cards on mobile.
- **Consistent Delete Icons (`src/pages/ProfilePage.tsx`, `src/pages/RoutinesPage.tsx`)**: Replaced all remaining `Trash2` icons with `X` to match the set row action style.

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
