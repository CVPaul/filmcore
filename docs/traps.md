# 坑

下面每一个都是静默失败。源码里没有一个看起来是错的；唯一的信号是那张图，或者一条在你已经干完之后才到达的消息。

## 1. Sculta 用 Z-up 建模，导出 Y-up

如果你脑子里是 glTF 的 Y-up，`box(24, 0.3, 24)` 读起来就像一个地板。它不是：Sculta 自己的空间是 Z-up，所以薄的 `y` 轴造出来的是**一面竖墙**，导出器只在最后转成 glTF 的 Y-up。

评估日志才是事实：

```
floor: bbox=[-12.00,-0.15,-12.00]..[12.00,0.15,12.00] size=[24.00,0.30,24.00]
```

`y` 只有 0.30——那是墙的厚度，不是它的高度。正确的写法是：

```
floor = box(60, 60, 0.3) | align("z","center",0)
mono  = box(1.1, 1.1, 6.4) | align("z","min",0.15)
```

这个错误的代价：我在渲染器里加了 90° 旋转去"修"它，让那面墙躺下来、看起来像地板。画面变好了，所以 bug 换到了错误的文件里继续住着。

**规则：如果渲染需要靠一个旋转才说得通，那错的是模型，不是镜头。**

## 2. 金属没有环境可反射，就是纯黑

`metallic=0.95` 加上没有 `scene.environment`，渲出来是黑的——PBR 上完全正确，画面上毫无用处。`RoomEnvironment` + `PMREMGenerator` 三行：

```js
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;   // 不写这句，整幅画面会被环境光照成一片灰
```

## 3. 工具的 `render()` 必须返回内容块

在 `dsh-tools` 里，`createSuccessResult` 是这样用的：

```js
rendered = tool.output.render(exec.arguments, value);
const content = snapshotProjection(tool.name, "render", rendered);
```

`content` 会被直接当作消息内容使用，所以返回裸对象会抛 `content.some is not a function`——而且是在 `execute()` **已经成功之后**才抛。表面上看工具跑过了、什么也没返回。

```js
render: (args, value) => [{ type: "text", text: JSON.stringify(value, null, 2) }]
```

## 4. profile bundle 写的是模块名，不是插件 id

`dsh.profile.bundles` 收的是包名。一个发布为 `@xqli02/filmcore` 的包，如果在列表里写成 `filmcore`，就解析不到：dsh 进程往 stderr 打一行 `skipping profile bundle "filmcore"`，然后什么也没加载。插件看起来装好了，永远不会运行。

## 5. Sculta 的 pipe 不支持注释

`// ...` 会报 `ERR: line 1: unexpected character ':'`。注释写到 README 里，别写进 scene。

## 6. Node 20+ 不能直接 spawn `.cmd`

`spawn("sculta-3d.cmd", ...)` 抛 `EINVAL`。要过 shell：

```js
spawn(process.env.ComSpec ?? "cmd.exe", ["/c", bin, ...args], { cwd })
```

这个坑藏在插件的 `filmcore_set` 里，一直到服务端第一次真的去调用它才暴露。
