# Super Awesome Big Wave Surfing

Get towed into the biggest waves in the world, find the barrel, and send the jet-ski in when it goes wrong. Part of the Super Awesome series with Golf and Cricket.

Teahupoʻo is ready to surf. Shipstern Bluff, The Right, Nazaré and Mavericks are listed in the game and still to be built.

## Playing

You watch from the shore for the whole wave, from the tow-in to the rescue.

| | Keyboard | Controller | Touch |
|---|---|---|---|
| Let go of the rope | Space | A | "Let go" button |
| Up and down the wall | Up / Down | Left stick | Slide a thumb |
| Stall, to slow down | Left | Left stick | Slide a thumb |
| Speed up and crouch | Right | Left stick | Slide a thumb |
| Balance: lean back, lean forward | A, D | L2, R2 | "Lean" buttons |
| Mark the surfer | Click, or arrows and Space | Left stick and A | Tap them |

1. **Tow-in.** Hold on until the wave stands up, then let go. The later, the steeper and the better the score, until the lip takes you.
2. **Drop.** You go to the bottom by yourself. Climb back up straight away.
3. **Barrel.** Stall to let it catch you, speed up to stay ahead of the foam ball, and crouch when the spit comes. Balance the whole way by leaning against the marker.
4. **Rescue.** After a wipe-out, the jet ski comes in. Mark the surfer when they bob up in the whitewater, before they run out of air or reach the reef.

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
| `js/ride.js` | Riding: tow, speed, steering, stalling and every way it can end |
| `js/ragdoll.js`, `js/rescue.js` | Wipe-outs, and the jet ski rescue |
| `js/game.js`, `js/main.js` | The view from the shore and the order of play, and the menus and hints |

`shore` in `js/spots.js` is where you watch from.

`phiAt`, `sizeAt` and `bendAt` in the shaders repeat `phi`, `size` and `bend` in `js/wave.js`, so change both together.

To add a wave, fill in its entry in `js/spots.js` and set `ready: true`. Steps and air sections will also need work in `js/wave.js` and `js/ride.js`.

When a file is added, list it in `sw.js` and raise the number there. `tools/make-icon.html` draws the icon.
