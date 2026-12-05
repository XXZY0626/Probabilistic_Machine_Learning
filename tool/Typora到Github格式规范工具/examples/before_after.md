# 修改前后对比

以下例子都来自真实踩坑，左侧是 Typora 里能看、GitHub 会出问题的写法。

---

## 1. 缩进的公式块

**Before**（列表内缩进 5 空格 → GitHub 退化成纯文本）

```markdown
1. 项目一
   - 子项说明
     $$
     a = b
     $$
```

**After**（标题 + 顶格段落 + 顶格公式）

```markdown
##### 项目一

子项说明：

$$
a = b
$$
```

---

## 2. 中文混进公式

**Before**

```markdown
$$
目标函数\ J(\theta)=-\ell(\theta)
$$
```

**After**

目标函数：

```markdown
$$
J(\theta)=-\ell(\theta)
$$
```

---

## 3. 全角标点与 Unicode 符号

**Before**

```markdown
值域 $(-∞，+∞)$ 超出范围
```

**After**

```markdown
值域 $(-\infty, +\infty)$ 超出范围
```

---

## 4. align 星号环境

**Before**

```markdown
$$
\begin{align*}
a &= b \\
c &= d
\end{align*}
$$
```

**After**

```markdown
$$
\begin{aligned}
a &= b \\
c &= d
\end{aligned}
$$
```

---

## 5. cases 套 split

**Before**

```markdown
$$
\begin{cases}
    \begin{split}
        A &= 1\\
        B &= 2
    \end{split}
\end{cases}
$$
```

**After**

```markdown
$$
\begin{cases}
    A = 1\\
    B = 2
\end{cases}
$$
```

---

## 6. cases 里包含下划线的写法

**Before**（`}_` 成对 → 被 Markdown 当斜体，公式从中间切断）

```markdown
$$
J^{(i)}= -\underbrace{\theta_{y^{(i)}}^T x^{(i)}}_{\text{numerator}}
+ \underbrace{\ln\sum_{l=1}^{k} e^{\theta_l^T x^{(i)}}}_{\text{log-sum-exp}}
$$
```

**After**（去掉 underbrace，说明移到正文；且不以 `+` 开头）

```markdown
$$
\begin{aligned}
J^{(i)} = -\theta_{y^{(i)}}^T x^{(i)} + \ln\sum_{l=1}^{k} e^{\theta_l^T x^{(i)}}
\end{aligned}
$$
```

第一项（numerator）只含真实类参数；第二项（log-sum-exp）是公共分母。

---

## 7. 裸多行公式

**Before**（MathJax 挤成一行，等号重叠）

```markdown
$$
\sum_{j=1}^{k} I\left(y^{(i)} = j\right) \cdot \ln p_j^{(i)}
= \ln p_{y^{(i)}}^{(i)}
= \ln P\big(y=y^{(i)} \mid x^{(i)};\theta\big)
$$
```

**After**

```markdown
$$
\begin{aligned}
\sum_{j=1}^{k} I\left(y^{(i)} = j\right) \cdot \ln p_j^{(i)}
&= \ln p_{y^{(i)}}^{(i)} \\
&= \ln P\big(y=y^{(i)} \mid x^{(i)};\theta\big)
\end{aligned}
$$
```

---

## 8. 裸英文单词

**Before**（`t·h·r·e·s·h·o·l·d` 斜体连乘）

```markdown
$$
\hat y=\begin{cases}
1,\ p\geq threshold\\
0,\ p< threshold
\end{cases}
$$
```

**After**

```markdown
$$
\hat y=\begin{cases}
1,\ p\geq \text{threshold}\\
0,\ p< \text{threshold}
\end{cases}
$$
```

---

## 9. 图片

**Before**

```html
<img src="md-image-library/%E6%9C%BA%E5%99%A8%E5%AD%A6%E4%B9%A0.assets/image 1.png" style="zoom:33%;" />
```

**After**

```markdown
![](images/activation_curve.png)
```

同时确保 `images/activation_curve.png` 文件真的在仓库里，且已 `git add`。

---

## 10. 定界符

**Before**

```markdown
行内：\(x + y\)　块级：\[z = w\]
```

**After**

```markdown
行内：$x + y$　块级：

$$
z = w
$$
```
