# -*- coding: utf-8 -*-
"""回归测试：确保规则库不漏检、不破坏正确写法。

运行： python tests/test_rules.py
"""
import io
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'scripts'))
import rules as R  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))


def load(name):
    with io.open(os.path.join(HERE, name), encoding='utf-8') as f:
        return f.read()


class TestCoverage(unittest.TestCase):
    """坏样例必须命中指定规则，且正确写法不被误报"""

    def test_badcase_hits_core_rules(self):
        text = load('fixtures/typora_badcase.md')
        found = {r['id'] for r, _ in R.run_check(text)}
        expected = {'R01', 'R10', 'R11', 'R12', 'R14', 'R15', 'R20', 'R21',
                    'R22', 'R23', 'R26', 'R27', 'R30', 'R31', 'R40', 'R41'}
        missing = expected - found
        self.assertFalse(missing, f'规则漏检: {sorted(missing)}')

    def test_good_math_not_flagged(self):
        good = r'''$$
\begin{aligned}
\text{odds} &= \frac{p}{1-p} \in (0, +\infty) \\
p &= \frac{1}{1+e^{-\theta^Tx}}
\end{aligned}
$$

$$
\hat y=\begin{cases}
1,\ p\geq \text{threshold}\\
0,\ p< \text{threshold}
\end{cases}
$$'''
        ids = [r['id'] for r, _ in R.run_check(good)]
        for bad in ('R03', 'R11', 'R20', 'R21', 'R23', 'R24', 'R25',
                    'R26', 'R27', 'R30', 'R31'):
            self.assertNotIn(bad, ids, f'正确写法被误报为 {bad}')

    def test_wrapped_words_not_flagged_as_bare_english(self):
        r"""回归：\text{odds} / \mathrm{mal} 不应被 R31 误报"""
        text = r'正文 $\theta_{\mathrm{mal}}$ 与 $\log(\text{odds})$ 结束'
        ids = [r['id'] for r, _ in R.run_check(text)]
        self.assertNotIn('R31', ids)

    def test_code_examples_not_flagged(self):
        """回归：讲解规则的文档用示例代码演示坏写法时，不应被判违规"""
        doc = r'''本工具会检查 `\(` 定界符。

```markdown
不要这样写：\(x+y\)
$$
\begin{align*}
a &= b
\end{align*}
$$
```
'''
        ids = [r['id'] for r, _ in R.run_check(doc)]
        for bad in ('R10', 'R20', 'R03', 'R11'):
            self.assertNotIn(bad, ids, f'代码示例被误报为 {bad}')

    def test_fix_preserves_code_examples(self):
        """回归：fix 不能改动 fenced code 里的示例"""
        doc = '```markdown\n错误写法：\\(x+y\\)\n```\n\n真正正文 $p$ 正常。\n'
        new, _ = R.apply_fixes(doc)
        self.assertIn(r'\(x+y\)', new)

    def test_r14_cjk_boundary(self):
        """回归：中文标点后紧贴 $ 必须被检出并自动补空格"""
        text = '注意：$p$ 是关键。其中，$\\theta$ 为参数。\n'
        ids = [r['id'] for r, _ in R.run_check(text)]
        self.assertIn('R14', ids)
        new, applied = R.apply_fixes(text)
        self.assertIn('R14', applied)
        self.assertIn('注意： $p$', new)
        self.assertNotIn('R14', [r['id'] for r, _ in R.run_check(new)])

    def test_r15_raw_lt(self):
        """回归：公式内裸 < 必须被检出并替换为 \\lt"""
        text = '拉近（ $p_j<1$ 时系数为正）\n'
        ids = [r['id'] for r, _ in R.run_check(text)]
        self.assertIn('R15', ids)
        new, _ = R.apply_fixes(text)
        self.assertIn(r'\lt', new)

    def test_closer_cjk_not_flagged(self):
        """回归：closer $ 后紧贴中文是安全的，R12/R14 不得误报"""
        text = '参数 $\\theta$最大（结果），以及 $\\theta$是概率。\n'
        ids = [r['id'] for r, _ in R.run_check(text)]
        self.assertNotIn('R12', ids)
        self.assertNotIn('R14', ids)


class TestFixes(unittest.TestCase):
    def test_auto_fix_reduces_findings(self):
        text = load('fixtures/typora_badcase.md')
        n0 = sum(len(f) for _, f in R.run_check(text))
        new, applied = R.apply_fixes(text)
        n1 = sum(len(f) for _, f in R.run_check(new))
        self.assertLess(n1, n0, '自动修复应减少违规项')
        self.assertIn('R20', applied)
        self.assertIn('R10', applied)

    def test_fix_idempotent(self):
        """连跑两次不应继续改动（幂等）"""
        text = load('fixtures/typora_badcase.md')
        once, _ = R.apply_fixes(text)
        twice, applied2 = R.apply_fixes(once)
        self.assertEqual(once, twice, '自动修复必须幂等')
        self.assertEqual(applied2, [])

    def test_align_star_converted(self):
        text = r'$$\begin{align*}' + '\n' + r'a &= b' + '\n' + r'\end{align*}' + '\n$$'
        new, _ = R.apply_fixes(text)
        self.assertIn(r'\begin{aligned}', new)
        self.assertNotIn(r'\begin{align*}', new)


class TestStructure(unittest.TestCase):
    def test_dollars_paired_in_real_doc(self):
        real = os.environ.get('MD2GITHUB_REAL_DOC')
        if not real or not os.path.exists(real):
            self.skipTest('未设置 MD2GITHUB_REAL_DOC，跳过真实文档检查')
        with io.open(real, encoding='utf-8') as f:
            text = f.read()
        ids = [r['id'] for r, _ in R.run_check(text, os.path.abspath(real))]
        for bad in ('R01', 'R03', 'R10', 'R11', 'R20', 'R21', 'R22',
                    'R23', 'R24', 'R26', 'R27', 'R30', 'R31'):
            self.assertNotIn(bad, ids, f'真实文档仍有 {bad}')


if __name__ == '__main__':
    unittest.main(verbosity=2)
