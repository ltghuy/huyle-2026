---
slug: recall-audio
completed: 2026-11-26
---

# Summary: Listen button on meaning recall

## What Changed

`RecallView` shows the shared `AudioButton` (word clip, label "từ cần gõ") between the part of speech and the letter tiles. There is no autoplay: hearing the word is a hint the learner chooses. AC-012 of feature 001 was updated first.

## Files Modified

| File | Change |
|------|--------|
| apps/learn-english/src/components/exercise/word-exercises.tsx | Listen button in `RecallView` |
| apps/learn-english/src/components/exercise/exercise-runner.test.tsx | Recall plays the clip on tap, not before |
| .artifacts/features/learn-english/001-learn-english-app/spec.md | AC-012 mentions the button |

## Follow-Up

Recall is also the fallback when a listening question's clip can't play. In that case the button shows but will fail again with the usual toast. Hard-word timing still counts the time spent listening.
