# Probabilistic Machine Learning · 概率机器学习知识库

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Obsidian](https://img.shields.io/badge/Obsidian-graph-purple.svg)](98_环境配置/README.md)

基于 Kevin P. Murphy《**Probabilistic Machine Learning**》的学习脉络，把「一篇笔记一个知识点」组织成可检索、可协作的**跨块知识地图**：先打理论基础，再走向线性模型与深度网络。

> 本仓库**不是**原著的复制或翻译，而是阅读后的理解、整理与再组织。图表与原文表述请回归原书。

---

## Why this repo

- **跨块关联优先**：关心线性代数、概率、优化、模型之间如何咬合，而不是单块内部的每一条密边。  
- **全局图谱宜疏**：Folders to Graph 补丁（`1.2.0+layered.*`）固定放射布局，卷 → 主题 → 课夹骨架清晰可读。  
- **块内容可独立演进**：主题正文以 **submodule** 接入组织下的独立仓（样板：[Linear_Algebra](https://github.com/XXZY0626/Linear_Algebra)），内容统一更新，阅读配置与块仓分治。

## Features

| 能力 | 说明 |
| --- | --- |
| 分卷骨架 | `1_Theoretical_Basics` → `2_Linear_Model` → `3_Deep_Neural_Network` |
| 双文件样板 | 主题内 md 讲理论、ipynb 做实验（见 Linear_Algebra） |
| 疏网全局图 | 透明 `notebooks`、隐藏元文件；排除工程夹与 submodule 内 `tool/` |
| 环境可复现 | [98_环境配置](98_环境配置/README.md) 插件清单、验收与补丁说明 |
| 悬停关联 | 图谱上悬停知识点可临时揭示双向链接邻居 |

## Architecture：主仓 vs 块仓

```
Probabilistic_Machine_Learning/          ← 打开此根 = 主 vault（疏网）
├── 概率机器学习导论.md
├── 1_Theoretical_Basics/
│   └── Linear_Algebra/                  ← submodule → 组织仓 Linear_Algebra
├── 2_Linear_Model/ …
├── tool/Obsidian全局图谱插件工具/         ← layered.* 全局补丁（仅主仓）
└── 98_环境配置/
```

| | **本仓库（主项目）** | **块仓库（如 Linear_Algebra）** |
| --- | --- | --- |
| 目标 | 跨块路径与关联 | 单块内部讲透 |
| 正文 / 代码 | 经 submodule **同源** | **同源** |
| 关联与图谱 | 宜疏；`layered.*` | 可密；`block.*`；单独打开块目录为 vault |
| Obsidian | 本仓根 `.obsidian/` | 块仓根 `.obsidian/`（不入库） |

**内容改一处（块仓 push）→ 主仓更新 submodule 指针。**  
**图谱/插件改一边，不会自动改另一边。**

## Quick Start

```bash
git clone --recurse-submodules https://github.com/XXZY0626/Probabilistic_Machine_Learning.git
cd Probabilistic_Machine_Learning
# 若已 clone 未拉子模块：
git submodule update --init --recursive
```

1. Obsidian「打开本地仓库文件夹」选中**本仓库根目录**。  
2. 信任作者并启用社区插件（见 [98_环境配置/README.md](98_环境配置/README.md)）。  
3. `Ctrl + G` 打开全局图谱：中心「概率机器学习」→ 蓝色分卷 → 绿色主题 → 课夹（红/蓝/绿/橙由入库的 Folders to Graph 补丁 + `.obsidian/plugins/folders2graph/data.json` 决定；**不**依赖本机 `graph.json` 缩放）。  
4. 不要点 Folders to Graph「更新」。补丁开发见 [`tool/Obsidian全局图谱插件工具/`](tool/Obsidian全局图谱插件工具/README.md)。验收对照见 [98_环境配置/图谱验收说明.md](98_环境配置/图谱验收说明.md)。

## Status

| 区域 | 状态 |
| --- | --- |
| 导论与阅读配置 | 可用 |
| `Linear_Algebra` submodule | 已接入；块内正文在块仓维护 |
| 其他理论基础主题 | 骨架占位，正文待推进 |
| `2_` / `3_` 卷 | 骨架 |

## Related projects

- [Linear_Algebra](https://github.com/XXZY0626/Linear_Algebra) — 线性代数块（密网阅读请打开该仓本身）  

## Documentation

- [概率机器学习导论.md](概率机器学习导论.md) — 学科视角与分卷说明  
- [98_环境配置/README.md](98_环境配置/README.md) — 插件、图谱验收、submodule  
- [98_环境配置/知识库组织规范.md](98_环境配置/知识库组织规范.md) — 讲解框架与显隐口径  
- [CONTRIBUTING.md](CONTRIBUTING.md) — 协作约定  

## License

以仓库内 LICENSE / 各 submodule 自带许可为准。块仓样板为 MIT；引用 Murphy 原著与 MIT OCW 时请遵循其条款并注明来源。
