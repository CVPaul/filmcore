# 练习场

99 个风格来自 [lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar)，每个风格有一份
`STYLE.md`（材料、光影、色彩、字体、镜法的创作简报）。这份目录是把它们逐个做进 filmcore
的产物——**既是新手练习，也是这套系统的压力测试记录**。

## 为什么用别人的风格来测试自己

因为自己想的例子总是自己会的。99 个风格里有一半是三维管线天生不擅长的东西：白板、字幕、
水彩、电路板。它们逼出了真正的问题。

实测 16 个风格：**$45.36、平均 5 分钟/个**。单价 **$0.46–$5.63**，中位数约 $2.2——和品类无关，和 agent 绕了多少弯路有关。按此估算跑完 99 个约 **$200、7 小时**。

## 三个已经学到的东西

**一、检查会误伤正确的工作。**
`thin-axis` 第一版拦住 impasto 的 10 个合法部件（立起来的画布、太阳、反光条），因为
包围盒分不出"地板写错了"和"画布本来就该细"。规则只剩「名字像地面 + 几何像墙」，那 10 个
误报现在是一条测试。

**二、二维风格够得着。**
没有贴图素材也能做白板、黑板、水彩、油画：在 `web/stage.html` 里挂一层 canvas，用正交
相机铺满画面。三维只留给真三维的东西。

**三、标准要定在产物上，不是进程上。**
`watercolor` 在 600 秒被超时切断，产物却是一张完整的河谷剖面。判它失败等于用一个进程
指标否掉了一张好图。现在规则是：有帧、无违规，就是通过。

## 怎么用这里的东西

```bash
npm run service                     # http://127.0.0.1:4319/
node demo/run.mjs --only impasto    # 重跑某个风格
node demo/run.mjs --from 50 --budget 10   # 从第 50 个开始，最多花 10 美元
node scripts/demo-report.mjs        # 重新生成报告和这份索引
node scripts/draft-failures.mjs     # 把失败变成技能草稿（需人工批准）
```

跑批器是可恢复的：进度写在 `demo/state.json`，中断后再跑会跳过已完成的。

## 一个 demo 里有什么

| 文件 | 是什么 |
|---|---|
| `frame.png` | 渲出来的那一帧 |
| `scene.pipe` | 场景源码（Z-up；看 `align` 怎么把包围盒摆对） |
| `stage.html` | 为这个风格改过的舞台：灯光、材质、相机、必要时的 canvas 层 |
| `result.json` | agent 自述、成本、检查结果 |

拿一个当起点：把 `scene.pipe` 和 `stage.html` 复制回 `film/sets/` 与 `web/stage.html`，
改一处，渲一帧，看它怎么变。**这个仓库唯一的学习方式是看图和改图。**

完整逐项结果见 [report.md](report.md)。

---

## 逐项索引

每个 demo 是一次完整的「风格 → 场景 → 帧」。目录里四样东西：

- `frame.png` — 渲出来的那一帧
- `scene.pipe` — 场景源码（Z-up，看包围盒怎么对齐）
- `stage.html` — 为这个风格改过的舞台（灯光、材质、相机，必要时 canvas 层）
- `result.json` — agent 自述、成本、检查结果

拿一个当起点：复制 `scene.pipe` 和 `stage.html` 回 `film/sets/` 与 `web/stage.html`，
改一处，渲一帧，看它怎么变。**这是这个仓库唯一的学习方式。**

## ✅ 4. 城市交响曲 · City Symphony

`demo/city-symphony/` · 剪辑纪实 Edit & Documentary

## ✅ 10. 水彩笔刷 · Watercolor Brush

`demo/watercolor/` · 绘画插画 Painting & Illustration

## ✅ 11. 油画厚涂 · Impasto Oil Painting

`demo/impasto/` · 绘画插画 Painting & Illustration

## ✅ 15. 白板讲解 · Whiteboard Explainer

`demo/whiteboard/` · 速写板书 Sketch & Board

## ✅ 16. 黑板粉笔 · Chalkboard

`demo/chalkboard/` · 速写板书 Sketch & Board

## ✅ 23. 浮世绘 · Ukiyo-e

`demo/ukiyoe/` · 传统工艺 Traditional Crafts

## ✅ 30. 木刻版画 · Woodcut Print

`demo/woodcut/` · 印刷版画 Print & Printmaking

## ✅ 40. 包豪斯几何 · Bauhaus Shapes

`demo/bauhaus-shapes/` · 平面排版 Graphic & Type

## ✅ 44. 工程蓝图 · Blueprint

`demo/blueprint/` · 线稿图解 Line Diagrams

## ✅ 53. 80 年代赛璐璐动画 · 80s Cel Anime

`demo/cel-anime-80s/` · 卡通动画 Cartoons

## ✅ 58. 16-bit 像素 RPG · 16-bit Pixel RPG

`demo/pixel-rpg/` · 电子游戏 Games

## ✅ 63. 1920s 默片 · 1920s Silent Film

`demo/silent-film/` · 胶片录像 Film & Tape

## ✅ 69. 科幻全息界面 · Sci-fi Hologram HUD

`demo/hologram-hud/` · 屏幕界面 Screens & Interfaces

## ✅ 77. 霓虹灯管 · Neon Tubes

`demo/neon-tubes/` · 发光线条 Light & Lines

## ✅ 81. 低多边形等距 · Low-poly Isometric Island

`demo/lowpoly-island/` · 立体微缩 3D & Miniature

## ✅ 89. 显微镜下 · Under the Microscope

`demo/microscope/` · 仪器实证 Instruments & Evidence

