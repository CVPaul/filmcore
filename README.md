# 影核 · Filmcore

**给 AI agent 用的电影帧渲染器，并且会从自己的错误里变好。**
不需要 GPU，不需要视频模型，不需要任何素材。

两半，一个环：

- **渲染器**：把用代码搭的场景变成确定性 PNG 帧（每帧 2–4 秒）。
- **服务**：把每一次失败变成下一次任务执行前必跑的检查，所以同一个 bug 不会由两个不同的会话各踩一遍。

关于"自我改进"到底是什么、以及它刻意不是什么，见 [docs/rsi.md](docs/rsi.md)。

## 作为服务运行

```bash
npm run service            # http://127.0.0.1:4319
```

打开 http://127.0.0.1:4319/ 就是一个页面：提任务、看帧、给反馈、批准技能草稿。
页面没有构建步骤，就是 `service/ui.html` 一个文件，改完刷新即可。

| 接口 | 作用 |
|---|---|
| `POST /tasks` | `{brief}` 交给 Claude Code 去做；或 `{pipe, set, times}` 直接提交 |
| `GET /tasks/:id` | 产物、像素统计、违规、agent 自述与成本 |
| `POST /tasks/:id/feedback` | `{score, verdict, notes}` |
| `POST /tasks/:id/draft-skill` | 让 agent 把这次失败写成技能草稿 |
| `GET /approvals` `POST /approvals/:id` | 草稿列表；`{approve:true}` 才会生效 |
| `GET /skills` | 全部技能及其状态、触发次数、确认次数 |
| `GET /metrics` | 每日首次通过率、平均分、agent 成本、技能账 |

一个任务返回 `ok` 或 `violations`。违规不是警告，它就是任务没通过的原因，附带本该拦住它的技能和修法。

**没被人批准过的技能不会生效**——它只躺在 `.state/approvals.jsonl` 里，既不阻止任何人，也读不到给 agent 看。

## 作为 DSH 插件使用

```bash
dsh plugin --profile web add @xqli02/filmcore
```

然后在会话里：

```
filmcore_frame({ times: [0, 1.5, 3] })
```

帧落在 `out/frames/`。同一个时间点永远产出同一帧，逐字节一致——因为每一帧都是一个全新的 headless Chrome，不带上一帧的任何状态。

## 一个镜头是怎么做出来的

```
film/sets/<name>.pipe   Sculta：声明式几何（方盒、布尔、倒角、实例）
        |  filmcore_set
   film/sets/<name>.glb  16 KB，PBR 参数，水密
        |  web/stage.html   three.js：灯光、环境、运镜、色调映射
        |  filmcore_frame
   out/frames/t3.png     1280x720，集显上约 2 秒一帧
```

有两件事让这条路值得走。

**渲染很便宜，判断很贵。** 一帧两秒。真正花时间的是决定这一帧有没有表达出你想要的——所以循环是写 → 渲 → **看** → 改，"看"这一步不能省。搭这套东西时发现的每个 bug 在源码里都是隐形的，在图里一眼就能看见：Z-up 的模型放进 Y-up 的世界、金属没有东西可以反射、视口忘了设成 300×150。

**确定性才是重点。** 代码渲染的帧可复现，所以镜头可以按帧卡在音乐上。这是生成视频做不到的事。

## 环境要求

- Node 20+
- 装了 Chrome 或 Edge（无头运行，不弹窗）
- `ffmpeg` 用来把帧拼成影片——没有打包，渲帧也不需要它

## 已知局限

这是 0.2.0，包里带的场景是占位用的测试场，不是一个成品镜头。柱子偏暗，方尖碑顶部被画框切掉，红色点光源在碑身上像一块污渍。

音频还没处理。先写旁白再剪画面；反过来做的话，大部分代码渲染的短片都会难看到没法看。

## 为什么是插件而不是 MCP 服务

一个进程，一扇门，没有协议要同步。插件从 config 读 `root`，默认指向自己的包目录，然后 shell 出去调 `engine/`——所以整条流水线始终可以用手直接跑。

## 许可

MIT
