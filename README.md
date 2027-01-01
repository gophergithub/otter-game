# Otter Adventure

A small browser game about a sea otter. Plain HTML, CSS and JavaScript with no build step.
Made to play on an iPad (landscape) and in desktop Chrome for testing.

## Play

Open the GitHub Pages URL, or serve this folder locally:

    python3 -m http.server 8000

On iPad: open the URL in Safari, then Share > Add to Home Screen.
Progress will be saved on-device with localStorage (planned).

## Controls

| Input | Swim | Boost |
|---|---|---|
| Touch / mouse | Drag on the left side (floating joystick) | Hold the yellow button |
| Keyboard | Arrow keys or WASD | Space or Shift |
| Gamepad | Left stick or d-pad | A, B or right trigger |

## Layout

- `js/input.js` keyboard, touch joystick and gamepad
- `js/art.js` the layered pixel ocean and otter sprite (drawn in code, no image files)
- `js/main.js` game loop, otter movement, camera, bubbles
- The view is 320x180 pixels, scaled up with crisp pixels.

## Releases

Bump the version string in `index.html` (script and css `?v=` values, and the `#ver` label)
and in `js/main.js` so the iPad Home Screen app picks up new files.
