---
name: metal-env
description: 金属没有环境可反射，就是纯黑。在基于物理的渲染里，金属几乎没有漫反射；它的颜色几乎全部来自它反射到的东西。`metallic > 0.5` 又没有 `scene.environment`，材质就会渲成纯黑——物理上完全正确，画面上毫无用处。
---

在基于物理的渲染里，金属几乎没有漫反射；它的颜色几乎全部来自它反射到的东西。`metallic > 0.5` 又没有 `scene.environment`，材质就会渲成纯黑——物理上完全正确，画面上毫无用处。

这个检查交叉读两份产物：场景源码里的金属度，以及舞台到底有没有环境贴图。只看其中任何一份都发现不了这个错误。

修法：

```js
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35; // 不写这句，整幅画面会被环境光照成一片灰
```

最后那行不是可选项：强度 1.0 时环境光会盖过主光，整个镜头变成灰蒙蒙一片。
