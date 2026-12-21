# Device budgets

What Pixel Pitch must manage on a phone, how to measure it, and what has been measured. Set up on 2026-12-16 for P3.5 of the game reliability change (2026-12-16-game-reliability).

## Targets

| Budget | Target |
| --- | --- |
| Opening with the club on the device and the app's files cached | Usable Home in under 1 second on a representative phone |
| A highlight playing | 60 fps where the screen does it; a steady, usable 30 fps on a lower-powered Android (low-effects mode on) |
| A highlight opened again and again | Memory back where it started: no growth that stays |
| Sync response | Under 100 KB uncompressed for a five-year club (see [save growth](../research/2026-12-16-save-growth/report.md)) |
| A pending report | Feedback at once (the score and a written report), and Continue never waits on the report or a highlight |

## Measuring on a phone

Record each run in the table below: device, OS, build (version and commit), run count, results.

- **Android:** install the playtest APK (`playtest/pixel-pitch-playtest.apk`), open `chrome://inspect` on the Mac with the phone on USB, inspect the app's WebView. Performance panel for opening and frames, Memory panel (take heap snapshot, garbage collect first) before and after opening one highlight twelve times.
- **iPhone:** a development build from Xcode, Safari's Develop menu, Web Inspector: Timelines for opening, frames and JavaScript allocations.
- **Delayed reports:** with a live api, slow the report with a network throttle (or the api's `x-debug-now` in a dev build) and time from full time to Continue being usable. Mock builds save reports at once, so this needs the live api.
- **Network payloads:** the sync response's size in the Network panel, against the save growth report.

## The stand-in run

`tests/e2e/device-budgets.spec.ts` measures the same things on an emulated Pixel 7 in Chromium with the CPU slowed, so a regression shows between device runs. It is off unless asked for and never runs in CI:

```bash
DEVICE_BUDGETS=1 CPU_SLOWDOWN=4 pnpm --filter @ld/app-pixel-pitch exec playwright test device-budgets --project=phone
```

It runs against the dev server (unbundled modules), so opening times are higher than a built app's. It fails only if memory grows by 10 MB or more after twelve highlights.

## Results

| Date | Device | OS | Build | Runs | Opening from cache | Highlight fps | Heap before → after 12 highlights | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-16 | Emulated Pixel 7, Chromium, CPU 1× (Mac) | macOS 27 | 0.1.0 main @ accdb669, dev server, mock | 1 | 319 ms | 120 | 21.3 → 21.2 MB | Stand-in, not a phone |
| 2026-12-16 | Emulated Pixel 7, Chromium, CPU 4× | macOS 27 | same | 1 | 1,175 ms | 78 | 21.3 → 21.6 MB | Stand-in for a mid-range Android |
| 2026-12-16 | Emulated Pixel 7, Chromium, CPU 6× | macOS 27 | same | 1 | 1,444 ms | 50 | 21.2 → 21.5 MB | Stand-in for a lower-powered Android |
| | Android phone | | | | not yet measured | | | Needs a device run |
| | iPhone | | | | not yet measured | | | Needs a device run |

So far: no memory growth from highlights opened again and again, and frames stay above 30 even at 6× CPU. Opening is over a second at 4× on the dev server; check it on a built app on a real Android before treating it as a problem.
