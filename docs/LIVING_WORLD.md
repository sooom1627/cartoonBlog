# Living world — revision 2

## The visual contract
- The first impression is an ordinary article, with the existing exact heading, metadata and OGP.
- After 1.18 seconds minimum, the real glyph contours spread into ink grains. Their endpoints are sampled from the actual drawn world, with the blue and yellow accents emerging late.
- The world is persistent across the entire scroll. There are no chapter image swaps; the same hero, route, shops, plaza and inhabitants are projected through one camera.
- Light is keyed to local hour. No neon or green accent. Paper, ink, blue, yellow, and a restrained cool night palette.
- The non-reduced-motion path has live secondary animation even when the visitor stops scrolling.

## Rendering and choreography
World coordinates are projected isometrically. Buildings have independent footprints, faces, roof styles, windows, cutaway rooms and rooftop occupants. The renderer depth sorts these objects with street props and characters. Static architectural paths are cached per building rather than flattened into a background image. Cache quality increases at close scale; changing light invalidates the cache. The interactive camera follows a Catmull–Rom walking path and pulls back smoothly in the square. The opening ink simulation uses GPU point sprites, with a Canvas fallback, and samples the exact city viewport and maps the title's ink to it.

The protagonist changes gait and affect with scroll. Residents, window cutaways, plants, coffee steam, water, a tram, a cyclist, a musician, birds and a dog have independent procedural animation. Doubt and encouragement are anchored to actual resident world positions. The final word rises out of a series of crowd responses.

## Verification
Run `pnpm build` and `pnpm exec playwright test`. The visual checkpoint artifact is captured on desktop and mobile. Test URLs can use `?hour=7`, `?hour=13`, `?hour=18` and `?hour=1`.

## Revision 3 — life between scrolls

- Ambient time is independent of scroll. Bystanders follow separate routes; café patrons gesture in turn, rooftop residents move around their terraces. The protagonist alone is tied to scroll travel.
- Small pauses and changes in posture accompany the criticism. A single quiet `ファイト。` appears at the street's opening; a second greeting and the approaching crowd develop the response naturally before the final word.
- Static ground and architectural details are rasterized from their vector definitions once, not repainted on every frame. Live residents use small vector-generated pose tiles rather than external artwork; world position, occlusion and camera remain continuously evaluated.
- Automated checks verify independent ambient movement at fixed scroll progress, the quiet greeting and the final response, desktop/mobile, and reduced motion. Optional review captures remain separated from runtime checks.

## Revision 4 — composition and visible motion

The street now has local pedestrian crossing loops with staggered dwell times; the camera frames the speakers and uses a much closer alley composition before opening up. Greeters walk visibly toward the protagonist and then animate their arms. The first greeting changes the hero's facing and posture. The debug overlay identifies the running revision and motion preference; it also reports adaptive backing-surface scale and measured draw cadence.
