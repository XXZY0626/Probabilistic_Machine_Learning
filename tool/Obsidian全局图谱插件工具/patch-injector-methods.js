/*
 * folders2graph 注入器补丁方法（补丁版本 1.2.0+layered.21）
 *
 * 由 apply.py 插入 GraphDataInjector 类体。只能写类方法。
 *
 * __f2gApplyVaultFilters：
 *   1) hidePathPatterns —— 按 glob 隐藏笔记（默认不进图谱，不是折叠）
 *   2) transparentFolders —— 文件夹不建节点，子节点挂到最近的非透明祖先
 *
 * .18：glob 匹配对笔记路径同时试探「带 / 不带 .md」，避免 Obsidian 节点 id 与配置写法不一致时漏藏。
 * 布局侧 .20 改动见 patch-methods.js（radialLabelWidth 等）。
 */

__f2gGlobMatch(path, pattern) {
  const p = String(pattern || "").replace(/\\/g, "/");
  const s = String(path || "").replace(/\\/g, "/");
  let re = "^";
  for (let i = 0; i < p.length; ) {
    if (p[i] === "*" && p[i + 1] === "*") {
      re += ".*";
      i += 2;
      if (p[i] === "/") i++;
    } else if (p[i] === "*") {
      re += "[^/]*";
      i++;
    } else if (".+^${}()|[]\\".indexOf(p[i]) >= 0) {
      re += "\\" + p[i];
      i++;
    } else {
      re += p[i];
      i++;
    }
  }
  re += "$";
  try { return new RegExp(re).test(s); } catch (err) { return false; }
}

/* 笔记 id / 模式都可能带或不带 .md，两侧各扩一版再比 */
__f2gNoteMatchesPattern(id, pattern) {
  const ids = [String(id || "").replace(/\\/g, "/")];
  const base = ids[0].toLowerCase().endsWith(".md") ? ids[0].slice(0, -3) : ids[0];
  if (ids.indexOf(base) < 0) ids.push(base);
  if (ids.indexOf(base + ".md") < 0) ids.push(base + ".md");
  const pats = [String(pattern || "").replace(/\\/g, "/")];
  const pb = pats[0].toLowerCase().endsWith(".md") ? pats[0].slice(0, -3) : pats[0];
  if (pats.indexOf(pb) < 0) pats.push(pb);
  if (!pb.endsWith("*") && pats.indexOf(pb + ".md") < 0) pats.push(pb + ".md");
  for (let i = 0; i < ids.length; i++) {
    for (let j = 0; j < pats.length; j++) {
      if (this.__f2gGlobMatch(ids[i], pats[j])) return true;
    }
  }
  return false;
}

__f2gNormFolderId(p) {
  p = String(p || "").replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
  return p ? "/" + p : null;
}

__f2gApplyVaultFilters(d) {
  try {
    const S = this.settings, H = this.hierarchy;
    if (!d || !d.nodes) return;
    const patterns = Array.isArray(S.hidePathPatterns) ? S.hidePathPatterns : [];
    const transparent = (Array.isArray(S.transparentFolders) ? S.transparentFolders : [])
      .map(x => this.__f2gNormFolderId(x))
      .filter(Boolean)
      .sort((a, b) => b.length - a.length);
    const isTransparent = id => transparent.indexOf(id) >= 0;

    /* 1. 按路径模式删除笔记节点（及指向它们的边） */
    if (patterns.length) {
      const hide = [];
      for (const id of Object.keys(d.nodes)) {
        if (id.charAt(0) === "/") continue;
        for (let i = 0; i < patterns.length; i++) {
          if (this.__f2gNoteMatchesPattern(id, patterns[i])) { hide.push(id); break; }
        }
      }
      for (let i = 0; i < hide.length; i++) {
        const id = hide[i];
        delete d.nodes[id];
        const par = H.parent[id];
        if (par && H.children[par]) {
          const ix = H.children[par].indexOf(id);
          if (ix >= 0) H.children[par].splice(ix, 1);
        }
        delete H.parent[id];
        delete H.children[id];
      }
      for (const n of Object.values(d.nodes)) {
        if (!n || !n.links) continue;
        for (let i = 0; i < hide.length; i++) delete n.links[hide[i]];
      }
    }

    /* 2. 透明文件夹：子挂到非透明祖先，删除夹节点 */
    for (let ti = 0; ti < transparent.length; ti++) {
      const tid = transparent[ti];
      if (!d.nodes[tid]) continue;
      let parent = H.parent[tid] || "/";
      while (parent && parent !== "/" && isTransparent(parent)) parent = H.parent[parent] || "/";
      if (!d.nodes[parent]) parent = "/";
      const kids = (H.children[tid] || []).slice();
      for (let k = 0; k < kids.length; k++) {
        const child = kids[k];
        if (d.nodes[tid] && d.nodes[tid].links) delete d.nodes[tid].links[child];
        if (d.nodes[parent]) {
          d.nodes[parent].links = d.nodes[parent].links || {};
          d.nodes[parent].links[child] = true;
        }
        H.parent[child] = parent;
        if (!H.children[parent]) H.children[parent] = [];
        if (H.children[parent].indexOf(child) < 0) H.children[parent].push(child);
      }
      const gp = H.parent[tid];
      if (gp && H.children[gp]) {
        const ix = H.children[gp].indexOf(tid);
        if (ix >= 0) H.children[gp].splice(ix, 1);
      }
      if (gp && d.nodes[gp] && d.nodes[gp].links) delete d.nodes[gp].links[tid];
      delete d.nodes[tid];
      delete H.children[tid];
      delete H.parent[tid];
      this.folderNodeIds.delete(tid);
      this.ghostFolderIds.delete(tid);
    }
  } catch (err) {}
}
