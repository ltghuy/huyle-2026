---
slug: rounded-scrollbar
completed: 2026-11-27
---

# Summary: Rounded scrollbars

## What Changed

Added global scrollbar rules in `@layer base`: `::-webkit-scrollbar` 10px, transparent track and corner, and a thumb with `border-radius: 9999px` and a 3px transparent border clipped to the padding box, coloured `--muted-foreground` at 45% (70% on hover). Browsers without `::-webkit-scrollbar` (Firefox) get `scrollbar-width: thin` and the same colour. The standard properties are kept out of Chrome on purpose: since Chrome 121, setting `scrollbar-color` disables the `::-webkit-scrollbar` styles.

## Files Modified

| File | Change |
|------|--------|
| apps/learn-english/src/app/globals.css | Rounded, thin scrollbars for the whole app |

## Follow-Up

None.
