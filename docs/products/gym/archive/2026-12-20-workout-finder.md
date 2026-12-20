# Stage 4 · Workout finder

Status: built
Size: medium
Summary: Level, goal, time, kit and focus rank single workouts and then programmes, relaxing time and then focus with a note, never equipment.

- The answers are kept on the device and fill the form next time. Bodyweight is optional, can be cleared and is not used for loads (deferred until a method is reviewed).
- Candidates are every library day, one original single workout (Core circuit) and the person's saved workouts, all tagged with level, goal and focus. Saved workouts take their focus from their movement patterns.
- Kit swaps use the same rules as set-up; a workout that still needs missing kit is never shown. Levels above the person's are left out. Loaded moves take the goal's rep range (strength 4–6, muscle 8–12, general 10–15); bodyweight moves keep theirs.
- Time is estimated from sets, 40 seconds of work and the goal's rest, plus a 5 minute warm-up. A workout too long is trimmed to two sets a move, then shorter, never under three moves.
- No exact match: time is relaxed first, then focus, and a note says which. Ties break on level, goal, time, name and id, so the order is stable.
- Start now and Save use the same session and saved-workout paths as quick log. Programmes open set-up or save a default copy to Programmes. Changing answers never touches history.
- Phase exit (a new user to a usable workout in under a minute) needs timing with a real person. The unit test walks Today → Find a workout → Bodyweight only → 20 min → Start now.
