# 跑批报告：lemo-opuscar 风格试验

跑过 16 / 99 个风格。**通过 16，未通过 0。**

- 本批花费 **$38.52**，平均 **$2.41 / 个风格**
- 累计支出（含修 harness 前作废的尝试）**$45.36**，其中作废 $6.84
- 机器时间 **76 分钟**，平均 **286 秒 / 个**
- 剩余 83 个，按实测单价估算 **$200**、**6.6 小时**

## 逐项

| # | 风格 | 品类 | 结果 | 秒 | 成本 | 检查捕获 |
|---|---|---|---|---|---|---|
| 4 | 城市交响曲 `city-symphony` | 剪辑纪实 Edit & Documentary | ✅ ok | 226 | $1.60 | — |
| 10 | 水彩笔刷 `watercolor` | 绘画插画 Painting & Illustration | ✅ ok | 186 | $1.45 | — |
| 11 | 油画厚涂 `impasto` | 绘画插画 Painting & Illustration | ✅ ok | 231 | $2.18 | — |
| 15 | 白板讲解 `whiteboard` | 速写板书 Sketch & Board | ✅ ok | 421 | $2.30 | — |
| 16 | 黑板粉笔 `chalkboard` | 速写板书 Sketch & Board | ✅ ok | 301 | $2.06 | — |
| 23 | 浮世绘 `ukiyoe` | 传统工艺 Traditional Crafts | ✅ ok | 401 | $3.27 | — |
| 30 | 木刻版画 `woodcut` | 印刷版画 Print & Printmaking | ✅ ok | 492 | $3.15 | — |
| 40 | 包豪斯几何 `bauhaus-shapes` | 平面排版 Graphic & Type | ✅ ok | 201 | $1.19 | — |
| 44 | 工程蓝图 `blueprint` | 线稿图解 Line Diagrams | ✅ ok | 336 | $3.32 | — |
| 53 | 80 年代赛璐璐动画 `cel-anime-80s` | 卡通动画 Cartoons | ✅ ok | 446 | $5.63 | — |
| 58 | 16-bit 像素 RPG `pixel-rpg` | 电子游戏 Games | ✅ ok | 291 | $2.70 | — |
| 63 | 1920s 默片 `silent-film` | 胶片录像 Film & Tape | ✅ ok | 95 | $0.46 | — |
| 69 | 科幻全息界面 `hologram-hud` | 屏幕界面 Screens & Interfaces | ✅ ok | 185 | $1.50 | — |
| 77 | 霓虹灯管 `neon-tubes` | 发光线条 Light & Lines | ✅ ok | 316 | $4.10 | — |
| 81 | 低多边形等距 `lowpoly-island` | 立体微缩 3D & Miniature | ✅ ok | 201 | $1.58 | — |
| 89 | 显微镜下 `microscope` | 仪器实证 Instruments & Evidence | ✅ ok | 251 | $2.02 | — |

## 失败的模式

这一批没有失败项。

## 这批证明了什么

- 检查会在真实产物上误伤：`thin-axis` 第一版一次拦掉 impasto 的 10 个合法部件，现已收窄规则并锁成测试。
- 二维风格够得着：`whiteboard` 用 canvas 层在三维舞台里画出真实白板静帧。
- 成本是可预测的：单价稳定在 $2 上下，主要随 agent 轮数波动，与品类无关。
