---
slug: metal-env
title: A metal with no environment reflects nothing
status: active
applies: [render]
fired: 0
confirmed: 1
---
In physically based rendering a metal has almost no diffuse response; nearly all of its
colour comes from what it reflects. With `metallic > 0.5` and no `scene.environment`,
the material renders black — correct, and useless.

This check cross-reads two artifacts: the metallic values in the set source and whether
the stage has an environment map at all. It cannot be caught by looking at either file
alone.

Fix:

```js
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35; // otherwise everything turns flat grey
```

The intensity line is not optional: at 1.0 the environment light overwhelms the key
light and the whole shot goes grey.
