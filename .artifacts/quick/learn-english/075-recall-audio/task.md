---
slug: recall-audio
status: done
branch: main
created: 2026-11-26
---

# Quick Task: Listen button on meaning recall

## What

The meaning recall question ("Gõ từ tiếng Anh có nghĩa là") gets a listen button under the part of speech, so the learner can hear the word before typing it.

## Files

- apps/learn-english/src/components/exercise/word-exercises.tsx
- apps/learn-english/src/components/exercise/exercise-runner.test.tsx
- .artifacts/features/learn-english/001-learn-english-app/spec.md (AC-012)

## Expected Outcome

A tap on the button plays the word's clip, the same way fill missing letters does. It does not play on its own. With no clip yet, the button is disabled.

## Quality Gates

- pnpm --filter learn-english lint
- pnpm --filter learn-english typecheck
- pnpm --filter learn-english test
