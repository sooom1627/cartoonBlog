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

The first working slice combines three original environments, independent animated actors and reactions, a bicycle, coffee steam, fountain, leaves, window light, scroll camera and typography. Architectural backgrounds are raster plates, pending individual building occlusion and further independent environmental motion. The ordinary article is initial HTML; React, PixiJS and GSAP own the experience. See [design](docs/PRODUCT.md), [storyboard](docs/STORYBOARD.md), [art direction](docs/ART_DIRECTION.md), [architecture](docs/ARCHITECTURE.md).

The existing private mock is separate; no deployment is configured. Before public deployment, confirm rights to the article wording and set the absolute production OGP URL.
