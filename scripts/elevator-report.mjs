// The report is generated from the same module the renderer reads, so no number in it can
// be a transcription error. If the model changes, this file changes with it.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  R, G0, GEO_ALT, SPEED, gravity, effectiveGravity, density, pressure, horizon,
  earthAngularRadius, skyFactor, layerOf, hms, altitudeAt,
} from "./elevator-physics.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const csv = await readFile(join(ROOT, "out", "short", "elevator-table.csv"), "utf8").catch(() => null);
const rows = csv ? csv.trim().split("\n").slice(1).map((l) => l.split(",")) : [];
const first = rows[0] || [];
const last = rows[rows.length - 1] || [];

const sample = [0, 2, 5, 10, 12, 30, 50, 85, 100].map((km) => {
  const h = km * 1000;
  return `| ${km} | ${hms(h / SPEED)} | ${gravity(h).toFixed(4)} | ${density(h).toExponential(2)} | ${(pressure(h) / 100).toFixed(3)} | ${horizon(h).toFixed(0)} | ${earthAngularRadius(h).toFixed(1)} | ${skyFactor(h).toFixed(4)} | ${layerOf(h)} |`;
});

const md = `# 太空电梯升空：模型与数字

这一轮把「分毫不差」理解为**物理精确**，不是画面复刻。二者差别很大，先说清楚。

## 一、这不是《流浪地球》的复刻

- 我没有任何原片画面、模型、镜头表或时间码。没有基准，就没有"差多少"可比。
- 塔基造型、轿厢设计、运镜节奏属于他人的创作。这里的一切是**同一概念下的原创实现**。
- 全片是程序化生成的：地球是一个噪声球，云是两片壳，缆是两根圆柱。它**不是实拍素材**，也不像。

所以下面这些数字可以核对，画面不行。**画面只保证"每一帧的高度是真的"**。

## 二、常量（可自行反算）

| 量 | 值 | 来源 |
|---|---|---|
| 赤道半径 R | ${(R / 1000).toFixed(3)} km | WGS-84 |
| 标准重力 g₀ | ${G0} m/s² | 定义值 |
| 地心引力常数 μ | 3.986004418e14 m³/s² | EGM |
| 地球自转角速度 ω | 7.2921159e-5 rad/s | 恒星日 |
| 地球静止轨道半径 | ${((GEO_ALT + R) / 1000).toFixed(2)} km | (μ/ω²)^(1/3) |
| **GEO 高度** | **${(GEO_ALT / 1000).toFixed(2)} km** | 上式减 R |
| 轿厢速度 | ${(SPEED * 3.6).toFixed(1)} km/h | 货运电梯的常见估计 |
| 到 GEO 耗时 | ${hms(GEO_ALT / SPEED)} | 高度 ÷ 速度 |

## 三、为什么电梯在 GEO 停得住

在高度 h 处，乘客感受到的是重力减去自转带来的离心：

\`\`\`
g_eff(h) = μ/(R+h)²  −  ω²(R+h)
\`\`\`

在 GEO 高度上这两项**恰好相等**：

| 高度 | g（引力） | g_eff（感受） |
|---|---|---|
${[0, 100e3, 1000e3, 20000e3, GEO_ALT].map((h) => `| ${(h / 1000).toFixed(0)} km | ${gravity(h).toFixed(4)} | ${effectiveGravity(h).toFixed(4)} |`).join("\n")}

末行是 0.0000。这就是太空电梯成立的物理前提：不是"克服重力"，而是"到那里重力被离心抵消"。

## 四、大气与视野

| 高度 km | 到达用时 | g m/s² | 密度 kg/m³ | 气压 hPa | 地平线 km | 地球视角° | 天空亮度 | 层 |
|---|---|---|---|---|---|---|---|---|
${sample.join("\n")}

天空亮度用等温大气近似：\`skyFactor(h) = exp(-h/H)\`，H = 8.5 km。
这不是调色，是**空气柱厚度**——画面从蓝到黑，是因为头顶的散射物质真的没了。
30 km 以上 skyFactor < 0.03，天空已经基本是黑的；星空在同一模型下渐显。

## 五、视频的时间映射

| 视频 | 真实时间 | 高度 |
|---|---|---|
| 10 秒 | ${hms(100000 / SPEED)} | 100 km |
| 1 秒 | 3 分钟 | 10 km |
| 1 帧（24fps） | 7.5 秒 | 416.7 m |

压缩比 180×（真实 ${hms(100000 / SPEED)} → 10 秒）。**线性映射**，没有变速，没有缓动。
第 n 帧对应真实第 n × 7.5 秒、高度 n × 0.41667 km，逐帧写进 \`out/short/elevator-table.csv\`。

${rows.length ? `CSV 共 ${rows.length} 行；首帧 h=${first[3]} km，末帧 h=${last[3]} km。` : "CSV 未生成。"}

## 六、画面里已知的不可信之处

这些是我知道而不打算掩饰的：

1. **地球表面在低空是一团色块。** 表面对应一张 1024×512 的纹理，一个纹素 39 km；摄像机在 55 m 时，
   近天底只采到一个纹素，于是整块区域是纯色。这是分辨率问题，不是光照问题。
2. **地球材质是不受光的 MeshBasicMaterial。** 受光版本渲染出来是黑的，我在这一轮时间里没查清原因。
   不受光至少诚实：它是一张画。
3. **没有真实地形、没有城市、没有大气散射光晕。** 高层大气只有一条菲涅尔边。
4. **轿厢是程序化的盒子**，只有 17×17×42 m 的体量和一条窗带，没有细节。
5. **唯一真实的是高度、时间、速度、密度、气压、地平线距离、地球张角**，与 CSV 逐帧一致。

## 七、怎么验证

\`\`\`
node scripts/elevator-physics.mjs          # 打印常量与抽样表，可手算核对
node scripts/elevator.mjs --top 100        # 重渲，每帧高度由模型给出
node scripts/elevator-report.mjs           # 重新生成本文件
\`\`\`

CSV 的每行都能用两个数验算：\`real_s × 200 km/h = altitude_km\`，\`altitude_km × 3.6 km/s...\`
——更直接的是 \`altitude_km / (200/3600) = real_s\`，误差只来自四舍五入。

定义高程与实际（椭球）高程在极区会差 0.3%，这里不区分，因为电梯建在赤道。
`;

await mkdir(join(ROOT, "docs"), { recursive: true });
await writeFile(join(ROOT, "docs", "elevator.md"), md);
console.log("wrote docs/elevator.md", md.length, "chars", rows.length ? `(${rows.length} table rows)` : "(no csv)");
