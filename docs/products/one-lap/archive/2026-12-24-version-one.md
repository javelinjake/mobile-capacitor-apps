# Version one: a track a day, ghosts, groups and a winter season

Status: built
Size: large
Summary: The whole game in the spec: 90 named tracks, the car and its ghosts, laps the server drives again to check, groups by link, the day’s and the week’s tables, the share picture, eight car colours, the season purchase and the comfort settings.

Built on 24 December 2026 from the supplied [specification](../reference/SPEC.md) and the owner’s design canvas
(“One Lap”, thirteen boards and a playable week).

## What is in it

- **The car**, in `core`: one plain function that moves it a 120th of a second. The car, the track maker and the robot
  drivers were ported from the prototype with every number unchanged, and compared with it: 40 of 40 laps identical.
- **Winter 2026**, in `content`: 90 tracks, one for each day from 1 December to 28 February, all named and all checked by
  three robot drivers. The maps are on one sheet, `content/data/winter-2026.svg`.
- **The server**, in `api`: it is sent steering and never a time. It drives the lap again with the same function and
  works the time out itself. Tomorrow’s track is never sent, and is not in the app either.
- **Groups**: by link or code, 2 to 20 people, as many groups as you like. Nobody can read anything about somebody they do
  not share a group with, apart from a lap that person sent a link to.
- **Every board on the canvas**, the logo and icon from code, and the iOS and Android projects.
- **No signal**: today’s track can be driven without one once it has been opened. The best lap waits on the phone and goes
  when it can, up to an hour after midnight.
- **Comfort**: a view that stays still, sliding with one thumb, a slower car with its own table, black and yellow kerbs,
  and a keyboard.

## The build order was not followed

The spec says to put seven tracks in front of a group chat, watch what happens, and only then go on. Everything up to the
shop is written. **None of the finish lines that need people has been crossed:**

| Step | Still to do |
| --- | --- |
| 1. The car | Five people each take more than 20 laps without being asked |
| 2. One week by hand | Somebody drives on all seven days |
| 4. Ghosts | People talk about being passed, not about times |
| 5. The week | A group plays a second week |
| 6. A season | You have looked at all 90. The names were written for you: change any you do not like |
| 7. The shop | A test purchase and a restore on an iPhone and an Android phone |
| 8. Comfort | Someone who gets motion sick drives ten laps |
| 9. Closed test | 14 days with testers and no crash left open |

The order still matters. If people do not press Again, change `core/src/car/numbers.ts` before anything else here is
polished. Laps already driven do not replay to the same time once a number changes, so settle them before launch.

## How long a lap takes

The three robot drivers on all 90 winter tracks, with the spec’s number for its own 200 tracks in brackets. Every one of
them finished every track.

| Driver | Middle lap | Nearly all laps |
| --- | --- | --- |
| Quick | 23.2 seconds (22.7) | 20.8 to 28.3 (21.5 to 24.3) |
| Ordinary | 35.9 seconds (32.8) | 30.1 to 46.5 (29.5 to 36.8) |
| First go | 59.3 seconds (60.8) | 51.1 to 73.2 (55.1 to 66.5) |
| Nobody steering at all | 40.4 seconds | 35.8 to 49.4 |

The spread is wider because each weekday has its own kind of track, and the weekend’s are longer.

## Worth knowing: not steering is not slow

A car nobody steers still gets round, in about 40 seconds on the middle track. The sand slows it and the game puts it back
on the road. That is quicker than the spec’s “first go” driver, who takes a minute and is often steering the wrong way.
The prototype does the same, so it was left alone. If it feels wrong in front of people, slow the sand down more
(`sand` in `core/src/car/numbers.ts`).

## Where it differs from the spec and the designs

| Spec or design | Built | Why |
| --- | --- | --- |
| `packages/lap-engine`, `daily`, `game-kit` | `core`, `content` and `api` in `apps/one-lap`, and the repo’s own packages | It is how every game here is set up. Groups, invite codes, the retry queue, messages and purchases were already shared |
| Its own tables and `GET` calls | Payload collections, and one call for each screen | The repo’s backend. It keeps each person’s data theirs and makes every write safe to repeat |
| A person has a device key | A guest account, made on the first launch | The same thing to a player: nobody signs up |
| The slower car’s laps | One best lap a day in each car | They have their own table, so they need their own row |
| The app offers messages from Settings | Three switches, and one question after you first take part in a group’s table | Asked for when there is a reason to say yes |
| No way to the garage on any board | A small car beside Settings on the home screen | Otherwise only a locked colour led there |
| This week shows every day | Points for the day still open are left out, and past the middle of the week that column makes way | The day is not over, and seven columns do not fit a small phone |
| A picture and a link in one message | Phones send both. The browser sends the link and can save the picture | Browsers differ in what they let a page share |
| Seasons for sale | In the apps only. The browser says so | A purchase in a browser would need its own shop |
| Vibration, About | Added to Settings | Every app here has them |

## Decisions still open

| Question | What it does today |
| --- | --- |
| Does the view turn with the car, or stay still? | It turns, unless the phone is set to less movement. One switch in Settings |
| Midnight in the UK, or everybody’s own? | In the UK. It keeps ghosts fair |
| Is 23 seconds the right lap? | 23 seconds, as in the prototype |
| Is Undisclosed Fee’s group code ready to share? | It already was: both use the same helpers in `@ld/backend` |
| Should the person who made a group be able to rename it or take somebody out? | Not in this version. Anybody can leave, and a group with nobody in it closes |
| Should a lost phone lose its laps? | It does. There is no email to find them by. A season can be restored |

## Before it can go in a store

[Going live](../reference/GO-LIVE.md) has the steps. In short: a database and a server, the season in both stores and in
RevenueCat, the Firebase files for messages, privacy, terms and support pages, a web address and the Apple team id in
`app.meta.ts`, and [the store page](../reference/store-page.md) with its pictures. **The next season has to be made
before 1 March 2027.**

## Not tested

It has been played in Chromium only, at phone sizes, against both the pretend server and the real one. It has not run on
an iPhone or an Android phone, in Safari, with a screen reader or with a real purchase, and nobody has listened to the
sounds: they were checked by their numbers. “The same lap in Safari, Chrome and Node” is proved for Chrome and Node.
