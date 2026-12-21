# Localisation

Status: proposed
Size: large
Summary: There is no translation layer: every word is in the code. Translate the store listing first, then build a shared layer.
Priority: 9

## Why

Jake: this could definitely be a thing, and is base localisation built in? It is not. No i18n library is used; strings are written into components, the match commentary and the config (goal labels). The research ranks store-listing localisation in six to eight languages first, then the game in the two or three that respond, citing Top Eleven's largest markets ([report](../research/2026-12-12-gameplay-and-growth/report.md), improvement 10).

## What is needed

1. **Store listing first** (cheap, no code): translated title, description and screenshots.
2. **A translation layer in a shared package** with a playground page, because every app has English strings. Then move this app's strings over screen by screen. The config's label strings and the commentary lines need a keyed form.
3. Choose languages from the soft-launch country data.

## Done when

The app runs in a second language end to end, with nothing falling back to English except names.

## From the 15 December review

Try one store market first, saying plainly what language the game is in; then translate one whole playing experience where there is demand. Compare installs and next-day use by language. Cover commentary, config labels, plurals, dates, notifications, long names and narrow screens before going further. ([review](../research/2026-12-15-main-review/report.md), section 7)
