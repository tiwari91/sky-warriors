# Sky Warriors: Himalaya

A made-up story. Not connected with the Indian Air Force or any aircraft maker.

A small game for desktop browsers. Fly single missions, or live the whole career of one pilot.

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
| E | | nozzle turn, Su-30MKI only |
| P, R, M | pause, start again, sound | the same |

## Missions

The missions are also steps of the career: a reason before, a medal and a word from the crew after. The medal counts for Skill and Trust, and so for the next promotion. After a lost mission you try again, or go on with a weaker report. Medals from the career also show on the board. Medals from the board do not promote anybody.

Each mission gives a bronze, silver or gold medal. Medals are stars, and stars open new paint, helmets and smoke colours. The game saves them only on this computer. When nothing happens for a few seconds, a golden ring shows the way.

- Canyon run: a dry gorge, a radar line, stone arches and narrow gaps. Hold E to put the wings on edge.
- Air fight: one enemy jet, then two, then the ace, above the clouds. When somebody sits behind you, wait until his bar is ripe and press E. The enemies come from Velmora, a country that does not exist. Their pilots always leave by parachute.
- Air show: a harbour in the evening. E with an arrow makes a loop or a roll at the ring, SPACE makes smoke, F changes its colour. The crowd shows what it thinks.
- Drone swarm: islands, a lighthouse with five lamps and twelve small drones. Hold SPACE for the cannon. Hits in a row give more points.
- Escort: a high pass in the snow and a big slow plane. Shoot the drones, throw your flares for the big plane with F, and lead it through the white-out.
- Air drop: a flooded valley, people on the roofs, wind that turns. Put the ring on a marked roof and press SPACE. When the computer gets wet, the smoke on the roofs shows the wind.
- Refuel: put your pipe into the basket behind a flying tanker, with small and soft moves. One hose breaks. Then a race home between two walls of sand; the fuel you took is the speed you have.
- Urgent call: unknown planes at the border river, at night, without lamps. Fly beside each one, look first, then decide: rock your wings, use the cannon, or stay calm. Velmora, on the other side, is an invented country.
- The Iron Cloud: the long last mission in three parts, high above a storm at sunset. A flying rain machine as wide as a village: shoot its small helpers, break its four red doors, then fly in at the back, through the middle and out at the front. Nobody is on board.
- Broken jet: the engine stops over the tea hills. Glide home: birds show you warm air that lifts you, blue columns pull you down. Shake out a stuck wheel, and land on a cricket field.
- Sea patrol: find a lost boat in the fog by the sound of its radio. Then drop lights beside the rocks, so that the rescue ship finds a safe way. And there is a whale.
- Night storm: a city by the sea, rain and very little fuel. Go around the glowing columns, because lightning comes down there. Four lamps beside the runway show the right height. Hold the up key just before the wheels touch.
- Valley alarm: three drones, one rocket behind you, one landing.

On the card "Valley alarm", G changes the start: you prepare the jet yourself. An alarm rings, and you do every job on the ground, one person after another. Then you fly the jet that your crew made ready. That takes 3 to 4 minutes and gives 500 extra points.

| Key on the board | |
|---|---|
| Arrows, SPACE | choose, fly |
| J, C, H, V | jet, paint, helmet, smoke |
| ESC | first screen |

## Career

The first screen has two ways to play. Missions is a board with cards. Each card starts in the air and takes one to two minutes. Career is the whole life of one pilot, from the first lesson at 22 to the last landing at 52 to 54. It has seven chapters and takes about 30 minutes. Between the flights there are short jobs on the ground. X skips each of them.

Four bars show skill, health, trust and family. Each choice shows which bars go up or down. A promotion needs years, skill and trust. A failed lesson repeats and never ends the career. A pilot who is too tired rests until the doctor agrees. The game saves after every step, only on this computer.

The third chapter takes you to one of three invented bases: snow, desert or a stormy coast. Each one changes the light, the weather and how the jet flies there. Later you lead a wing partner, send other pilots, and stand before a selection board. There are four endings.

At the end you get a photo album with 6 to 8 pictures from your own flights and choices. D saves it as one picture. Then your trainee can become the next pilot, with a small present from you.

## The jets

Choose with J on the mission board. The career starts in the Hawk, a slow and gentle trainer with two seats. The Tejas is a small jet that turns easily. The Su-30MKI is big and has two engines: faster, more fuel, 10 rockets, a longer take-off and wider turns. A weapons officer in the back seat calls out drones and helps the lock. E together with a turn key swings the nozzles for a very sharp turn that costs speed. The Rafale is between the two. The MiG-21 is the old jet: a small tank, a fast landing and few rockets. It retired on 26 September 2025, so in the career it flies only once, on the last evening.

The shapes follow the published sizes of the real aircraft. The meshes, the paint and the kite badge are our own. The speeds, tanks and rockets are made for the game. They are not facts about the real aircraft.

## What the crew changes

- Operations officer: the pilot. Steady hands, sharp shot or fast turns. A sleepy pilot is slower and yawns.
- Fuel truck: more fuel is a longer flight, but the jet turns slower.
- Engine technician: one of five things is wrong. If you miss it, a warning lamp comes on and the jet is a little worse.
- Marshaller: good signals bring the jet to the runway without a detour.
- Tower: wind, a cloud or a transport plane is in the way. Launch in a green moment, or risk a red one. Under 75 seconds, the first drone does not see you coming.

## Drones

The steady one flies in slow curves. The weaver zigzags as soon as you aim. The diver goes low behind rock ribs and comes back. You lose the lock if you lose sight of the drone, or if you wait too long to fire. There are 7 rockets.

## Code

`js/sim/` is the game with no drawing: fixed step of 1/120 s, seeded, also runs in Node. `js/art/` builds everything you see. `js/view/` moves the art and never changes the game.

The heads and hands are sculpted. `tools/blender/heads.py` makes the files in `models/`: `Blender -b --factory-startup -P tools/blender/heads.py -- [names]`. If a file is missing, the game draws simple heads.

```bash
npm test          # rules and pretend players, in Node, with the safe gap between two jets
npm run lives     # five kinds of careers: rank, length, ending, bars
npm run balance   # three pretend players, many missions
PLAYWRIGHT_FROM=<a package.json next to an installed playwright> npm run smoke
```

When two jets fly together, the other pilot keeps a safe gap to you, to your camera and to the ground. `node tools/gaps.mjs` prints the smallest gap of every flight.

The flight handling and the camera are locked: `tests/flightlock.mjs` and `tests/cameralock.mjs` compare them with a recorded path from version 0.1.

`?seed=5` starts a fixed mission.
