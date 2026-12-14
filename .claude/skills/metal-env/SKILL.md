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
## 边界（第二版在这里纠正过）

第一版只看源码：pipe 里 `metallic > 0.5` 且 stage 里没有 `scene.environment` 就判死。

2026-12-12 跑 `archive-lighttable` 时它拦下了一次正确的作品：pipe 声明了 12 处 `metallic=0.85`，stage 确实没有环境贴图——**但那个舞台根本没在用三维渲染**，整个灯台是 canvas 渐变和阴影画出来的，金属压根不参与成像。帧是好的。

源码里没有任何线索能看出这一点，只有图能。

所以规则改成判结果：**没有环境贴图只是怀疑，帧暗了才是证据**（`mean < 0.05`）。代价是——如果金属黑了但画面整体很亮（比如金属只占角落），这个检查不会报。

两次误报（`thin-axis`、`metal-env`）错在同一件事上：**拿代理指标代替结果**。能被源码判定的错误很少，能被图像判定的错误才值得拦。