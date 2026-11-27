---
slug: rounded-scrollbar
status: done
branch: main
created: 2026-11-27
---

# Quick Task: Rounded scrollbars

## What

Scrollbars across the app (the sidebar friends list first) are thin pills with rounded ends on a transparent track, instead of the browser's square grey track and thumb.

## Files

- apps/learn-english/src/app/globals.css

## Expected Outcome

In Chrome and Safari the thumb is a fully rounded pill, about 4px wide inside a 10px gutter, with no visible track; it darkens on hover. Firefox shows its thin scrollbar in the same colour. Light and dark themes both use `--muted-foreground`.

## Quality Gates

- pnpm --filter learn-english lint
- pnpm --filter learn-english build
