---
slug: thin-axis
title: A floor is thin in z, not in y
status: active
applies: [set]
fired: 1
confirmed: 1
---
Sculta authors in Z-up. `box(24, 0.3, 24)` has its thin axis on `y`, which makes a
vertical plate, not a floor — and the exporter only converts to glTF Y-up on the way out,
so the mistake survives every layer and only shows up as a wall in the render.

This check reads the eval log and refuses any part that is a wide plate thin in `y`:
both the x and z spans must exceed four times the thickness before it is called a wall,
so a tall pillar (thin in x and y, long in z) is left alone.

Fix: swap the arguments so the thin axis is z — `box(60, 60, 0.3)` — and align with
`align("z", ...)`.
