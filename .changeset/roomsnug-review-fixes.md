---
"@ld/app-roomsnug": patch
---

Fixes from a review of Roomsnug:

- An answer, drawing, tap or vote sent while your connection dropped is sent again as soon as you are back in the
  room, so it is not lost. If the room turns it down, you can have another go.
- Pausing a game keeps your screen as it was: a drawing not yet sent, a slider and a piece being placed are all still
  there when the game resumes, and the timer stands still under the paused card.
- Timers and pack offers go by the room's clock, so a phone set to the wrong time shows the same countdown as
  everyone else.
- A screen's main buttons (Done, Lock in, Next, Join) sit in a bar at the bottom that never scrolls away, with no extra
  gap above the status bar or below the home bar.
- If the room has ended, the app says so instead of trying to reconnect forever. With no connection it gives up after
  about five minutes and keeps your seat, and when the server says slow down it waits a minute before trying again.
- Wait for It…: a player who left the room no longer hands free points to the person putting everyone off.
- Hold My Tea: a phone that dropped out before the end of the ride counts as spilt, not as a full cup.
- The Insurance Claim: a drawing reported in one game no longer hides the same player's drawing in the next.
- A phone that is sending moves is not marked away between its regular check-ins, and a move from a phone marked
  away is no longer turned down.
- The practice room stops running when you leave it.
- The words on each game's card, the end-of-room message and the privacy notice now match the game's real numbers.
- The app's description now covers all the games.
- Settings has a "Send crash reports" switch, off until you turn it on.
