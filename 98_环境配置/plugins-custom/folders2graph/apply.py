#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
folders2graph 补丁脚本（补丁版本 1.2.0+layered.23）

作用：从官方原版 main.js（1.2.0）生成带有下面几处改动的版本，
     写入 .obsidian/plugins/folders2graph/main.js。

补丁源码：
  - patch-methods.js           → 注入「节点补丁类」（布局 / 悬停 / 着色深度）
  - patch-injector-methods.js  → 注入 GraphDataInjector（透明文件夹 / 路径隐藏）
本文件负责核对原版、拼接、写入。

改动一：文件夹节点按层级使用不同颜色（transparentFolders 路径段不计入深度）
改动二：根节点的显示名称取 data.json 中的 rootNodeLabel。
改动三：radialLayout=false 时，布局稳定后把指定层级（pinnedDepths）的文件夹节点固定在当前位置。
改动四：放射状布局（固定地址、扇区、分带、错位）
改动五：悬停知识点时临时显示关联笔记（hoverReveal）
改动六（.17）：transparentFolders —— 列出的文件夹不建图谱节点，子挂到最近非透明祖先
改动七（.17）：hidePathPatterns —— glob 匹配的笔记路径默认不进图谱（非折叠）
改动八（.18）：hidePathPatterns 匹配时兼容节点 id 带/不带 .md
改动九（.19）：孤立/根级笔记外圈起始角相对大节点错开半格，避免共线
改动十（.20）：radialLabelWidth + 更大环余量，减轻长课名与邻主题标签重叠
改动十一（.21）：深度≥3 文件夹子节点锁在父 Voronoi 子扇区，避免课夹侵占邻主题
改动十二（.22）：课下知识点在父扇区够宽时同样 Voronoi 锁定；过窄（密图压测）回退整扇区
改动十三（.23）：非对称留白 + 收紧半角；根级 rest 落在深度≤2 最大角空隙（导论避 Prob/Stat）

用法（在任意目录下执行均可，路径按脚本自身位置推算）：
    python apply.py                 生成修改版并写入插件目录
    python apply.py --check         只核对，不写入：确认插件目录里的 main.js 与预期输出一致
    python apply.py --restore       还原为官方原版
    python apply.py --out 文件路径   只把生成结果写到指定文件（测试用，不动插件目录）
"""

import hashlib
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
UPSTREAM = HERE / "upstream" / "main.js"
METHODS = HERE / "patch-methods.js"
INJECTOR_METHODS = HERE / "patch-injector-methods.js"
def find_vault_root(start: Path) -> Path:
    """向上查找含 .obsidian 的目录作为仓库根（本脚本可放在任意层级的工具目录里）。"""
    for p in [start] + list(start.parents):
        if (p / ".obsidian").is_dir():
            return p
    return start.parents[2]  # 兼容旧布局

TARGET = find_vault_root(HERE) / ".obsidian" / "plugins" / "folders2graph" / "main.js"
VERSION = "1.2.0+layered.23"

# 官方 1.2.0 发布包中 main.js 的 SHA-256（与 GitHub 发布页的 digest 一致）
UPSTREAM_SHA256 = "0be1783429f30642c049161b28196be6b1ab9697f20fb00655bf18483aff8e61"


def build_replacements():
    """返回 (原文, 替换后) 列表。每一条原文必须恰好出现 1 次，否则中止，避免改错位置。"""
    methods = METHODS.read_text(encoding="utf-8")
    if methods.count("/*") != methods.count("*/"):
        sys.exit("ABORT: patch-methods.js has unbalanced block comments.")
    inj = INJECTOR_METHODS.read_text(encoding="utf-8")
    if inj.count("/*") != inj.count("*/"):
        sys.exit("ABORT: patch-injector-methods.js has unbalanced block comments.")
    return [
        # 改动一（a）：取色时调用新增的 __f2gColor，按节点深度决定颜色
        (
            'return"f2g_node"===this.type?{a:1,rgb:u.getColorNumber(u.settings.nodeColor)}:',
            'return"f2g_node"===this.type?{a:1,rgb:u.getColorNumber(u.__f2gColor(this.id))}:',
        ),
        # 改动一（b）~ 改动五：把 patch-methods.js 里的全部方法插入节点补丁类
        (
            "}patch(n){if(0!==n.nodes.length){",
            "}" + methods + "\npatch(n){if(0!==n.nodes.length){",
        ),
        # 改动六、七：注入器方法 + 在记下全量节点之前做透明夹 / 路径隐藏
        (
            "getGhostHeadingIds(){return this.ghostHeadingIds}install(c,p){",
            "getGhostHeadingIds(){return this.ghostHeadingIds}" + inj + "\ninstall(c,p){",
        ),
        (
            "this.allNodeIds=new Set(Object.keys(d.nodes)),",
            "this.__f2gApplyVaultFilters(d),"
            "this.allNodeIds=new Set(Object.keys(d.nodes)),c.__f2gUniverse=this.allNodeIds,c.__f2gInjector=this,",
        ),
        # 改动二：根节点显示 rootNodeLabel
        (
            "s.getDisplayText=function(){return this.type===a?u.extractHeadingFromNodeId(this.id):t.call(this)}",
            's.getDisplayText=function(){return this.type===a?u.extractHeadingFromNodeId(this.id):'
            '"f2g_node"===this.type&&"/"===this.id&&u.settings.rootNodeLabel?'
            "u.settings.rootNodeLabel:t.call(this)}",
        ),
        # 改动三、四：在节点每帧的绘制函数开头调用 __f2gTick
        (
            "s[n]=function(...t){if(f.apply(this,t),this.circle){",
            "s[n]=function(...t){if(u.__f2gTick(this),f.apply(this,t),this.circle){",
        ),
        # 改动四：图谱数据更新时打标记，下一帧由 __f2gTick 触发重新计算位置
        (
            "n=c.originalSetData(d);return p(c),n",
            "n=c.originalSetData(d);c.__f2gNeedLayout=!0;return p(c),n",
        ),
        # 改动五：悬停时放行的节点不再被删除（hiddenNodes 本身不动，不与折叠操作互相覆盖）
        (
            "for(var t of Object.keys(this.settings.hiddenNodes))delete d.nodes[t];",
            "for(var t of Object.keys(this.settings.hiddenNodes))"
            "this.__f2gReveal&&this.__f2gReveal.has(t)||delete d.nodes[t];",
        ),
        (
            "this.settings.hiddenNodes[o]&&delete i.links[o];",
            "this.settings.hiddenNodes[o]&&!(this.__f2gReveal&&this.__f2gReveal.has(o))&&delete i.links[o];",
        ),
        # 改动五：把 app 和刷新函数交给补丁类，悬停时需要读取链接索引并刷新图谱
        (
            "constructor(e,t,i,s,n,a){this.settings=e,this.hierarchy=t,this.handleRecursiveUnfold=i,this.getSuppressNextContextMenu=s,this.setSuppressNextContextMenu=n,this.isGhostNode=a}",
            "constructor(e,t,i,s,n,a,o,r){this.settings=e,this.hierarchy=t,this.handleRecursiveUnfold=i,"
            "this.getSuppressNextContextMenu=s,this.setSuppressNextContextMenu=n,this.isGhostNode=a,"
            "this.app=o,this.refresh=r}",
        ),
        (
            "e=>this.__injector.getGhostFolderIds().has(e)||this.__injector.getGhostHeadingIds().has(e)),this.addCommand(",
            "e=>this.__injector.getGhostFolderIds().has(e)||this.__injector.getGhostHeadingIds().has(e),"
            "this.app,()=>this.refreshGraphLeaves()),this.addCommand(",
        ),
        # 改动五：卸载补丁时清掉悬停放行集合、还原渲染器的悬停回调
        (
            "unpatch(e){if(0!==e.nodes.length){",
            "unpatch(e){this.__f2gRestore(!1);"
            "if(e.__f2gHoverHooked){e.onNodeHover=e.__f2gOrigHover,e.onNodeUnhover=e.__f2gOrigUnhover,"
            "delete e.__f2gHoverHooked}if(0!==e.nodes.length){",
        ),
    ]


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def build() -> bytes:
    """读入官方原版，应用全部替换，返回修改后的内容。"""
    original = UPSTREAM.read_bytes()
    digest = sha256(original)
    if digest != UPSTREAM_SHA256:
        sys.exit(
            "ABORT: upstream/main.js is not the official 1.2.0 file.\n"
            f"       expected sha256 {UPSTREAM_SHA256}\n"
            f"       actual   sha256 {digest}"
        )
    text = original.decode("utf-8")
    for index, (old, new) in enumerate(build_replacements(), start=1):
        count = text.count(old)
        if count != 1:
            sys.exit(
                f"ABORT: replacement #{index} expected exactly 1 match, found {count}.\n"
                "       The upstream file differs from what this patch was written for."
            )
        text = text.replace(old, new)
    return text.encode("utf-8")


def main() -> int:
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    if mode not in ("", "--check", "--restore", "--out"):
        sys.exit("usage: python apply.py [--check | --restore | --out FILE]")

    if mode == "--restore":
        TARGET.write_bytes(UPSTREAM.read_bytes())
        print("restored official 1.2.0 main.js")
        print("  target  ", TARGET)
        print("  sha256  ", sha256(TARGET.read_bytes()))
        return 0

    output = build()
    if mode == "--check":
        current = TARGET.read_bytes() if TARGET.exists() else b""
        ok = current == output
        print("patched main.js in plugin folder:", "OK (matches expected output)" if ok else "MISMATCH")
        if not ok:
            print("  expected sha256", sha256(output))
            print("  actual   sha256", sha256(current) if current else "(file missing)")
        return 0 if ok else 1

    if mode == "--out":
        if len(sys.argv) < 3:
            sys.exit("usage: python apply.py --out FILE")
        Path(sys.argv[2]).write_bytes(output)
        print("patched main.js written (test output)")
    else:
        TARGET.parent.mkdir(parents=True, exist_ok=True)
        TARGET.write_bytes(output)
        print("patched main.js written")
    print("  patch   ", VERSION)
    print("  upstream", UPSTREAM)
    print("  target  ", sys.argv[2] if mode == "--out" else TARGET)
    print("  sha256  ", sha256(output))
    return 0


if __name__ == "__main__":
    sys.exit(main())
