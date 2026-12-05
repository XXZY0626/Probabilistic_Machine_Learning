#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
md2github —— Typora Markdown → GitHub 兼容格式 检查 / 修复 / 验收工具

用法
----
  python md2github.py check  <file.md> [--json]
  python md2github.py fix    <file.md> [--out <path>] [--dry-run] [--rules R01,R10]
  python md2github.py verify <file.md> [--proxy http://127.0.0.1:7890] [--json]
  python md2github.py rules

说明
----
- check  : 只读，列出全部违规项（规则 ID / 行号 / 说明），不改动文件。
- fix    : 仅执行 auto=True 的规则；auto=False 的项在报告中列为 MANUAL，需人工处理。
           默认原地覆盖，建议先 --dry-run 预览。
- verify : 调用 GitHub 官方 Markdown 渲染 API（POST /markdown, mode=gfm）做真实渲染验收，
           检查代码块误判、裸露公式源码、斜体误切、公式识别数。
- rules  : 打印规则总表。

设计要点：规则全部集中在 rules.py，新增规则只改那一处，check/fix/文档自动同步。
"""

import argparse
import io
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rules as R  # noqa: E402

SEV_ORDER = {'FATAL': 0, 'WARN': 1, 'INFO': 2}


def read(path):
    with io.open(path, 'r', encoding='utf-8') as f:
        return f.read()


def write(path, text):
    with io.open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)


def cmd_check(args):
    text = read(args.file)
    rel = os.path.abspath(args.file)
    found = R.run_check(text, rel)
    items = []
    for rule, findings in found:
        for ln, msg in findings:
            items.append(dict(rule=rule['id'], cat=rule['cat'], sev=rule['sev'],
                              auto=rule['auto'], name=rule['name'],
                              line=ln, message=msg, fixdesc=rule['fixdesc']))
    items.sort(key=lambda x: (SEV_ORDER.get(x['sev'], 9), x['line'], x['rule']))

    if args.json:
        print(json.dumps(dict(file=args.file, total=len(items), items=items),
                         ensure_ascii=False, indent=2))
        return 0

    print(f'文件: {args.file}')
    print(f'规则库: {len(R.RULES)} 条 | 命中: {len(items)} 项')
    print('=' * 78)
    if not items:
        print('通过：未发现任何违规项。')
    cur = None
    for it in items:
        if cur != it['sev']:
            cur = it['sev']
            print(f'\n[{cur}]')
        tag = 'AUTO  ' if it['auto'] else 'MANUAL'
        pos = f'L{it["line"]}' if it['line'] else '全局'
        print(f'  {it["rule"]} {tag} {pos:<7} {it["message"]}')
        if not it['auto']:
            print(f'            → 修法: {it["fixdesc"]}')
    auto_n = sum(1 for i in items if i['auto'])
    manual_n = len(items) - auto_n
    print('=' * 78)
    print(f'可自动修复 {auto_n} 项 | 需人工处理 {manual_n} 项')
    print('提示: python md2github.py fix <file> --dry-run  预览自动修复')
    return 0


def cmd_fix(args):
    text = read(args.file)
    rel = os.path.abspath(args.file)
    only = set(args.rules.split(',')) if args.rules else None
    before = R.run_check(text, rel)
    new, applied = R.apply_fixes(text, rel, only_ids=only)
    after = R.run_check(new, rel)

    b_n = sum(len(f) for _, f in before)
    a_n = sum(len(f) for _, f in after)
    print(f'自动修复已应用规则: {", ".join(applied) if applied else "无"}')
    print(f'违规项: {b_n} → {a_n}（消除 {b_n - a_n} 项）')

    remaining = []
    for rule, findings in after:
        if not rule['auto']:
            for ln, msg in findings:
                remaining.append((rule['id'], ln, msg, rule['fixdesc']))
    if remaining:
        print(f'\n[MANUAL] 仍需人工处理 {len(remaining)} 项：')
        for rid, ln, msg, fix in remaining:
            print(f'  {rid} L{ln}: {msg}')
            print(f'       → {fix}')

    if args.dry_run:
        print('\n--dry-run：未写入文件。')
        return 0
    out = args.out or args.file
    write(out, new)
    print(f'\n已写入: {out}')
    return 0


def _git_proxy():
    """尝试从仓库 local git config 读取代理"""
    import subprocess
    try:
        return subprocess.check_output(['git', 'config', '--local', '--get', 'https.proxy'],
                                      stderr=subprocess.DEVNULL, text=True).strip()
    except Exception:
        return None


def cmd_verify(args):
    import urllib.request
    import urllib.error

    proxy = args.proxy or _git_proxy()
    handlers = []
    if proxy:
        handlers.append(urllib.request.ProxyHandler({'http': proxy, 'https': proxy}))
        print(f'使用代理: {proxy}')
    else:
        print('未指定代理；如在国内网络可能超时。可用 --proxy 指定，或先配置 git 代理。')
    opener = urllib.request.build_opener(*handlers)

    payload = json.dumps({'text': read(args.file), 'mode': 'gfm'}).encode('utf-8')
    req = urllib.request.Request(
        'https://api.github.com/markdown', data=payload,
        headers={'Accept': 'application/vnd.github+json',
                 'Content-Type': 'application/json',
                 'User-Agent': 'md2github-verify'},
        method='POST')
    try:
        with opener.open(req, timeout=30) as resp:
            html = resp.read().decode('utf-8')
    except Exception as e:
        print(f'GitHub API 调用失败: {e}')
        print('（网络问题不影响文件本身；可稍后重试或改用 check 子命令做静态校验）')
        return 2

    # 【关键】残留字面 $ 检测：去掉所有已识别的公式后，普通文本里若还有 $，
    # 说明那些公式没被 GitHub 识别，正以源码形式显示。
    # 上一版只数 js-inline-math 数量，会漏掉这种情况，导致误报"通过"。
    import re as _re
    plain = _re.sub(r'<math-renderer[^>]*>.*?</math-renderer>', '', html, flags=_re.S)
    plain = _re.sub(r'<[^>]+>', ' ', plain)
    raw_dollars = plain.count('$')
    escaped_lt = len(_re.findall(r'&amp;lt;|&lt;', html))

    res = {
        '代码块误判': html.count('<pre class="notranslate">'),
        '裸露公式源码': html.count('<p>$$'),
        '斜体误切公式': html.count('<em>'),
        '残留字面$': raw_dollars,
        '公式内lt实体': escaped_lt,
        '块级公式识别': html.count('js-display-math'),
        '行内公式识别': html.count('js-inline-math'),
    }
    bad_keys = ('代码块误判', '裸露公式源码', '斜体误切公式', '残留字面$', '公式内lt实体')
    ok = (all(res[k] == 0 for k in bad_keys)
          and res['块级公式识别'] + res['行内公式识别'] > 0)
    if args.json:
        print(json.dumps(dict(file=args.file, passed=ok, metrics=res),
                         ensure_ascii=False, indent=2))
        return 0 if ok else 1

    print('\n=== GitHub 官方渲染验收 ===')
    for k, v in res.items():
        flag = ''
        if k in bad_keys:
            flag = '  OK' if v == 0 else '  <== 异常'
        print(f'  {k:<14}: {v}{flag}')
    print(f'\n结论: {"通过" if ok else "未通过"}')
    if raw_dollars:
        print('提示: 残留字面 $ 通常源于「中文标点后紧贴 $」，请跑 '
              '`python scripts/md2github.py check <file>` 查看 R14 并修复。')
    print('注意: API 只能验证「公式被识别」，MathJax 内部语法请用 check 子命令校验。')
    return 0 if ok else 1


def cmd_rules(args):
    print(f'{"ID":<5} {"类别":<8} {"级别":<6} {"方式":<5} {"来源":<12} 规则名')
    print('-' * 88)
    for r in R.RULES:
        print(f'{r["id"]:<5} {r["cat"]:<8} {r["sev"]:<6} '
              f'{"自动" if r["auto"] else "人工":<5} {r["source"]:<12} {r["name"]}')
    print(f'\n共 {len(R.RULES)} 条规则。详见 docs/RULES.md')
    return 0


def main():
    ap = argparse.ArgumentParser(description='Typora Markdown → GitHub 兼容格式工具')
    sub = ap.add_subparsers(dest='cmd', required=True)

    p = sub.add_parser('check', help='只读检查，列出所有违规项')
    p.add_argument('file'); p.add_argument('--json', action='store_true'); p.set_defaults(fn=cmd_check)

    p = sub.add_parser('fix', help='自动修复（仅 auto 规则）')
    p.add_argument('file')
    p.add_argument('--out'); p.add_argument('--dry-run', action='store_true')
    p.add_argument('--rules', help='只应用指定规则，逗号分隔，如 R01,R10')
    p.set_defaults(fn=cmd_fix)

    p = sub.add_parser('verify', help='调用 GitHub 官方 API 做渲染验收')
    p.add_argument('file'); p.add_argument('--proxy'); p.add_argument('--json', action='store_true')
    p.set_defaults(fn=cmd_verify)

    p = sub.add_parser('rules', help='打印规则总表')
    p.set_defaults(fn=cmd_rules)

    args = ap.parse_args()
    if not os.path.exists(args.file) if hasattr(args, 'file') else False:
        print(f'文件不存在: {args.file}')
        return 2
    return args.fn(args)


if __name__ == '__main__':
    sys.exit(main())
