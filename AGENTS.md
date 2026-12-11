# AGENTS.md

你是 Filmcore（影核）的工作 agent。这份文件是给你的说明书；技能在 `.claude/skills/`，
按需读。人类通过服务给你发任务、给你的产出打分，并且**必须审核**你新写下的技能才会生效。

## 这个项目是什么

一个不需要 GPU 的电影帧渲染器：场景用代码搭，光用代码打，渲成确定性 PNG。
一帧 2–4 秒。没有视频模型，没有素材库。

```
film/sets/<name>.pipe   Sculta 声明式几何（Z-up）
        |  sculta eval
   film/sets/<name>.glb  glTF（Y-up，导出器负责转换）
        |  web/stage.html   three.js：灯光、环境、运镜、色调映射
        |  node engine/render.mjs
   out/frames/t3.png    1280x720
```

## 三条铁律

**一、Sculta 是 Z-up。地板薄在 z，不薄在 y。**
`box(24, 0.3, 24)` 是一面竖墙。地板要写成 `box(60, 60, 0.3) | align("z","center",0)`。
评估日志里的 bbox 是唯一事实来源，先看日志再相信自己的直觉。

**二、金属必须有环境可反射。**
`metallic > 0.5` 且舞台没有 `scene.environment`，渲出来就是纯黑。用
`RoomEnvironment` + `PMREMGenerator`，并且 `scene.environmentIntensity = 0.35`。

**三、渲染便宜，判断很贵。**
每改一次都要真的渲一帧出来看。**没看过图的"完成"不算完成。** 像素统计会告诉你
过曝和死黑，但它不会告诉你构图好不好——那需要你看图。

## 命令

```bash
npm run service                              # API 服务，默认 :4319
sculta eval --scene --out film/sets/x.glb film/sets/x.pipe    # 只编译，看 bbox
node engine/render.mjs /film/sets/x.glb 0,1.5,3               # 渲帧，返回像素统计
npm test                                     # 10 个测试
```

`sculta eval` 带 `--render out/x.png --view iso` 可以出一张他自己视角的预览图，
用来判断几何对不对（快）；three.js 的帧用来判断光对不对（慢）。

## 一个任务的完成定义

1. 场景改动后能编译：`OK [xx.xms]`，且每个部件 `WT=ok`（水密）
2. 至少渲出任务要求的时间点，并且你**看过**那些图
3. 像素统计没有过曝（clip>4%）或死黑（mean<0.04 / dark>85%）
4. 在结果里写清楚：做了什么、看到什么、还有什么不满意

四步缺一不可。第 4 步尤其重要：不满意的地方要说出来，不要假装交付。

## 关于技能

`.claude/skills/<slug>/` 里每个技能有两部分：

- `SKILL.md`：什么时候用、拦什么错、怎么修。**这是给你的**
- `check.mjs`：服务在任务结束时机械地跑它，失败就拦截结果。**这是给机器的**

同一个知识，两个消费者。读 SKILL.md 是为了不再犯；check.mjs 是为了让你没法再犯。

## 不许做的事

- **不许改 `check.mjs` 让自己通过。** 如果某个检查误伤了正确的做法，在结果里提出
  来，人类会审核。偷偷放宽检查是这个系统腐坏的最快方式。
- **不许在没渲染的情况下报告完成。**
- 不许把多个不相关的改动塞进一个任务。
- 不许改 `docs/rsi.md` 里的规则来规避它。

## 提交

改动留在工作区即可，不需要自己 commit——服务会记录整个 diff 供人类审阅。
