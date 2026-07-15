# Fiscal Forum — Scroll-Zoom Hero + Flash Text + Product Row

## What's inside
- `index.html` — page markup
- `css/style.css` — neo-brutalist design system (cream/mint/forest, thick borders, hard shadows)
- `js/script.js` — scroll-driven zoom, flash-text sequence, staggered reveal, product row
- `images/` — your 7 uploaded illustrations (compressed to web-friendly JPGs)

## How the hero sequence works
As the user scrolls through the hero, it runs through four phases:

1. **Fast zoom-in** — the desk illustration punches in toward the monitor
   quickly (steep ease-out), no lingering.
2. **Cloudy overlay fades in** — a soft, drifting cloud/fog backdrop (blurred
   mint/white/forest blobs over a translucent cream base) fades over the
   zoomed image right as the zoom lands.
3. **Word-by-word flash** — "START YOUR FINANCIAL WITH FISCAL FORUM" pops in
   one word at a time, fast (~90ms apart), bold Space Grotesk with a hard
   offset mint shadow to match the brand's brutalist style.
4. **Clean fade-out** — the whole visual (image + cloud + text) fades away
   together, handing off cleanly to the products section, which itself eases
   in with a staggered fade-up (heading first, then cards one after another).

Scrolling back up reverses the whole sequence (including replaying the word
flash if you scroll back down again), since everything is driven directly by
scroll position rather than a one-shot animation.

## To preview
Open `index.html` directly in a browser, or run a local server from this
folder (e.g. `python3 -m http.server`) and visit localhost.

## To customize
- **Flash copy:** edit the `.word` spans inside `.flash-line` in `index.html`
  (update the `aria-label` on the `<h2>` to match for accessibility).
- **Timing:** the phase boundaries (`ZOOM_END`, `FLASH_FADE_IN`,
  `FLASH_HOLD_END`, `FADE_OUT_END`) near the top of `script.js` — each is a
  fraction (0–1) of the total scroll runway.
- **Word stagger speed:** the `animation-delay` values on `.word:nth-child()`
  in `style.css` (currently .09s apart).
- **Zoom intensity:** the `* 2.6` multiplier in `computeTargetScale()`.
- **Cloud look:** the four `.cloud-blob` elements — resize, recolor, or
  retime their `drift` keyframe animations in `style.css`.
- Colors/fonts are all CSS variables at the top of `style.css` (`:root`).
