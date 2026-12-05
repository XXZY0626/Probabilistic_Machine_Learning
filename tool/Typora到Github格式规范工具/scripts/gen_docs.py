# -*- coding: utf-8 -*-
"""由 rules.py 自动生成 docs/RULES.md，保证文档与规则库同步、不遗漏。

运行： python scripts/gen_docs.py
"""
import io
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rules as R  # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                   'docs', 'RULES.md')


def main():
    L = []
    L.append('# 规则总表\n')
    L.append('> 本文件由 `python scripts/gen_docs.py` 从 `scripts/rules.py` 自动生成。\n')
    L.append('> **不要手改本文件**；新增规则请改 `rules.py` 后重新生成。\n')
    L.append(f'> 当前共 **{len(R.RULES)}** 条规则。\n')
    L.append('\n## 速查表\n')
    L.append('| ID | 类别 | 规则名 | 级别 | 修复方式 | 来源 |')
    L.append('|---|---|---|---|---|---|')
    for r in R.RULES:
        L.append(f'| {r["id"]} | {r["cat"]} | {r["name"]} | {r["sev"]} | '
                 f'{"自动" if r["auto"] else "人工"} | {r["source"]} |')

    L.append('\n## 核心原理\n')
    L.append('**GitHub 先跑 Markdown 解析，再把 `$$...$$` 交给 MathJax。**\n')
    L.append('因此公式块内部只要出现「长得像 Markdown 语法」的内容，'
             '公式就会在 MathJax 接手前被从中间切断。这是绝大多数诡异问题的根源。\n')
    L.append('推论：只检查 LaTeX 语法是否合法远远不够，必须同时检查 Markdown 层是否污染了公式块。\n')

    L.append('\n## 规则详解\n')
    for r in R.RULES:
        L.append(f'### {r["id"]} · {r["name"]}\n')
        L.append(f'- **类别**：{r["cat"]}　**级别**：{r["sev"]}　'
                 f'**修复**：{"自动 (`fix` 会处理)" if r["auto"] else "人工 (`fix` 不会动)"}　'
                 f'**来源**：{r["source"]}')
        L.append(f'- **症状**：{r["symptom"]}')
        L.append(f'- **根因**：{r["cause"]}')
        L.append(f'- **修法**：{r["fixdesc"]}')
        L.append('')

    L.append('## GitHub 官方渲染验收指标\n')
    L.append('`python scripts/md2github.py verify <file>` 调用 '
             '`POST https://api.github.com/markdown`（`mode=gfm`），检查：\n')
    L.append('| 指标 | 要求 | 含义 |')
    L.append('|---|---|---|')
    L.append('| 代码块误判 | 0 | `<pre class="notranslate">` 数量，>0 说明公式被当代码块 |')
    L.append('| 裸露公式源码 | 0 | `<p>$$` 数量，>0 说明公式没被识别 |')
    L.append('| 斜体误切公式 | 0 | `<em>` 数量，>0 说明成对 `_` 把公式切断 |')
    L.append('| 块级公式识别 | > 0 | `js-display-math` 数量 |')
    L.append('| 行内公式识别 | ≥ 0 | `js-inline-math` 数量 |\n')
    L.append('> **局限**：该 API 只验证「公式被识别」，无法验证 MathJax 内部语法，'
             '也无法发现裸英文单词、裸多行公式这类「能渲染但显示很怪」的问题。'
             '必须配合 `check` 静态检查。\n')

    with io.open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(L))
    print(f'已生成 {OUT}（{len(R.RULES)} 条规则）')


if __name__ == '__main__':
    main()
