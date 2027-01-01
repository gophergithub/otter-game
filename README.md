# Otter Adventure

A small browser game about a sea otter. Plain HTML, CSS and JavaScript with no build step.
Made to play on an iPad (landscape) and in desktop Chrome for testing.

## Play

Open the GitHub Pages URL, or serve this folder locally:

    python3 -m http.server 8000

On iPad: open the URL in Safari, then Share > Add to Home Screen.
Progress will be saved on-device with localStorage .

## Controls

| Action | Xbox controller | Keyboard | Mouse |
|---|---|---|---|
| Swim | Left stick or d-pad | WASD or arrow keys | Hold left button (swims toward the cursor) |
| Boost | RT, LT, B or bumpers | Space or Shift | |
| Crack a shell / confirm | A or X | E or Enter | Right click (left click also taps during the crack game) |
| Pause | Start | Esc or P | |
| Controls page | Y | H or F1 | |
| Fullscreen | Back | F | |
| Camera look-ahead | Right stick | | |

Touch controls (floating stick and two buttons) appear after the first touch on a tablet.

## How to play

Swim down and bump into clams, urchins and crabs to put them in your pouch (3 slots). Crabs scuttle away.
Swim to the surface with food, press the action button to roll onto your back, then press it again when the
shrinking ring meets the target ring. A full belly makes you faster and sparkly, and cracking shells earns shiny shells.
Your breath bubbles run down while underwater. Run out and you float back up, no harm done.

## Biomes and upgrades
The sea floor steps deeper going right: Sunny Shallows, Kelp Forest, Coral Reef, Deep Blue. How deep you can dive depends on your **Deep Breath** level (1 to 4), so new areas open as you upgrade. Pearl oysters in the reef and deep water give bonus shells.

Swim to the raft on the left and press the action button to spend shells on Deep Breath, Fast Paws, Big Pouch and Lucky Paws (easier shell cracking). Upgrades save on the device.

On-screen button hints follow whatever you last used (Xbox pad, keyboard or mouse). The bottom-left strip shows the basics and the controls page has the rest.

## Baby otters and the shark
Five baby otters are hiding around the sea (look for the ? bubbles). Swim into one and it follows you; bring it back to the raft to get 5 shells. Each pup that is safe at the raft also slows your hunger a little. Progress saves.

A friendly-looking shark patrols the kelp forest and reef. If it spots you it chases (you can outswim it with boost). **Hide in the tall kelp** and it loses you. If it catches you, you drop up to 2 snacks and your followers run back to their hiding spots, then the shark swims off. Nobody gets hurt.

## The big sea and the caves
The world is about 3x wider than before: roughly 1,100 units per biome, with food spread out so you have to explore. Coral, kelp and glow plants grow in patches with open sand between. A small map in the bottom-right shows the four biomes, the caves, the rafts and where you are.

There is a raft at the start of every biome. Each one is a shop and a drop-off point for baby otters.

Three caves (Kelp Forest, Coral Reef, Deep Blue) each hold a baby otter and pearl oysters. Moray eels guard the way in, and they move on a fixed rhythm: a moment of eyes peeking out, a shake and yellow glow as a warning, then a quick lunge. Learn the pattern and swim past while they are tucked away. The deeper the cave, the more eels and the shorter the gap. An eel bump only costs you a snack.

## Layout

- `js/input.js` gamepad, keyboard, mouse and touch input
- `js/audio.js` synthesized sound effects (no audio files)
- `js/art.js` the layered ocean: sky, gradients, light rays, caustics, kelp, seabed
- `js/sprites.js` the otter, food, stone and button glyphs, drawn as vector shapes
- `js/hud.js` meters, pouch, prompts, timing ring, title and pause screens
- `js/main.js` game loop, movement, food and breath, cracking, saving
- The view is 16:9, rendered up to 1920x1080 and scaled to the window. Saves go to localStorage.

## Releases

Bump the version string in `index.html` (script and css `?v=` values, and the `#ver` label)
and in `js/main.js` so the iPad Home Screen app picks up new files.
