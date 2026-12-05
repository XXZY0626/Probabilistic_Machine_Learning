# Folders to Graph 补丁：1.2.0+layered.23

- 上游插件：[Folders to Graph](https://github.com/ratibus11/folders2graph)，MIT 协议
- 上游版本：1.2.0（2026-06-13 发布）
- 补丁日期：2026-12-05（`.23`）；布局核心定型于 2026-12-04（`.16`）

> **本仓库中的位置**：开发用主副本在 `tool/Obsidian全局图谱插件工具/`（改代码在这里改），分发副本在 `98_环境配置/plugins-custom/folders2graph/`。两处内容应保持一致；`apply.py` 会自动向上查找含 `.obsidian` 的目录作为仓库根，所以在任一处执行都能正确写入插件目录。

## 修改历史

| 版本 | 日期 | 改了什么 |
| --- | --- | --- |
| `1.2.0+layered.1` → `layered.9` | 2026-12-03 | 层级着色、根节点命名、固定节点；逐步加入放射状布局、多圈分圈、扇区约束、外推、同环限距、悬停显示关联笔记、标签淡出 |
| `1.2.0+layered.10` ~ `layered.15` | 2026-12-04 | 扇区逐对压缩（相邻不串区）；修复外推从未执行、夹缝环、深层扇角越界；`textFadeMultiplier=-0.5`；双膨胀压测通过 |
| `1.2.0+layered.16` | 2026-12-04 | 重写分圈算法：每圈角度用动态规划挑选，与里两圈 / 同圈相邻扇区错位、标签不相撞；笔记与中节点分带、不再外推；悬停不改缩放、120ms 触发、移开即恢复；节点固定地址，展开 / 收起 / 悬停都不动已有节点 |
| `1.2.0+layered.17` | 2026-12-05 | **`transparentFolders`**：列出的文件夹不建图谱节点，子挂到最近非透明祖先（PML：藏 `…/Linear_Algebra/notebooks`，仍显两门课）；**`hidePathPatterns`**：glob 匹配的笔记默认不进图谱（如 `**/README.md`、`**/*目录.md`、`**/*串联.md`）；深度着色跳过透明路径段 |
| `1.2.0+layered.18` | 2026-12-05 | `hidePathPatterns` 匹配兼容节点 id **带/不带 `.md`**；配置侧默认再藏协作元文件 `CONTRIBUTING` / `TASK_STATE` / `AGENTS` / `LICENSE`（导论等知识入口仍显示） |
| `1.2.0+layered.19` | 2026-12-05 | 孤立/根级笔记外圈起始角相对大节点**错开半格**（仅 1 个大节点时约 180°），避免导论与 `1_Theoretical_Basics` 共线 |
| `1.2.0+layered.20` | 2026-12-05 | **需求**：实机展开后 MIT 课夹长标签与邻主题（Probability 等）重叠。**改动**：`radialLabelWidth` 标签碰撞宽度；环容量余量加大；PML `data.json` 加大 `radialArcGap`/`radialRingGap`/`radialLevels`，课内知识点默认折叠。**验收**：`test_patch.js` 73 项；实机课夹与邻绿主题标签不再叠在一起 |
| `1.2.0+layered.21` | 2026-12-05 | **需求**：实机图中 `Linear_Algebra` 两门 MIT 课夹偏到邻主题 `Optimization_Theory` 一侧，会挤占后者未来网络角。**改动**：深度≥3 的**文件夹**子节点锁在父主题 Voronoi 子扇区；笔记仍走整扇区以免密图压测叠点。**验收**：`test_patch.js` 76 项（含课夹更近 LA 而非 Opt）；重载后两门课应贴在 `Linear_Algebra` 周围 |
| `1.2.0+layered.22` | 2026-12-05 | **需求**：课夹已贴 LA，但课下灰知识点仍漂向 Opt。**改动**：父扇区够宽时知识点同样 Voronoi 锁定（贴所属课夹）；过窄回退整扇区保密图压测。**验收**：`test_patch.js` 79 项（知识点更近 LA / 所属课）；重载后灰节点应落在两门课附近 |
| **`1.2.0+layered.23`（当前）** | 2026-12-05 | **需求**：实机几乎看不出 .21/.22 变化；导论夹在 Prob/Stat 未来扩张带。**改动**：非对称留白（空邻主题多留角）+ 收紧半角；课夹下知识点一律锁锥；根级 `rest` 落在深度≤2 最大角空隙。**验收**：`test_patch.js` 84 项（含 PML 同构角度诊断）；**须禁用/启用插件或重启 Obsidian** 后重载图谱 |

## 为什么改

本仓库的图谱按「中心点 → 大节点 → 中节点 →（课程夹）→ 知识点」分层。相对官方版，补丁解决：

1. 只能给**所有**文件夹节点设同一个颜色，分不出层级。
2. 没有给仓库根节点起名字的选项。
3. 布局由引力算法随机决定，节点四散且展开时会移动。
4. 悬停时看不到被折叠的关联笔记。
5. （`.17`）主题内部常有「包装夹」`notebooks/` 与介绍/目录/串联类 md：需要**藏夹显子**与**按文件名模式隐藏**，不能整夹 `exclude`（否则知识点一起消失）。

这是对官方发布包做的补丁，不是从源码建立的分支。改动集中在 `patch-methods.js`（类方法）与 `apply.py` 里对注入器的拼接；由 `apply.py` 写入 `.obsidian/plugins/folders2graph/main.js`。

## 改了什么

| 改动 | 效果 |
| --- | --- |
| 文件夹节点按深度取色 | 根 / 第一层 / 第二层 / 更深，分别取色；深度计算**跳过** `transparentFolders` 路径段 |
| 根节点显示名称 | 显示指定文字，而不是 `/` |
| 放射状布局（固定地址） | 按全量节点算一次位置；展开 / 收起 / 悬停都不移动已有节点 |
| 扇区 + 分带 + 错位 | 大节点等分圆周；中节点与笔记分带；相邻圈动态规划错位 |
| 悬停显示关联笔记 | 停留一小段时间后临时显示被折叠的双向关联笔记；移开恢复；不改缩放 |
| 透明文件夹（`.17`） | 指定夹不建节点，子挂到上级（藏 `notebooks`、显课程夹） |
| 路径模式隐藏（`.17`） | glob 匹配的笔记默认不进图（介绍 / 目录 / 串联） |
| 根级笔记错角（`.19`） | 外圈孤立/根级笔记相对大节点起始角错开半格，稀疏图不共线 |
| 长标签疏距（`.20`） | `radialLabelWidth` + 更大环余量；配合更大 arc/ring 参数减轻课名重叠 |

### 颜色和名称

从 `.obsidian/plugins/folders2graph/data.json` 读取：

| 字段 | 对应的节点 | 本仓库的值 |
| --- | --- | --- |
| `rootNodeColor` | 仓库根节点（中心点） | `#d64545` 红 |
| `layerNodeColor` | 第一层文件夹（大节点） | `#2f7cf6` 蓝 |
| `subjectNodeColor` | 第二层文件夹（中节点） | `#1a9e5c` 绿 |
| `smallNodeColor` | 第三层及更深的文件夹（小节点） | `#f0a020` 橙 |
| `rootNodeLabel` | 根节点显示的文字 | `概率机器学习` |

某个字段没写时，回退到官方的 `nodeColor`。普通笔记节点的颜色不受影响。

### 透明文件夹与路径隐藏（`.17`）

| 字段 | 含义 | 本仓库的值 |
| --- | --- | --- |
| `transparentFolders` | 这些文件夹**不建**图谱节点；其子节点的父改为最近的非透明祖先 | `["1_Theoretical_Basics/Linear_Algebra/notebooks"]` |
| `hidePathPatterns` | glob（`*` / `**`）匹配的**笔记路径**默认不进图谱（不是折叠；打开文件仍可跳转）；匹配时兼容有无 `.md` | `["**/README.md", "**/*目录.md", "**/*串联.md", "**/CONTRIBUTING.md", "**/TASK_STATE.md", "**/AGENTS.md", "**/LICENSE.md"]` |

说明：

- **不要**把需要「藏夹显子」的路径放进 `folderFilterList`（exclude）：整夹排除会连子文件一起消失。
- `folderFilterList` 仍用于真正不要出现的工程夹：根级 `tool`、`98_环境配置`，以及 submodule 内 `1_Theoretical_Basics/Linear_Algebra/tool`（块内密网补丁源码）、`src`/`assets`/`references`、`.venv` 等。根级 `tool` **不会**自动排除块内同名路径，须单独写全路径。
- 个别路径仍可用 `hiddenNodes` 兜底（本仓库：根导论 `概率机器学习导论.md`）。
- 讲解框架与显隐口径见仓库 [`98_环境配置/知识库组织规范.md`](../../98_环境配置/知识库组织规范.md)。

### 放射状布局

| 字段 | 含义 | 本仓库的值 |
| --- | --- | --- |
| `radialLayout` | 是否启用 | `true` |
| `radialLevels` | 各层相对父节点的距离 | `[0, 500, 300, 180, 130]` |
| `radialArcGap` | 同一圈相邻节点最小弧长（默认 160） | `220` |
| `radialRingGap` | 相邻两圈径向间距（默认 96） | `130` |
| `radialLabelWidth` | 标签碰撞宽度（默认 `arcGap×1.75`） | `320` |

排布要点：固定地址；大节点等分圆周；扇区按后代数平方根分配且相邻不串区；中节点与笔记分带；每圈动态规划错位；悬停期间不改缩放。`radialLayout=false` 时可用 `pinnedDepths` 只固定骨架。

### 悬停显示关联笔记

| 字段 | 含义 | 本仓库的值 |
| --- | --- | --- |
| `hoverReveal` | 是否启用 | `true` |
| `hoverRevealDelay` | 停留多少毫秒才触发（默认 120） | `120` |

放行用注入器临时集合，**不改动** `hiddenNodes`，不会把悬停状态写进设置。

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `upstream/main.js` | 官方 1.2.0 原版。SHA-256：`0be1783429f30642c049161b28196be6b1ab9697f20fb00655bf18483aff8e61` |
| `patch-methods.js` | 补丁方法源码（布局、固定、悬停、深度） |
| `apply.py` | 核对原版 → 拼接 → 写入插件目录（自动找 vault 根） |
| `test_patch.js` | 生成后的 `main.js` 整包测试（含 `.17` 合成 PML 结构） |
| `preview.js` + `preview.template.html` | 可选：生成布局对比 HTML（输出路径自定，本仓库不强制提交预览页） |
| 仓库 `.obsidian/plugins/folders2graph/main.js` | 生成结果，Obsidian 实际加载 |

> 早期在 `test` 原型库做过的真实窗口截图与压测说明，保留在工作区 `test/98_环境配置/`；本仓库以 `test_patch.js` + 下文验收步骤为准。需要可视化对比时，对生成后的 `main.js` 自行跑 `preview.js`。

## 用法

```bash
# 在本目录或 98_环境配置/plugins-custom/folders2graph/ 均可
python apply.py                 # 生成修改版，写入 .obsidian/plugins/folders2graph/
python apply.py --check         # 核对插件目录 main.js 是否与预期一致
python apply.py --restore       # 还原为官方原版
python apply.py --out 文件路径   # 只生成到指定文件

node test_patch.js <生成的 main.js>   # 跑全部测试（默认还会用 F:/Product/test 做布局回归；.17 另有合成 PML 用例）
```

两道保护：原版 SHA-256 必须是官方 1.2.0；每条替换恰好命中 1 处。

改完后请同步：本目录 ↔ `98_环境配置/plugins-custom/folders2graph/`，并更新 `98_环境配置/plugins.lock.json` 的 SHA-256。

## 验证记录

**2026-12-05（`1.2.0+layered.23`）**

- 需求：.21/.22 实机观感弱（LA 与 Opt 相邻）；导论落在 Prob/Stat 外扩带。
- 改动：非对称锥 + TIGHT≈0.6；深度≥3 课夹下知识点一律锁锥；`rest` 最大角空隙。
- 安全自检：仅改布局几何；无网络/`eval`；上游 SHA 仍为官方 1.2.0 `0be17834…`；`apply.py --check` OK；测试 84/84。
- 验收：PML 同构用例中课夹贴 LA 且不侵占 Opt 半隙；导论距 Prob/Stat ≥40°。交件前已跑诊断；**请禁用/启用 Folders to Graph 或重启 Obsidian** 后再看全局图谱。

**2026-12-05（`1.2.0+layered.22`）**

- 需求：课夹已锁在 LA，但课下知识点仍漂到 Opt 一侧。
- 改动：父 Voronoi 够宽时知识点与课夹同锁；过窄回退整扇区。
- 安全自检：仅改布局几何；无网络/`eval`；上游 SHA 仍为官方 1.2.0 `0be17834…`；`apply.py --check` OK；测试 79/79。
- 验收：知识点更近 LA 且更近所属课夹；实机重载后灰节点应贴两门 MIT。

**2026-12-05（`1.2.0+layered.21`）**

- 需求：`Linear_Algebra` 下两门 MIT 课夹落在靠近 `Optimization_Theory` 的方位，侵占邻主题未来展开空间。
- 改动：深度≥3 文件夹子节点按父节点兄弟间隙做 Voronoi 子扇区放置；笔记仍整扇区排布。
- 安全自检：仅改布局几何；无网络/`eval`；不读无关文件；上游 `upstream/main.js` SHA 仍为官方 1.2.0 `0be17834…`；`apply.py --check` OK；测试 76/76。
- 验收：合成用例中 MIT_A/B 距 LA 远小于距 Opt；实机重载后课夹应贴在 `Linear_Algebra` 周围。

**2026-12-05（`1.2.0+layered.20`）**

- 需求：实机截图中 MIT 课夹长标签与 Probability / Information_Theory 等邻主题重叠。
- 改动：布局用 `radialLabelWidth`；环余量 CAPF≈1.22；PML 调大间距并默认折叠课内知识点。
- 安全自检：仅改布局几何与本地 `data.json`；无网络/eval；上游 `upstream/main.js` SHA 仍为官方 1.2.0 `0be17834…`；`apply.py --check` OK；测试 73/73。
- 验收：重载图谱后课夹与邻绿主题标签应分开；`Shift+左键` 可再展开知识点。

**2026-12-05（`1.2.0+layered.19`）**

- 稀疏图用例：单大大节点 + 根级导论方位角差 **180°**；测试 73 项。

**2026-12-05（`1.2.0+layered.18`）**

- 元文件 `CONTRIBUTING` / `TASK_STATE` 被模式隐藏；导论仍可显示；`.md` 有无均可匹配（71 项）。

**2026-12-05（`1.2.0+layered.17`）**

- 透明：`notebooks` 夹节点不存在；两门课夹与知识点仍在；课夹父为 `Linear_Algebra`。
- 模式隐藏：`README` / `*目录.md` / `*串联.md`；深度跳过透明路径段。

**2026-12-04（`1.2.0+layered.16` 布局定型，仍适用）**

- 固定地址、分带、错位、悬停不改缩放等不变量见当时记录；`test` 原型库内有压测说明与截图可对照。

## 与上一版（layered.16）相比改了什么

| 需求 | `.16` | `.17` |
| --- | --- | --- |
| 图谱不要 `notebooks` 层，但要两门课与知识点 | 只能整夹 exclude（会误伤知识点）或靠手工 hiddenNodes | `transparentFolders` 藏夹显子 |
| README / 目录 / 串联不进图 | 逐条写 `hiddenNodes` | `hidePathPatterns` 按命名约定批量隐藏 |
| 藏夹后着色层级错位 | 深度按物理路径段计数 | `__f2gDepth` 跳过透明路径段 |

## 已知限制

- **节点特别密时标签仍可能靠近**：压测极端场景标签遮挡得分可低至约 0.58；在 Obsidian 里放大即可。
- **手动拖动笔记节点**：松手后停在拖到的位置，直到下次展开/收起才被放射布局重新定位。
- **跨文件夹连线仍会交叉**：布局只管位置，不管连线。
- **悬停只放行直接相连的已有笔记**，不递归第二层。
- **全量节点越多，布局越稀疏**：位置按全部节点算，是「位置固定」的代价。
- **`hidePathPatterns` 依赖命名约定**：知识点 md 不要用「目录」「串联」作文件名后缀，以免被误藏。
