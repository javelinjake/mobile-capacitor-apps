# Mobile UX rules

Every rule here came from a real bug found on a phone. The shared packages and the template already follow them, so a
new app made with `pnpm create:app` starts with all of them solved. Keep it that way: when a playtest finds a new
one, fix it in the shared package, wire it into the template, and add it here (the `playtest-feedback` skill does all
three). `pnpm review` checks the ones marked **checked**.

## Screen and safe areas

- **Never read `env(safe-area-inset-*)` yourself; use `--safe-top/bottom/left/right`.** Older Android WebViews report
  `env()` as 0 in edge-to-edge mode; `@ld/mobile-ui/safe-area.css` also reads Capacitor's injected values. Import it in
  `base.css`. **Checked.**
- **The bottom of every screen keeps clear of the home indicator or gesture bar.** `MobileShell` does this by default
  (`insetBottom`); a tab bar paints its colour into that space with `useBottomInsetStyle()` instead of adding to it.
  Turn it off only for a full-bleed screen that pads itself. Test with 3-button navigation on Android.
- **Screen actions live in a footer that never scrolls** (`ScreenFooter`, after `ScreenContent`). A Share or Continue
  button at the end of a long scroll is a button nobody finds.
- **Size screens with the shell, never `100vh` or `h-screen`.** The shell uses the visible height, so it ends at the
  keyboard.
- **Every screen off the home screen has Home at the top left, after Back** (`AppBar onHome`). A few screens deep
  (a table, its answers, its members, settings), a row of Backs is how players got lost. Leave it off the home screen,
  off a screen with the tab bar (the tabs are already the way home), and off a screen where leaving costs something
  (a question with its clock running). Home is an outlined button and Back a bare one the same size (the banner's full
  height), with a gap between: side by side at 44px with no gap, players hit one for the other. A screen whose Back already
  goes home shows Home instead of Back. The banner title steps down below 375px so it still fits beside both.
- **Back and the tab bar open a screen where it was left** (`MobileShell keepPlace`, on in the template); any other link
  opens it at the top. A player halfway down a list who looks at one row and comes back should not have to find their
  place again. A tab bar of your own passes `TAB_LINK_STATE` as its links' state. Tapping the tab already open scrolls
  to the top.
- **Nothing scrolls the page but the player.** A hint whose target is out of view points the way from the edge of the
  screen. Scrolling to the target takes the card being read off the screen.
- **A tab label is one line on a 320px phone.** Four tabs leave 80px each, and a two-word label that breaks makes its
  tab taller than the rest. `BottomTabBar` keeps labels on one line and steps the `bold` type down with the width;
  measure a new label at 320px before adding a tab.
- **On a screen whose menus open over it (a game's docked sheets), Android Back closes one layer at a time.** The tabs
  open their sheets in place of the current history entry (`BottomTabBar replace`), so Back never walks back through
  every sheet the player looked at. `useBackButton`'s `onExit` closes the open sheet, then whatever else is on top (a
  followed car), and returns `false` only when there is nothing left, so the app goes to the background.

## Keyboard and inputs

- **A field with suggestions is docked at the bottom, with suggestions opening upwards** (`Combobox placement="above"`).
  Suggestions under a field are under the keyboard. Best match nearest the thumb.
- **When the page is the list, the docked field filters it and opens nothing** (`FilterField`, not `Combobox`).
  Suggestions above the field repeated the rows underneath and covered them, stars and count included. Bring the first
  match into view as the query changes (it may have scrolled away), keep focus in the field, and let Enter pick it.
  Put the field early in the focus order even though it is drawn at the bottom.
- **The web view shrinks with the keyboard on iOS too** (`keyboardResize: 'native'`, the default in
  `@ld/config-capacitor`). With `body`, the bottom half of the screen sits under the keyboard.
- **Sheets end at the keyboard** (`BottomSheet` uses `--ld-visible-height`), so a field in a sheet is never typed into
  blind.
- **Picking a suggestion acts at once.** No second "Submit" for a choice already made.

## Feel

- **Toasts stack, they never pile up down the screen** (`ToastProvider`). Only the newest shows in full, with up to
  two older ones peeking out behind it, and the same message pushed again is one toast with a count ("×7"). Seven
  arcade skips once filled a phone with seven identical toasts over the content.
- **Every press is felt: buttons sink (`ld-press`) and tick (tap haptics).** The template's `App.tsx` calls
  `useNativeFeel(haptics)`. Both are off under reduced motion or the Vibration switch.
- **Vibrate for a press, never for something that happens by itself** (a ball landing, a swing coming back, an arrival).
  A phone that ticks when nobody touched it feels like a fault. Say those with a quiet sound or on the screen.
- **The Sound switch hushes what is already playing**, not only what comes next, and a long sound asked for twice takes over
  from itself: `createAudioManager(…, { oneOfEach: true })`, and `setSfxEnabled` from the switch.
- **Every app has a Vibration switch in Settings** (`haptics.useSetting()` with `SwitchRow`).
- **Screens vibrate through the app's haptics preference, never `impact()` or `notification()` directly**, or the
  switch is ignored. **Checked.**
- **Countdowns build in strength, not length** (`countdownBeat`): iOS has three strengths and no durations.
- **A button that duplicates a gesture is for mouse users only** (`pointer-coarse:hidden`): the Next button beside a
  swipeable strip is noise on a phone. Keep the gesture's dots or pips for everyone.
- **A screen that updates many times a second opens its menus at once**: `<RouterProvider useTransitions={false}>`. By
  default the router waits for a quiet moment, and on a slow phone Settings stayed shut until the player stopped tapping.
- **Switching what a screen shows keeps its frame.** Changing league, tab or view swaps the body only: the header,
  the switch and the footer stay the same elements, and only the body waits (`LoadingState inline`). A full-screen
  loading panel between two leagues reads as a flash of something the player should not have seen.
- **An action that can be used once goes everywhere the moment it is used.** A nudge sent from one table is gone from
  every other table and view that offers it (update every cached copy, not only the one on screen), and the same when
  the server says it was already used. The control locks while the write is sent and comes back only if it was not
  used.

- **A button pressed again and again pays when the finger lands** (`onPointerDown`), never on `click`: a click waits for
  the finger to lift, and with two thumbs going most of them never arrive. Keep `onClick` for keys and screen readers
  (`event.detail === 0`), set `touch-none`, put `data-haptics="none"` on it and tick through the haptics preference
  yourself. The numbers it throws up move outside React, from a fixed pool. See `TapSurface` in Skirting Board GP.
- **A button that is held down says so** (`data-hold`, on it or on the pad it is part of). Half a second in, Android takes a
  held finger for a long press and adds a buzz of its own, so walking in Little Fixing buzzed twice: once on the press and
  again once you were moving. `useNativeFeel` stops that for anything marked. A marked control gets no `click` from a touch,
  so it works, and ticks, from `onPointerDown`. See `WalkPad` in Little Fixing. Mark the thing that is held and never a
  picture with ordinary buttons in it: they stop working on a phone, and a mouse in a browser does not show it.
- **Nothing you slide left or right starts at the edge of the screen.** Android takes a slide in from either side for Back,
  so a slider as wide as the page closed the page, or the app, when a thumb picked it up at its end. Keep both ends of a
  slider, and whatever a thumb would pick up, 40 points or more from the sides of the screen. See `.lf-slide` in Little Fixing.
- **Buttons that float over something you can tap need a quiet corner.** The arrows in Little Fixing lay over a village you
  walk about by tapping, so a thumb that missed one by 10 points set off somewhere else, every time. Each set of buttons
  has the ground round it to itself: 32 points out, and on to the edges of the screen it sits against. A near miss counts
  as the button (24 points for a pad, 14 for a button), and anything further out does nothing. Keep the way through the
  middle wide enough to tap on the smallest phone. A button on its own in another corner (Controls, Menu) is missed just as
  often, so it gets the same ground, doing nothing: 8 points round it was not enough. Where tapping is the only way to get about, the corner stays open: the
  edge of a map can lie under it for good, and a door there could never be reached. There a near miss counts as the button
  only when there is nothing behind it to go to. See `quietCorners` and `QuietCorner` in Little Fixing.

## 3D and canvas

- **Draw with one loop** (`createRenderLoop`), and play for ten minutes before calling it done, watching how many times a
  second it really draws. A loop that could start a second copy of itself doubled its work every frame; it looked fine in a
  short test, froze a browser after a minute of tapping, and is the likely cause of a crash on a phone.
- **Keep the work steady while the scene is moving.** No `setPixelRatio` or `setSize` except when the screen itself changes
  size (a slow phone gets fewer frames a second, not a smaller picture), and no switching materials between solid and
  transparent: both make the phone rebuild its graphics mid-frame. Show or hide parts, and build the next scene and compile
  its shaders (`renderer.compile`) before it is needed.
- **A phone can take the graphics away at any time** (`webglcontextlost`). Build the scene again on a new canvas, keep the
  game running meanwhile, and show something playable if it cannot be drawn at all (`RaceView`).

## First load

- **Work nobody is waiting for starts after the first screen has loaded** (`afterFirstLoad`): fetching the other tabs'
  code on the first idle moment competes with the first screen's own code and data, and cost Undisclosed Fee six
  Lighthouse performance points.
- **An app that is mostly words, rules and pictures downloads its first screen first, and the rest in one piece after it**
  (`useLatePiece` in `@ld/pwa/late-piece`). Little Fixing's first download had grown to 426 KB and was going to triple. Now
  it is the title page without its picture, and stays that size however much is added. One piece, not one a page: a page
  opens the moment it is pressed, offline too. List that piece in `later` in `vite.config.ts`, and it is on its way
  before React has started. Anything else that is large (a game engine) goes after it in the same list and waits for it:
  together they share the signal, and Little Fixing's title came two seconds later on slow 4G for a village a fifth of a
  second sooner. Hold it there with a small budget of the app's own and a test that follows the
  imports (`first-download.spec.tsx` in Little Fixing).
- **A first screen is the screen that is coming, with the same things in the same places.** Draw what is known already, in
  the letters and colours the player chose, and have `index.html` hold the same markup, so nothing moves from the first
  paint to the finished page.
- **A file that will not load gets words and a button, never an empty screen.** It happens to people with no signal on a
  first visit, and to a page left open while a release took its files away. The very first file can be the one that is lost, before there is
  any React to say so, so `index.html` has the same words and button (Little Fixing's does, and a test holds the two
  together). `useLatePiece` says nothing for 2.5 seconds, then that it is slow, then that it is missing; `tryAgain` opens the page again, but only once it can be reached, or the
  player gets the browser's own error page instead of yours. Never put `aria-busy` round those words: a screen reader then
  keeps quiet about them.
- **Nothing sits below content that has not arrived** unless that content's space is held: actions under a loading list
  jump down the screen when it lands.

## Time

- **Anything time-based on screen uses the server's clock** (`useServerNow(response.now)`, or `now` and the deadline
  from the same response). A phone's clock can be hours out, and the playtest tools move the game's clock by days.
  Never `Date.now()` or `new Date()` in a screen. **Checked.**
- **Measure the offset when the response arrived**: `useServerNow(response.now, interval, query.dataUpdatedAt)`. A
  cached response shown an hour later would otherwise put the clock an hour behind, and a deadline would look open.
- **The server owns time**: timestamps stored, elapsed time computed on the server (see `AGENTS.md`).
- **A cached copy from before the day closed is never drawn as today.** The cache keeps screens for a day, so last
  night's table, or last night's answers, would open as this morning's for a moment before the fresh one lands. Hold
  back a copy whose day has turned since it was fetched and show the pending state instead (Undisclosed Fee's
  `useCurrent` with `dayRolledSince`). When a day closes is each game's own rule, so this lives in the app's `core`.

## Lists, grids and tables

- **Nothing resizes when content arrives later.** Fixed column widths, values that never wrap, badges pinned to a
  corner (`CompareGrid` `badge`). Reacting to a cell must not move a single pixel.
- **Sticky offsets match where the column already sits**, including table spacing, or it slides a few pixels before
  it sticks.
- **Your own row or column stays in view** (`pinnedColumn`, a footer with your rank in a long table).
- **Design for 20.** A league, a group or a list of 20 must fit: compact rows past 8, two columns on share cards,
  counts instead of squares, capped animation stagger.
- **When a list switches what it shows (Day and Week), key it by what it shows**, so every row animates, not only the
  ones that moved.
- **A long or growing list gets its own page, not a sheet or menu** (members to remove, settings with many rows).
- **A list that can reach hundreds shows the few that matter first**: yours, your group's, the most picked, then the
  best, a dozen in all. Search covers the whole list, and "Show all 34" is one press away.

## What stands out

- **What the player came back for is the first thing on the home screen**, with its button, on the first screen of the
  smallest phone. Pixel Pitch had its coins 2.5 screens down, and players scrolled to find them.
- **One filled main button on a screen.** The second is quieter, the rest are outlined. Thirteen outlined cards and
  eleven filled buttons on one home screen meant nothing stood out.
- **One list of what there is to do**, what runs out first at the top, not a card for each. A claimed row stays put for
  a moment and says what it paid.
- **A badge means there is something to take now.** A dot that is always lit (energy to spend, items that can wait)
  teaches the player to ignore all of them.
- **Ask one question at a time** (alerts, saving the account, usage data, an offer), below what there is to do.
- **A theme's button styles go in a layer inside `utilities`, declared after daisyUI's.** daisyUI writes its rules in
  `utilities`, which beats `components` whatever the selector, so styles in `components` are silently ignored. Check
  a themed button, a disabled one included, in the browser's computed styles.

## Choices and safety

- **Never show a place where nothing can be done.** No locked tabs, no screen of greyed-out buttons, no "coming soon".
  Something new appears when the player can nearly use it, in a space kept for it from the start. Skirting Board GP opened
  with five tabs, three of them locked, and the first playtest was mostly about that. An option that is close but not
  affordable shows how near it is, and answers a press.
- **Destructive actions ask first** (`ConfirmDialog`), with what will happen and whether it can be undone. Never
  `window.confirm` or `alert`. **Checked.**
- **Never pick the first of several for the player.** With more than one league (or team, or save), ask which, and let
  the destination switch between them.
- **A choice in a sheet is a button, not a line of text** (`ActionSheet`): solid, 56px high, with a smaller second
  line (`description`) for what it leads to ("2 of 4 played"). A plain row of text does not look pressable.
- **A sheet or dialog is drawn at the top of the page, not where it is used** (`BottomSheet` and `ConfirmDialog` do
  this). Inside a block that is animated or moved, `fixed` means "fixed to that block": the sheet becomes a strip of
  it and choices are cut off. Build any new overlay with `createPortal(..., document.body)`.
- **An icon-only button is 44px and has a name** (`IconButton`): share, settings, help. Something read once (how a
  table is ordered, what "Pending" means) goes behind an (i) beside the thing it explains, not in a paragraph under
  the list.
- **Something tappable says so once** (a peek of the next card, a one-off hint), then never again
  (`createSeenFlag` from `@ld/native`, kept on the device).
- **A first-run explanation can be skipped, can be read again from Settings, and never starts a clock behind it**
  (`IntroSteps`). Ask the server for the first timed thing only once the cards are done.
- **First choices come once, before the first screen, already set** (`WelcomeSettings`). Sound, vibration, what plays
  by itself, hints: each on the app's pick, so Continue is the only tap needed, and each also in Settings. Leave out
  what the phone decides (reduced motion). On in the template (`welcome` in `config/app.config.ts`); an app that does
  not want it sets `false`. Its tests mark it seen, except the one about it.

## Sharing and notifications

- **Nothing shared or pushed spoils the game.** No answers or scores before the reader has played; "who leads" with no
  number is fine.
- **Don't mark the sharer** ("(me)") on something other people read.
- **Every countdown on a share card uses the server's clock** (same rule as above).
- **An alert shows the app's own icon, not Android's grey "i".** Android draws a notification icon from its shape
  alone, in white, so a full-colour logo is a blank square. `brand:build` draws `notification-96.png` and installs it
  as `ic_stat_notify`, which `@ld/config-capacitor` names. Give `buildBrand` a `notificationIcon` whose holes say what
  the app is (the template cuts its letter out of the tile), and pass `notificationColor` to `createCapacitorConfig`
  in a colour that reads on a light and a dark shade.
- **Anything the player waits for, with a time the server has set, gets an alert and a switch in Settings** (a build,
  a training session, a new week), opening the screen where it is collected.

## Screen readers, keyboards and zoom

- **Never turn pinch-zoom off.** No `user-scalable=no` or `maximum-scale` in `index.html`: a player who needs to zoom
  cannot. Where a pinch would get in the way of play, the play surface is `touch-action: none` (a game canvas, the
  driving screen), and `touch-action: manipulation` elsewhere stops a double tap zooming.
- **Every gesture has a button too.** A screen reader takes over swipes and cannot pull, so `PullToRefresh` has a
  Refresh button that shows only when it has keyboard focus. An action on a row is a button that always shows
  (`RowAction`); there is no swipe-only action.
- **A field's error is tied to the field** (`aria-invalid`, and `aria-describedby` naming the error's id), and sits
  outside the `label`, or it is read as part of the name. `@ld/forms` fields do this; a hand-built field does the same.
- **Call a control what it does.** A row of options that only sets a value is a radio group (`SegmentedControl`):
  tab roles promise tab panels, and a screen reader goes looking for them.
- **A hidden input sits inside its own card.** Give the label around an `sr-only` radio or checkbox `relative`. Without it
  the input is placed against the page, and choosing the card scrolls the whole screen by a few pixels. See the race sheet
  in Skirting Board GP.
- **One live region per message.** `ToastProvider` is a single polite region that is always in the page; nothing
  inside it has `role="status"` or `aria-live` of its own, or each toast is read twice.
- **A canvas has a name** (`role="img"` with an `aria-label` saying what it shows), or is `aria-hidden` with the same
  in text beside it. The numbers it draws (time, speed, score) are also on screen as text.

## Before you call a screen done

The phone checklist in [the new app playbook](new-app-playbook.md#4-definition-of-done).
