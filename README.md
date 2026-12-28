# Super Awesome Big Wave Surfing

Get towed into the biggest waves in the world, find the barrel, and send the jet-ski in when it goes wrong. Part of the Super Awesome series with Golf and Cricket.

Teahupoʻo is ready to surf. Shipstern Bluff, The Right, Nazaré and Mavericks are listed in the game and still to be built.

## Playing

| | Keyboard | Controller | Touch |
|---|---|---|---|
| Let go of the rope | Space | A | "Let go" button |
| Steer up and down the wave | Left / Right | Left stick | Left thumb |

Stalling (Up, B or L2, or the Stall button) slows you down so that the barrel catches up, lets the wave lift you, and tightens your turns. L2 can be half pressed. Tucking (Down, A or R2, or the Tuck button) goes faster.

The in-game "How to play" page lists every control, including balance, stalling, tucking and the rescue drone.

1. **Tow-in.** Hold on until the wave stands up, then let go.
2. **Bottom turn.** Drop to the bottom and swing back up into the barrel. Too early and you go over the falls. Too late and it lands on you.
3. **Barrel.** Hold your line and your balance, and get out with the spit.
4. **Rescue.** After a wipe-out, mark the surfer from the drone so that the ski can reach them.

## Running it

There is no build step. The game uses ES modules, so it needs a web server rather than opening the file directly: `python3 -m http.server`, then open the address it prints. It needs a browser with WebGL2.

Run the tests with `npm test`.

## Where things are

| File | What it does |
|---|---|
| `js/spots.js` | The waves, as plain data: shape, size, colours, wind and shoreline |
| `js/levels.js`, `js/surfers.js` | Difficulty levels, and the surfers and their skills |
| `js/wave.js` | Turns a spot into the wave's shape. The drawing and the riding both read the same table |
| `js/shaders.js`, `js/render.js` | The water, sky and everything drawn |
| `js/spray.js` | Spray, spit and whitewater |
| `js/ride.js` | Riding: tow, speed, steering, balance and every way it can end |
| `js/ragdoll.js`, `js/rescue.js` | Wipe-outs, and the drone rescue |
| `js/game.js`, `js/main.js` | The cameras and order of play, and the menus |

`phiAt`, `sizeAt` and `bendAt` in the shaders repeat `phi`, `size` and `bend` in `js/wave.js`, so change both together.

To add a wave, fill in its entry in `js/spots.js` and set `ready: true`. Steps and air sections will also need work in `js/wave.js` and `js/ride.js`.

When a file is added, list it in `sw.js` and raise the number there. `tools/make-icon.html` draws the icon.
