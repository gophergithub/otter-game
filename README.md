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
| Fullscreen | Back | F | |
| Camera look-ahead | Right stick | | |

Touch controls (floating stick and two buttons) appear after the first touch on a tablet.

## How to play

Swim down and bump into clams, urchins and crabs to put them in your pouch (3 slots). Crabs scuttle away.
Swim to the surface with food, press the action button to roll onto your back, then press it again when the
shrinking ring meets the target ring. A full belly makes you faster and sparkly, and cracking shells earns shiny shells.
Your breath bubbles run down while underwater. Run out and you float back up, no harm done.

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
