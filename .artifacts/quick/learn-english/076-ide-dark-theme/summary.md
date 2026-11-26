---
slug: ide-dark-theme
completed: 2026-11-27
---

# Summary: IDE-like dark theme

## What Changed

The first pass used neutral VS Code Dark+ greys; the owner's IDE turned out to be navy, so the values were sampled from their screenshot instead. In `.dark`: `--background` oklch 0.145 → 0.192 0.032 251.5 (#091522); `--card`, `--popover` and `--sidebar` 0.205 → 0.232 0.034 252 (#101e2e); `--secondary`, `--muted` and `--accent` 0.269 → 0.29 0.03 258 (about #232c3a); `--muted-foreground` gets a slight blue tint (0.72 0.02 255). The selected sidebar item (`--sidebar-accent`) of the default and the four accent colours was darker than the new sidebar, so each went to lightness 0.35 with its hue and chroma kept. Checked in Chrome on the home page in dark mode.

## Files Modified

| File | Change |
|------|--------|
| apps/learn-english/src/app/globals.css | Dark theme navy surfaces and dark sidebar-accent lightness |

## Follow-Up

None.
