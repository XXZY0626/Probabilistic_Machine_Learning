# TASK_STATE：PML 全局图谱与讲解框架分批适配

## 目标

全局图谱可读：课夹贴所属主题；空邻主题留角；根级导论避开主题外扩带；插件 **`1.2.0+layered.23`（布局暂缓）**。

## 批次状态

| 批次 | 内容 | 状态 |
| --- | --- | --- |
| A–C | 文档 / .17 透明夹与隐藏 / tool 对齐 | **完成** |
| D | .18–.23 元文件/错角/标签/Voronoi/非对称留白/导论空隙 | **完成**；**布局迭代冻结** |
| E | KP/PML 定位说明 + AGENTS 分批控 token | **完成**（`AGENTS.md`、`Knowledge_Point/说明.md`、两端介绍校对） |

## 决策记录

- `.23`：空邻主题非对称多留角 + 半角收紧；课夹下知识点一律锁锥；`rest` 落在深度≤2 最大角空隙。
- **2026-12-05 起：PML 全局图谱布局暂不继续改**；等知识点变多出现冲突再开新版。
- 主项目关注**跨块关联**（图谱宜疏）；块内密网与专用插件见工作区 `Knowledge_Point/说明.md`（本地，不入库）。
- LA 块内 Folders-to-Graph 密网补丁：**另开批次**，本轮不做。

## 待办

- [ ] 重载 Obsidian：确认 `Linear_Algebra` 下不再出现 `tool` / `Obsidian全局图谱插件工具`（submodule 内 `tool/` 源码仍保留）
- [ ] 知识点变多产生布局冲突时，再开 `.24+` 布局批次

## 最后更新

- 2026-12-05：冻结 `.23`；KP 说明与 AGENTS 分批规则已落。
- 2026-12-05：`Knowledge_Point/Linear_Algebra` 块内补丁 **`1.2.0+block.1`** 已在块仓落地（与本仓 `layered.23` 分治）。
- 2026-12-05：修复全局图误显示 submodule `Linear_Algebra/tool`——`data.json` 增加 `folderFilterList` 全路径排除。
- 2026-12-05：双项目同异说明完善——根 `README.md`、块仓高星 README、`Knowledge_Point/说明.md`（本地）。
- 2026-12-05：共享呈现/隔离个人痕迹写入 `AGENTS.md`；`LICENSE`；Typora 路径占位；`data.json` 共享默认；`e62c002`。
- 2026-12-05：补齐仓库根 `README.md`（GitHub 主页）；对齐「内容同源 / 关联图谱插件分治」口径与 `98` 文档。
