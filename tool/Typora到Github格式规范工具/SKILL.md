---
name: typora-to-github-md
description: 把 Typora 编写的 Markdown（尤其含数学公式、图片的笔记）转换为 GitHub 网页能正确渲染的格式。当用户提到「Typora 的 md 上传 GitHub 公式显示成源码」「公式变代码」「README 图片裂」「GitHub 公式不显示」「Markdown 兼容性检查」时使用。提供 22 条规则的静态检查、保守自动修复与 GitHub 官方 API 渲染验收。
---

# Typora → GitHub Markdown 格式规范

## 快速判断

用户说「公式在 GitHub 显示成源码 / 代码块 / 很怪」→ 用本技能。
用户说「推送失败 / Connection was reset / 403」→ 那是网络或权限问题，看 `AGENTS.md` 第 5 节，不要用本技能改文件。

## 执行

**必须先读 `AGENTS.md`**，按其中 8 步流程执行。核心三步：

```bash
python scripts/md2github.py check  "<目标md绝对路径>"
python scripts/md2github.py fix    "<目标md绝对路径>" --dry-run
python scripts/md2github.py fix    "<目标md绝对路径>"
python scripts/md2github.py verify "<目标md绝对路径>" --proxy http://127.0.0.1:7890
```

`check` 标 `MANUAL` 的项必须人工逐条处理（中文移出公式、嵌套列表改标题式、
去掉 underbrace、补图片文件等），**不要跳过**。

## 不可违背的要点

1. GitHub 先跑 Markdown 解析再交给 MathJax —— 必须同时检查两层。
2. `$$` 顶格、独占一行、前后空行；不要嵌套列表。
3. 用 `\begin{aligned}`，不用 `align*` / `align` / `split`。
4. 公式内不放中文、全角标点、`∞`；连续英文单词包 `\text{}`。
5. 公式块内不要有成对 `}_`，行首不要出现 `+ - * > 数字.`。
6. 图片必须随仓库提交，路径纯英文相对路径。
7. `verify` 只能验证「公式被识别」，不能替代 `check`。

## 维护

新增规则只改 `scripts/rules.py` 的 `RULES`，然后：
`tests/fixtures/typora_badcase.md` 加样例 → `tests/test_rules.py` 加断言 →
`python tests/test_rules.py` → `python scripts/gen_docs.py` 重新生成 `docs/RULES.md`。

## 参考

- `AGENTS.md`：模型 SOP（完整）
- `README.md`：功能与用法
- `docs/RULES.md`：22 条规则详解（自动生成）
- `docs/PITFALLS.md`：四轮踩坑实录与实测证据
- `docs/GITHUB_MATH.md`：GitHub MathJax 速查
- `examples/before_after.md`：10 组修改前后对比
