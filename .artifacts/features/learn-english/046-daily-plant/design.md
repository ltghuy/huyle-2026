---
id: 046
feature: daily-plant
created: 2026-11-27
---

# Technical Design: A plant that grows with the daily lesson

Paths are relative to `apps/learn-english/`. Member citations come from `exploration.md`.

## Scope

In scope: the plant on Hôm nay (own growth, wilted look, stages, grow animation, bloom celebration), tending a friend's plant from the friends list (dialog, 50-point spend, server record, bell notification), received tending added to growth, and the bloomed-flower collection on the learner's own profile.

Out of scope: see spec.md. Also out: showing the plant to learners who are not signed in. The daily lesson is already behind sign-in (`src/app/(app)/page.tsx:25`), so everyone who sees the card has an account. The spec's signed-out edge case is dropped for that reason.

## Research Summary

No new technology. Everything uses what the app already has: IndexedDB stores, snapshot sync, D1 through Drizzle, the social route helpers, shadcn dialogs and inline SVG.

## Patterns & Reuse

### Conventions to Follow

| Pattern | Project Uses | Avoid | Reference |
|---------|-------------|-------|-----------|
| Spend record | One row per spend, union-merged by id, balance derived | A stored balance | src/learning/points.ts:23; src/storage/extra-lessons.ts:33-47 |
| Route | `requireUser` → `readBody` → `isThrottled` → service → `FAILURES` map → 503 on catch | Ad hoc error shapes | src/app/api/social/requests/route.ts:15-29 |
| D1 | One read batch, then one write batch of idempotent statements | Interactive transactions | src/server/social/friends.service.ts:9-11 |
| Storage reads in UI | `useStorageQuery(key, query, stores)` | Reading IndexedDB in effects | src/hooks/use-storage-query.ts:21-32 |
| Container-width layout | `@container` with `@min-[…]` | Viewport `md:` for in-card layout (sidebar takes 288 px) | knowledge.md, quick 069 |
| Pure rules | `src/learning/*.ts`, no React or storage | Growth math in components | src/learning/attendance.ts |

### Existing Code to Reuse

| Component | Location | How to Use |
|-----------|----------|------------|
| `streaks()` | src/learning/attendance.ts:34 | Wilted = current streak 0 with at least one own day |
| `localDate()` | src/learning/attendance.ts:10 | The tender's date for the once-per-day rule |
| `upsertNotification` | src/server/social/notifications.service.ts:16-21 | Add `plant_tended` to the write batch |
| `readBody`, `error`, `json`, `isThrottled` | src/server/social/request.ts:14-40 | Plant routes |
| `requireUser` | src/server/auth/session.ts:28-36 | Plant routes |
| `extra-lesson-card.tsx` confirm dialog | src/components/lesson/extra-lesson-card.tsx:83-109 | Shape of the tend dialog (price, balance, disabled reason) |
| `socialDb(NOW)` | src/test-utils/social-db.ts:4 | Service tests with seeded friends |

## Data Model

### Entities

| Entity | Purpose |
|--------|---------|
| Own growth days | The learner's attendance dates, already on the device and synced (no new data) |
| `Tend` (IndexedDB store `tends`, new) | The tender's spend record: one row per friend per date, 50 points |
| `plant_tends` (D1, new) | Who tended whose plant on which date; source of received growth |
| `account_progress.plant_days`, `plant_last_date` (D1, new columns) | Self-reported own growth, written with each progress upload, so a friend's dialog can show the plant |
| `plant_tended` notification kind | Bell entry for the owner |
| Plant view (derived) | Stage, day in cycle, wilted, friend days, blooms; computed, never stored |

#### Attendance (read)

- `date` (string) -- src/learning/types.ts:160-165 (one growth day per date)
- `points`, `bonus` (number) -- src/learning/types.ts:160-165 (balance)

#### Tend (new, `src/learning/types.ts`)

- `id` (string) -- `${friendId}#${date}`, so two devices that record the same tending merge into one row
- `friendId` (string)
- `date` (string) -- the tender's local date
- `price` (number) -- 50
- `at` (number) -- epoch ms

#### LearnerState / SnapshotData (modify)

- Existing members -- src/learning/snapshot.ts:39-47, :56-64
- `tends: Tend[]` (new); `SNAPSHOT_VERSION` 4 → 5 (src/learning/snapshot.ts:30), with a `MIGRATIONS` entry (:325) that adds `tends: []`

#### IndexedDB (modify)

- `DB_VERSION` 3 → 4 -- src/storage/db.ts:5
- `STORES.tends`: keyPath `id`, index `date`, `since: 4` -- src/storage/db.ts:40-51

#### plant_tends (new table, migration `0014_plant.sql`)

- `id` text PK (random UUID)
- `tender_id` text, FK `user.id` ON DELETE SET NULL (a deleted tender's gift stays)
- `owner_id` text NOT NULL, FK `user.id` ON DELETE CASCADE
- `date` text NOT NULL (the tender's local date)
- `created_at` integer NOT NULL
- unique index `plant_tends_once` (`tender_id`, `owner_id`, `date`)
- index `plant_tends_owner` (`owner_id`, `date`)

#### account_progress (modify)

- Existing: `user_id`, `data`, `rev`, `size`, `created_at`, `updated_at` -- src/server/db/schema.ts:186-195
- `plant_days` integer NULL (new): own completed dates in the merged state
- `plant_last_date` text NULL (new): latest own completed date, for the wilted look

#### notifications (modify, TypeScript only)

- `kind` enum gains `plant_tended` -- src/server/db/schema.ts:355; `NotificationKind` src/server/social/social.schema.ts:57. No SQL change: the column has no CHECK (migrations/0008_social.sql:24).

### Relationships

```mermaid
erDiagram
  user ||--o{ plant_tends : "owner (cascade)"
  user |o--o{ plant_tends : "tender (set null)"
  user ||--o| account_progress : "plant_days, plant_last_date"
  user ||--o{ friendships : ""
  user ||--o{ notifications : "kind plant_tended, actor = tender"
```

### API Contracts

| Endpoint | Method | Request | Response |
|----------|--------|---------|----------|
| `/api/plant` | GET | none | `200 {received: string[]}`: dates of every tending the learner received, oldest first |
| `/api/plant/friend?id=&date=` | GET | `id` friend user id, `date` YYYY-MM-DD (viewer's local date) | `200 {days: number \| null, lastDate: string \| null, received: number, tendedToday: boolean}`; `403` not friends |
| `/api/plant/tend` | POST | `{friendId, date}` | `200 {state: "tended" \| "already"}`; `403` not friends; `422` date not within one day of the server's UTC date |
| `/api/progress` | PUT | existing body (`rev`, `data`, `deviceId`, `countMe`, progress.schema.ts:16-25) + optional `plant: {days, lastDate}` | unchanged |

`days` is `null` when the friend has never uploaded progress from a build with this feature; the dialog then shows only the tended days.

### Currently Exposed Fields

| AC ID | Field | Source (file:line) | Currently Exposed? | Gap? |
|-------|-------|--------------------|--------------------|------|
| AC-001 | Day count "Ngày N/365" | attendance dates, src/storage/attendance.ts:28 + `GET /api/plant` | partly (dates) | must add: received dates, growth rules |
| AC-006 | Wilted | `streaks()` src/learning/attendance.ts:34 | yes | must map |
| AC-010 | Friend's day count | `account_progress` src/server/db/schema.ts:186-195 | no | must add columns + endpoint |
| AC-010 | Learner's points | `pointsBalance` src/learning/points.ts:23 | yes | must add tends to the sum |
| AC-012 | Tended today | `tends` store / `plant_tends` | no | must add |
| AC-014 | Bell text | `itemText()` src/components/social/notification-bell.tsx:54-59 | no | must add kind |
| AC-015 | Days from friends | `GET /api/plant` | no | must add |
| AC-018 | Bloom date | derived from growth events | no | must add (derived) |

## Decisions

| Decision | Rationale |
|----------|-----------|
| Growth is derived, never stored: own attendance dates plus received tending dates, sorted, counted | Matches the "never lost" rule, needs no migration of old data (AC-007 comes for free), and two devices can't disagree |
| Day in cycle = ((G − 1) mod 365) + 1 for G > 0; completed blooms = ⌊(G − 1) / 365⌋; bloom k's date = date of growth event 365k | Day 365 shows the bloom; the next growth event starts a new seed and moves the flower to the collection (AC-017, AC-018), and a friend's tending on a bloomed plant goes to the new seed (edge case) |
| Stages from the day in cycle: 0 empty pot, 1 seed, 3 sprout, 14 young, 60 leafy, 200 bud, 365 bloom | decisions.md (front-loaded) |
| Wilted = own current streak is 0 and the learner has at least one own day | A streak only breaks after a whole missed day (`streaks()` doc, attendance.ts:30-33); tending doesn't heal the plant, learning does (AC-006) |
| Own growth reaches the server self-reported on the progress upload (`plant` on PUT) | The server can't read the opaque blob (progress.service.ts:9-10) and decoding a gzipped snapshot per request would risk the 10 ms CPU budget. The upload already happens after each lesson, so no new request. Points are already self-reported elsewhere (leaderboard) |
| Tending is recorded on the server first, then as a local spend row with id `${friendId}#${date}` | The server's unique index decides "once per friend per date" across devices; the local row then charges 50 points and syncs. The same id on two devices merges into one row, so the second device never pays twice (edge case). If the server answers "already", the row is still written: it is the same row the other device already wrote |
| The server does not check the tender's points | It can't (opaque blob). The browser blocks the button below 50; a negative balance after offline spends on two devices is already accepted for extra lessons |
| The tend date is the tender's local date, accepted only within one day of the server's UTC date | Keeps the once-per-day rule in the learner's own day without letting a client pick arbitrary dates |
| `pointsBalance(attendance, extras, tends)` takes tends as a required third argument | TypeScript then finds every balance caller (streak summary, profile, extra lesson card, extra lesson guard, snapshot summary) |
| Received tendings are fetched on the home page and the profile, and refetched on focus; own growth shows at once from IndexedDB | The plant never waits for the network (success criterion); friends' days appear when the fetch lands |
| Grow animation and bloom celebration play once per new day, tracked by the last day seen in localStorage (`learn-english:plant-seen`) | Device-local convenience, like announcements-seen; a missing key only replays the animation once |
| Plant art is one inline SVG component with a stage and a wilted prop, drawn in the app's palette | Original art (decisions.md), no image requests, themable for dark mode |
| Notification uses the existing unique (user, kind, actor) row | A friend who tends every day bumps one bell entry instead of filling the list |

## Component Design

| Component | File | Action | Responsibility |
|-----------|------|--------|----------------|
| Plant rules | src/learning/plant.ts | new | `plantView({ownDates, receivedDates, today})` → `{growth, day, stage, wilted, friendDays, blooms: {date}[]}`; `TEND_PRICE = 50`; stage thresholds |
| Types | src/learning/types.ts | modify | `Tend` |
| Points | src/learning/points.ts | modify | `pointsBalance(attendance, extras, tends)`, `spentPoints` over both |
| Snapshot | src/learning/snapshot.ts | modify | `tends` in state/data/schema, version 5, migration, summary balance |
| Merge | src/learning/merge.ts | modify | union `tends` by id |
| IndexedDB | src/storage/db.ts | modify | version 4, `tends` store |
| Tend storage | src/storage/tends.ts | new | `putTend`, `getAllTends`, `getTendsOn(date)`; `notifyChanged(["tends"])` |
| Replace/export | src/storage/replace.ts | modify | read and write `tends` with the rest |
| Tend flow | src/lib/session/plant.ts | new | `tendFriendPlant(friendId, now)`: local guards (balance, already today), POST, write `Tend`; returns `"tended" \| "already" \| "not-enough" \| "failed"` |
| Plant client | src/lib/plant-client.ts | new | `fetchReceived()`, `fetchFriendPlant(id, date)`, `postTend(friendId, date)`; query keys |
| Sync upload | src/sync/sync-client.ts, src/sync/api.ts | modify | compute `{days, lastDate}` from the merged attendance and send `plant` with the PUT |
| Progress schema/service | src/server/progress/progress.schema.ts, progress.service.ts | modify | optional `plant`; write the two columns in the same insert/update |
| DB schema | src/server/db/schema.ts | modify | `plantTends` table, two `account_progress` columns, `plant_tended` kind |
| Migration | migrations/0014_plant.sql (+ meta) | new | generated with `pnpm exec drizzle-kit generate` |
| Plant service | src/server/plant/plant.service.ts | new | `receivedDates(db, me)`, `friendPlant(db, me, friend, date)`, `tend(db, me, friend, date, now)` (read batch: friendship; write batch: insert on conflict do nothing + `upsertNotification`) |
| Plant schema | src/server/plant/plant.schema.ts | new | Zod bodies/queries, response types, `PLANT_MESSAGES` (Vietnamese) |
| Routes | src/app/api/plant/route.ts, friend/route.ts, tend/route.ts | new | Thin handlers following the social pattern |
| Social schema | src/server/social/social.schema.ts | modify | `NotificationKind` + `plant_tended` |
| Bell | src/components/social/notification-bell.tsx | modify | "{tên} đã chăm cây của bạn"; invalidates the plant query when it lists a new `plant_tended` |
| Plant art | src/components/plant/plant-art.tsx | new | SVG per stage, wilted variant, `role="img"` with a Vietnamese label |
| Plant panel | src/components/plant/plant-panel.tsx | new | Reads attendance (`useStorageQuery`) + received (TanStack query), shows art, "Ngày N/365", next stage line, friend days, wilted hint, animation, celebration |
| Home card | src/components/lesson/today-lesson.tsx | modify | Card becomes an `@container` grid: lesson column + plant column on wide; plant between header and parts on narrow |
| Tend dialog | src/components/plant/tend-dialog.tsx | new | Friend's plant, day, price, balance, confirm; disabled reasons (tended today, not enough points); toasts |
| Friend row | src/components/social/friends-list.tsx | modify | "Chăm cây" item above "Xóa bạn", opens the tend dialog |
| Bloom collection | src/components/plant/bloom-collection.tsx | new | Profile section "Vườn hoa" listing bloomed flowers with dates; renders nothing when empty |
| Profile | src/app/(app)/profile/page.tsx | modify | Mount the collection |
| Styles | src/app/globals.css | modify | Grow and bloom keyframes under `motion-safe` |

## Visual Design Considerations

- **today-lesson-card.png**: the card's right side is empty on wide screens. The plant column is about 14rem wide, centered art (about 140 px tall), "Ngày N/365" in the title's weight, one muted line below ("Còn 9 ngày nữa là ra lá non"), and a small "M ngày nhờ bạn bè" with a heart when M > 0. A soft ground ellipse in `bg-muted`, no frame, so it reads as part of the card.
- **friend-row-menu.png**: "Chăm cây" uses a sprout icon in the default (non-destructive) style, above the red "Xóa bạn".
- Wilted: leaves droop and lose saturation, with a muted hint "Cây đang héo. Học bài hôm nay để cây tươi lại nhé."
- Bloom: a five-petal flower in the brand's warm accent, with a one-time burst of petals.
- Mood only from the shared farming-game image: warm, rounded, hand-drawn shapes. No shapes, colors or flowers copied from it.

## Data Flow

```mermaid
sequenceDiagram
  participant A as Tender's browser
  participant S as API (D1)
  participant B as Owner's browser
  A->>S: GET /api/plant/friend?id=B&date=today
  S-->>A: days (self-reported), received, tendedToday
  A->>S: POST /api/plant/tend {friendId: B, date}
  S->>S: friendship? insert plant_tends (unique) + upsert notification
  S-->>A: tended | already
  A->>A: put Tend {id: B#date, price 50} → balance −50, synced
  B->>S: pulse (unread count) / GET /api/plant
  S-->>B: received dates
  B->>B: plantView(own attendance dates + received dates)
  B->>S: PUT /api/progress {..., plant: {days, lastDate}}
```

## Requirements Traceability

| Requirement | Component | File | Status |
|-------------|-----------|------|--------|
| AC-001 | Plant panel, home card | src/components/plant/plant-panel.tsx, src/components/lesson/today-lesson.tsx | Planned |
| AC-002 | Home card container layout | src/components/lesson/today-lesson.tsx | Planned |
| AC-003 | Plant rules (one day per attendance date) | src/learning/plant.ts | Planned |
| AC-004 | Stage thresholds, plant art | src/learning/plant.ts, src/components/plant/plant-art.tsx | Planned |
| AC-005 | Grow animation, reduced motion | src/components/plant/plant-panel.tsx, src/app/globals.css | Planned |
| AC-006 | Wilted rule and look | src/learning/plant.ts, src/components/plant/plant-art.tsx | Planned |
| AC-007 | Derived from existing attendance | src/learning/plant.ts | Planned |
| AC-008 | Attendance + tends sync; received from server | src/learning/merge.ts, src/lib/plant-client.ts | Planned |
| AC-009 | Menu item | src/components/social/friends-list.tsx | Planned |
| AC-010 | Dialog: friend plant, day, price, balance | src/components/plant/tend-dialog.tsx, src/app/api/plant/friend/route.ts | Planned |
| AC-011 | Tend flow, toast | src/lib/session/plant.ts, src/server/plant/plant.service.ts | Planned |
| AC-012 | Once per friend per date | src/server/plant/plant.service.ts (unique index), src/lib/session/plant.ts | Planned |
| AC-013 | Not enough points | src/components/plant/tend-dialog.tsx | Planned |
| AC-014 | Bell entry | src/server/plant/plant.service.ts, src/components/social/notification-bell.tsx | Planned |
| AC-015 | Friend days in total and shown | src/learning/plant.ts, src/components/plant/plant-panel.tsx | Planned |
| AC-016 | Spend record and balance | src/storage/tends.ts, src/learning/points.ts | Planned |
| AC-017 | Bloom celebration | src/components/plant/plant-panel.tsx | Planned |
| AC-018 | New seed, collection with dates | src/learning/plant.ts, src/components/plant/bloom-collection.tsx | Planned |
| AC-019 | Collection on own profile | src/app/(app)/profile/page.tsx | Planned |

## Test Strategy

### Infrastructure

| Aspect | Detail |
|--------|--------|
| Framework | Vitest (happy-dom; node for services), Playwright |
| Command | `pnpm --filter learn-english test`, `pnpm --filter learn-english e2e` |
| Location | next to the code, `*.test.ts(x)` |

### Reference Tests

| File | What It Tests |
|------|---------------|
| src/server/social/friends.service.test.ts | Real SQLite with migrations, seeded friends |
| src/app/api/social/routes.test.ts | Route mapping with mocked services |
| src/components/lesson/extra-lesson-card.test.tsx | Points, real storage, completing the daily lesson |
| src/learning/merge.test.ts | Union merges |

### New Tests

| Component | Test File | Scenarios |
|-----------|-----------|-----------|
| Plant rules | src/learning/plant.test.ts | empty; day 1 seed; stage boundaries 3/14/60/200/365; wilted after a missed day, healthy today or yesterday; friend days added; day 366 → new seed + one bloom dated by event 365; duplicate dates count once |
| Points | src/learning/points.test.ts | tends subtract 50 each |
| Merge / snapshot | src/learning/merge.test.ts, snapshot.test.ts | same tend id from two devices → one row; v4 snapshot migrates with `tends: []` |
| Tend storage + flow | src/lib/session/plant.test.ts | not enough points; already today; server "already" still writes one row; failure writes nothing |
| Plant service | src/server/plant/plant.service.test.ts | not friends → refused; tend once per date; second tend "already"; notification raised; friendPlant days = self-reported + received; deleted tender keeps the gift |
| Routes | src/app/api/plant/routes.test.ts | 401, 403, 422 date window, 429, 503 |
| Progress | src/server/progress/progress.service.test.ts | `plant` written; old body without `plant` leaves columns alone |
| Plant panel | src/components/plant/plant-panel.test.tsx | day text, wilted hint, friend days, no animation with reduced motion |
| Tend dialog | src/components/plant/tend-dialog.test.tsx | disabled reasons, confirm → toast, balance −50 |
| Bell | src/components/social/notification-bell.test.tsx (existing) | new kind text |
| E2E | e2e/plant.spec.ts | two seeded friends: A tends B, B's bell shows it and B's plant gains a day |

## Considerations

### Error Handling

- Routes map failures to Vietnamese messages through `PLANT_MESSAGES` and the social `error()` shape; any D1 error is logged and answers 503.
- A failed POST writes no spend row (edge case "tending fails").
- `GET /api/plant` failing keeps the plant on own growth and shows no friend line; no error banner on the home card.

### Security

- Every plant route requires a session; tending and viewing a friend's plant require a friendship row (no reading strangers' plants).
- The date window stops tending on arbitrary dates. The 1 KB body cap and `SOCIAL_LIMITER` apply.
- Self-reported `plant_days` can be inflated by a modified client. Accepted: it only changes what friends see in the dialog, like self-reported leaderboard points.

### Rollout

- Apply `migrations/0014_plant.sql` remotely before deploying: the progress PUT writes the new columns.
- Snapshot version 5 and IndexedDB version 4: tabs running the old build refuse v5 sync blobs until they reload (same as 013 and 016).
- Learners' friends see a day count only after the learner's first upload from the new build.

## Open Questions

- None.
