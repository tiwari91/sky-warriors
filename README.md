# Sky Warriors: Himalaya

A small playable test for desktop browsers. An alarm rings at a mountain air base. You do every job on the ground, one person after another. Then you fly the jet that your crew made ready. One mission takes 3 to 4 minutes.

## Run it

```bash
npm start
```

Then open http://localhost:8895. No build step. three.js comes from jsdelivr, so the page needs the internet.

## Keys

| Key | On the ground | In the air |
|---|---|---|
| Arrows | choose, drive, walk, signal | turn, climb, dive |
| SPACE | choose, pump, fix, clear for take-off | fire when the drone is locked |
| W or Shift / S | | faster / slower |
| F | | flares |
| P, R, M | pause, start again, sound | the same |

## What the crew changes

- Operations officer: the pilot. Steady hands, sharp shot or fast turns. A sleepy pilot is slower and yawns.
- Fuel truck: more fuel is a longer flight, but the jet turns slower.
- Engine technician: one of five things is wrong. If you miss it, a warning lamp comes on and the jet is a little worse.
- Marshaller and tower: good signals and a fast start. Under 75 seconds, the first drone does not see you coming.

## Code

`js/sim/` is the game with no drawing: fixed step of 1/120 s, seeded, also runs in Node. `js/art/` builds everything you see. `js/view/` moves the art and never changes the game.

```bash
npm test          # rules and pretend players, in Node
npm run balance   # three pretend players, many missions
PLAYWRIGHT_FROM=<a package.json next to an installed playwright> npm run smoke
```

`?seed=5` starts a fixed mission.
