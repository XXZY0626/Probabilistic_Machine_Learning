# 回归测试样例：汇集所有已知问题

这个样例故意包含每一类已知问题，用于验证规则库不会漏检。
**不要**把本文件当正常文档使用。

## R01 缩进的公式定界符

  $$
  a = b
  $$

## R10 错误的定界符

行内：\(x + y\) ；块级：\[z = w\]

## R11 公式内含中文

$$
目标函数\ J(\theta)=-\ell(\theta)
$$

## R13 全角标点在行内公式

值域 $(-∞，+∞)$ 超出范围 $p \in (0, 1)$

## R20 align 星号环境

$$
\begin{align*}
a &= b \\
c &= d
\end{align*}
$$

## R21 cases 套 split

$$
\begin{cases}
    \begin{split}
        A &= 1\\
        B &= 2
    \end{split}
\end{cases}
$$

## R22 \\ 后空行

$$
\begin{aligned}
a &= b \\

&= c
\end{aligned}
$$

## R23 裸多行公式

$$
a = b
= c
= d
$$

## R26 underbrace 的 }_ 组合

$$
x = -\underbrace{a}_{\text{term1}}
+ \underbrace{b}_{\text{term2}}
$$

## R27 公式块内以列表符号开头

$$
- a + b
$$

## R30 \text{中文}

$$
x = \text{恶性}
$$

## R31 裸英文单词

$$
odds = \frac{p}{1-p},\quad p \geq threshold
$$

## R14 行内公式 $ 前紧贴中文标点（第4轮实测）

注意：$\frac{\partial \theta}{\partial x}$ 是关键。

其中，$y^{(i)}$ 是真实值；$\ln h_\theta$ 是预测值。

**指示函数**（$j$ 表示类别），以及【 $\geq0$】。

`表格里的情况`：| 对 **任意** $j$，$\theta_j$ 都在 $Z^{(i)}$ 里 |

## R15 公式内裸 <

拉近（ $p_j<1$ 时系数为正）。

## R12 $ 内侧空白 / 前紧贴字母数字

注意： $ p$ 不识别，$q $ 也不识别，abc$r$ 同样不识别。

## R40 / R41 / R42 图片

<img src="images/%E6%9C%BA%E5%99%A8%E5%AD%A6%E4%B9%A0.assets/pic 1.png" style="zoom:50%;" />

![](images/missing.png)

## 正确写法对照（应 0 命中）

$$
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
$$
