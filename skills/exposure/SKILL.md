---
slug: exposure
title: A frame that is clipped or black is not a frame
status: active
applies: [render]
fired: 0
confirmed: 1
---
Tone mapping hides exposure errors in code review and makes them obvious in pixels. The
renderer reports its own statistics — mean luminance, the fraction of fully clipped
pixels, the fraction of near-black pixels — so the judgement is a number, not an opinion.

Clipped: more than 4% of the frame at pure white. Dark: mean below 0.04, or more than
85% of pixels below 8/255. The first bunch is almost always the key light fighting the
tone mapping exposure; the second is a missing light or a metal with nothing to reflect.

Fix: `renderer.toneMappingExposure` first (it scales everything), then the key light.
