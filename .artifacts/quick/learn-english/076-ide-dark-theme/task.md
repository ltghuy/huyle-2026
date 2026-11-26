---
slug: ide-dark-theme
status: done
branch: main
created: 2026-11-27
---

# Quick Task: IDE-like dark theme

## What

The dark theme uses the navy of the owner's IDE theme instead of near-black: the page is #091522 (sampled from the owner's editor), cards, popovers and the sidebar #101e2e, and muted surfaces about #232c3a, close to the editor's selected row (#202836).

## Files

- apps/learn-english/src/app/globals.css

## Expected Outcome

In dark mode the page reads as deep navy, cards and the sidebar sit one step lighter, and the selected sidebar item stays lighter than the sidebar for every accent colour. Text contrast stays readable. Light mode is unchanged.

## Quality Gates

- pnpm --filter learn-english lint
- pnpm --filter learn-english typecheck
- pnpm --filter learn-english test
