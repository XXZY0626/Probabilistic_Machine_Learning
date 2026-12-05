# 协作指南

本项目托管在 GitHub 组织 `XXZY0626` 下，仓库地址：

```
https://github.com/XXZY0626/Probabilistic_Machine_Learning
```

内容基底为 Kevin P. Murphy《Probabilistic Machine Learning》。这是一个多人维护的 Obsidian 知识库，下面是必须遵守的几条约定。

---

## 1. 环境

- Obsidian 1.15.1 及以上。
- 用 Obsidian「打开本地仓库文件夹」打开仓库根目录；首次打开点 **「信任仓库作者并启用插件」**。
- 5 个社区插件（含打了补丁的 Folders to Graph）**已随仓库提交**，clone 后即可用，无需自行安装。
- 完整环境说明、插件校验与重制方法：[98_环境配置/README.md](98_环境配置/README.md)。

## 2. 克隆与推送

```bash
git clone https://github.com/XXZY0626/Probabilistic_Machine_Learning.git
cd Probabilistic_Machine_Learning
```

组织内通常使用 HTTPS + GitHub CLI 凭据；若你本机走代理，请自行配置，代理设置不要提交进仓库。

## 3. 提交流程

1. 从 `main` 开分支：
   ```bash
   git switch -c docs/知识点名     # 写笔记
   git switch -c feat/主题名       # 加结构或功能
   ```
2. 一次提交只做一件事，提交信息加前缀：
   - `docs:` 新增 / 修改笔记
   - `feat:` 新增目录或结构
   - `fix:` 修正错误
   - `chore:` 配置、插件、脚本
3. 推送并开 Pull Request，至少一人 review 后合并。
   ```bash
   git push -u origin <分支名>
   gh pr create --fill
   ```

## 4. 写笔记

- **一篇笔记一个知识点**：能用一句话定义、且会被别的笔记单独引用。
- frontmatter 四个关系字段：`up`（前置）、`down`（下级）、`related`（对称/对照）、`used_by`（谁用到它）。`up` 与 `used_by` 要成对填。
- 模板：[99_模板/知识点模板.md](99_模板/知识点模板.md)。
- **现行样板（线性代数）**：同一知识点用 `.md` 讲理论、`.ipynb` 做代码验证；md↔md 用 `[[双链]]` 进图谱，md↔ipynb 用相对 Markdown 链接（ipynb 不进图谱）。项目/课程 README、`*目录.md`、`*串联.md` 与 `notebooks` 包装夹默认不出现在全局图谱，但仍可打开做查询与跳转。
- 其他主题可另选讲解框架（如纯 md 理论）；选型与图谱显隐见 [98_环境配置/知识库组织规范.md](98_环境配置/知识库组织规范.md)。
- 单个知识点的正文写法由各主题维护者设计，不强制统一句式。

## 5. 绝对不要做的事

| 不要 | 原因 |
| --- | --- |
| 提交 `.obsidian/workspace.json` | 个人窗口状态，会冲突（已在 `.gitignore`） |
| 把 `.obsidian/plugins/` 加进 `.gitignore` | 会导致别人 clone 后没有插件 |
| 在 Obsidian 里点 Folders to Graph 的「更新」 | 官方新版会覆盖补丁，图谱布局失效 |
| 未经讨论改动别人的知识点结构 | 先开 issue 讨论 |

## 6. 需要帮助

- 插件 / 图谱问题 → [98_环境配置/README.md](98_环境配置/README.md)；补丁开发 → `tool/Obsidian全局图谱插件工具/`
- 讲解框架与图谱显隐 → [98_环境配置/知识库组织规范.md](98_环境配置/知识库组织规范.md)
- 写作关系字段 → [概率机器学习导论.md](概率机器学习导论.md) 第五节
