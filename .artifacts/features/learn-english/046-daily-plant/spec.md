---
id: 046
feature: daily-plant
type: brownfield
scope: complex
status: to-review
branch: main
created: 2026-11-27
---

# Feature: A plant that grows with the daily lesson

## Overview

The daily lesson gives 20 points and keeps the streak going, but both are just numbers. The owner wants something learners can watch grow and care about: each completed daily lesson grows a seed one step, and after 365 days of growth it blooms. Friends can help by spending points to tend each other's plants, which gives points a social use and a reason to visit friends. The plant sits on the right of the "Bài hôm nay đã sẵn sàng" card on Hôm nay.

This is a hypothesis from the owner, not a reaction to learner feedback: a living goal should make it more likely that learners come back every day.

## Goals

- [ ] Every learner sees a plant on Hôm nay whose growth matches the days they completed plus the tending they received
- [ ] Signed-in learners can spend points to tend a friend's plant, within the agreed limits

## Out of Scope

| Feature | Reason |
|---------|--------|
| Choosing a species, pots, colors or other cosmetics | Keep v1 to one plant; cosmetics can come later |
| Buying growth for your own plant | Growth comes from learning; points only help friends |
| Watering reminders or push notifications | The existing in-app notifications are enough for v1 |
| Plants in the Arena, leaderboard or Cộng đồng | The plant lives on Hôm nay, the profile and the friends list only |
| Copying any game's art | The image from a farming game is mood only (warm, hand-drawn); all plant art is original |

## User Stories

### P1: My plant grows with my daily lesson

- As a learner, I want a seed that grows a little every day I finish the daily lesson so that I have a visible reason to come back tomorrow.
- **Why P1:** It is the whole idea; tending and the collection build on it.
- **Independent Test:** On a fresh profile, finish the daily lesson; the plant shows day 1 of 365. Finish the next day; it shows day 2 and its look matches the stage for that day.

**Acceptance Criteria:**

- [x] AC-001: WHEN Hôm nay shows the "Bài hôm nay đã sẵn sàng" card on a wide screen THEN system SHALL show the learner's plant on the right side of that card, with its growth as "Ngày N/365" and a short line on what comes next
- [x] AC-002: WHEN the screen is narrow THEN system SHALL show the plant above the lesson list inside the same card, without making the page scroll sideways
- [x] AC-003: WHEN the learner completes the daily lesson for a local date THEN system SHALL add one day of growth, at most once per date, the same date rule the streak and the 20 points already use
- [x] AC-004: WHEN growth reaches a stage boundary THEN system SHALL draw the plant at that stage: seed, sprout, young plant, leafy plant, bud, bloom, reached on days 1, 3, 14, 60, 200 and 365
- [x] AC-005: WHEN the plant gains a day on screen THEN system SHALL play a short grow animation once, and skip it when the learner prefers reduced motion
- [x] AC-006: WHEN the learner's streak is broken (a whole day missed) THEN system SHALL show the plant wilted but keep all its growth, and show it healthy again after the next completed daily lesson
- [x] AC-007: WHEN a learner has completed daily lessons before this feature ships THEN system SHALL count those completed days as growth, so the plant starts where their history puts it
- [x] AC-008: WHEN the learner uses more than one device THEN system SHALL show the same growth on each after progress syncs

### P2: Tend a friend's plant

- As a signed-in learner, I want to spend points to tend a friend's plant so that I can help them reach the bloom.
- **Why P2:** It is the social half of the idea, but the plant already works without it.

**Acceptance Criteria:**

- [x] AC-009: WHEN the learner opens the ••• menu on a friend in the friends list THEN system SHALL offer "Chăm cây" above "Xóa bạn"
- [x] AC-010: WHEN the learner chooses "Chăm cây" THEN system SHALL open a dialog showing the friend's plant, its "Ngày N/365", the price (50 điểm), the learner's current points and a confirm button
- [x] AC-011: WHEN the learner confirms THEN system SHALL take 50 points from the learner's balance, add one day of growth to the friend's plant, and say so in a toast
- [x] AC-012: WHEN the learner already tended this friend's plant today (the learner's local date) THEN system SHALL disable the confirm button and say they can tend it again tomorrow
- [x] AC-013: WHEN the learner has fewer than 50 points THEN system SHALL disable the confirm button and show how many more points they need
- [x] AC-014: WHEN a friend tends the learner's plant THEN system SHALL tell the learner through the bell ("{tên} đã chăm cây của bạn") and add the day to their plant the next time it loads
- [x] AC-015: WHEN tended days are counted THEN system SHALL add them to the same 365-day total as the learner's own days, and show on the learner's plant how many of the days came from friends
- [x] AC-016: WHEN the learner tends a plant THEN system SHALL record the 50 points as spent the same way extra lessons are, so the balance is the same on every device

### P3: Bloom and a new seed

- As a learner, I want the flower I grew to be kept when it blooms so that a year of learning leaves something behind.
- **Why P3:** Nobody blooms for a long time; it can ship after the first two stories.

**Acceptance Criteria:**

- [x] AC-017: WHEN growth reaches 365 days THEN system SHALL show the flower in full bloom with a one-time celebration
- [x] AC-018: WHEN the learner next completes a daily lesson after the bloom THEN system SHALL move the flower into a collection on their profile, with the date it bloomed, and start a new seed with the day's growth
- [x] AC-019: WHEN the learner opens their profile THEN system SHALL show their bloomed flowers collection, or nothing when it is empty

## Visual References

![The daily lesson card](designs/today-lesson-card.png)
"Bài hôm nay đã sẵn sàng" today. The right side of the card, now empty, holds the plant.

![The friend row menu](designs/friend-row-menu.png)
The ••• menu on a friend in the sidebar, where "Chăm cây" goes above "Xóa bạn".

Mood (not saved here, not to be copied): the owner shared promotional art from a farming game to show the warm, hand-drawn feel they want.

## Edge Cases

- WHEN the learner finishes the daily lesson twice on the same date (two devices, or after a sync) THEN system SHALL count one day of growth
- WHEN extra lessons (bought with points) are finished THEN system SHALL not add growth; only the daily lesson grows the plant
- WHEN two of the learner's devices spend the same points offline on tending THEN system SHALL keep both tendings, and the balance may go below 0, the same rule extra lessons already follow
- WHEN the learner tries to tend the same friend twice on one date from two devices THEN system SHALL count only one tending and not take the second 50 points
- WHEN the friend is removed after being tended THEN system SHALL keep the growth the friend already received
- WHEN tending fails (offline, server error) THEN system SHALL say so in Vietnamese and not take any points
- WHEN the friend's plant has bloomed and is waiting for a new seed THEN system SHALL still allow tending, and the day goes to the new seed
- WHEN a stage needs to be described to a screen reader THEN system SHALL give the plant a text label with the stage and "Ngày N/365"

## Success Criteria

- [ ] For any learner, the day count on the plant equals their completed daily-lesson dates plus tendings received, across devices
- [ ] A learner cannot give the same friend more than one day of growth per date, and every tending costs exactly 50 points
- [ ] Hôm nay's first view is no slower than before: the plant shows without waiting for the network when the learner's own data is on the device

## Open Questions

- None. Stage spacing and where friends' plants show are settled in decisions.md.

## Notes

- Points today: the daily lesson gives 20 points, with streak bonuses on days 7, 30 and 100; extra lessons spend points. 50 points is therefore about two and a half daily lessons for one day of a friend's growth, which keeps tending meaningful but not free.
- A full bloom from your own lessons alone takes 365 completed days; friends' tending can shorten that, by at most one day per friend per day.
- Gray-area decisions are in decisions.md.
- Only signed-in learners see the daily lesson, so every plant belongs to an account. The profile shows only the learner's own page, so the collection is theirs alone.

## Baseline

### Current Behavior

- Hôm nay shows a "Bài hôm nay đã sẵn sàng" card listing the day's steps (Ôn tập, Từ mới, Ngữ pháp, Đặt câu, Bài viết) and a "Bắt đầu" button; the right side of the card is empty on wide screens.
- Finishing the daily lesson gives 20 points once per local date and extends the streak; points can be spent on extra lessons.
- Signed-in learners have a friends list in the sidebar; each friend has a ••• menu with only "Xóa bạn".
- The bell shows notifications such as friend requests.

### Gaps / Limitations

- Points have one use (extra lessons) and nothing to do with friends.
- Progress is only numbers (streak, points); there is nothing that grows.
