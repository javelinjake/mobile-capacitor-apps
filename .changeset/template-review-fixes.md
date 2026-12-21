---
"@ld/app-template": minor
---

New apps start ready for the stores and for playtests: signing in goes to the app's own first screen, a session that
cannot be restored is explained rather than silently replaced, Settings ends with an About section (version, privacy
policy, terms and support links), a native dev build can talk to an api on localhost, the offline playtest build keeps
its data between launches, and there is a store-notes folder for each version's "What's new".

A change saved offline that the server turns down for good is undone on screen, with a message saying so. Queued
changes wait and try again in order when the server is busy or unreachable, and a signed-out session never sends
them under the next account. Buttons say what they are doing while a form is sent ("Signing in…", "Saving…"), and
the theme switch shows the right theme in the app's dark mode.
