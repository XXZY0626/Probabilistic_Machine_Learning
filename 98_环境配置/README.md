# 环境配置：Obsidian 插件与阅读设置

> **给协作者的第一站。** 本文件夹相当于 Python 项目的 `requirements.txt` + `Makefile`：记录依赖哪些插件、版本多少、谁被改过、改了什么、别人 clone 后怎么一步到位。
>
> 本仓库用 Obsidian 阅读和撰写，依赖 5 个社区插件，其中 **Folders to Graph 用了我们自己的补丁**（`1.2.0+layered.20`：放射固定布局 + 透明文件夹 + 路径隐藏 + 错角防共线 + 长标签疏距）。这个补丁**已经随仓库提交**，你 clone 下来就能用，不需要自己打补丁。

---

## 一、协作者首次使用（4 步）

1. **安装 Obsidian 1.15.1 或更高**（Breadcrumbs 要求 ≥ 1.14.0）。
2. **clone 本仓库**：
   ```bash
   git clone https://github.com/XXZY0626/Probabilistic_Machine_Learning.git
   cd Probabilistic_Machine_Learning
   ```
   若 `1_Theoretical_Basics/Linear_Algebra` 是 submodule，再执行 `git submodule update --init --recursive`（见第九节）。
3. 用 Obsidian「打开本地仓库文件夹」选中仓库根目录。
4. 首次打开会提示"此仓库包含社区插件" → 点 **「信任仓库作者并启用插件」**。

完成后 `Ctrl + G` 打开全局图谱，应看到：红色中心「概率机器学习」→ 蓝色大节点 → 绿色中节点（如 `Linear_Algebra`）→ **课程夹** → 知识点 md。`notebooks` 包装夹、README、`*目录.md`、`*串联.md`、ipynb / 图片 / 讲义默认不出现（见 [知识库组织规范](知识库组织规范.md)、[图谱验收说明](图谱验收说明.md)）。**如果图谱是乱的或节点不固定，说明插件没加载成功，按下面第三节排查。**

> ⚠️ **不要点插件的「检查更新 / 更新插件」**。Folders to Graph 一旦被官方新版覆盖，补丁效果会消失。更新方法见第五节。

---

## 二、为什么补丁插件能"开箱即用"

Obsidian 插件默认装在 `.obsidian/plugins/<插件 id>/`，而很多人会把整个 `.obsidian/` 加进 `.gitignore`——那样别人 clone 下来什么插件都没有。本仓库的做法相反：

| 文件 | 是否提交 | 原因 |
| --- | --- | --- |
| `.obsidian/plugins/*/main.js`、`manifest.json`、`styles.css` | **提交** | 别人 clone 后插件文件就在本地，启用即可用 |
| `.obsidian/plugins/folders2graph/data.json` | **提交** | 补丁新增的设置（根节点名、放射布局、颜色）在这里 |
| `.obsidian/community-plugins.json` | **提交** | 声明启用了哪 5 个插件 |
| `.obsidian/graph.json` 等其余配置 | **提交** | 统一所有人的图谱显示效果 |
| `.obsidian/workspace.json` | 不提交 | 每个人的窗口布局、打开的标签页不同，进了会冲突 |

**关键：补丁后的 `main.js` 直接放在插件目录里随仓库提交。** 所以协作者不需要装 Python、不需要跑脚本——clone 即用。脚本和原版只用于**校验和重制**（第三、四节）。

---

## 三、校验插件是否被正确安装

在仓库根目录执行：

```bash
python 98_环境配置/plugins-custom/folders2graph/apply.py --check
```

输出应为：

```
patched main.js in plugin folder: OK (matches expected output)
```

- 若显示 `MISMATCH`：说明 `main.js` 被覆盖过（多半是点了插件更新），按第四节重制。
- 若报 `ABORT: upstream/main.js is not the official 1.2.0 file`：说明上游原版文件被改动，不要强行覆盖，先找维护者。

`plugins.lock.json` 记录了全部 5 个插件每个文件的 **SHA-256** 和字节数，怀疑文件被篡改时可以对着核对：

```bash
python - <<'PY'
import json, hashlib, pathlib
d = json.load(open('98_环境配置/plugins.lock.json', encoding='utf-8'))
for p in d['community_plugins']:
    for name, info in p['files'].items():
        f = pathlib.Path('.obsidian/plugins') / p['id'] / name
        if not f.exists():
            print('MISSING', f); continue
        h = hashlib.sha256(f.read_bytes()).hexdigest()
        print('OK ' if h == info['sha256'] else 'DIFF', p['id'], name)
PY
```

---

## 四、重制补丁插件（维护者用）

当 `main.js` 被覆盖、或补丁源码有更新时：

```bash
cd 98_环境配置/plugins-custom/folders2graph
python apply.py          # 用原版 + 补丁源码重新生成，写入插件目录
python apply.py --check  # 确认生成结果正确
```

其余选项：

```bash
python apply.py --restore        # 临时还原成官方原版
python apply.py --out 路径/文件   # 只生成到指定文件，测试用，不动插件目录
```

**脚本路径按自身位置推算**，在任意目录执行都可以；它不会改仓库里其他文件。

---

## 五、更新插件的正确姿势（重要）

Obsidian 的「检查更新」会**直接覆盖** `main.js`，补丁会丢失。正确做法：

1. **未修改的 4 个插件**（Dataview / Breadcrumbs / Hover Editor / In-File Navigation History）：可以在 Obsidian 里更新，但更新后要同步修改 `plugins.lock.json` 里的版本号和 SHA-256，并通知协作者。
2. **Folders to Graph**：不要用 Obsidian 更新。要升级时：
   - 下载新版本官方 `main.js`，替换 `98_环境配置/plugins-custom/folders2graph/upstream/main.js`；
   - 检查 `apply.py` 里的替换锚点是否还能匹配上游新代码——不匹配会 `ABORT`，需要人工适配 `patch-methods.js`；
   - 重新 `python apply.py`，跑一遍 `node test_patch.js <生成的 main.js>`；
   - 更新 `plugins.lock.json` 的 `version`、文件摘要、`patch` 段；
   - 在 `plugins-custom/folders2graph/README.md` 追加变更记录。

---

## 六、插件清单

记录日期：2026-12-05。测试环境 Obsidian 1.15.1。

| 插件 | 版本 | 来源（MIT 协议） | 作用 | 是否修改 |
| --- | --- | --- | --- | --- |
| Dataview | 0.5.68（发布页标注 0.5.70） | `blacksmithgu/obsidian-dataview` | 按笔记属性自动生成表格与清单 | 否 |
| Breadcrumbs | 4.23.0 | `michaelpporter/breadcrumbs` | 根据 `up` 字段显示层级路径 | 否 |
| Folders to Graph | 1.2.0 | `ratibus11/folders2graph` | 图谱中显示文件夹层级、节点可折叠 | **是**，补丁 `1.2.0+layered.20` |
| Hover Editor | 0.11.31 | `nothingislost/obsidian-hover-editor` | 悬停链接弹出可编辑预览窗 | 否 |
| In-File Navigation History | 1.2.0 | `beaurancourt/obsidian-in-file-nav-history` | `Alt + [` / `Alt + ]` 精确后退 / 前进 | 否 |

完整版本、文件摘要、依赖关系见 `plugins.lock.json`。补丁的详细说明见 `plugins-custom/folders2graph/README.md`。

### 用到的内置插件

关系图谱、反向链接、出链、页面预览、属性、模板、Canvas、Bases 等，Obsidian 自带，完整列表见 `plugins.lock.json` 的 `core_plugins_enabled`。

---

## 七、Folders to Graph 补丁提供了什么

| 能力 | 说明 |
| --- | --- |
| 按层级取色 | 中心红、大节点蓝、中节点绿、小节点橙（深度跳过透明文件夹） |
| 根节点命名 | 中心显示「概率机器学习」而不是 `/` |
| 放射状布局 | 大节点等分圆周，中节点与笔记分带排外圈，相邻圈错位 |
| 固定地址 | 每个节点位置按全部笔记算一次并固定；展开、收起、悬停都不动已有节点 |
| 悬停显示关联 | 鼠标停在笔记上约 0.12 秒，临时显示与它双向关联的被折叠笔记，移开即恢复；不改缩放 |
| 透明文件夹（`.17`） | `transparentFolders`：如藏 `…/Linear_Algebra/notebooks`，子课程夹挂到 `Linear_Algebra` |
| 路径模式隐藏（`.17`） | `hidePathPatterns`：如 `**/README.md`、`**/*目录.md`、`**/*串联.md` 默认不进图 |
| 根级笔记错角（`.19`） | 孤立/根级笔记外圈相对大节点错开半格，避免与唯一蓝节点共线 |
| 长标签疏距（`.20`） | `radialLabelWidth` + 更大 arc/ring，减轻 MIT 课名与邻主题重叠 |

配置都在 `.obsidian/plugins/folders2graph/data.json`，跟随仓库分发，无需每人重设。实机对照清单见 [图谱验收说明](图谱验收说明.md)。

---

## 八、目录里有什么

| 文件 | 作用 |
| --- | --- |
| `README.md`（本页） | 协作者使用说明 |
| `plugins.lock.json` | 机器可读的插件清单 + 全部文件 SHA-256 |
| `plugins-custom/folders2graph/` | 补丁的**分发副本**：官方原版、补丁源码、`apply.py`、测试脚本、修改说明 |
| （仓库根）`tool/Obsidian全局图谱插件工具/` | 补丁的**开发主副本**：日常改代码在这里改，改完同步到上面的分发副本。修改历史见其中 README |
| `check_secrets.py` | **上传前必跑**：检查 token / 密码 / 密钥文件 / 本机路径 / 代理地址 |
| `知识库组织规范.md` | 讲解框架（md+ipynb / 预留纯 md）、关联方式、图谱显隐口径 |
| `图谱验收说明.md` | `Ctrl+G` 实机对照清单与插件校验命令 |

### 补丁插件的两个副本（重要）

| 位置 | 角色 | 谁该动它 |
| --- | --- | --- |
| `tool/Obsidian全局图谱插件工具/` | 开发主副本 | 维护者改补丁代码时在这里改 |
| `98_环境配置/plugins-custom/folders2graph/` | 分发副本 | 改完后把主副本同步过来，协作者按这里说明使用 |

两处的 `apply.py` 都会**自动向上查找含 `.obsidian` 的目录**作为仓库根，所以在任一处执行 `python apply.py --check` 都能正确校验实际插件文件。修改补丁的正确顺序：改 `tool/` → 跑测试 → 同步到 `98_环境配置/` → 更新 `plugins.lock.json` 的摘要 → 重新 `apply.py`。

### 上传 GitHub 前的安全检查（强制）

```bash
cd <仓库根目录>
python 98_环境配置/check_secrets.py
```

退出码 0 才算通过。它会扫描：敏感文件（`.env`、`id_rsa`、证书、`.gitconfig`、`hosts.yml` 等）、文本里的 token / 私钥 / 密码 / 本机绝对路径 / 代理地址、以及 git 暂存区里误加的文件。

- 发现**真密钥**：立刻删除并从 git 历史中清除，同时把该密钥作废重发。
- 发现**本机路径 / 代理**：改成相对路径或占位符。
- 文档里作为"错误示例"出现的路径已做白名单，不会误报。

> 本机 git 身份、gh 登录、代理端口等**只存在于你本机的 git 配置里，不在仓库文件中**；协作文档不记录这些具体值。

---

## 九、GitHub 组织协作配置

本仓库托管在 GitHub 组织 **`XXZY0626`**：https://github.com/orgs/XXZY0626/repositories

### 9.1 仓库与账号事实（已核对）

| 项目 | 值 |
| --- | --- |
| 组织 | `XXZY0626`（https://github.com/XXZY0626） |
| 当前仓库名 | `Probabilistic_Machine_Learning`（曾用名 `probabilistic-machine-learning`） |
| 克隆地址 | `https://github.com/XXZY0626/Probabilistic_Machine_Learning.git` |
| 默认分支 | `main`（与该组织其他仓库一致） |
| 认证方式 | HTTPS + GitHub CLI 凭据；协作者用自己的账号登录即可 |
| 传输协议 | HTTPS，凭据由 `gh auth git-credential` 提供 |

> 组织下现已有 `Linear_Algebra`、`Demystifying-Large-Models-From-Math-Foundations-to-Core-Algorithms`（均为 public，MIT）、`demo-repository`（private）。本仓库建议同样用 MIT 并采用中文描述，与组织现有风格一致。

> **仓库改名记录**：该仓库最初以 `probabilistic-machine-learning` 创建，之后在 GitHub 端重命名为 `Probabilistic_Machine_Learning`。旧地址 `https://github.com/XXZY0626/probabilistic-machine-learning.git` 由 GitHub 自动重定向，仍可 clone / push；但**文档、命令与 clone 生成的目录名一律以新名为准**。维护者本机若仍指向旧地址，执行一次即可同步：
> ```bash
> git remote set-url origin https://github.com/XXZY0626/Probabilistic_Machine_Learning.git
> ```

### 9.2 首次推送（维护者）

> 以下为首次建库时的命令记录，远端仓库已创建，新协作者无需重复执行；日常 clone 后直接提交即可（见 9.3 / 9.4）。

```bash
cd F:/Product/Probabilistic_Machine_Learning
git init -b main
git remote add origin https://github.com/XXZY0626/Probabilistic_Machine_Learning.git
git add .
git commit -m "chore: 初始化仓库与 Obsidian 阅读配置"
git push -u origin main
```

远端仓库可先用 `gh` 建好（组织内建库需要对应权限）：

```bash
gh repo create XXZY0626/Probabilistic_Machine_Learning --public \
  --description "基于 Kevin Murphy《Probabilistic Machine Learning》的知识库" --confirm
```

### 9.3 协作者克隆

```bash
git clone https://github.com/XXZY0626/Probabilistic_Machine_Learning.git
cd Probabilistic_Machine_Learning
# 用 Obsidian「打开本地仓库文件夹」选中此目录，点“信任仓库作者并启用插件”
```

### 9.4 协作流程（建议）

- 从 `main` 开分支：`git switch -c feat/主题名` 或 `docs/知识点名`。
- 一次提交只做一件事；提交信息用 `docs:` / `feat:` / `fix:` / `chore:` 前缀。
- 推送后开 Pull Request，至少一人 review 后合并到 `main`。
- **不要**直接提交 `.obsidian/workspace.json`（已在 `.gitignore`）。
- **不要**点 Folders to Graph 的更新（补丁会被覆盖，见第五节）。

### 9.5 `Linear_Algebra` 已作为 submodule 接入（已确定方案）

`1_Theoretical_Basics/Linear_Algebra/` 是一个**独立仓库**，远端 `https://github.com/XXZY0626/Linear_Algebra.git`，与本仓库构成「主项目跨块串联 + 块项目内部详解」的关系：

- **主项目** `Probabilistic_Machine_Learning`：理解深度学习发展路径；关注**不同块知识点之间的关联**；**全局图谱宜疏**（卷→主题→课夹骨架），阅读配置在本仓库 `.obsidian/`。
- **块项目** `Linear_Algebra`（组织独立仓）：线性代数**块内** notebook / md / 代码 / 资源；课内关联可以更密；可自管块内图谱补丁（与主项目补丁分治）。

两者**统一更新**：在 `Linear_Algebra` 仓库里提交内容后，回到本仓库更新 submodule 指针即可。

**内容相同的两个位置**：同一份 `Linear_Algebra` 内容在本仓库是 submodule，维护者本机另有一份独立副本（工作区 `Knowledge_Point/Linear_Algebra`）。两处来自同一上游，**笔记内容一致，阅读配置与图谱用途不同**：

| 位置 | 根节点 | 用途 |
| --- | --- | --- |
| `Knowledge_Point/Linear_Algebra`（本地工作区副本） | 线性代数知识库 | 块内详解；图谱可更密；插件可块内自管（`1.2.0+block.1`） |
| 本仓库 submodule | （属于概率机器学习大图） | 作为一块基础主题，与概率、统计、优化、ML 等**跨块串联** |

维护者本地总览（多块容器、未来新块、插件分治、**不上传**）：工作区 `Knowledge_Point/说明.md`。

**注意**：两处的本地 `.obsidian/` 配置都**不入库**，各管各的，不影响对方。

两处的 `.obsidian` 配置**互不影响**：Obsidian 只读"打开的仓库根目录"下的 `.obsidian`，submodule 目录里的配置不会被主项目读取；而且上游仓库已把 `.obsidian/` 加进 `.gitignore`，备份副本的配置不会提交、也不会通过 submodule 传过来。**内容走 git 统一更新，阅读配置各管各的。**

**做法（已完成）**：本仓库用 `.gitmodules` 把它注册为 submodule，gitlink 指向 `Linear_Algebra` 的某个 commit。

协作者 clone 后要拉取子模块内容（见第一节第 2 步）：

```bash
git submodule update --init --recursive
```

日常更新子模块：

```bash
# 在子模块里改完并 push 之后，回到主仓库：
git submodule update --remote 1_Theoretical_Basics/Linear_Algebra
git add 1_Theoretical_Basics/Linear_Algebra
git commit -m "chore: 更新 Linear_Algebra 子模块"
```

**图谱注意**：`Linear_Algebra` 是绿色中节点；`notebooks/` **不出现**为图谱节点，其下两门 MIT 课程夹与课内知识点 `.md` 直接挂在主题下显示；README / 目录 / 串联、`.ipynb`、图片、讲义不显示（见 [知识库组织规范](知识库组织规范.md)）。

**进入子模块后看哪份说明**（三类内容已分开，不要混）：

| 文件 | 讲什么 |
| --- | --- |
| `Linear_Algebra/README.md` | 项目介绍：定位、目录框架含义、Obsidian / 插件使用、Jupyter 启动、许可 |
| `Linear_Algebra/notebooks/README.md` | 课程指南：两门 MIT 课的视频链接、作业源文件位置、课程内容、学习一个知识点的步骤 |
| `Linear_Algebra/notebooks/线性代数目录.md` | 知识点目录：知识点清单与跳转（md 用双链、ipynb 用相对链接），方便查询 |

这三份都随 submodule 从上游仓库同步，**不要在本仓库里单独改**——要改就在 `XXZY0626/Linear_Algebra` 仓库改，再回本仓库更新指针。

---

## 十、修改配置的约定

1. 任何 `.obsidian/` 下的配置改动都要提交，这样所有人一致。
2. 但 `workspace.json`、`workspace-mobile.json` 永远不要提交（已在 `.gitignore`）。
3. 改动补丁后必须更新 `plugins.lock.json` 里对应文件的 SHA-256 和 `patch.source_files`。
4. 改完配置跑一次 `python apply.py --check` 确认补丁仍有效。
