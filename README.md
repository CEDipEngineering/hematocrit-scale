# Hematocrit Scale · NkLab

Prototype built for [NkLab Laboratório Veterinário](https://nklabvet.com.br/),
whose logo, colors and fonts it uses with the owner's permission.

A static web page that turns a phone, tablet or monitor into a reading scale for
microhematocrit capillary tubes.

**Live:** https://cedipengineering.github.io/hematocrit-scale/

## How to use

1. Turn screen brightness up and lay the centrifuged capillary tube flat on the
   screen, along the centre of the scale.
2. Drag the **100** handle to the top of the plasma column (meniscus).
3. Drag the **0** handle to the bottom of the red cell column (top of the
   sealant).
4. Read the scale where the red cells meet the buffy coat, or drag the orange
   **cursor** to that boundary for a value to 0.1 %.

The scale is linear between the two handles, so the reading does not depend on
screen size or how long the column is.

### Features

- Touch, pen and mouse support; two fingers can drag both ends at once.
- All knobs sit in one side margin so fingers stay clear of the tube;
  **Knobs left/right** moves them to the other side (left-handed use).
- **Fine drag** (¼ speed) and per-pixel nudge buttons for precise placement.
- **Lock ends** keeps the 100/0 handles fixed while placing the tube.
- Vertical or horizontal layout, light or dark theme, full screen.
- English and Portuguese; follows the browser language until switched.
- Keeps the screen awake (Screen Wake Lock API, where supported).
- Settings and handle positions are saved in the browser.
- Keyboard: `1`/`2`/`3` select 100/cursor/0, arrow keys nudge (`Shift` ×10).

## Deploying

Plain HTML, CSS and JavaScript; no build step. In the repository settings, go to
**Pages**, set the source to **Deploy from a branch**, branch `main`, folder
`/ (root)`.

To run locally, serve the folder with any static server, e.g.
`python3 -m http.server`, and open http://localhost:8000.

## Disclaimer

This is a reading aid, not a medical device. Verify readings against your
laboratory's validated method before reporting results.
