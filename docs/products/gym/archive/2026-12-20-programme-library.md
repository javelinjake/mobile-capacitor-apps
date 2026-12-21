# Stage 3 · Programme library

Status: built
Size: large
Summary: Six original draft programmes and a set-up that fits days, kit and known weights, previews week one and starts it.

| Programme | Levels | Days a week | Written for |
| --- | --- | --- | --- |
| Foundations | New, some | 2 or 3 | Full gym, full body |
| Dumbbell full body | New, some | 2 or 3 | Dumbbells |
| Bodyweight basics | New | 2 or 3 | Bodyweight |
| Upper and lower | Some, experienced | 2 or 4 | Full gym |
| Push, pull, legs | Some, experienced | 3 or 5 | Full gym |
| Strength base | Some, experienced | 3 or 4 | Full gym |

- Content is `src/lib/workout/library-programmes.ts`: written in-house on generic structures, version 1, `reviewed: false`. Every screen that shows one says it is a draft awaiting a qualified coach's review. A content change bumps `version`; set-up copies record the version they came from.
- Set-up: days a week (the supported variant), equipment (full gym, dumbbells only, bodyweight only), optional known weights for loaded exercises without history, training days, then week one with each starting load. A slot whose exercise needs missing kit takes its first allowed swap and says so; a slot with no allowed swap (lateral raises without dumbbells) is kept and flagged.
- A started library programme swaps within its allowed list and keeps the slot (sets, range, identity). Progression follows the exercise actually done. Structural changes need "Make my own copy" (stage 2).
- **Before public use:** confirm authorship and arrange the coach review, then set `reviewed`. Review accessibility and storage recovery with someone new. Phase exit still needs a second person to set one up unaided.
