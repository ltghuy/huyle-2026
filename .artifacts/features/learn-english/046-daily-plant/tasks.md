---
id: 046
feature: daily-plant
created: 2026-11-27
---

# Tasks: A plant that grows with the daily lesson

Paths are relative to `apps/learn-english/`.

## Summary

Total: 10 | Completed: 10 | Remaining: 0

## Execution Plan

```
T001 --> T002 --> T003 --------------------┐
T004 --> T005 --> T006 ---------------------┼--> T008 --> T009 --> T010
T001 --> T007 (art + panel, own growth) ----┘
```

## Quality Gates

Run after each task or batch (from `apps/learn-english`):

- pnpm lint
- pnpm typecheck
- pnpm test

## Tasks

### Rules and local data

- [x] T001 [P] Add `src/learning/plant.ts` (growth, day in cycle, stage, wilted, friend days, blooms, `TEND_PRICE`) with `plant.test.ts`
  - **Done when:** tests cover empty, each stage boundary, wilted after a missed day, friend days, day 366 → new seed with one dated bloom, duplicate dates -- VERIFIED

- [x] T002 [B:T001] Add the `Tend` type, `tends` IndexedDB store (DB v4) and `src/storage/tends.ts`; `pointsBalance(attendance, extras, tends)` and every caller
  - **Done when:** balance tests subtract 50 per tend; typecheck passes with all callers updated -- VERIFIED

- [x] T003 [B:T002] Snapshot v5 with `tends` (migration from v4), merge union by id, replace/export
  - **Done when:** merge test: the same tend id from two devices gives one row; a v4 snapshot loads with `tends: []` -- VERIFIED

### Server

- [x] T004 [P] Schema: `plant_tends`, `account_progress.plant_days/plant_last_date`, `plant_tended` kind; generate `migrations/0014_plant.sql`
  - **Done when:** migration applies in the SQLite test helper; drizzle schema and migration agree -- VERIFIED

- [x] T005 [B:T004] `src/server/plant/` service + schema; routes `GET /api/plant`, `GET /api/plant/friend`, `POST /api/plant/tend`
  - **Done when:** service tests (not friends, once per date, notification, friend days, deleted tender) and route tests (401/403/422/429/503) pass -- VERIFIED

- [x] T006 [B:T004] Progress PUT takes optional `plant`; the sync client computes and sends it
  - **Done when:** service test: `plant` written, body without it leaves columns alone; sync test sends days and last date -- VERIFIED

### UI

- [x] T007 [B:T001] `PlantArt` (original SVG, 7 looks + wilted), `PlantPanel` on the home card (`@container` layout), grow animation and bloom celebration under `motion-safe`
  - **Done when:** panel test shows "Ngày N/365", next-stage line, wilted hint; checked in the browser wide and at 375 px with no sideways scroll -- VERIFIED

- [x] T008 [B:T003,T005,T007] Received tending on the panel (client + query), tend flow `src/lib/session/plant.ts`, `TendDialog`, "Chăm cây" in the friend menu, bell text
  - **Done when:** flow and dialog tests (not enough points, tended today, server "already", failure writes nothing) pass; bell shows "{tên} đã chăm cây của bạn" -- VERIFIED

- [x] T009 [B:T008] Bloom collection "Vườn hoa" on the profile
  - **Done when:** component test lists blooms with dates and renders nothing when empty -- VERIFIED

### Wrap-up

- [x] T010 [B:T009] E2E `e2e/plant.spec.ts` (seeded friends: A tends B, B's bell and plant), knowledge rollout note, mark ACs
  - **Done when:** lint, typecheck, unit tests, build and the new e2e spec pass -- VERIFIED

## Requirements Coverage

| Requirement | Tasks |
| ----------- | ----- |
| AC-001 | T007 |
| AC-002 | T007 |
| AC-003 | T001 |
| AC-004 | T001, T007 |
| AC-005 | T007 |
| AC-006 | T001, T007 |
| AC-007 | T001 |
| AC-008 | T003, T008 |
| AC-009 | T008 |
| AC-010 | T005, T006, T008 |
| AC-011 | T005, T008 |
| AC-012 | T005, T008 |
| AC-013 | T008 |
| AC-014 | T005, T008 |
| AC-015 | T001, T008 |
| AC-016 | T002, T003 |
| AC-017 | T007 |
| AC-018 | T001, T009 |
| AC-019 | T009 |
