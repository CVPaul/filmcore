# Filmcore · 影核

**A film frame renderer for AI agents: model in code, light in code, render to PNG.**
No GPU, no video model, no stock footage.

Filmcore is a DSH plugin plus the pipeline it drives. Installing the package installs both.

```bash
dsh plugin --profile web add @xqli02/filmcore
```

Then, in a session:

```
filmcore_frame({ times: [0, 1.5, 3] })
```

Frames land in `out/frames/`. The same time always produces the same frame, byte for byte,
because every frame is a fresh headless Chrome with no state carried over from the last one.

## How a shot is made

```
film/sets/<name>.pipe   Sculta: declarative geometry (boxes, booleans, bevels, instancing)
        |  filmcore_set
   film/sets/<name>.glb  16 KB, PBR factors, watertight
        |  web/stage.html   three.js: lights, environment, camera path, tone mapping
        |  filmcore_frame
   out/frames/t3.png     1280x720, ~2 s per frame on integrated graphics
```

Two things make this worth doing at all.

**Rendering is cheap; judging is expensive.** A frame costs two seconds. What costs minutes
is deciding whether the frame says what you meant — which is why the loop is write → render
→ *look* → fix, and why the look step cannot be skipped. Every bug found while building this
was invisible in the source and obvious in the image: a Z-up model rendered in a Y-up world,
a metal with no environment to reflect, a viewport left at 300×150.

**Determinism is the point.** Code-rendered frames are reproducible, so a shot can be cut
against a music track to the frame. That is the thing generated video cannot do.

## Requirements

- Node 20+
- Chrome or Edge installed (rendered headless, no window)
- `ffmpeg` to turn frames into a film — not bundled, not required for frames

## Known limits

This is 0.1.0 and the bundled set is a placeholder built to test the loop, not a finished
shot. In it: the colonnade instances lie on their side, and the monolith is over-exposed.
Both are look-development problems, not pipeline problems.

Audio is not handled. Write the voice-over first and cut picture to it; the reverse order is
how most code-rendered shorts end up unwatchable.

## Why a plugin and not an MCP server

One process, one door, no protocol to keep in sync. The plugin reads `root` from config,
defaults to its own package directory, and shells out to `engine/` — so the pipeline stays
inspectable and runnable by hand.

## License

MIT
