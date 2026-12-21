# Shareable club card

Status: proposed
Size: medium
Summary: An image of the crest, league and record, sent with the phone's share sheet.
Priority: 8

## Why

Jake: maybe, and it could be good. With no paid advertising, growth rests on organic routes, and a shareable result is the cheapest of them ([report](../research/2026-12-12-gameplay-and-growth/report.md), growth section).

## What is needed

A card (crest, club name, league, record, best Gauntlet rung) drawn to an image and sent with the share sheet. `@ld/native` already has `share.ts` and `share-image.ts`, so the work is app-side: a component that renders the card and a button on the club screen and after a promotion or cup win. Include the store link.

## Done when

The card renders at phone size with a long club name, shares on iOS and Android, and works offline.

## From the 15 December review

Offer it after a promotion, a cup win or a personal best, through the existing image sharing path, and keep another button off the first club screen. Check a long name, offline rendering, cancelling, a saved image and a store link; keep private ids out. Measure shares started and visits they bring, apart. ([review](../research/2026-12-15-main-review/report.md), section 7)
