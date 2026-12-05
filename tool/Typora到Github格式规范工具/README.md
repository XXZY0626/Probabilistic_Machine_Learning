# Typora → GitHub Markdown 格式规范工具

把 Typora 里写得好好看的 `.md`（尤其是含大量数学公式的笔记），转换成**在 GitHub 网页上能正常渲染**的格式。

配套的可执行检查 / 修复 / 验收工具 + 一份给 AI 模型照着做的操作规程。

---

## 为什么需要它

Typora 用自己的渲染器，比较宽容；GitHub 则是**先跑 Markdown 解析，再把 `$$...$$` 交给 MathJax**。
很多在 Typora 里正常的写法，到 GitHub 会变成源码、灰底代码块，或者公式被从中间切断。

典型症状：

- 公式整段显示为 `$$ ... \frac ...` 源码
- 公式后面的说明文字变成灰底代码块
- `threshold`、`odds` 显示成 `t·h·r·e·s·h·o·l·d` 一串斜体字母
- 多行推导被挤成一行
- 图片裂图

这些坑之间有连锁反应（例如"把公式顶格"反而会打断列表上下文，导致后面的段落变成代码块），
靠肉眼逐个改很容易按下葫芦浮起瓢。本工具把历史踩过的坑固化成 **22 条可检测规则**，
保证不遗漏、可回归。

---

## 功能

| 子命令 | 作用 | 是否改文件 |
|---|---|---|
| `check` | 只读扫描，列出全部违规项（规则 ID / 行号 / 严重度 / 修法） | 否 |
| `fix` | 只执行能安全自动化的规则；语义性改动列为 `MANUAL` 供人工处理 | 是（可 `--dry-run`） |
| `verify` | 调用 GitHub 官方 Markdown 渲染 API 做真实渲染验收 | 否 |
| `rules` | 打印规则总表 | 否 |

- **数据驱动**：所有规则集中在 `scripts/rules.py`，新增一条规则，`check` / `fix` / `rules` 与文档同步生效。
- **保守修复**：`fix` 只做确定性替换（顶格 `$$`、`align*`→`aligned`、`\(`→`$` 等），
  **不会擅自挪动中文、重构章节**，避免破坏原意。
- **幂等**：同一文件连跑两次 `fix`，结果完全一致。
- **回归测试**：`tests/test_rules.py` 7 个用例，含坏样例覆盖检查与正确写法防误报。
- **中文友好**：识别中文/全角标点、URL 编码的中文图片路径、中文 `\text{}`。

---

## 快速上手

依赖：Python 3.8+，**无第三方库**（`check` / `fix` 纯标准库；`verify` 用 `urllib`）。

```bash
cd "F:\Product\DeepLearning\tool\Typora到Github格式规范工具"

# 1. 只读检查
python scripts/md2github.py check "D:\notes\激活函数.md"

# 2. 预览自动修复
python scripts/md2github.py fix "D:\notes\激活函数.md" --dry-run

# 3. 执行自动修复（原地覆盖，建议先备份）
python scripts/md2github.py fix "D:\notes\激活函数.md"

# 4. 按 check 里列出的 MANUAL 项人工处理

# 5. GitHub 官方渲染验收
python scripts/md2github.py verify "D:\notes\激活函数.md" --proxy http://127.0.0.1:7890
```

`verify` 不传 `--proxy` 时会自动读仓库的 `git config --local https.proxy`。
国内网络若超时，先给该仓库配代理（只影响单个仓库）：

```bash
git config --local https.proxy http://127.0.0.1:7890
```

验收通过标准（**一票否决**）：**代码块误判 0、裸露公式源码 0、斜体误切 0、
残留字面 `$` 0、公式内 `lt` 实体 0、公式识别总数 > 0**。

其中「残留字面 `$`」最关键：剔除所有已识别公式后，普通文本里若还剩 `$`，
说明那些公式正以源码显示。v1.0.0 只数识别成功的数量，会对此误报通过（已修复）。

> 注意：GitHub 的 Markdown API 只能证明「公式被识别为公式」，不能发现
> 裸英文单词、裸多行公式这类"能渲染但显示很怪"的问题。所以 `check` 不能省。

---

## 目录结构

```
Typora到Github格式规范工具/
├── README.md                  ← 人读：功能、用法、目录说明（本文件）
├── AGENTS.md                  ← 模型读：完整 SOP，以后让 AI 处理时直接照搬
├── CHANGELOG.md               ← 版本记录
├── docs/
│   ├── RULES.md               ← 22 条规则总表（症状/根因/修法/来源）
│   ├── PITFALLS.md            ← 踩坑实录：每轮问题的发现过程与实测证据
│   └── GITHUB_MATH.md         ← GitHub MathJax 支持范围速查
├── scripts/
│   ├── rules.py               ← 【核心】规则库，新增规则只改这里
│   └── md2github.py           ← CLI：check / fix / verify / rules
├── tests/
│   ├── fixtures/typora_badcase.md   ← 汇集所有已知问题的坏样例
│   └── test_rules.py                ← 回归测试
└── examples/
    └── before_after.md        ← 修改前后直观对比
```

**给未来的模型**：先读 `AGENTS.md`，按 8 步流程走，不要用自由发挥替代规则库。

---

## 规则速览

| ID | 类别 | 规则名 | 级别 | 修复方式 |
|---|---|---|---|---|
| R01 | 结构 | 缩进的块级公式定界符 | FATAL | 自动 |
| R02 | 结构 | 多层嵌套列表混排公式 | FATAL | 人工 |
| R03 | 结构 | `$$` 未成对 | FATAL | 人工 |
| R10 | 定界符 | `\(...\)` / `\[...\]` 定界符 | FATAL | 自动 |
| R11 | 定界符 | 公式内含中文或全角字符 | FATAL | 人工 |
| R12 | 定界符 | 行内公式 `$` 内侧空白 / 前紧贴字母数字 | FATAL | 人工 |
| R13 | 定界符 | 行内公式含全角标点 | FATAL | 自动 |
| R14 | 定界符 | 行内公式 `$` 前紧贴中文或字母数字 | FATAL | 自动 |
| R15 | 环境 | 公式内裸 `<` | FATAL | 自动 |
| R20 | 环境 | `align` / `align*` 环境 | FATAL | 自动 |
| R21 | 环境 | `cases` 内嵌 `split` | FATAL | 自动 |
| R22 | 环境 | `\\` 后紧跟空行 | FATAL | 自动 |
| R23 | 环境 | 裸多行公式 | WARN | 人工 |
| R24 | 环境 | 环境/括号不配对 | FATAL | 人工 |
| R25 | 环境 | GitHub 不支持的命令 | FATAL | 人工 |
| R26 | 环境 | `underbrace` 的 `}_` 组合 | FATAL | 人工 |
| R27 | 环境 | 公式块内以列表符号开头 | FATAL | 人工 |
| R30 | 文本 | `\text{中文}` / `\mathrm{中文}` | WARN | 人工 |
| R31 | 文本 | 裸英文单词 | WARN | 自动 |
| R40 | 图片 | `<img>` 内联 style | WARN | 自动 |
| R41 | 图片 | 图片路径不合规 | FATAL | 人工 |
| R42 | 图片 | 图片文件缺失 | FATAL | 人工 |

完整说明（症状、根因、修法、来源）见 `docs/RULES.md`。

---

## 验收与测试

```bash
python -m py_compile scripts/rules.py scripts/md2github.py
python tests/test_rules.py
python scripts/md2github.py rules
```

---

## 已知边界

- 工具**不会**帮你找丢失的图片文件：只能报"文件不存在"，需要你自己把图片放进仓库。
- 私有仓库里，未登录访客看不到仓库内图片，这是权限问题，不是格式问题。
- 国内访问 `raw.githubusercontent.com` 可能裂图，面向国内读者建议图床外链。
- `verify` 依赖网络与 GitHub API（未认证有频率限制），失败时可用 `check` 做纯静态校验。
- 自动修复只覆盖确定性变换；语义性改动（中文移出、章节重构）必须人工判断。

---

## 维护

新增规则只改 `scripts/rules.py` 的 `RULES` 列表，然后：
加坏样例 → 加测试断言 → 跑测试 → 更新 `docs/PITFALLS.md` 与 `CHANGELOG.md`。
详见 `AGENTS.md` 第 4 节。
