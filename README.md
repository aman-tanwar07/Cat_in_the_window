# Cat in the Window

A retro pixel-art reaction game for the browser. Lights flick on and off across an apartment building at night. When a cat's silhouette appears in a window, hit that window with your water gun before the cat slips away. Three lives have to last all five levels.

The setting is inspired by photos of a real residence on a winter night: terracotta, yellow and pale plaster, white-framed windows, bare trees and cold white lamps. The photos themselves are not in the game.

Down on the street, five friends go for walks, meet up, play, walk the dog and now and then catch the 88. They react to water, and to your good and bad shots. They, the bus and the four shop boards never affect score, lives or combo.

All artwork is original and drawn by the code. Game starts, hits, mistakes, wins and losses use custom recordings; interface blips are synthesised. Shots are silent, so they never cover the hit sound. There are no accounts and no server.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer (20.19 or newer also works).

```
npm install      # once
npm run dev      # play locally, opens your browser
npm test         # automated tests
npm run build    # production files in dist/
npm run preview  # play the production build locally
```

To publish the game, upload the contents of `dist/` to any static host. Opening `index.html` directly from disk does not work, because browsers block JavaScript modules on `file://` pages.

## Controls

| Input | Action |
| --- | --- |
| Mouse, left click | Aim and fire one shot |
| Touch | Tap a window |
| Esc or P | Pause and resume |
| M | Sound on or off |
| Tab, Enter | Use the menus from the keyboard |

The game also pauses by itself when its tab or window loses focus.

## Aiming

Settings and the pause menu offer two modes:

- **Direct mouse** (default): the crosshair follows your cursor, as in version 1.
- **Adjustable**: the game captures the mouse while you play and multiplies its movement by the sensitivity, from 0.25× to 2.5×. Pausing, finishing a level or pressing Esc frees the mouse. If the browser refuses the capture, aiming stays direct.

Touch always aims directly.

## Difficulty

| Mode | What changes |
| --- | --- |
| Easy | Cats stay 50% longer, lights and cats come more slowly |
| Normal | The original game, unchanged |
| Hard | Shorter visits, new cat poses, dogs and fish, golden cats, flickering lights |
| Expert | Shorter still, rabbits, cats that move next door, curtains, one brief power cut in late levels |

New mechanics arrive level by level. The choice applies to the next new game, and each mode has its own high score. A version 1 high score becomes the Normal record.

Edit `src/config/difficulty.js` to tune the modes. Each has multipliers for how long cats stay (`targetDuration`), how often they appear (`spawnInterval`) and how often lights switch (`lightInterval`), a lower limit for visits, extra simultaneous cats per level, and one `mechanics` entry per level. The comment at the top of the file explains each field. `MECHANICS` below it holds shared timings, such as the length of a power cut.

## Rules

- A cat is worth 100 points. The combo multiplies that by 2 from the 5th hit in a row and by 3 from the 10th.
- Shooting a dark or empty window costs a life, and so does letting a cat escape. Both reset the combo.
- Shots at walls, sky or street are free and do not count towards accuracy.
- Golden cats (Hard and Expert) are worth 300 points before the combo. If one leaves, nothing happens.
- Dogs, fish and rabbits (Hard and Expert) must not be shot. If one leaves, nothing happens. Neither kind counts towards a level's cats.
- For 0.4 seconds after a hit, and 0.35 seconds after an escape, that window ignores clicks. A double-click or a slightly late shot is therefore not punished twice.

## Architecture

The rules know nothing about the screen. `GameSession` is driven by two calls, `update(milliseconds)` and `shoot(windowId)`, and announces what happened through events. `Game` listens to those events and triggers sound, effects and menus.

```
src/
  main.js                 Starts the game
  config/                 levels, difficulty, rules, silhouettes, street, audio, colours
  core/
    GameSession.js        The complete rules, testable without a browser
    GameState.js          The nine states and the allowed moves between them
    GameClock.js          Gameplay time; stands still while paused
    Game.js               Frame loop; connects rules, input, drawing, sound, menus
    InputManager.js       Mouse, touch and keyboard
    Random.js, Emitter.js
  gameplay/               Window, Target, Building, LightingSystem, TargetSpawner,
                          ScoreManager, LevelManager, ExtrasSpawner (decoys and
                          golden cats), MovementSystem, Blackout
  environment/
    StreetEvents.js       Plays one street event at a time
  rendering/
    layout.js             All geometry, shared by drawing and hit detection
    Renderer.js           Draws one frame
    CityArt, GardenArt, BuildingArt, WindowArt, StreetArt, ShopArt, BusArt,
    CharacterArt, ActorArt, sprites, PixelFont, Effects, AmbientScene
  audio/                  Loading, random choice and mixing of sounds; synthesiser
  ui/                     HUD (canvas) and menus (HTML)
  storage/SaveManager.js  High scores and preferences in LocalStorage
tests/                    Rules, difficulty, street, audio, spawning, scoring, storage, layout
tools/process-audio.py    Turns raw recordings into the game's MP3 files
```

Three design points are worth knowing before changing things:

- **Lighting and cats are separate data.** A window stores whether its light is on and, independently, its current target. OFF, ON_EMPTY and ON_TARGET are derived from those, so a light switch cannot erase a cat.
- **A target ends once.** `Target.resolve()` succeeds only the first time. Scoring and life loss happen only after it succeeds.
- **There are no timers.** Every deadline is compared with `GameClock`, which advances only in the PLAYING state and stands still during a power cut.

## Changing the levels

Edit `src/config/levels.js`. Each level is one object:

| Field | Meaning |
| --- | --- |
| `name` | Shown before the level |
| `rows`, `cols` | Window grid. The building is drawn to match. Up to 5 × 6 fits the screen |
| `facade` | Plaster colour per window column: `ochre`, `terracotta` or `pale` |
| `totalTargets` | Cats in the level |
| `targetDurationMs` | How long each cat stays |
| `maxActiveTargets` | Most cats visible at once |
| `spawnIntervalMs` | Shortest and longest time between cats appearing |
| `lightIntervalMs` | Shortest and longest time between light switches in one window |
| `silhouettes` | Which types appear, with weights |

Add or remove objects to change the number of levels. Victory follows the last one. Some texts and tests mention five levels, so update those too.

Lives, combo tiers, countdown length and grace periods are in `src/config/settings.js`.

## Street events

`src/config/street.js` holds the chance of each event as a `weight` (they add up to 100, so read them as percent), the pause between events (`delayMs`), the chance of a longer quiet spell, how many people take part, and how often they stop, wait for each other or run for the bus. A weight of 0 switches an event off. `BUS_NUMBER` is there too.

**A new event:** add its id and weight to `events`, then a method with the same name in `StreetEvents.js`. Existing ones such as `crossing` are short.

**Things they do together:** `ACTIVITIES` in `street.js` lists them with their chance, length and group size; `HABITS` holds what each person does alone. Their looks and props are in `SCENES` in `src/rendering/SceneArt.js`, one entry per id.

**Reactions to water:** `REACTIONS` in `street.js` lists them with their chance, length and what the others do. A new one needs an entry there and its look in `LOOKS` in `src/rendering/ActorArt.js`.

**A new person:** in `src/rendering/CharacterArt.js`, add a head (side, front, back) to `HEADS` and colours and clothing to `PEOPLE`. All walking, running, waiting and boarding frames are built from those. Then add the name to `PEOPLE` in `street.js`, which puts them in all events, and give them a habit in `HABITS`. `outfit` switches on the kimono or the sailor uniform. The bus has a seat for each of five people (`SEATS` in `BusArt.js`).

**A new vehicle:** follow `BusArt.js`, and draw it in `drawStreetLife()` in `StreetArt.js`.

**A new shop board:** add it to `BOARDS` in `ShopArt.js`.

## Sounds

`src/config/audio.js` lists the files of each group:

| Group | Plays |
| --- | --- |
| `gameStart` | Once when a new game starts |
| `hit` | A cat or golden cat is hit |
| `miss` | A wrong window, a wrong animal, or an ordinary cat that escaped |
| `lose` | Once at game over |
| `win` | After each level, and once at the final victory |

To add a sound, put an MP3 in `public/assets/audio/<group>/` and add its path to `files`. Each group plays all its sounds in random order before any repeats, and never the same one twice in a row. If a file is missing, the others are used; if a whole group is missing, a synthesised sound takes over. `gain` sets a group's loudness.

`tools/process-audio.py` prepares raw recordings: it trims them, removes rumble, evens out loudness and writes MP3 files. It needs Python with numpy, and ffmpeg.

## Adding another animal

1. Draw it in `SILHOUETTE_ROWS` in `src/rendering/sprites.js`, as rows of text where `#` is a filled pixel. Keep it within 28 × 28.
2. Describe it in `src/config/silhouettes.js`, following `rabbit` for an animal that must not be shot. `poses` lists its drawings.
3. Add its name to `decoys.types` for the levels that should have it, in `src/config/difficulty.js`.

A new cat pose needs only step 1 and its name in the cat's `poses`.

## Balancing

This section is about Normal, whose values are the same as in version 1. All level values match the original design except one. Level 5 now spawns a cat every 550–1,000 ms instead of 450–900 ms.

That came from a simulation of 600 runs per skill level, using estimated human reaction and aiming times:

| Simulated player | Clears level 1 | 2 | 3 | 4 | 5 (before) | 5 (now) |
| --- | --- | --- | --- | --- | --- | --- |
| Beginner | 100% | 93% | 70% | 36% | 0% | 0% |
| Average | 100% | 99% | 93% | 80% | 28% | 54% |
| Skilled | 100% | 100% | 99% | 97% | 88% | 91% |

The other modes were checked the same way with 300 runs. Share of runs that clear all five levels:

| Simulated player | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Beginner | 18% | 0% | 0% | 0% |
| Average | 67% | 64% | 1% | 0% |
| Skilled | 94% | 94% | 54% | 4% |
| Elite | 99% | 99% | 95% | 70% |

The figures are shares of all runs started. They are estimates, not results from real players, so adjust the values once people have played.

## Known limitations

- Phones work, but the game is designed for a desktop mouse. The score display is small on a phone held upright.
- On narrow screens some of the shop boards lie outside the picture.
- There is no background music.
- High scores are stored in one browser on one computer.
