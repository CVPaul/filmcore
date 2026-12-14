# RSI 功能规格

这份文件描述的是 **Filmcore 的一个功能**，不是给某个 agent 的行为准则——
那是 [AGENTS.md](../AGENTS.md) 的事。

## 一句话

任务失败或人给出意见之后，系统起草一个新技能；人批准之后，这个技能变成下次任务
执行前必跑的检查。项目因此越用越好，而且是可测量的。

## 组成部分

| 部件 | 是什么 | 谁提供 |
|---|---|---|
| 工作 agent | Claude Code 2.1，在仓库里按 AGENTS.md 干活 | 现成的，不是我们写的 |
| 技能 | `.claude/skills/<slug>/` 下的 `SKILL.md` | agent 用它；人读它 |
| 检查 | 同一个目录下的 `check.mjs`，导出 `check(ctx)` | 服务机械地跑，失败即拦截 |
| 审核门 | `POST /approvals/:id` | **人**，当前阶段不可绕过 |
| 账本 | `.state/*.jsonl`，只追加 | 服务 |

一件知识，两个消费者：`SKILL.md` 让 agent 不再犯，`check.mjs` 让 agent 没法犯。
两者都在同一目录，Claude Code 直接就能读到，不需要额外的加载器。

## 一次完整循环

```
1. 人/上游 agent   POST /tasks {brief: "把方尖碑加高到 7.2，渲 t=3"}
2. 服务            claude -p 在仓库里干活（编辑、编译、渲帧）
3. 服务            编译产物 → 渲帧 → 跑全部有效检查
4. 返回            status=ok | violations，附带像素统计、成本、agent 自述
5. 人              POST /tasks/:id/feedback {score: 4, verdict: "accept"}
                   （不满意就 verdict:"revise"，notes 写清楚哪里不对）
6. 服务            POST /tasks/:id/draft-skill，或 feedback 里带 draft:true
                   → 让 agent 把这次的失败写成一份技能草稿
7. 人              GET /approvals 看草稿，POST /approvals/:id {approve:true}
8. 服务            写入 .claude/skills/<slug>/SKILL.md，状态记为 active
9. 下一次任务      这个技能自动参与检查
```

第 6 步产生的草稿**不会**进入 agent 的目录，只在 `.state/approvals.jsonl` 里躺着。
没被批准之前，它既不阻止任何人，也读不到给 agent 看。

## 为什么第一次必须有人

因为一次反馈是噪声。这句话是给未来的自己看的，也是给未来的评审者看的：

- 人会因为今天心情不同对同一张图打不同的分。
- agent 会把"我这次这么干成功了"总结成规则，而成功可能只是运气。
- 检查列表过拟合之后会开始拦截好作品，而这类失败通常很安静。

所以：**主动提出**由系统起草，**由人决定**是否生效。等这个循环跑过足够多次、
被批准的技能和指标的走向一致了，再谈放开哪一部分自动化。

## 接口

| 方法 | 路径 | 作用 |
|---|---|---|
| POST | `/tasks` | `{brief, model?, times?}` 让 agent 干活；或用 `{pipe, set, times}` 直接提交 |
| GET | `/tasks/:id` | 产物、像素统计、违规、agent 自述与成本 |
| POST | `/tasks/:id/feedback` | `{score, verdict, notes, draft?}` |
| POST | `/tasks/:id/draft-skill` | 把这次的第一条违规变成技能草稿 |
| GET | `/approvals` | 待审草稿列表 |
| GET | `/approvals/:id` | 草稿全文 |
| POST | `/approvals/:id` | `{approve: true}` 或 `{approve: false}` |
| GET | `/skills` | 全部技能、状态、触发与确认次数 |
| GET | `/metrics` | 每日首次通过率、平均分、成本、技能账 |

## 指标

**首次通过率**是唯一敢下的结论：任务越交越难，这个数字涨才算 RSI 真的在工作。

另外两个数同样要看：
- `costUsd`：每次 agent 调用都记在任务上。自我改进如果贵到不敢用，就等于没有。
- `skills.pending`：长期堆积说明审核门卡住了，那是个流程问题，不是技术问题。

## 边界

- **不是改权重。** 没有模型在训练。
- **不是自主创作。** 拍什么仍然由人定。
- **检查必须有失败的可能。** 一个从不触发的检查是成本，不是安全；停用是正常操作。
- **agent 不许改 `check.mjs` 让自己通过。** 这条写在 AGENTS.md 里，靠人看 diff 兜底。
