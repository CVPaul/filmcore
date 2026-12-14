# 练习场

99 个风格来自 [lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar)，每个风格有一份
`STYLE.md`（材料、光影、色彩、字体、镜法的创作简报）。这份目录是把它们逐个做进 filmcore
的产物——**既是新手练习，也是这套系统的压力测试记录**。

## 为什么用别人的风格来测试自己

因为自己想的例子总是自己会的。99 个风格里有一半是三维管线天生不擅长的东西：白板、字幕、
水彩、电路板。它们逼出了真正的问题。

全部 99 个跑完：**$255.62、约 9 小时**，单价 **$0.83–$8.74**，中位数约 **$2.2**。二维/图示类多在 $1 上下，三维场景 $3–5，最贵的 `map-explainer` 一个花了 $8.74。单价和品类无关，和 agent 绕了多少弯有关。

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
| `frame.webp` | 渲出来的那一帧 |
| `scene.pipe` | 场景源码（Z-up；看 `align` 怎么把包围盒摆对） |
| `stage.html` | 为这个风格改过的舞台：灯光、材质、相机、必要时的 canvas 层 |
| `result.json` | agent 自述、成本、检查结果 |

拿一个当起点：把 `scene.pipe` 和 `stage.html` 复制回 `film/sets/` 与 `web/stage.html`，
改一处，渲一帧，看它怎么变。**这个仓库唯一的学习方式是看图和改图。**

完整逐项结果见 [report.md](report.md)。

---

## 逐项索引

每个 demo 是一次完整的「风格 → 场景 → 帧」。目录里四样东西：

- `frame.webp` — 渲出来的那一帧
- `scene.pipe` — 场景源码（Z-up，看包围盒怎么对齐）
- `stage.html` — 为这个风格改过的舞台（灯光、材质、相机，必要时 canvas 层）
- `result.json` — agent 自述、成本、检查结果

拿一个当起点：复制 `scene.pipe` 和 `stage.html` 回 `film/sets/` 与 `web/stage.html`，
改一处，渲一帧，看它怎么变。**这是这个仓库唯一的学习方式。**

## ✅ 1. 字幕新闻 · Caption News

`demo/caption-news/` · 剪辑纪实 Edit & Documentary

## ✅ 2. 1920s 新闻影片 · 1920s Newsreel

`demo/newsreel/` · 剪辑纪实 Edit & Documentary

## ✅ 3. 实时倒计时分屏 · Live Countdown Split-screen

`demo/countdown/` · 剪辑纪实 Edit & Documentary

## ✅ 4. 城市交响曲 · City Symphony

`demo/city-symphony/` · 剪辑纪实 Edit & Documentary

## ✅ 5. 视觉调查 · Visual Investigation

`demo/visual-investigation/` · 剪辑纪实 Edit & Documentary

## ✅ 6. 构成主义蒙太奇 · Constructivist Montage

`demo/kino-montage/` · 剪辑纪实 Edit & Documentary

## ✅ 7. 体育战术板 · Sports Telestrator

`demo/telestrator/` · 剪辑纪实 Edit & Documentary

## ✅ 8. 电视新闻包装 · Broadcast News Package

`demo/news-package/` · 剪辑纪实 Edit & Documentary

## ✅ 9. 蜡笔儿童绘本 · Crayon Picture Book

`demo/crayon-book/` · 绘画插画 Painting & Illustration

## ✅ 10. 水彩笔刷 · Watercolor Brush

`demo/watercolor/` · 绘画插画 Painting & Illustration

## ✅ 11. 油画厚涂 · Impasto Oil Painting

`demo/impasto/` · 绘画插画 Painting & Illustration

## ✅ 12. 钢笔淡彩 · Urban Sketch · Pen & Wash

`demo/urban-sketch/` · 绘画插画 Painting & Illustration

## ✅ 13. 彩铅科普插画 · Colored-Pencil Science Illustration

`demo/colored-pencil/` · 绘画插画 Painting & Illustration

## ✅ 14. 一笔画 · One-line Drawing

`demo/one-line/` · 速写板书 Sketch & Board

## ✅ 15. 白板讲解 · Whiteboard Explainer

`demo/whiteboard/` · 速写板书 Sketch & Board

## ✅ 16. 黑板粉笔 · Chalkboard

`demo/chalkboard/` · 速写板书 Sketch & Board

## ✅ 17. 视觉笔记 · Sketchnote

`demo/sketchnote/` · 速写板书 Sketch & Board

## ✅ 18. 火柴人讲解 · Stick-figure Explainer

`demo/stick-explainer/` · 速写板书 Sketch & Board

## ✅ 19. 平板速写讲解 · Tablet Sketch Explainer

`demo/ipad-sketch/` · 速写板书 Sketch & Board

## ✅ 20. 马克笔白纸速写 · Marker on Paper

`demo/marker-paper/` · 速写板书 Sketch & Board

## ✅ 21. 中国水墨 · Chinese Ink Wash

`demo/ink-wash/` · 传统工艺 Traditional Crafts

## ✅ 22. 皮影戏 · Shadow Puppetry

`demo/shadow-puppet/` · 传统工艺 Traditional Crafts

## ✅ 23. 浮世绘 · Ukiyo-e

`demo/ukiyoe/` · 传统工艺 Traditional Crafts

## ✅ 24. 红色窗花剪纸 · Red Paper-cut

`demo/papercut-red/` · 传统工艺 Traditional Crafts

## ✅ 25. 纸雕灯影 · Paper-cut Lightbox

`demo/paper-lantern/` · 传统工艺 Traditional Crafts

## ✅ 26. 彩色玻璃窗 · Stained Glass

`demo/stained-glass/` · 传统工艺 Traditional Crafts

## ✅ 27. 金箔彩绘 · Gilded Illumination

`demo/gilded-illumination/` · 传统工艺 Traditional Crafts

## ✅ 28. 孔版印刷 · Risograph Print

`demo/risograph/` · 印刷版画 Print & Printmaking

## ✅ 29. 网点档案 · Halftone Dossier

`demo/halftone-dossier/` · 印刷版画 Print & Printmaking

## ✅ 30. 木刻版画 · Woodcut Print

`demo/woodcut/` · 印刷版画 Print & Printmaking

## ✅ 31. 铜版画 · Copperplate Engraving

`demo/engraving/` · 印刷版画 Print & Printmaking

## ✅ 32. 丝印旅行海报 · Silkscreen Travel Poster

`demo/silkscreen-poster/` · 印刷版画 Print & Printmaking

## ✅ 33. 刮版画长镜头 · Scratchboard Long Take

`demo/printed-long-take/` · 印刷版画 Print & Printmaking

## ✅ 34. 波普艺术 · Pop Art

`demo/pop-art/` · 印刷版画 Print & Printmaking

## ✅ 35. 复古版画拼贴 · Vintage Engraving Collage

`demo/vintage-collage/` · 印刷版画 Print & Printmaking

## ✅ 36. 瑞士动态排版 · Swiss Motion Graphics

`demo/swiss-motion/` · 平面排版 Graphic & Type

## ✅ 37. 60s 间谍片头 · 60s Spy Title Sequence

`demo/spy-titles/` · 平面排版 Graphic & Type

## ✅ 38. 装饰艺术 · Art Deco

`demo/art-deco/` · 平面排版 Graphic & Type

## ✅ 39. 象形运动图形 · Pictogram Motion

`demo/pictogram-motion/` · 平面排版 Graphic & Type

## ✅ 40. 包豪斯几何 · Bauhaus Shapes

`demo/bauhaus-shapes/` · 平面排版 Graphic & Type

## ✅ 41. 扁平尺度漫游 · Scale Zoom Explainer

`demo/flat-space-explainer/` · 平面排版 Graphic & Type

## ✅ 42. 文字闪切 · Text Flash Cuts ✦

`demo/text-flash-cuts/` · 平面排版 Graphic & Type

## ✅ 43. 剪影律动 · Silhouette Rhythm

`demo/silhouette-rhythm/` · 平面排版 Graphic & Type

## ✅ 44. 工程蓝图 · Blueprint

`demo/blueprint/` · 线稿图解 Line Diagrams

## ✅ 45. 等距信息图 · Isometric Infographic

`demo/iso-infographic/` · 线稿图解 Line Diagrams

## ✅ 46. 产品拆解 · Exploded Teardown

`demo/teardown/` · 线稿图解 Line Diagrams

## ✅ 47. 线稿剖面图解 · Line-Art Cutaway

`demo/hardcore-info/` · 线稿图解 Line Diagrams

## ✅ 48. 分色机械图解 · Color-Coded Mechanism

`demo/precise-mechanism/` · 线稿图解 Line Diagrams

## ✅ 49. 说明书插画 · Instruction Manual Art

`demo/instruction-manual/` · 线稿图解 Line Diagrams

## ✅ 50. 笔式绘图仪 · Pen Plotter

`demo/pen-plotter/` · 线稿图解 Line Diagrams

## ✅ 51. 流水线图解 · Assembly-Line Diagram

`demo/assembly-line-diagram/` · 线稿图解 Line Diagrams

## ✅ 52. 1930s 橡皮管卡通 · 1930s Rubber Hose Cartoon

`demo/rubber-hose/` · 卡通动画 Cartoons

## ✅ 53. 80 年代赛璐璐动画 · 80s Cel Anime

`demo/cel-anime-80s/` · 卡通动画 Cartoons

## ✅ 54. 科幻情景喜剧卡通 · Sci-Fi Sitcom Toon

`demo/scifi-toon/` · 卡通动画 Cartoons

## ✅ 55. 50s 扁平卡通 · Mid-century Cartoon

`demo/midcentury-toon/` · 卡通动画 Cartoons

## ✅ 56. 搞笑历史卡通 · Comic History Cartoon ✦

`demo/comic-history/` · 卡通动画 Cartoons

## ✅ 57. 黑白漫画分格 · Manga Panels ✦

`demo/manga-panels/` · 卡通动画 Cartoons

## ✅ 58. 16-bit 像素 RPG · 16-bit Pixel RPG

`demo/pixel-rpg/` · 电子游戏 Games

## ✅ 59. 2.5D 像素 · 2.5D Pixel Art

`demo/hd-2d/` · 电子游戏 Games

## ✅ 60. 微游戏快闪 · Microgame Frenzy

`demo/microgame/` · 电子游戏 Games

## ✅ 61. 节奏综艺 · Rhythm Game Show

`demo/game-show/` · 电子游戏 Games

## ✅ 62. CRT 字符终端 · CRT ASCII Terminal

`demo/ascii-crt/` · 胶片录像 Film & Tape

## ✅ 63. 1920s 默片 · 1920s Silent Film

`demo/silent-film/` · 胶片录像 Film & Tape

## ✅ 64. 后室录像带 · Liminal Found Footage

`demo/backrooms/` · 胶片录像 Film & Tape

## ✅ 65. 胶片直刻 · Scratch Film

`demo/scratch-film/` · 胶片录像 Film & Tape

## ✅ 66. 双重曝光 · Double Exposure

`demo/double-exposure/` · 胶片录像 Film & Tape

## ✅ 67. 暗色科技发布 · Dark Tech Keynote

`demo/dark-keynote/` · 屏幕界面 Screens & Interfaces

## ✅ 68. 像素小人录屏 · Mascot Screencast

`demo/living-screencast/` · 屏幕界面 Screens & Interfaces

## ✅ 69. 科幻全息界面 · Sci-fi Hologram HUD

`demo/hologram-hud/` · 屏幕界面 Screens & Interfaces

## ✅ 70. 桌面卡片穿梭 · Tabletop App Flythrough

`demo/desktop-flythrough/` · 屏幕界面 Screens & Interfaces

## ✅ 71. 表格动画 · Spreadsheet Film

`demo/spreadsheet/` · 屏幕界面 Screens & Interfaces

## ✅ 72. 1-bit 点阵 · 1-bit Dither

`demo/one-bit-dither/` · 屏幕界面 Screens & Interfaces

## ✅ 73. 电路板 · Circuit Board

`demo/circuit-board/` · 发光线条 Light & Lines

## ✅ 74. 萤火光点 · Firefly Pointillism

`demo/firefly-pointillism/` · 发光线条 Light & Lines

## ✅ 75. 流场风线 · Flow-field Wind Lines

`demo/flow-field/` · 发光线条 Light & Lines

## ✅ 76. 示波器数学 · Oscilloscope Math

`demo/oscilloscope-math/` · 发光线条 Light & Lines

## ✅ 77. 霓虹灯管 · Neon Tubes

`demo/neon-tubes/` · 发光线条 Light & Lines

## ✅ 78. 积木玩具 · Brick Toy

`demo/brick-toy/` · 立体微缩 3D & Miniature

## ✅ 79. 纸片立体书 · Paper Pop-up Book

`demo/paper-popup/` · 立体微缩 3D & Miniature

## ✅ 80. 移轴微缩 · Tilt-Shift Miniature

`demo/tilt-shift/` · 立体微缩 3D & Miniature

## ✅ 81. 低多边形等距 · Low-poly Isometric Island

`demo/lowpoly-island/` · 立体微缩 3D & Miniature

## ✅ 82. 玻璃质感产品 · Glass Product Render

`demo/glass-product/` · 立体微缩 3D & Miniature

## ✅ 83. 孟菲斯微缩景观 · Memphis Diorama

`demo/memphis-diorama/` · 立体微缩 3D & Miniature

## ✅ 84. 等距小人场景 · Isometric People Scene

`demo/isometric-picture-book/` · 立体微缩 3D & Miniature

## ✅ 85. 蜡笔立体世界 · Crayon World 3D

`demo/crayon-world/` · 立体微缩 3D & Miniature

## ✅ 86. 卫星简报 · Satellite Briefing

`demo/satellite-briefing/` · 仪器实证 Instruments & Evidence

## ✅ 87. 工程简报板 · Engineering Briefing Board

`demo/briefing-board/` · 仪器实证 Instruments & Evidence

## ✅ 88. 点云测绘 · LiDAR Survey

`demo/lidar-survey/` · 仪器实证 Instruments & Evidence

## ✅ 89. 显微镜下 · Under the Microscope

`demo/microscope/` · 仪器实证 Instruments & Evidence

## ✅ 90. 档案看片台 · Archive Light Table

`demo/archive-lighttable/` · 仪器实证 Instruments & Evidence

## ✅ 91. 安检 X 光 · Security X-ray

`demo/security-xray/` · 仪器实证 Instruments & Evidence

## ✅ 92. 雷达扫描纪录片 · Radar Sweep Documentary

`demo/dark-documentary/` · 仪器实证 Instruments & Evidence

## ✅ 93. 热成像 · Thermal Camera

`demo/thermal-camera/` · 仪器实证 Instruments & Evidence

## ✅ 94. 数据叙事 · Data Storytelling

`demo/dataviz/` · 数据地图 Data & Maps

## ✅ 95. 白模投影 · Projection-Mapped Model

`demo/white-model/` · 数据地图 Data & Maps

## ✅ 96. 数据实物化 · Data Physicalization

`demo/data-physical/` · 数据地图 Data & Maps

## ✅ 97. 地铁线路图 · Transit Map

`demo/transit-map/` · 数据地图 Data & Maps

## ✅ 98. 立体地图解说 · 3D Map Explainer

`demo/map-explainer/` · 数据地图 Data & Maps

## ✅ 99. 小人模拟实验 · Blob Simulation

`demo/pip-simulation/` · 数据地图 Data & Maps

