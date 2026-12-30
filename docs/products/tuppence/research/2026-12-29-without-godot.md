# Could Tuppence be made without Godot?

Summary: Yes, with three.js in the shared app stack, at something like 20 MB instead of 42. It means building the same game twice, so stay with Godot, which can be brought down to about 29 MB.

Asked after [the third round of the playtest](../playtests/2026-12-29.md): "how would this work without Godot? Worth looking into? I just noticed that the build is pretty large at 48mb." Everything here was measured on 29 December 2026 unless it says it's an estimate.

## Answer

**Stay with Godot, and make Godot smaller.** Before the game goes to the stores, compile the engine ourselves with only the parts Tuppence uses. That halves the engine.

| The whole APK | |
| --- | --- |
| One machine, as played (0.1.2) | 47.6 MB |
| Five machines, now (0.2.1) | 42.2 MB |
| Five machines on our own cut-down Godot | About 29 MB (estimate) |
| Five machines in three.js | About 20 MB (estimate) |

## Where the 48 MB went

| | One machine (0.1.2) | Five machines (0.2.1) |
| --- | --- | --- |
| Godot itself | 25.5 MB | 25.5 MB |
| Pictures, shapes, sounds and fonts | 18.6 MB | 13.1 MB |
| Android's own parts | 3.5 MB | 3.5 MB |

The pictures had been packed with no squeezing at all, and one was in there twice. Most are now WebP at 90% (`apps/tuppence/art/squeeze.py`), and I couldn't see a difference side by side. The coin faces have to stay exact, which costs about 4 MB: 0.2.0 squeezed them too, was 38.5 MB, and its coins were speckled. The shapes lost data the game never uses.

## How small Godot can get

| | Godot's part, zipped |
| --- | --- |
| In a test APK (the debug engine) | 25.5 MB |
| In a store release (the official release engine) | 24.0 MB |
| Compiled ourselves with only what Tuppence uses | 12.2 MB |

The last one was compiled for Android in ten minutes, leaving out Vulkan, 2D physics, navigation, VR and most of the optional parts. **It has only been weighed. The game hasn't been run on it.** Using it means keeping our own build of the engine for Android and for iPhone, and making it again each time Godot is updated. It's worth doing once, before the store release, and not while the game is still changing.

## What it would be without Godot

The way Brick Car and Skirting Board GP are made: three.js for the drawing, a physics engine compiled for the web, inside the shared React and Capacitor app.

| | Godot | Web |
| --- | --- | --- |
| Engine, zipped | 24 MB | About 1 MB: three.js 0.14 MB, Jolt physics 0.75 MB and its glue 0.14 MB |
| An app with no pictures in it | 29 MB | 6.8 MB: the whole of Brick Car's test APK, which has three.js and a physics engine |
| Physics, about 140 coins, one step | 3.4 ms (with all the game's own work) | 2.2 ms (coins and shelf only) |
| Physics, 270 coins, one step | 8.7 ms | 9.7 ms |
| Drawing 300 lit coins on a phone | Works on the owner's phone | **Not tested** |

The 20 MB is Brick Car's APK plus Tuppence's pictures, shapes and sounds.

The physics was timed on the same computer, on one core. I expected the web to be far behind and it wasn't, so the coins themselves would probably be fine. Drawing them is the open question. A web view has to send every coin to the graphics chip through more layers, and the usual cure is batches, which seem to be what froze on the owner's phone.

**What carries over:** the pictures, the shapes, the sounds, the words, the prices and the rules as ideas.

**What doesn't:** the code, about 7,800 lines, and the feel, which would have to be found again.

**What it would buy:** a smaller download, and the shared packages. Purchases, notifications and telemetry are done already there, and in Godot each needs a plugin.

**What it would cost:** building the same game twice, with a real chance of it running worse on people's phones.

## When to look again

- If purchases or notifications turn out to be painful in Godot.
- If the game should also be played in a browser.
- For the next game. Anything with flat drawings or a few dozen moving things should start in the shared stack. Godot earns its size when hundreds of solid, shiny things have to move at once.

If it does come up, the first step is small: one shelf, 300 coins and the metal shader in three.js, on the owner's phone. That settles the one thing nobody knows.
