# Atlaslyft Feature Matrix

A comparison of **Atlaslyft** against paid strength & workout tracking apps on the market (such as **Hevy Pro**, **Strong PRO**, **JEFIT Elite**, **MacroFactor Workouts**, **Alpha Progression**, **RP Hypertrophy**, **Boostcamp**, and **Fitbod**).

---

## 1. Implemented in Atlaslyft

### Workout Logging & Session UX
- **1-Click Workout Start**: Start an empty workout or launch directly from a saved routine (`src/pages/WorkoutPage.tsx`, `src/db/db.ts`).
- **Active Workout Persistence & Mini-Bar**: Explicit `active` / `completed` workout states, live elapsed timer, completion progress bar, and a minimizable floating mini-bar (`src/components/ActiveWorkout.tsx`, `src/components/ActiveWorkoutMiniBar.tsx`, `src/providers/WorkoutUIProvider.tsx`).
- **Set Types**: `normal`, `warmup`, `drop`, and `failure` with a mobile-friendly bottom-sheet picker (`src/types.ts`, `src/components/ActiveWorkout.tsx`).
- **RPE Tracking**: Horizontal RPE scroller per set and Average Working RPE calculation that excludes warmup sets (`src/components/ActiveWorkout.tsx`, `src/db/db.ts`).
- **Rest Timer & Per-Exercise Overrides**: Global default rest timer setting plus per-exercise rest timer overrides that continue running when the workout is minimized (`src/components/RestTimer.tsx`, `src/providers/WorkoutUIProvider.tsx`).
- **Previous Set Comparison**: Inline `Prev` column matched by set order from prior completed sessions (`src/db/db.ts`, `src/components/ActiveWorkout.tsx`).
- **Exercise Notes**: Per-exercise notes (up to 160 characters) during a workout (`src/components/ActiveWorkout.tsx`).
- **Drag-and-Drop Exercise Reordering**: Touch and pointer reordering via Framer Motion `Reorder.Group` / `Reorder.Item` persisted to IndexedDB (`src/components/ActiveWorkout.tsx`, `src/db/db.ts`).
- **Mid-Workout Routine Sync Prompt**: Detects changes to exercises, order, set counts, or rest timers in routine-backed workouts and prompts to update the saved routine on finish (`src/db/db.ts`, `src/components/ActiveWorkout.tsx`).

### Exercise Library & Routines
- **Pre-Seeded Exercise Library**: 70+ exercises across 7 broad muscle categories (`Chest`, `Back`, `Shoulders`, `Arms`, `Legs`, `Core`, `Cardio & Full Body`) and 8 equipment types (`src/db/seed.ts`, `src/lib/muscles.ts`).
- **Custom Exercises**: Unlimited custom exercise creation (`src/components/ExercisePickerModal.tsx`, `src/db/db.ts`).
- **Routines & Starter Programs**: 5 pre-seeded starter routines (`Push Day`, `Pull Day`, `Leg Day`, `Upper Body`, `Full Body Express`) plus unlimited custom routine creation (`src/db/seed.ts`, `src/pages/WorkoutPage.tsx`).

### PR Tracking, History & Analytics
- **e1RM PR Tracking & Live Alerts**: Chronological Estimated 1RM PR evaluation, `0`-weight bodyweight rep-PR fallback, warmup exclusion, prior PR targets, peak-set trophy badges, and live `NEW PR` toast notifications (`src/db/db.ts`, `src/components/ActiveWorkout.tsx`).
- **Workout History**: Reverse-chronological expandable history log with duration, total volume, Average Working RPE, PR count badges, and highlighted PR sets (`src/pages/HistoryPage.tsx`).
- **Training Calendar**: Monthly calendar view of completed workouts (`src/components/WorkoutCalendar.tsx`).
- **Stats & Progress Dashboard**:
  - Weekly training streak (`Week Streak`)
  - 8-week volume bar chart (`Weekly Volume (8W)`)
  - Sets per muscle group breakdown (`7D` / `30D` / `ALL`)
  - Per-exercise PR summary cards (`Best e1RM`, `Best Weight`, `Best Set Vol`)
  - Per-exercise trend charts (`Est. 1RM`, `Volume`, `Max Weight`)
  - Standalone 1RM calculator (`src/pages/ProfilePage.tsx`, `src/db/db.ts`)

### Data, Preferences & Offline Support
- **Offline-First Storage & PWA**: Client-side IndexedDB via Dexie.js with service worker precaching (`src/db/db.ts`, `vite.config.ts`).
- **Weight Units**: Global `kg` / `lbs` toggle (`src/pages/ProfilePage.tsx`).
- **Data Portability**: Full JSON backup export/restore, Sets CSV export, plus sample history seeder and clear-history utility (`src/lib/export.ts`, `src/db/seedHistory.ts`, `src/pages/ProfilePage.tsx`).

---

## 2. Not Yet in Atlaslyft (Common Paid-App Features)

### In-Gym Lifting Utilities
- **Supersets / Giant Sets**: Grouping two or more exercises to alternate sets together.
- **Extended Set Types**: `myoreps` and `partial` rep logging.
- **Plate Calculator**: Per-side barbell plate breakdown for a target weight.
- **Smart Warm-up Set Generator**: Auto-calculating ramp-up warmup sets from a target working weight.
- **RIR (Reps in Reserve) Mode**: Option to log RIR alongside or instead of RPE.

### Programming & Adaptive Coaching
- **Progressive Overload Suggestions**: Algorithmic next-session weight/rep targets based on prior performance and RPE/RIR (e.g., Alpha Progression, MacroFactor Workouts).
- **Auto-Regulated Mesocycles**: Multi-week periodized templates that adjust weekly set volume from post-workout recovery feedback (e.g., RP Hypertrophy).
- **AI Workout Generation**: On-the-fly workout generation based on available equipment and muscle recovery (e.g., Fitbod).
- **Multi-Week Program Library**: Structured multi-week coach programs with progression schedules (e.g., Boostcamp).
- **Gym / Equipment Profiles**: Saving equipment sets per gym location to filter available exercises and routines.

### Physique, Media & Ecosystem
- **Body Metrics & Progress Photos**: Bodyweight, body measurements, and progress photo tracking.
- **Muscle Recovery / Fatigue Heatmaps**: Visual body-map showing recently trained or fatigued muscle groups.
- **Exercise Technique Media**: Form cues, animations, or demonstration videos per exercise.
- **Cloud Sync & Multi-Device Accounts**: Server-backed account sync across mobile, web, and desktop.
- **Smartwatch Companion Apps**: Native Apple Watch / Wear OS logging.
- **Social Features**: Following friends, workout feeds, and sharing/copying community routines.
