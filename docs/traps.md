# Traps

Each of these failed silently. Nothing in the source looks wrong; the only signal is
the image, or a message that arrives after the work already succeeded.

## 1. Sculta authors Z-up, exports Y-up

`box(24, 0.3, 24)` reads like a floor if you think in glTF's Y-up. It is not: Sculta's
own space is Z-up, so the thin `y` axis makes a **vertical wall**, and the exporter only
converts to glTF Y-up on the way out.

The eval log is the ground truth:

```
floor: bbox=[-12.00,-0.15,-12.00]..[12.00,0.15,12.00] size=[24.00,0.30,24.00]
```

`y` spans 0.30 — that is the wall's thickness, not its height. Authored correctly it is:

```
floor = box(60, 60, 0.3) | align("z","center",0)
mono  = box(1.1, 1.1, 6.4) | align("z","min",0.15)
```

Cost of the mistake: I "fixed" it in the renderer by rotating the loaded scene 90°, which
made the wall lie down and look like a floor. The picture improved, so the bug moved
into the wrong file and stayed there.

**Rule: if the render needs a rotation to make sense, the model is wrong, not the camera.**

## 2. A metal with no environment reflects nothing

`metallic=0.95` plus no `scene.environment` renders black — correct PBR, useless picture.
`RoomEnvironment` + `PMREMGenerator` is three lines:

```js
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;   // otherwise it lights everything to grey
```

## 3. Tool `render()` must return content blocks

In `dsh-tools`, `createSuccessResult` does:

```js
rendered = tool.output.render(exec.arguments, value);
const content = snapshotProjection(tool.name, "render", rendered);
```

`content` is used as the message content, so returning the raw value throws
`content.some is not a function` — **after** `execute()` has already succeeded. The tool
looks like it ran and returned nothing.

```js
render: (args, value) => [{ type: "text", text: JSON.stringify(value, null, 2) }]
```

## 4. A profile bundle is named by its module specifier

`dsh.profile.bundles` takes package names, not plugin ids. A package published as
`@xqli02/filmcore` listed as `filmcore` cannot be resolved: the dsh process prints
`skipping profile bundle "filmcore"` to stderr and loads nothing. The plugin looks
installed and never runs.

## 5. Sculta pipe has no comments

`// ...` fails with `ERR: line 1: unexpected character ':'`. Keep commentary in the
README instead of the set.
