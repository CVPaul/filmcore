# 第三方内容与许可

## lemo-opuscar 的风格文档

`demo/styles/*.md` 是 [lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) 的
`styles/<folder>/STYLE.md`，作者 Lemomo（LemoLab / SecondFirst Pty Ltd）。

按该项目的 `REUSE.toml`，所有 `**.md` 文件采用 **CC-BY-NC-4.0**：

- **非商业** （NonCommercial）
- **署名** （Attribution）

这些文件**不进入本仓库**（见 `.gitignore`）。跑批器在需要时从上游抓取：

```bash
node demo/run.mjs --only impasto     # 缺文件时会提示先抓取
node scripts/fetch-styles.mjs        # 一次性抓全部 99 份
```

## 本仓库里的 demo 是什么关系

`demo/<folder>/` 下的 `scene.pipe`、`stage.html`、`frame.webp` **不是**上游的代码或图像。
它们是我们照着风格简报自己搭的场景、打的灯、渲的图。

但由于简报本身是 CC-BY-NC-4.0，这些 demo 应当被视为**该材料的非商业衍生学习记录**：

- 可以学习和内部使用
- 不要商用
- 分发时保留上面这条署名

Filmcore 自己的代码仍然是 MIT。这条限制只覆盖 `demo/` 目录。

## 上游的其他许可（供参考）

- 代码：MIT
- 影片字幕、海报、静帧：CC-BY-4.0，个别含第三方素材
- 字体：OFL-1.1
- 见上游 `LICENSE` 与 `REUSE.toml`

如果你打算把 `demo/` 里的东西商用，先自己去读一遍上游的许可，不要只信这份摘要。
