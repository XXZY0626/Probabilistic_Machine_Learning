# -*- coding: utf-8 -*-
"""
Typora -> GitHub Markdown 兼容规则库（数据驱动）

设计目标
--------
1. 所有规则集中在本文件定义，新增规则只需在 RULES 追加一条，检测/修复/验收自动生效。
2. 每条规则同时携带：症状、根因、修法、来源案例、验收方式 —— 既服务于工具，也服务于文档生成。
3. 检测(detect) 永远只读；修复(fix) 只对 auto=True 的规则执行，语义性改动一律标记为 MANUAL。

上下文对象 ctx 的字段
----------------------
text        : 全文字符串
lines       : 按行切分的列表
math_blocks : [(kind, start_line, body)]，kind ∈ {'block','inline'}
rel_path    : 文件相对路径（用于图片存在性检查，可为 None）

detect(ctx) -> [(line_no, message), ...]
fix(text, ctx) -> 新文本（仅在 auto=True 时调用）
"""

import re
import os

# ---------------------------------------------------------------------------
# 常量
# ---------------------------------------------------------------------------

# LaTeX 命令白名单：这些词出现在公式里是合法的，不算"裸英文单词"
LATEX_COMMANDS = set('''
frac dfrac tfrac left right begin end cases aligned align gather split bmatrix matrix pmatrix vmatrix
sum prod int lim ln log exp sin cos tan max min sup inf arg det dim gcd hom ker
cdot times div pm mp geq leq neq approx equiv sim propto infty partial nabla
alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi pi rho sigma tau
phi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Phi Psi Omega
hat bar vec tilde dot ddot overline underline widetilde widehat
ell infty prime angle mid parallel perp forall exists neg land lor
ldots cdots vdots ddots dots quad qquad , ; : ! 
text mathrm mathbf mathit mathsf mathtt mathcal mathbb boldsymbol operatorname
underbrace overbrace substack tag label ref eqref require cancel boxed
implies iff to gets mapsto leftarrow rightarrow leftrightarrow Rightarrow Leftrightarrow
big Big bigg Bigg bigl bigr Bigl Bigr biggl biggr
color hspace vspace phantom smash
'''.split())

# 公式里出现这些 ≥3 字母的裸英文，几乎可以肯定是文字而非变量，可安全加 \text{}
SAFE_TEXT_WORDS = {
    'odds', 'threshold', 'numerator', 'denominator', 'log', 'loss', 'bias',
    'weight', 'label', 'class', 'sample', 'error', 'target', 'input', 'output',
    'mal', 'ben', 'row', 'rows', 'col', 'cols', 'true', 'false', 'max', 'min',
}

# GitHub MathJax 明确不支持或行为异常的命令
UNSUPPORTED_COMMANDS = [
    r'\tag', r'\label', r'\eqref', r'\ref{', r'\newcommand', r'\renewcommand',
    r'\def', r'\require', r'\cancel', r'\substack', r'\resizebox', r'\includegraphics',
]

# GitHub 不认的块级/行内定界符
ALT_DELIMITERS = [(r'\(', r'\)', '$'), (r'\[', r'\]', '$$')]


def get_math_blocks(ctx):
    """抽取所有数学片段：块级 $$...$$ 与行内 $...$"""
    return ctx['math_blocks']


# ---------------------------------------------------------------------------
# 检测函数
# ---------------------------------------------------------------------------

def _d_indented_math(ctx):
    out = []
    for i, ln in enumerate(ctx['masked_lines'], 1):
        if re.match(r'^\s+\$\$\s*$', ln):
            indent = len(ln) - len(ln.lstrip(' '))
            lvl = 'FATAL' if indent >= 4 else 'WARN'
            msg = (f'公式定界符 $$ 缩进 {indent} 空格；'
                   + ('≥4 空格会被判成代码块，公式显示为源码' if indent >= 4
                      else '虽 ≤3 空格可用，但顶格最稳妥（避免列表上下文丢失）'))
            out.append((i, f'[{lvl}] {msg}'))
    return out


def _d_deep_indent_lines(ctx):
    out = []
    for i, ln in enumerate(ctx['masked_lines'], 1):
        if re.match(r'^ {4,}\S', ln):
            # 公式块内部内容行不算（它们本就允许缩进）
            stripped = ln.strip()
            if stripped.startswith(('$', '\\', '|', '>', '<img')) and not stripped.startswith('$$'):
                continue
            out.append((i, f'行首 ≥4 空格缩进：{stripped[:48]}'))
    return out


def _d_unpaired_dollars(ctx):
    n = sum(1 for ln in ctx['masked_lines'] if ln.strip() == '$$')
    return [(0, f'$$ 共 {n} 个，奇数说明公式块未配对')] if n % 2 else []


def _d_alt_delimiters(ctx):
    out = []
    for i, ln in enumerate(ctx['masked_lines'], 1):
        if r'\(' in ln or r'\[' in ln:
            out.append((i, '使用了 GitHub 不认的 \\(...\\) / \\[...\\] 定界符'))
    return out


def _d_inline_cjk(ctx):
    out = []
    for kind, ln, body in get_math_blocks(ctx):
        if re.search(r'[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]', body):
            out.append((ln, f'{kind} 公式内含中文/全角字符：{body.strip()[:48]}'))
    return out


def _d_math_open_boundary(ctx):
    """R14：行内公式 opener $ 前紧贴中文/ASCII 字母数字 → GitHub 不识别，显示成源码。

    实测（GitHub /markdown API, mode=gfm）：
      注意： $p$   → js-inline-math 识别成功
      注意：$p$    → 不识别，原样显示 $p$
      其中$p$是    → 不识别      是「$j$」    → 不识别
      只有，$\theta$ → 不识别    abc$p$ / 第1个$p$ → 不识别
    规则：opener $ 前必须是 ASCII 空白、行首或 ASCII 标点。
    """
    out = []
    bad = r'[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef「」『』【】《》、，；：？！（）A-Za-z0-9]'
    for i, ln in enumerate(ctx['masked_lines'], 1):
        if ln.strip() == '$$':
            continue
        for m in re.finditer(r'(?<!\$)\$[^\$\n]+?\$(?!\$)', ln):
            prev = ln[m.start() - 1] if m.start() > 0 else ''
            if prev and re.match(bad, prev):
                out.append((i, f'行内公式 $ 前紧贴「{prev}」，GitHub 会判为普通文本：'
                               f'{ln[max(0, m.start()-12):m.start()+30]}'))
    return out


def _d_raw_lt(ctx):
    """R15：公式内的裸 < 会被 HTML 转义成 &lt;，MathJax 收到后渲染异常。"""
    out = []
    for kind, ln, body in get_math_blocks(ctx):
        if re.search(r'(?<!\\)<(?![a-zA-Z/])', body):
            out.append((ln, f'{kind} 公式内裸 < 会被转义成 &lt;，应改用 \\lt'))
    return out


def _d_brace_boundary(ctx):
    """R12：行内公式内部边界空白 / 前后紧贴字母数字。

    实测（GitHub /markdown API）：
      $ p$      → 不识别   $p $      → 不识别
      abc$p$    → 不识别   第1个$p$  → 不识别
      $\theta$最大 → 识别（closer 后中文无碍，早期版本曾误报，已修正）
    """
    out = []
    for kind, ln, body in get_math_blocks(ctx):
        if kind != 'inline':
            continue
        if body.startswith(' ') or body.endswith(' '):
            out.append((ln, f'行内公式 $ 内侧紧贴空白，GitHub 不识别：${body[:40]}$'))
    for i, ln in enumerate(ctx['masked_lines'], 1):
        if ln.strip() == '$$':
            continue
        for m in re.finditer(r'(?<!\$)\$[^\$\n]+?\$(?!\$)', ln):
            prev = ln[m.start() - 1] if m.start() > 0 else ''
            if prev and re.match(r'[A-Za-z0-9]', prev):
                out.append((i, f'行内公式 $ 前紧贴字母/数字「{prev}」，GitHub 不识别：'
                               f'{ln[max(0, m.start()-10):m.start()+26]}'))
    return out


def _d_align_star(ctx):
    out = []
    for i, ln in enumerate(ctx['masked_lines'], 1):
        if r'\begin{align*}' in ln or r'\begin{align}' in ln:
            out.append((i, '带星号/裸 align 环境，GitHub MathJax 支持差，应改为 aligned'))
    return out


def _d_split_in_cases(ctx):
    out = []
    for i, ln in enumerate(ctx['masked_lines'], 1):
        if r'\begin{split}' in ln:
            out.append((i, 'cases 内嵌 split 属非法嵌套，应去掉 split 层'))
    return out


def _d_backslash_blank(ctx):
    out = []
    lines = ctx['masked_lines']
    for i, ln in enumerate(lines, 1):
        if ln.rstrip().endswith(r'\\') and i < len(lines) and not lines[i].strip():
            out.append((i, r'\\ 换行后紧跟空行，公式块会被切断'))
    return out


def _d_bare_multiline(ctx):
    out = []
    for kind, ln, body in get_math_blocks(ctx):
        if kind != 'block':
            continue
        rows = [r for r in body.split('\n') if r.strip()]
        if len(rows) < 2:
            continue
        has_env = re.search(r'\\begin\{(aligned|cases|bmatrix|matrix|gathered|split)\}', body)
        has_break = r'\\' in body
        if not has_env and not has_break:
            out.append((ln, f'裸多行公式（{len(rows)} 行、无 \\\\ 无环境），MathJax 会挤成一行'))
    return out


def _d_structure(ctx):
    out = []
    for kind, ln, body in get_math_blocks(ctx):
        b = re.findall(r'\\begin\{([^}]+)\}', body)
        e = re.findall(r'\\end\{([^}]+)\}', body)
        if sorted(b) != sorted(e):
            out.append((ln, f'{kind} 环境 begin/end 不配对：{b} vs {e}'))
        nl, nr = len(re.findall(r'\\left\b', body)), len(re.findall(r'\\right\b', body))
        if nl != nr:
            out.append((ln, f'{kind} \\left/\\right 不配对：{nl} vs {nr}'))
        t = body.replace(r'\{', '').replace(r'\}', '')
        if t.count('{') != t.count('}'):
            out.append((ln, f'{kind} 花括号不配对'))
    return out


def _d_unsupported(ctx):
    out = []
    for kind, ln, body in get_math_blocks(ctx):
        for c in UNSUPPORTED_COMMANDS:
            if c in body:
                out.append((ln, f'{kind} 含 GitHub 不支持的命令 {c}'))
    return out


def _d_underbrace(ctx):
    out = []
    for kind, ln, body in get_math_blocks(ctx):
        # }_ 组合是标点边界，两个 }_ 会被 Markdown 配对成斜体，切断公式
        if body.count('}_') >= 2:
            out.append((ln, f'{kind} 含多处 }}_ 下划线组合，会被 Markdown 解析成斜体切断公式'))
    return out


def _d_list_symbol_in_math(ctx):
    out = []
    for kind, ln, body in get_math_blocks(ctx):
        if kind != 'block':
            continue
        for row in body.split('\n'):
            if re.match(r'^\s*[+*]\s', row) or re.match(r'^\s*\d+\.\s', row) or re.match(r'^\s*>\s', row):
                out.append((ln, f'公式块内以列表/引用符号开头：{row.strip()[:48]}'))
                break
    return out


def _d_text_cjk(ctx):
    out = []
    for kind, ln, body in get_math_blocks(ctx):
        for m in re.finditer(r'\\(?:text|mathrm|mathbf|textit)\{([^}]*)\}', body):
            if re.search(r'[\u4e00-\u9fff]', m.group(1)):
                out.append((ln, f'{kind} 的 {m.group(0)[:24]} 含中文，MathJax 中文字体不稳'))
    return out


def _strip_wrapped_text(body):
    """先剔除已被 \\text{}/\\mathrm{} 等包裹的内容，再剔除 LaTeX 命令名。
    顺序不能反：若先删命令名，{odds} 会被误当成裸英文。"""
    tmp = re.sub(r'\\(?:text|mathrm|mathbf|mathit|mathsf|operatorname)\{[^}]*\}', '', body)
    tmp = re.sub(r'\\[a-zA-Z]+', '', tmp)
    return tmp


def _d_bare_english(ctx):
    out = []
    for kind, ln, body in get_math_blocks(ctx):
        for w in re.findall(r'[a-zA-Z]{3,}', _strip_wrapped_text(body)):
            if w not in LATEX_COMMANDS:
                flag = '可自动' if w.lower() in SAFE_TEXT_WORDS else '需人工确认'
                out.append((ln, f'{kind} 裸英文单词 "{w}"（{flag}），会渲染成斜体变量连乘'))
    return out


def _d_img_style(ctx):
    out = []
    for i, ln in enumerate(ctx['masked_lines'], 1):
        if '<img' in ln and ('style=' in ln or 'zoom' in ln):
            out.append((i, '<img> 带 style/zoom，GitHub 会忽略内联样式'))
    return out


def _iter_img_urls(line):
    """依次产出图片 URL：优先 src="..."，再取 ![](...)。
    分开匹配，避免 ![](path with space.png) 被 \\s 截断。"""
    for m in re.finditer(r'src="([^"]+)"', line):
        yield m.group(1)
    for m in re.finditer(r'!\[[^\]]*\]\(([^)]+)\)', line):
        yield m.group(1)


def _d_img_path(ctx):
    out = []
    for i, ln in enumerate(ctx['masked_lines'], 1):
        for u in _iter_img_urls(ln):
            if u.startswith('http'):
                continue
            if u.startswith('/'):
                out.append((i, f'图片路径以 / 开头，GitHub 会解析到域名根：{u[:52]}'))
            if '%' in u:
                out.append((i, f'图片路径含 URL 编码（多为中文目录）：{u[:52]}'))
            if re.search(r'[\u4e00-\u9fff\s]', u):
                out.append((i, f'图片路径含中文或空格：{u[:52]}'))
    return out


def _d_img_missing(ctx):
    out = []
    rel = ctx.get('rel_path')
    if not rel:
        return out
    base = os.path.dirname(rel)
    import urllib.parse
    for i, ln in enumerate(ctx['masked_lines'], 1):
        for u in _iter_img_urls(ln):
            if u.startswith('http'):
                continue
            fp = os.path.normpath(os.path.join(base, urllib.parse.unquote(u)))
            if not os.path.exists(fp):
                out.append((i, f'图片文件不存在：{u[:60]}'))
    return out


# ---------------------------------------------------------------------------
# 修复函数（只对 auto=True 的规则调用）
# ---------------------------------------------------------------------------

def _f_indented_math(text, ctx):
    return re.sub(r'(?m)^[ \t]+(\$\$)\s*$', r'\1', text)


def _f_deep_indent(text, ctx):
    return re.sub(r'(?m)^ {4,}(?=\S)', '', text)


def _f_alt_delimiters(text, ctx):
    text = re.sub(r'\\\((.+?)\\\)', lambda m: '$' + m.group(1) + '$', text)
    text = re.sub(r'\\\[(.+?)\\\]', lambda m: '$$' + m.group(1) + '$$', text, flags=re.S)
    return text


def _f_cjk_punct_in_math(text, ctx):
    def repl(m):
        body = m.group(1)
        body = body.replace('，', ',').replace('（', '(').replace('）', ')')
        body = body.replace('∞', r'\infty').replace('－', '-')
        return '$' + body + '$'
    return re.sub(r'(?<!\$)\$([^\$\n]+?)\$(?!\$)', repl, text)


def _f_align_star(text, ctx):
    return text.replace(r'\begin{align*}', r'\begin{aligned}') \
               .replace(r'\end{align*}', r'\end{aligned}') \
               .replace(r'\begin{align}', r'\begin{aligned}') \
               .replace(r'\end{align}', r'\end{aligned}')


def _f_split_in_cases(text, ctx):
    text = text.replace(r'\begin{split}' + '\n', '').replace(r'\begin{split}', '')
    text = text.replace(r'\end{split}' + '\n', '').replace(r'\end{split}', '')
    return text


def _f_backslash_blank(text, ctx):
    return re.sub(r'(?m)(\\\\$)\n[ \t]*\n', r'\1\n', text)


def _f_img_style(text, ctx):
    return re.sub(r'\s*style="[^"]*"', '', text)


def _f_math_open_boundary(text, ctx):
    """R14：给 opener $ 前补一个 ASCII 空格。只处理行内公式，跳过 $$ 块与代码区。"""
    bad = r'[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef「」『』【】《》、，；：？！（）A-Za-z0-9]'
    lines = text.split('\n')
    out = []
    in_fence = False
    in_blk = False
    for ln in lines:
        if re.match(r'^\s*(```|~~~)', ln):
            in_fence = not in_fence
            out.append(ln); continue
        if in_fence:
            out.append(ln); continue
        if ln.strip() == '$$':
            in_blk = not in_blk
            out.append(ln); continue
        if in_blk:
            out.append(ln); continue

        codes = []
        def stash(m):
            codes.append(m.group(0))
            return f'\x00C{len(codes)-1}\x00'
        ln = re.sub(r'`[^`\n]+`', stash, ln)

        parts, pos = [], 0
        for m in re.finditer(r'(?<!\$)\$([^\$\n]+?)\$(?!\$)', ln):
            parts.append(ln[pos:m.start()])
            prev = ln[m.start() - 1] if m.start() > 0 else ''
            body = m.group(1).strip()  # R12：清掉 $ 内侧空白
            frag = '$' + body + '$'
            if prev and re.match(bad, prev):
                frag = ' ' + frag
            parts.append(frag)
            pos = m.end()
        parts.append(ln[pos:])
        ln = ''.join(parts)
        ln = re.sub(r'\x00C(\d+)\x00', lambda m: codes[int(m.group(1))], ln)
        out.append(ln)
    return '\n'.join(out)


def _f_raw_lt(text, ctx):
    """R15：公式内裸 < → \\lt，跳过代码区。"""
    lines = text.split('\n')
    out, in_fence = [], False
    for ln in lines:
        if re.match(r'^\s*(```|~~~)', ln):
            in_fence = not in_fence
            out.append(ln); continue
        if in_fence:
            out.append(ln); continue
        out.append(re.sub(r'(?<!\\)<(?![a-zA-Z/])', r'\\lt ', ln))
    return '\n'.join(out)


def _f_bare_english(text, ctx):
    r"""只处理高置信词，且跳过已被 \text{}/\mathrm{} 包裹的。"""
    def repl(m):
        body = m.group(1)
        words = [w for w in re.findall(r'[a-zA-Z]{3,}', _strip_wrapped_text(body))
                 if w.lower() in SAFE_TEXT_WORDS]
        for w in sorted(set(words), key=len, reverse=True):
            # 只替换未被 \xxx{...} 包裹的独立单词
            body = re.sub(r'(?<!\\[a-zA-Z])(?<![a-zA-Z\\{])' + re.escape(w) + r'(?![a-zA-Z}])',
                          r'\\text{' + w + '}', body)
        return '$' + body + '$'
    return re.sub(r'(?<!\$)\$([^\$\n]+?)\$(?!\$)', repl, text)


# ---------------------------------------------------------------------------
# 规则表：新增规则只需在此追加
# ---------------------------------------------------------------------------

RULES = [
    # --- 结构 ---
    dict(id='R01', cat='结构', name='缩进的块级公式定界符', sev='FATAL', auto=True,
         symptom='公式整段显示为 $$...源码',
         cause='GitHub 只认 ≤3 空格缩进的 $$；≥4 空格被判为缩进代码块',
         fixdesc='把 $$ 顶格',
         detect=_d_indented_math, fix=_f_indented_math, source='第1轮/第2轮'),
    dict(id='R02', cat='结构', name='多层嵌套列表混排公式', sev='FATAL', auto=False,
         symptom='公式块之后的说明文字变成灰底代码块',
         cause='顶格 $$ 打断列表，后续 5 空格缩进文字失去列表归属，被判缩进代码块；且 GitHub 不认 5 空格内的公式',
         fixdesc='把该节改成「##### 标题 + 顶格段落 + 顶格公式块」，不要嵌套列表',
         detect=_d_deep_indent_lines, fix=_f_deep_indent, source='第2轮'),
    dict(id='R03', cat='结构', name='$$ 未成对', sev='FATAL', auto=False,
         symptom='半个文档显示成源码',
         cause='公式定界符缺失或多余',
         fixdesc='人工补齐 $$',
         detect=_d_unpaired_dollars, fix=None, source='第1轮'),
    # --- 定界符 ---
    dict(id='R10', cat='定界符', name='\\(...\\) / \\[...\\] 定界符', sev='FATAL', auto=True,
         symptom='公式完全不渲染，显示原样',
         cause='GitHub 只识别 $...$ 与 $$...$$',
         fixdesc='转换为 $...$ / $$...$$',
         detect=_d_alt_delimiters, fix=_f_alt_delimiters, source='第1轮'),
    dict(id='R11', cat='定界符', name='公式内含中文或全角字符', sev='FATAL', auto=False,
         symptom='整块公式降级为源码',
         cause='MathJax 解析中文失败；中文逗号「，」、中文括号等全角符号同样致命',
         fixdesc='中文移到公式外的正文；全角标点改半角；∞ 改 \\infty',
         detect=_d_inline_cjk, fix=None, source='第1轮'),
    dict(id='R12', cat='定界符', name='行内公式内侧空白 / 前紧贴字母数字', sev='FATAL', auto=False,
         symptom='个别行内公式不渲染',
         cause='$ 内侧紧贴空白（$ p$ / $p $），或 opener $ 前紧贴 ASCII 字母数字'
               '（abc$p$），GitHub MathJax 均不识别。'
               '注意：closer $ 后紧贴中文是安全的，不要误改',
         fixdesc='删掉 $ 内侧空白；字母数字与 $ 之间补空格',
         detect=_d_brace_boundary, fix=None, source='第4轮实测'),
    dict(id='R13', cat='定界符', name='行内公式含全角标点', sev='FATAL', auto=True,
         symptom='行内公式不渲染',
         cause='全角逗号/括号/Unicode 数学符号在 MathJax 内不合法',
         fixdesc='自动替换 ，→ , 、（→ ( 、∞ → \\infty',
         detect=lambda ctx: [], fix=_f_cjk_punct_in_math, source='第1轮'),
    dict(id='R14', cat='定界符', name='行内公式 $ 前紧贴中文', sev='FATAL', auto=True,
         symptom='公式整体显示为源码，最常见于「注意：$...」「其中，$...」「（$...）」及表格单元格',
         cause='GitHub MathJax 要求 opener $ 前是 ASCII 空白/行首/ASCII 标点；'
               '中文字符与中文标点（：，；、（）「」【】）会阻断识别。实测 注意：$p$ 不渲染、注意： $p$ 渲染',
         fixdesc='在 opener $ 前补一个 ASCII 空格（closer 后不需要空格）',
         detect=_d_math_open_boundary, fix=_f_math_open_boundary, source='第4轮'),
    dict(id='R15', cat='环境', name='公式内裸 < 号', sev='FATAL', auto=True,
         symptom='公式虽被识别，但小于号位置渲染异常或整块报错',
         cause='裸 < 被 Markdown 层 HTML 转义成 &lt;，MathJax 收到 &lt; 无法解析',
         fixdesc='把公式内裸 < 替换为 \\lt（\\leq / \\geq / > 不受影响）',
         detect=_d_raw_lt, fix=_f_raw_lt, source='第4轮'),
    # --- 环境 ---
    dict(id='R20', cat='环境', name='align / align* 环境', sev='FATAL', auto=True,
         symptom='多行公式显示为源码或报错',
         cause='GitHub MathJax 对带星号及裸 align 支持差',
         fixdesc='统一改为 \\begin{aligned} ... \\end{aligned}（外层仍用 $$）',
         detect=_d_align_star, fix=_f_align_star, source='第2轮'),
    dict(id='R21', cat='环境', name='cases 内嵌 split', sev='FATAL', auto=True,
         symptom='cases 公式显示异常',
         cause='cases 里套 split 属非法嵌套',
         fixdesc='去掉 split 层，cases 内直接多行',
         detect=_d_split_in_cases, fix=_f_split_in_cases, source='第1轮'),
    dict(id='R22', cat='环境', name='\\\\ 后紧跟空行', sev='FATAL', auto=True,
         symptom='公式从中间断开',
         cause='空行结束公式块',
         fixdesc='删除该空行',
         detect=_d_backslash_blank, fix=_f_backslash_blank, source='第1轮'),
    dict(id='R23', cat='环境', name='裸多行公式', sev='WARN', auto=False,
         symptom='多行推导被挤成一行，等号重叠',
         cause='块内多行但既无 \\\\ 也无 aligned/cases 环境',
         fixdesc='包进 \\begin{aligned}，用 \\\\ 换行、& 对齐',
         detect=_d_bare_multiline, fix=None, source='第3轮'),
    dict(id='R24', cat='环境', name='环境/括号不配对', sev='FATAL', auto=False,
         symptom='MathJax 报红或显示源码',
         cause='begin/end、\\left/\\right、{} 不配对',
         fixdesc='人工修正 LaTeX 结构',
         detect=_d_structure, fix=None, source='验收方法'),
    dict(id='R25', cat='环境', name='GitHub 不支持的命令', sev='FATAL', auto=False,
         symptom='公式报错',
         cause='\\tag \\label \\substack \\cancel \\newcommand 等不受支持',
         fixdesc='改用等价写法或移出公式',
         detect=_d_unsupported, fix=None, source='GitHub 参考'),
    dict(id='R26', cat='环境', name='underbrace 的 }_ 组合', sev='FATAL', auto=False,
         symptom='公式被 <em> 斜体标签从中间切断，后半段变源码',
         cause='} 是标点边界，两个 }_ 被 Markdown 配对成斜体',
         fixdesc='去掉 \\underbrace，把标注说明移到正文；或多行 aligned 且行首不以 + 开头',
         detect=_d_underbrace, fix=None, source='第2轮'),
    dict(id='R27', cat='环境', name='公式块内以列表符号开头', sev='FATAL', auto=False,
         symptom='公式被列表标签切断',
         cause='以 +、-、*、数字.、> 开头的行被 Markdown 当列表/引用',
         fixdesc='改为 aligned 环境并把运算符放在 & 之后',
         detect=_d_list_symbol_in_math, fix=None, source='第2轮'),
    # --- 文本 ---
    dict(id='R30', cat='文本', name='\\text{中文} / \\mathrm{中文}', sev='WARN', auto=False,
         symptom='中文显示为方块或整块异常',
         cause='MathJax 中文字体覆盖不全',
         fixdesc='中文移到正文；公式里改用英文标签或拼音缩写（如 \\mathrm{mal}）',
         detect=_d_text_cjk, fix=None, source='第2轮'),
    dict(id='R31', cat='文本', name='裸英文单词', sev='WARN', auto=True,
         symptom='odds / threshold 显示成 t·h·r·e·s·h·o·l·d 斜体连乘',
         cause='MathJax 把连续字母当作多个变量相乘',
         fixdesc='高置信词自动包 \\text{}；其余报 WARN 人工确认',
         detect=_d_bare_english, fix=_f_bare_english, source='第3轮'),
    # --- 图片 ---
    dict(id='R40', cat='图片', name='<img> 内联 style', sev='WARN', auto=True,
         symptom='Typora 的 zoom 缩放失效（不影响显示）',
         cause='GitHub 过滤 inline style',
         fixdesc='删除 style，改用 ![](path) 或 width 属性',
         detect=_d_img_style, fix=_f_img_style, source='第1轮'),
    dict(id='R41', cat='图片', name='图片路径不合规', sev='FATAL', auto=False,
         symptom='图片裂图',
         cause='以 / 开头、URL 编码中文目录、中文/空格文件名、大小写不匹配',
         fixdesc='改成相对路径 + 纯英文小写文件名，不要用 / 开头',
         detect=_d_img_path, fix=None, source='图片轮'),
    dict(id='R42', cat='图片', name='图片文件缺失', sev='FATAL', auto=False,
         symptom='图片裂图',
         cause='只提交了 .md，没提交图片文件',
         fixdesc='把图片一起放进仓库并 git add/commit；或改用图床外链',
         detect=_d_img_missing, fix=None, source='图片轮'),
]


def mask_code(text):
    """把 fenced code block 与行内代码内容替换成等长空白，保持行数与行号不变。

    目的：文档里若用示例代码演示坏写法（例如 \"不要写 \\\\(...\\\\)\"），
    检测时不应把示例当成真实违规。检测一律基于 masked_lines。
    """
    out = []
    in_fence = False
    for ln in text.split('\n'):
        if re.match(r'^\s*(```|~~~)', ln):
            in_fence = not in_fence
            out.append('')
            continue
        if in_fence:
            out.append('')
            continue
        # 用等长 'x' 占位（不是空格），避免把行内代码误判为行首缩进
        out.append(re.sub(r'`[^`]*`', lambda m: 'x' * len(m.group(0)), ln))
    return out


def build_ctx(text, rel_path=None):
    """构造检测上下文。lines 为原文；masked_lines 供所有 detect 使用。"""
    lines = text.split('\n')
    masked = mask_code(text)
    maths = []
    inblk = False
    buf, start = [], 0
    for i, ln in enumerate(masked, 1):
        if ln.strip() == '$$':
            if inblk:
                maths.append(('block', start, '\n'.join(buf)))
                buf = []
            else:
                start = i
            inblk = not inblk
            continue
        if inblk:
            buf.append(ln)
        else:
            for m in re.finditer(r'(?<!\$)\$([^\$\n]+?)\$(?!\$)', ln):
                maths.append(('inline', i, m.group(1)))
    return dict(text=text, lines=lines, masked_lines=masked,
                math_blocks=maths, rel_path=rel_path)


def run_check(text, rel_path=None):
    """返回 [(rule, findings)]"""
    ctx = build_ctx(text, rel_path)
    res = []
    for r in RULES:
        try:
            f = r['detect'](ctx)
        except Exception as e:
            f = [(0, f'规则 {r["id"]} 检测异常: {e}')]
        if f:
            res.append((r, f))
    return res


def apply_fixes(text, rel_path=None, only_ids=None):
    """按规则顺序执行可自动修复项，返回 (新文本, 已应用规则ID列表)。

    自动修复只作用于「非代码区」：先把 fenced code 与行内代码抽出来用占位符保护，
    跑完所有规则再原样还原，避免把文档里演示坏写法的示例代码改掉。
    """
    stash = []

    def protect(t):
        def repl_code(m):
            stash.append(m.group(0))
            return f'\x00CODE{len(stash) - 1}\x00'
        # fenced code block（含围栏行）
        t = re.sub(r'(?ms)^```.*?^```[ \t]*$', repl_code, t)
        t = re.sub(r'(?ms)^~~~.*?^~~~[ \t]*$', repl_code, t)
        # 行内代码
        t = re.sub(r'`[^`\n]+`', repl_code, t)
        return t

    def restore(t):
        return re.sub(r'\x00CODE(\d+)\x00', lambda m: stash[int(m.group(1))], t)

    work = protect(text)
    applied = []
    for r in RULES:
        if not r['auto'] or r['fix'] is None:
            continue
        if only_ids and r['id'] not in only_ids:
            continue
        ctx = build_ctx(work, rel_path)
        new = r['fix'](work, ctx)
        if new != work:
            work = new
            applied.append(r['id'])
    return restore(work), applied


def rules_table_rows():
    """供文档生成使用"""
    for r in RULES:
        yield (r['id'], r['cat'], r['name'], r['sev'],
               '自动' if r['auto'] else '人工', r['source'], r['symptom'], r['cause'], r['fixdesc'])
