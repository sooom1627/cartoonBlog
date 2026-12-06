# cartoonBlog

A single scroll-driven editorial cartoon experience.

## Run locally

```sh
pnpm install
pnpm dev
```

```sh
pnpm build
pnpm exec playwright install chromium
pnpm exec playwright test
```

Append `?hour=1`, `?hour=7`, `?hour=13`, or `?hour=18` to test time-dependent light.

## Living city: second implementation

The initial blog is still rendered in ordinary HTML. When real fonts and the city are ready, the Japanese glyphs are sampled, dispersed into up to 21,000 ink grains, and mapped to the actual pixels of the live vector city. There is no stock image reveal or scene-to-scene raster dissolve.

The experience runs through one continuous projected world: winding walking route, a street, an open square, individually drawn architecture, shop interiors, gardens, moving residents, a cyclist, tram, café patrons, birds, water, and a cheering crowd. Scroll controls one interpolated camera rather than switching backgrounds. Canvas 2D draws the world; static architectural paths are cached per building at appropriate resolution, while environmental actors and details remain animated. React coordinates the editorial overlay. WebGL computes the ink grains in a vertex shader with a Canvas fallback; motion is measured against wall-clock time. The previous raster art remains reference/fallback only.

The light is computed from local time. Reduced motion skips the ink sequence and preserves the scroll-controlled story. Automated Chromium tests cover desktop/mobile, live motion, the scroll narrative, reverse traversal, and reduced motion. Full-size visual checkpoints are opt-in: run `CAPTURE_REVIEW=1 pnpm exec playwright test` locally, or enable capture_review when manually running the Build and browser check workflow to download the motion-review artifact.

The current renderer is an isometric 2.5D illustration, not a free-rotation 3D environment. The remaining art-direction refinements are bespoke architectural diversity and character acting.

The existing private mock is separate; no deployment is configured. Before public deployment, confirm rights to the article wording and set the absolute production OGP URL.

## Living city: third implementation

Secondary inhabitants have asynchronous routes, pauses, café conversation gestures, roof walks and visual reactions. Scroll only directs the protagonist and the narrative camera. The story now briefly slows at the criticism and shifts from the first quiet greeting to a growing sequence of cheers; greeting bubbles track the moving residents.

Performance: the static paving/canal/bridge is generated once at runtime and composited as a visible crop. Architectural caches include static rooftop and interior details; inhabitants remain independent. Small resident poses update at staggered cadences while their positions and the camera interpolate on each draw. The main raster surface has a fixed pixel budget and the dialogue layout is only updated when its geometry changes. Use `?hour=13&debug=1` to inspect the canvas dataset (render submission time, draw cadence, raster scale, tracked autonomous positions). These are rendering diagnostics, not a measurement of display refresh or real-world device FPS.

## Revision 4 — living streets

Bystanders use local crossing routes with pauses and different walking speeds. The camera frames the critical speaker more closely, pulls back at the square, and contacts move toward the protagonist before cheering. On devices with sustained slow draw cadence, the canvas resolution steps down; append `?quality=high` to keep the normal resolution cap. `?debug=1` now exposes the R4 label, motion preference, draw cadence and pixel scale on screen. If reduced motion is enabled at system level, `?debug=1&motion=1` is an explicit preview override.

For visitors who prefer reduced motion, the intro and smooth scroll remain reduced by default. The optional 街を動かす button explicitly enables the living town without changing the OS setting. Browser tests sample rendered coloured pixels near the tracked residents to verify visible—not merely simulated—motion.
