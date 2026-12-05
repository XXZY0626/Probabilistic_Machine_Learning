# GitHub Math 渲染速查

> 面向「从 Typora 迁到 GitHub」的实用速查，不是完整 LaTeX 参考。
> 有疑问时用 `python scripts/md2github.py verify` 做最小复现，别靠记忆。

---

## 1. 定界符

| 写法 | GitHub | 说明 |
|---|---|---|
| `$ ... $` | 支持 | 行内公式 |
| `$$ ... $$` | 支持 | 块级公式，**必须顶格、独占一行、前后空行** |
| `\( ... \)` | **不支持** | 改用 `$ ... $` |
| `\[ ... \]` | **不支持** | 改用 `$$ ... $$` |
| `\begin{equation}` | 不支持 | 用 `$$` + `aligned` |

块级公式标准模板：
```markdown
（空行）
$$
\begin{aligned}
a &= b \\
  &= c
\end{aligned}
$$
（空行）
```

---

## 2. 推荐 / 不推荐的环境

| 环境 | 结论 |
|---|---|
| `\begin{aligned} ... \end{aligned}` | **推荐**，多行对齐首选（外层包 `$$`） |
| `\begin{align}` / `\begin{align*}` | **不推荐**，星号版支持差 → 改 `aligned` |
| `\begin{split}` | 不推荐；尤其别嵌在 `cases` 里 |
| `\begin{cases}` | 支持，行间用 `\\`，但**别套 `split`** |
| `\begin{bmatrix}` / `pmatrix` / `matrix` | 支持 |
| `\begin{gathered}` | 支持 |
| `\begin{gather}` | 不推荐 |

---

## 3. 命令支持情况

**常用且安全**
`\frac \dfrac \sum \prod \int \lim \partial \nabla \infty`
`\alpha \beta \theta \ell \Delta \Theta \pi \sigma \Omega`
`\left \right \big \Big \bigl \bigr`
`\hat \bar \vec \tilde \overline \underline`
`\cdot \times \pm \geq \leq \neq \approx \equiv \sim \propto \in`
`\ln \log \exp \sin \cos \max \min`
`\text{} \mathrm{} \mathbf{} \boldsymbol{} \operatorname{}`
`\quad \qquad \, \; \! \qquad \ldots \cdots \vdots \ddots`
`\implies \iff \to \leftarrow \Rightarrow \mapsto`

**不支持 / 应避免**
`\tag` `\label` `\ref` `\eqref` `\eqref` `\newcommand` `\def`
`\require` `\cancel` `\substack` `\resizebox` `\includegraphics`

**高风险（语法合法但会被 Markdown 切断）**
- `\underbrace{...}_{...}`：两处 `}_` 会被配对成斜体 → 去掉或改 `aligned`
- 公式块内以 `+` `-` `*` `数字.` `>` 开头的行 → 被当列表/引用
- 成对的 `_` 在特殊位置 → 被当斜体

---

## 4. 字符与文本

| 内容 | 处理 |
|---|---|
| 中文 | **不要放进公式**（含 `\text{}`），移到正文 |
| 中文全角标点 `，（）【】` | 不要放公式，改半角 |
| Unicode 数学符号 `∞` `－` | 改 `\infty`、ASCII `-` |
| 连续英文单词 | 必须 `\text{odds}` `\text{threshold}`，否则渲染成变量连乘 |
| 中文标签想放公式 | 用英文或拼音缩写：`\mathrm{mal}`、`\mathrm{ben}` |
| 裸 `<` | 改用 `\lt`（会被 HTML 转义成 `&lt;`）；`\leq` `\geq` `>` 安全 |

## 4.1 行内公式 `$` 的边界规则（实测，极易踩坑）

**opener `$` 前必须是 ASCII 空白、行首或 ASCII 标点。**

| 输入 | 识别 | 说明 |
|---|---|---|
| `注意： $p$` | ✅ | 中文标点后有空格 |
| `注意：$p$` | ❌ | 中文冒号紧贴 |
| `只有，$\theta_j$` | ❌ | 中文逗号紧贴 |
| `其中$p$是概率` | ❌ | 中文紧贴 |
| `是「$j$」` | ❌ | 中文引号紧贴 |
| `**注意**：$\theta$` | ❌ | 加粗后中文冒号紧贴 |
| `abc$p$` / `第1个$p$` | ❌ | **ASCII 字母/数字紧贴也不行** |
| `$ p$` / `$p $` | ❌ | `$` 内侧紧贴空白 |
| `参数 $\theta$最大` | ✅ | **closer 后紧贴中文安全，不要补空格** |
| `$a|b$`（表格内） | ✅ | 竖线安全 |

**修法**：只在 opener `$` 前补一个空格。不要给 closer 后补空格，那会造成多余空白。
表格单元格同样适用此规则（表格本身不影响公式识别）。

---

## 5. Markdown 层污染（最容易被忽略）

GitHub 处理顺序：**Markdown 解析 → 识别 `$$` → 交给 MathJax**。

因此以下情况会让公式在 MathJax 接手前就被切断：

1. `$$` 缩进 ≥4 空格 → 判为**缩进代码块**
2. `$$` 在二级列表内缩进 5 空格 → **退化成纯文本**（GitHub 只认 ≤3 空格）
3. 顶格 `$$` 打断列表 → 后续缩进文字失去归属 → 变代码块
4. 公式块内空行 → 提前结束公式块
5. 公式内 `}_...}_` → 斜体
6. 公式内行首 `+` → 列表项

**最稳的结构**：不要嵌套列表，用标题分段 + 顶格段落 + 顶格 `$$` 块。

---

## 6. 验收方法

```bash
python scripts/md2github.py verify "<file>" --proxy http://127.0.0.1:PORT
```

底层是 GitHub 官方 API：
```
POST https://api.github.com/markdown
Headers: Accept: application/vnd.github+json
         User-Agent: <任意>
Body: {"text": "<markdown>", "mode": "gfm"}
```

返回 HTML 判读：
| 特征 | 含义 |
|---|---|
| `<math-renderer class="js-display-math">` | 块级公式识别成功 |
| `<math-renderer class="js-inline-math">` | 行内公式识别成功 |
| `<pre class="notranslate">` | **有内容被当代码块**，必须为 0 |
| `<p>$$` | **公式没被识别**，必须为 0 |
| `<em>` | **斜体误切公式**，必须为 0 |
| 剔除所有 `math-renderer` 后残留的字面 `$` | **漏识别的行内公式**，必须为 0 |
| `&lt;` / `&amp;lt;` | 公式内裸 `<` 被转义，必须为 0 |

> **最重要的一项：残留字面 `$`。** 只数「识别成功的公式数量」是不够的——
> v1.0.0 就是这样把 43 处漏网公式误报为"通过"的。
> 判据必须是「成功数 + 失败数」双向核对。

**局限**：API 不执行 MathJax，无法发现「能渲染但显示很怪」的问题
（裸英文单词、裸多行公式、中文方块字）。必须配合 `check` 静态检查。

---

## 7. 图片

- 图片文件必须与 `.md` 一起提交到仓库；`git status` 里要能看到。
- 相对路径、纯英文小写文件名、不要以 `/` 开头。
- 避免 URL 编码的中文目录名、空格、大小写不一致。
- `<img>` 的 `style="zoom:xx%"` 会被 GitHub 过滤，改用 `width` 属性。
- 私有仓库：未登录访客看不到仓库内图片。
- 单文件上限 100MB；国内访问 `raw.githubusercontent.com` 可能裂图。

---

## 8. 相关但不同的报错

| 报错 | 归类 |
|---|---|
| `403 Forbidden` / `Permission denied` / `Authentication failed` | 权限 / Token |
| `Connection was reset` / `timed out` / `Could not resolve host` | 网络，国内需配 Git 代理 |
| 公式显示成源码 | 本文档要解决的兼容性问题 |

代理（只对单个仓库生效）：
```bash
git config --local http.proxy  http://127.0.0.1:PORT
git config --local https.proxy http://127.0.0.1:PORT
git ls-remote origin HEAD
```
