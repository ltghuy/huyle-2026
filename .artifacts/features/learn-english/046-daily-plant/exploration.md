---
id: 046
feature: daily-plant
created: 2026-11-27
---

Paths are relative to `apps/learn-english/`.

## Documentation Findings

| File | Purpose |
|------|---------|
| `.agents/knowledge.md` (### learn-english) | Points (013), account progress is an opaque blob (022), social polling (031), D1 batch column-name gotcha (031), snapshot version bumps break old tabs (013, 016) |
| `.artifacts/features/learn-english/013-*` | Spendable points and extra lessons, the spend-record pattern this feature follows |
| `.artifacts/features/learn-english/031-*` | Friends, presence, notifications |

## Entry Points

| File | Line | Purpose |
|------|------|---------|
| `src/lib/session/today.ts` | 120-130 | `completeLesson`: streak, `pointsFor`, `addAttendance` (:125) |
| `src/components/lesson/today-lesson.tsx` | 66-108 | Home: `StreakSummary` (:67), lesson card `<section>` (:68), header (:69), title (:71-73), parts (:81-91), buttons (:92-105) |
| `src/components/social/friends-list.tsx` | 51-74 | `FriendRow` with the ••• `DropdownMenu` (:60-71), only item "Xóa bạn" (:67-69) |
| `src/app/(app)/profile/page.tsx` | 19-48 | Own profile only: Chuyên cần, Tiến bộ, Đấu trường sections |
| `src/components/social/notification-bell.tsx` | 54-59 | `itemText()` per notification kind |
| `src/app/api/social/requests/route.ts` | 15-29 | Route pattern: `requireUser`, `readBody`, `isThrottled`, service, `FAILURES` map, 503 on catch |
| `src/sync/sync-client.ts` | 87 | Account target `put`: `putAccountRemote(rev, data, {deviceId, countMe, keepalive})` |

## Code Flow

1. **Entry**: `src/components/lesson/lesson-player.tsx:37, :69` call `completeLesson` on the last step.
2. **Transform**: `src/lib/session/today.ts:125` `addAttendance({date, points, bonus, at})`, once per date (`src/storage/attendance.ts:12-21`, `add()`), then `notifyChanged(["attendance"])`.
3. **Output**: UI rereads through `useStorageQuery(key, query, stores)` (`src/hooks/use-storage-query.ts:21-32`); sync uploads the merged snapshot via `PUT /api/progress` (`src/app/api/progress/route.ts:45`).

## Architecture

- **Pattern**: pure rules in `src/learning/`, IndexedDB in `src/storage/`, thin API routes over services in `src/server/{domain}/`.
- **Layers**: UI (client leaves) → session helpers (`src/lib/session/`) → storage / learning; browser → `/api/*` → service → D1.
- **Key Abstractions**: `useStorageQuery`, `notifyChanged`, `getDb()`, `requireUser`, social `request.ts` helpers, `upsertNotification`.

## Touched Types -- Member Enumeration

| Type / Entity | Member | file:line | Notes |
|---------------|--------|-----------|-------|
| `Attendance` | `date` | src/learning/types.ts:160-165 | read: one growth day per date |
| `Attendance` | `points`, `bonus` | src/learning/types.ts:160-165 | read by balance |
| `Attendance` | `at` | src/learning/types.ts:160-165 | not read |
| `ExtraLesson` | `id`, `date`, `price`, `purchasedAt`, `contentVersion`, `plan`, `position`, `completedAt?`, `updatedAt` | src/learning/types.ts:148-158 | `price` read by balance; pattern for the tending spend record |
| `STORES` | 8 stores, `since` per store | src/storage/db.ts:40-51 | add `tends` (since 4) |
| `DB_VERSION` | `3` | src/storage/db.ts:5 | bump to 4 |
| `LearnerState` | `profile`, `cards`, `attendance`, `lessons`, `extraLessons`, `claims`, `attempts` | src/learning/snapshot.ts:39-47 | add `tends` |
| `SnapshotData` | `meta`, `cards`, `attendance`, `lessons`, `extraLessons`, `claims`, `attempts` | src/learning/snapshot.ts:56-64 | add `tends` |
| `SNAPSHOT_VERSION` | `4` | src/learning/snapshot.ts:30 | bump to 5, migration in `MIGRATIONS` (:325) |
| `mergeSnapshots` | union by key per store | src/learning/merge.ts:89-112 | union `tends` by `id` like extras (:102) |
| `pointsBalance` | `(attendance, extras)` | src/learning/points.ts:23-25 | subtract tending prices |
| `accountProgress` | `user_id`, `data`, `rev`, `size`, `created_at`, `updated_at` | src/server/db/schema.ts:186-195 | add `plant_days`, `plant_last_date` (nullable) |
| `putProgressBodySchema` | `rev`, `data`, `deviceId`, `countMe` | src/server/progress/progress.schema.ts:16-25 | add optional `plant` |
| `friendships` | `user_id`, `friend_id`, `created_at`; PK (user_id, friend_id) | src/server/db/schema.ts:303-315 | read: tender and owner must be friends |
| `notifications` | `id`, `user_id`, `kind`, `actor_id`, `created_at`, `read_at` | src/server/db/schema.ts:348-366 | new kind `plant_tended`; unique (user, kind, actor) at :364 |
| `NotificationKind` | `friend_request`, `friend_added`, `friend_accepted` | src/server/social/social.schema.ts:57 | add `plant_tended` |
| `NotificationItem` | `id`, `kind`, `actor{id,name,image}`, `createdAt`, `read`, `pending` | src/server/social/social.schema.ts:59-67 | unchanged shape |
| `Friend` | members | src/server/social/social.schema.ts:37-44 | read: id and name for the dialog |
| `SessionUser` | `id`, `name`, `email`, `image` | src/server/auth/session.ts:6-11 | `id` is the tender |

### Absence Claims

| Claim | Anchor (file:line) |
|-------|--------------------|
| The server never decodes the progress blob, so it cannot count a learner's days | src/server/progress/progress.service.ts:9-10; progress.schema.ts:19 |
| The notification `kind` column has no CHECK constraint, so a new kind needs no SQL change | migrations/0008_social.sql:24 |
| The daily lesson is behind sign-in, so everyone who sees the plant has an account | src/app/(app)/page.tsx:25 (`SignInGate area="lesson"`) |
| The profile page shows only the signed-in learner | src/app/(app)/profile/page.tsx:19-48 (no params) |
| `upsertNotification` returns a batch statement and re-raises an existing row | src/server/social/notifications.service.ts:16-21 |

## Conventions

| Aspect | Project Uses | Avoid | Reference |
|--------|-------------|-------|-----------|
| API errors | `error(message, status)` → `{error:{message}}`, Vietnamese text | raw throws to the client | src/server/social/request.ts:18 |
| Body parsing | `readBody(request, zod)` (1 KB cap) | `request.json()` unchecked | src/server/social/request.ts:22-33 |
| Throttle | `isThrottled` (SOCIAL_LIMITER) | new limiter namespace | src/server/social/request.ts:40 |
| D1 | one read batch + one write batch, idempotent statements | interactive transactions | src/server/social/friends.service.ts:9-11 |
| Storage writes | `notifyChanged(stores)` after every write | silent writes | src/storage/broadcast.ts:29 |
| Spend records | one row per purchase, union-merged, balance derived | a stored balance | src/learning/points.ts:23 |

## Test Infrastructure

- **Framework**: Vitest (`vitest.config.mts`, happy-dom), Playwright e2e
- **Location**: `src/**/*.test.{ts,tsx}`
- **Command**: `pnpm --filter learn-english test`
- **Patterns**: services with `// @vitest-environment node` + `socialDb(NOW)` (`src/test-utils/social-db.ts:4`); routes mock `requireUser`/`getDb`/services (`src/app/api/social/routes.test.ts`); storage via `resetStorage` (`src/storage/test-utils.ts`)

## Essential Files

### Reference Files (patterns to follow)

1. `src/lib/session/extra.ts:84-109` - spend flow with guards
2. `src/storage/extra-lessons.ts:33-47` - spend record write with `notifyChanged`
3. `src/server/social/friends.service.ts` - friendship check, batches
4. `src/components/lesson/extra-lesson-card.tsx:83-109` - points price button + confirm dialog

### Files to Modify

See design.md, Component Design.

### Dependencies

1. `src/server/db/index` `getDb()` - D1 per request
2. `src/server/auth/session.ts:28-36` - `requireUser`
