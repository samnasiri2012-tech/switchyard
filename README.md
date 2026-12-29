# Switchyard

A railway dispatch game set on four miniature islands. Play a timed sequence of trains or see how long you can keep an endless railway running.

[**Get Switchyard**](dist/Switchyard.html) · [Browse the game code](src) · [Explore the renderer](art)

![A shift on Pinewater Bay](docs/Switchyard-preview.png)

## Play

Open the game file linked above and click **Download raw file** on GitHub. Open the downloaded **Switchyard.html** in a current browser. Everything the game needs is in that file. You can disconnect from the network before opening it.

1. On Pinewater Bay, flip the first yellow switch so the highlighted track curves up toward the red station.
2. Choose **Start shift**. Each engine commits to the highlighted track as it crosses a junction. The carriage follows the engine even if you change the switch immediately.
3. Follow the color and shape above the next engine. Send it to the station with the matching marker. Each wrong delivery costs one of your three hearts.
4. Finish a shift with hearts remaining to earn one star per heart. Click the island name for other maps and **Endless** mode.

| Control | Action |
| --- | --- |
| Click or tap a yellow switch, or press 1–4 | Flip that junction |
| P or the Play button | Start, pause or resume. You can change switches while paused. |
| S or the speed button | Cycle between 1×, 2× and 0.5× |
| M | Toggle sound effects |
| F | Toggle fullscreen when supported |
| +, − and 0 | Zoom in, zoom out and fit to the screen |
| Drag after zooming | Pan across the map |
| H or ? | Open the rules |
| Esc | Close a dialog or pause a shift |

Records and the sound preference are stored locally when the browser permits it. Moving the HTML to a different location, opening a private window or clearing site data may reset them.

## Explore the code

The source package includes the rendered artwork, so you can rebuild the HTML without regenerating the islands. Use Node.js 22.12 or later and pnpm. Development dependencies require a one-time installation.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm test
```

The build creates `dist/Switchyard.html`. To run just the simulation tests, you only need Node.js. Run `node --test tests/dispatch.test.mjs` from this directory.

### Where to start

| File | Purpose |
| --- | --- |
| `src/network.mjs` | Four directed track graphs, station shapes, camera projections and Bézier curves with distance lookup tables |
| `src/dispatch.mjs` | Train schedules, route history, game states, scoring and increasing difficulty |
| `src/scenery.mjs` | Canvas rendering, camera changes, smoke, sea, sprites and delivery effects |
| `src/app.mjs` | Input, menus, records and the animation loop |
| `src/game.html`, `src/style.css`, `src/icons.mjs` | Interface, responsive layout and vector icons |
| `src/sound.mjs` | Web Audio sound effects |
| `art/` | Procedural models, mesh assembly and the offline software renderer |
| `build/` | Compressed artwork and coastline coordinates, ready to bundle |
| `build.mjs` | Packages code, fonts, images and data into a single HTML file |

### How the simulation works

The sampling code measures distance along each cubic Bézier curve. Each frame advances a train by distance, then uses a binary search to find its position and heading. This keeps a train moving at the same speed around bends and on straight track.

Each train carries the ordered list of edges its engine has entered. The trailing carriage walks backwards 2.135 world units through that history. A player can set up a new route for the next engine as soon as the current engine crosses the points.

The simulation divides long frames into steps of at most 1/60 second. The game pauses when its tab is hidden. The runtime has no external library requests.

### Try an edit

The first map definition in `src/network.mjs` sets the number of trains, speed and departure interval. Change those numbers and run `pnpm build` to experiment with the difficulty. If you move the tracks, regenerate the scenery as well.

### Regenerate the artwork

Run `pnpm bake` to generate both views of each island and all train sprites, compress them, then build the game. This is the slower, CPU-intensive part. It needs a local Chrome installation for WebP encoding. Set `BROWSER_CHANNEL` to `msedge` to use Microsoft Edge instead.

The generator uses Three.js for geometry. The software renderer in `art/raster.mjs` projects triangles into a camera depth buffer and a second depth buffer facing the sun. It shades the visible surfaces with sampled shadows and screen-space ambient occlusion, then downsamples the result. The browser game uses these images and ordinary 2D canvas drawing, so it can run without WebGL.

### Verification

- `pnpm test` checks graph integrity, route selection, timing, spacing, perfect dispatches, loss conditions and carriage continuity.
- `pnpm check` rebuilds and opens the file in an offline browser. A seeded dispatcher operates the buttons, completes the four maps and verifies replay, records, keyboard and touch behavior.
- `pnpm screenshots` captures the main layouts and dialogs. `node tests/profile.mjs` samples browser frame times.
- `node preview.mjs` records a short animated PNG from the built game with Chrome. It also decodes the result to verify the frames.

The embedded Fredoka and DM Sans typefaces are distributed under the SIL Open Font License. License texts accompany the source in `licenses/` and are embedded in the game file.


