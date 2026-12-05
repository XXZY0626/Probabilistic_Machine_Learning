/*
 * folders2graph 补丁测试（补丁版本 1.2.0+layered.23）
 *
 * 用法：
 *   python apply.py --out <临时 main.js>
 *   node test_patch.js <临时 main.js> [导出 json 路径]
 *
 * 环境变量 VAULT 可指定仓库路径（默认 F:/Product/test）。
 * layered.17 起另含合成 vault 用例：transparentFolders / hidePathPatterns。
 *
 * 测试分两层：
 *   1. 集成层：把「生成后的 main.js」整包跑起来（假的 obsidian 模块 + 假的 vault + 假的渲染器），
 *      走真实的注入器 setData 包装、真实的层级类、真实的节点补丁类。
 *   2. 布局层：用真实仓库结构构造多种「可见 / 折叠 / 悬停放行」组合，检查不变量。
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const isMain = require.main === module;
const VAULT = process.env.VAULT || "F:/Product/test";
/* 被别的脚本引用时（preview.js 等），默认读取插件目录里实际安装的 main.js */
const builtPath = isMain ? process.argv[2] : path.join(VAULT, ".obsidian/plugins/folders2graph/main.js");
const exportPath = isMain ? process.argv[3] : "";
if (isMain && !builtPath) {
  console.error("usage: node test_patch.js <built main.js> [export json]");
  process.exit(2);
}

let pass = 0;
let fail = 0;
function check(name, ok, detail) {
  if (ok) {
    pass++;
    console.log("  ok   " + name + (detail ? "  — " + detail : ""));
  } else {
    fail++;
    console.log("  FAIL " + name + (detail ? "  — " + detail : ""));
  }
}
function eq(a, b) { return Math.abs(a - b) < 1e-6; }

/* ---------- 1. 仓库结构（真实目录） ---------- */
function loadVault(root, dataJson) {
  const settings = JSON.parse(fs.readFileSync(dataJson, "utf8"));
  const excluded = settings.folderFilterList || [];
  const files = [];        /* 相对路径，带 .md */
  const dirs = ["/"];
  const walk = (rel, acc) => {
    for (const name of fs.readdirSync(path.join(root, rel), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      if (name.name === ".obsidian") continue;
      const r = rel ? rel + "/" + name.name : name.name;
      if (name.isDirectory()) {
        if (excluded.includes(r)) continue;
        dirs.push("/" + r);
        walk(r, acc);
      } else if (name.name.endsWith(".md")) {
        files.push(r);
      }
    }
  };
  walk("", files);
  /* 链接索引：与 Obsidian 的 resolvedLinks 同形 {源: {目标: 次数}}，按文件名解析 */
  const byName = {};
  files.forEach(f => { byName[path.basename(f, ".md")] = f; });
  const links = {};
  files.forEach(f => {
    const txt = fs.readFileSync(path.join(root, f), "utf8");
    const re = /\[\[([^\]\|#]+)(?:[#\|][^\]]*)?\]\]/g;
    let m;
    while ((m = re.exec(txt))) {
      const dest = byName[m[1].trim()];
      if (dest && dest !== f) {
        links[f] = links[f] || {};
        links[f][dest] = (links[f][dest] || 0) + 1;
      }
    }
  });
  return { files, dirs, links, settings };
}

/* ---------- 2. 把生成后的 main.js 整包跑起来 ---------- */
function loadPlugin(vault, baseSettings, file) {
  class TFolder { constructor(p) { this.path = p; } }
  class TFile { constructor(p) { this.path = p; this.extension = "md"; this.basename = path.basename(p, ".md"); } }
  const obsidian = { Plugin: class {}, PluginSettingTab: class {}, PluginSettingTabBase: class {}, TFolder, TFile, Setting: class {}, normalizePath: p => p };
  /* 在 webpack 的模块表之后导出三个内部模块，供测试直接使用 */
  const anchor = "var e={};{var h=e,";
  const raw = fs.readFileSync(file || builtPath, "utf8");
  if (raw.split(anchor).length !== 2) throw new Error("cannot locate module table in built main.js");
  const code = raw.replace(anchor, "var e={};globalThis.__f2g={inj:d(363),hier:d(137),patcher:d(72)};{var h=e,");
  const sandbox = {
    require: name => (name === "obsidian" ? obsidian : require(name)),
    module: { exports: {} }, exports: {}, console, window: { devicePixelRatio: 1 }, document: {}, localStorage: { getItem: () => null },
    setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, Set, Map, Object, Array, Number, String, JSON, Promise, globalThis: null,
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: "main.js" });
  const mods = sandbox.__f2g;
  const settings = Object.assign({}, baseSettings);
  const fileObj = {}, dirObj = {};
  vault.files.forEach(f => { fileObj[f] = new TFile(f); });
  vault.dirs.forEach(d => { dirObj[d.slice(1)] = new TFolder(d.slice(1)); });
  const app = {
    vault: { getAbstractFileByPath: p => fileObj[p] || dirObj[p] || null },
    metadataCache: { resolvedLinks: vault.links, getFirstLinkpathDest: () => null, getFileCache: () => null },
  };
  /* 三个内部类都用真实的：层级、注入器（带 setData 包装）、节点补丁类（带布局与悬停方法） */
  const hier = new mods.hier.StructuralHierarchy(settings);
  const inj = new mods.inj.GraphDataInjector(app, settings, hier, { purge: () => false }, () => {});
  const patcher = new mods.patcher.NodePrototypePatcher(settings, hier, () => {}, () => false, () => {}, () => false, app, () => {});
  return { inj, hier, patcher, app, sandbox, settings };
}

/* 构造 Obsidian 交给渲染器的数据：仓库里全部笔记都在（未应用 hiddenNodes） */
function graphData(vault) {
  const nodes = {};
  vault.files.forEach(f => { nodes[f] = { type: "", links: {} }; });
  for (const src in vault.links) for (const dst in vault.links[src]) nodes[src].links[dst] = true;
  return { nodes };
}

/* 跑一次完整的图谱刷新：注入器包装 → 节点补丁类布局 */
function render(env, hiddenNodes, reveal, opts) {
  opts = opts || {};
  const S = Object.assign({}, env.baseSettings, { hiddenNodes });
  const settings = env.settings;
  for (const k in settings) delete settings[k];
  Object.assign(settings, S);
  env.inj.__f2gReveal = reveal || null;
  const posted = [];
  const renderer = {
    nodeLookup: {}, nodes: [], width: 1200, height: 900, targetScale: opts.targetScale == null ? 1 : opts.targetScale, worker: { postMessage: m => posted.push(m) },
    resetPan() { renderer.panned = (renderer.panned || 0) + 1; },
    onNodeHover: function (a, id) { env.origHover.push(id); },
    onNodeUnhover: function () { env.origUnhover++; },
    originalSetData(d) {
      /* 模拟 Obsidian：新节点建对象，旧节点保留 */
      for (const id in d.nodes) if (!renderer.nodeLookup[id]) renderer.nodeLookup[id] = { id, x: null, y: null, fx: null, fy: null };
      for (const id in renderer.nodeLookup) if (!d.nodes[id]) delete renderer.nodeLookup[id];
      renderer.data = d;
      return d;
    },
  };
  renderer.setData = renderer.originalSetData;
  env.inj.install(renderer, r => env.patcher.patch(r));
  renderer.setData(graphData(env.vault));
  if (opts.tick !== false) {
    for (const id in renderer.nodeLookup) env.patcher.__f2gTick({ id, type: id.charAt(0) === "/" ? "f2g_node" : "", renderer });
  }
  return { renderer, posted };
}

/* ---------- 3. 布局分析 ---------- */
function analyze(env, res, settings) {
  const ARC0 = settings.radialArcGap || 160;
  const vis = res.renderer.nodeLookup;
  const ids = Object.keys(vis);
  const pts = ids.map(id => ({ id, x: vis[id].x, y: vis[id].y, r: Math.hypot(vis[id].x, vis[id].y), dir: id.charAt(0) === "/" }));
  const out = { count: ids.length, maxR: 0, minDist: Infinity, minClear: 1, clearBad: [], collinear: 0, pinned: 0, bigAngles: [], sectorBad: 0, bandBad: 0, rings: {} };
  pts.forEach(p => { out.maxR = Math.max(out.maxR, p.r); });
  ids.forEach(id => { const v = vis[id]; if (v.fx === v.x && v.fy === v.y && v.x != null) out.pinned++; });
  const clear = (p, q) => {
    const dx = Math.abs(p.x - q.x), dy = Math.abs(p.y - q.y);
    if (dy >= 70) return 1;
    const need = dy < 32 ? ARC0 : ARC0 * 0.62;   /* 与补丁里的标签模型一致 */
    return dx >= need ? 1 : dx / need;
  };
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const a = pts[i], b = pts[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < out.minDist) out.minDist = d;
      const c = clear(a, b);
      if (c < out.minClear) out.minClear = c;
      if (c < 0.999) out.clearBad.push([a.id, b.id, +c.toFixed(2), +d.toFixed(1)]);
    }
  }
  /* 大节点等分 + 顺序 */
  const roots = env.hier.getChildren("/").filter(x => x.charAt(0) === "/" && vis[x]).sort();
  roots.forEach(x => {
    const v = vis[x];
    out.bigAngles.push(+((Math.atan2(v.y, v.x) * 180 / Math.PI).toFixed(2)));
  });
  out.roots = roots;
  /* 扇区与带 */
  const ang = id => Math.atan2(vis[id].y, vis[id].x);
  const norm = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  /* 扇区半角：与补丁相同的公式（后代数平方根分配 + 相邻压缩） */
  const tots = roots.map(x => Math.sqrt(env.hier.getAllDescendants(x).length || 1));
  const tsum = tots.reduce((p, q) => p + q, 0) || 1;
  const half = tots.map(z => Math.min(Math.PI, Math.PI * z / tsum));
  const stp = 2 * Math.PI / Math.max(1, roots.length);
  for (let it = 0; it < 16; it++) for (let j = 0; j < roots.length; j++) {
    const k = (j + 1) % roots.length, sum = half[j] + half[k];
    if (sum > stp + 1e-9) { const ex = sum - stp; half[j] -= ex * half[j] / sum; half[k] -= ex * half[k] / sum; }
  }
  out.half = half.map(h => +(h * 180 / Math.PI).toFixed(1));
  roots.forEach((x, j) => {
    let mid = 0, midR = 0, deepR = Infinity;
    env.hier.getAllDescendants(x).forEach(d2 => {
      if (!vis[d2]) return;
      const rel = norm(ang(d2) - ang(x));
      if (Math.abs(rel) > half[j] + 0.5 * Math.PI / 180) out.sectorBad++;
      const depth = d2.charAt(0) === "/" ? d2.slice(1).split("/").length : d2.split("/").length;
      if (depth === 2) { mid++; midR = Math.max(midR, Math.hypot(vis[d2].x, vis[d2].y)); }
      else deepR = Math.min(deepR, Math.hypot(vis[d2].x, vis[d2].y));
    });
    if (mid && deepR < Infinity && deepR <= midR) out.bandBad++;
    const all = env.hier.getAllDescendants(x).filter(d2 => vis[d2]);
    for (let i = 0; i < all.length; i++) for (let j2 = i + 1; j2 < all.length; j2++) {
      const p = vis[all[i]], q = vis[all[j2]];
      const da = Math.abs(norm(ang(all[i]) - ang(all[j2]))), dr = Math.abs(Math.hypot(p.x, p.y) - Math.hypot(q.x, q.y));
      if (da < 0.004 && dr < 250) out.collinear++;
    }
  });
  pts.forEach(p => { const k = Math.round(p.r / 4) * 4; out.rings[k] = (out.rings[k] || 0) + 1; });
  out.fit = +(Math.min(1200, 900) * 0.42 / Math.max(1, out.maxR)).toFixed(3);
  return out;
}

/* ---------- 运行 ---------- */
const dataJson = path.join(VAULT, ".obsidian/plugins/folders2graph/data.json");
const vault = loadVault(VAULT, dataJson);
const diskHidden = vault.settings.hiddenNodes || {};
const baseSettings = JSON.parse(fs.readFileSync(dataJson, "utf8"));
const env0 = loadPlugin(vault, baseSettings);
const env = {
  vault, baseSettings: Object.assign({}, baseSettings, { hoverReveal: true, hoverRevealDelay: 50 }),
  settings: env0.settings, inj: env0.inj, hier: env0.hier, patcher: env0.patcher, app: env0.app, sandbox: env0.sandbox,
  origHover: [], origUnhover: 0,
};
env.patcher.app = env.app;
env.patcher.refresh = () => { env.refreshed = (env.refreshed || 0) + 1; };

const exported = { vault: VAULT, scenarios: {} };
function run(name, hidden, reveal, opts) {
  env.refreshed = 0;
  const res = render(env, hidden, reveal, opts);
  const a = analyze(env, res, env.settings);
  console.log("\n[" + name + "] 可见 " + a.count + "，最大半径 " + a.maxR.toFixed(0) + "，最近 " + a.minDist.toFixed(1) + "，标签遮挡最小分 " + a.minClear.toFixed(2) + "（<1 的对数 " + a.clearBad.length + "），共线对 " + a.collinear + "，固定 " + a.pinned + "/" + a.count + "，适配缩放 " + a.fit);
  console.log("  大节点角度(度) " + a.bigAngles.join(", ") + "；环分布 " + Object.keys(a.rings).map(k => k + ":" + a.rings[k]).join(" "));
  exported.scenarios[name] = { points: Object.keys(res.renderer.nodeLookup).map(id => ({ id, x: +res.renderer.nodeLookup[id].x.toFixed(1), y: +res.renderer.nodeLookup[id].y.toFixed(1) })) };
  return { res, a };
}

module.exports = { loadVault, loadPlugin, graphData, render, analyze };

if (isMain) main();

function main() {
console.log("== 一、集成：注入器包装 ==");
{
  const all = {};
  const res = render(env, all, null, { tick: false });
  const uni = res.renderer.__f2gUniverse;
  check("全量快照包含所有笔记", vault.files.every(f => uni.has(f)), uni.size + " 个节点");
  check("全量快照包含文件夹节点", vault.dirs.every(d => uni.has(d)));
  const revealed = vault.links["30_深度学习/压测D09/压测D09.md"] ? "30_深度学习/压测D09/压测D09.md" : null;
  const hiddenAll = {};
  vault.files.forEach(f => { hiddenAll[f] = true; });
  const r2 = render(env, hiddenAll, null, { tick: false });
  check("全部折叠时笔记都被删除", vault.files.every(f => !r2.renderer.data.nodes[f]));
  check("全部折叠时指向笔记的连线也被删除", Object.values(r2.renderer.data.nodes).every(n => !Object.keys(n.links).some(l => l.endsWith(".md"))));
  /* 悬停放行：只放行集合里的笔记（及其被折叠的文件夹） */
  const target = vault.files.find(f => f.endsWith("压测D09.md"));
  const back = vault.files.find(f => f.endsWith("压测09.md"));
  const r3 = render(env, hiddenAll, new Set([target, "/30_深度学习/压测D09", back, "/20_机器学习/压测09"]), { tick: false });
  check("放行的笔记出现在数据里", !!r3.renderer.data.nodes[target] && !!r3.renderer.data.nodes[back]);
  check("放行的文件夹出现在数据里", !!r3.renderer.data.nodes["/30_深度学习/压测D09"]);
  const leaked = vault.files.filter(f => !hiddenAll[f] || (f !== target && f !== back)).filter(f => r3.renderer.data.nodes[f] && f !== target && f !== back);
  check("未放行的笔记仍然隐藏", vault.files.filter(f => f !== target && f !== back).every(f => !r3.renderer.data.nodes[f]));
  check("放行不改动 hiddenNodes", Object.keys(hiddenAll).length === vault.files.length);
}

console.log("\n== 二、真实仓库：各种折叠 / 悬停组合下位置不变 ==");
const none = {};
const A = run("全部展开", none, null);
const allHidden = {};
vault.files.forEach(f => { allHidden[f] = true; });
vault.dirs.forEach(d => { if (d.slice(1).split("/").length >= 3) allHidden[d] = true; });
const B = run("默认折叠（只到中节点）", allHidden, null);
const C = run("用户当前折叠状态（data.json）", diskHidden, null);
const posA = {};
A.res.renderer.nodeLookup && Object.keys(A.res.renderer.nodeLookup).forEach(id => { posA[id] = [A.res.renderer.nodeLookup[id].x, A.res.renderer.nodeLookup[id].y]; });
function sameAsFull(r) {
  let bad = 0, n = 0;
  Object.keys(r.renderer.nodeLookup).forEach(id => {
    if (!posA[id]) return;
    n++;
    if (!eq(posA[id][0], r.renderer.nodeLookup[id].x) || !eq(posA[id][1], r.renderer.nodeLookup[id].y)) bad++;
  });
  return { bad, n };
}
{
  const s1 = sameAsFull(B.res), s2 = sameAsFull(C.res);
  check("默认折叠时中节点位置 = 全部展开时的位置", s1.bad === 0, s1.n + " 个节点，移动 " + s1.bad);
  check("用户当前折叠状态下位置 = 全部展开时的位置", s2.bad === 0, s2.n + " 个节点，移动 " + s2.bad);
  check("折叠状态下可见节点全部固定", B.a.pinned === B.a.count);
}
/* 悬停：对每个有双向链接的笔记，放行其被折叠的关联笔记 */
{
  let worst = 0, tests = 0, zoomChanged = 0;
  const linked = vault.files.filter(f => (vault.links[f] && Object.keys(vault.links[f]).length) || Object.values(vault.links).some(o => o[f]));
  linked.forEach(f => {
    const set = new Set([f]);
    (vault.links[f] ? Object.keys(vault.links[f]) : []).concat(Object.values(vault.links).some(o => o[f]) ? [] : []).forEach(() => {});
    for (const k in vault.links) if (vault.links[k] && vault.links[k][f]) set.add(k);
    for (const k in (vault.links[f] || {})) set.add(k);
    set.forEach(p => {
      if (p.charAt(0) === "/") return;
      const parts = p.split("/"); parts.pop(); let acc = "";
      parts.forEach(seg => { acc += "/" + seg; if (diskHidden[acc]) set.add(acc); });
    });
    env.patcher.__f2gHoverKey = "x"; /* 模拟「悬停显示中」 */
    const r = render(env, diskHidden, set, { targetScale: 0.9 });
    env.patcher.__f2gHoverKey = null;
    if (r.renderer.targetScale !== 0.9) zoomChanged++;
    const s = sameAsFull(r);
    worst = Math.max(worst, s.bad);
    tests++;
  });
  check("悬停放行 " + linked.length + " 篇有链接的笔记：出现的位置 = 全部展开时的位置", worst === 0, tests + " 组");
  check("悬停显示期间缩放不被改变", zoomChanged === 0);
}

console.log("\n== 三、布局质量（真实仓库，全部展开）==");
{
  const a = A.a;
  check("全部可见节点都被固定", a.pinned === a.count);
  check("每个可见节点都通知了后台线程", A.res.posted.filter(m => m.forceNode).length === a.count, A.res.posted.filter(m => m.forceNode).length + " 条");
  const n = a.bigAngles.length, step = 360 / n;
  const sorted = a.bigAngles.slice().sort((x, y) => x - y);
  const diffs = sorted.slice(1).map((v, i) => +(v - sorted[i]).toFixed(2));
  check("大节点严格等分圆周", diffs.every(d => eq(Math.abs(d - step), 0) || eq(Math.abs(Math.abs(d - step) - 360), 0)) , "间隔 " + diffs.join("/") + "，应为 " + step.toFixed(1));
  check("大节点按名称顺时针排列、第一个在正上方", eq(a.bigAngles[0], -90) && a.roots.join() === a.roots.slice().sort().join() && diffs.every((d, i) => Math.sign(d) === 1), a.roots.map(r => r.slice(1)).join(" → "));
  check("同一学科的节点都朝向自己大节点所在方向（不串区）", a.sectorBad === 0, "越界 " + a.sectorBad);
  check("笔记都在中节点用过的圈之外（带规则）", a.bandBad === 0, "违反 " + a.bandBad);
  check("同一学科内没有两个节点落在同一条射线上", a.collinear === 0, "共线对 " + a.collinear);
  check("节点两两距离 ≥ 60", a.minDist >= 60, "最近 " + a.minDist.toFixed(1));
  check("标签遮挡最小分 ≥ 0.78", a.minClear >= 0.78, "最小 " + a.minClear.toFixed(2) + "；<1 的对数 " + a.clearBad.length + (a.clearBad.length ? "：" + a.clearBad.slice(0, 6).map(p => p[0].split("/").pop() + "~" + p[1].split("/").pop() + "@" + p[2]).join("，") : ""));
  const cA = C.a;
  check("用户当前折叠状态下：标签遮挡最小分 ≥ 0.78", cA.minClear >= 0.78, "最小 " + cA.minClear.toFixed(2) + "，共线对 " + cA.collinear);
  check("用户当前折叠状态下：没有共线对", cA.collinear === 0, "共线对 " + cA.collinear);
  const worst = a.clearBad.slice().sort((x, y) => x[2] - y[2]).slice(0, 10);
  console.log("  遮挡最严重的 10 对：" + worst.map(p => {
    const u = A.res.renderer.nodeLookup[p[0]], v = A.res.renderer.nodeLookup[p[1]];
    return p[0].split("/").pop() + "(r" + Math.hypot(u.x, u.y).toFixed(0) + ") ~ " + p[1].split("/").pop() + "(r" + Math.hypot(v.x, v.y).toFixed(0) + ") 分" + p[2] + " 横差" + Math.abs(u.x - v.x).toFixed(0) + " 纵差" + Math.abs(u.y - v.y).toFixed(0) + " 方向" + (Math.atan2(u.y + v.y, u.x + v.x) * 180 / Math.PI).toFixed(0) + "°";
  }).join("；"));
}

console.log("\n== 四、压力场景（合成结构）==");
function synthetic(groupsDef, orphanCount) {
  const files = [], dirs = ["/"], links = {};
  groupsDef.forEach((g, gi) => {
    dirs.push("/" + g.name);
    for (let s = 0; s < g.subjects; s++) {
      const sd = g.name + "/主题" + String(s).padStart(2, "0");
      dirs.push("/" + sd);
      for (let k = 0; k < g.notes; k++) {
        const f = sd + "/笔记" + String(k).padStart(2, "0") + ".md";
        files.push(f);
        if (k > 0) { links[f] = {}; links[f][sd + "/笔记" + String(k - 1).padStart(2, "0") + ".md"] = 1; }
      }
    }
  });
  for (let o = 0; o < (orphanCount || 0); o++) files.push("孤立笔记" + String(o).padStart(2, "0") + ".md");
  return { files, dirs, links };
}
[
  ["四个大节点各 20 中节点 × 3 笔记（245）", [{ name: "A", subjects: 20, notes: 3 }, { name: "B", subjects: 20, notes: 3 }, { name: "C", subjects: 20, notes: 3 }, { name: "D", subjects: 20, notes: 3 }], 0],
  ["单一大节点 100 中节点（302）", [{ name: "A", subjects: 100, notes: 2 }], 0],
  ["两个相邻大节点各 40 中节点 × 2 笔记", [{ name: "A", subjects: 40, notes: 2 }, { name: "B", subjects: 40, notes: 2 }], 0],
  ["十个大节点各 3 中节点", Array.from({ length: 10 }, (_, i) => ({ name: "S" + i, subjects: 3, notes: 2 })), 0],
  ["一大一小：100 与 1", [{ name: "A", subjects: 100, notes: 1 }, { name: "B", subjects: 1, notes: 1 }], 0],
  ["正常层级 + 6 篇孤立笔记", [{ name: "A", subjects: 4, notes: 3 }, { name: "B", subjects: 3, notes: 2 }], 6],
  ["五层深：大→中→小→更小→笔记", [{ name: "A", subjects: 2, notes: 0 }], 0],
].forEach(def => {
  const v = synthetic(def[1], def[2]);
  if (def[0].indexOf("五层") >= 0) {
    v.dirs.push("/A/中1", "/A/中2", "/A/中1/小1", "/A/中1/小1/更小1");
    v.files.push("A/中1/小1/笔记.md", "A/中1/小1/更小1/深笔记.md", "A/中2/笔记.md");
  }
  /* 用真实层级类重建 */
  const e2 = loadPlugin(v, env.baseSettings);
  const S = Object.assign({}, env.baseSettings, { hiddenNodes: {} });
  Object.assign(e2.settings, S);
  const sub = { vault: v, baseSettings: S, settings: e2.settings, inj: e2.inj, hier: e2.hier, patcher: e2.patcher, app: e2.app, sandbox: e2.sandbox, origHover: [], origUnhover: 0 };
  const r = render(sub, {}, null);
  const a = analyze(sub, r, sub.settings);
  const names = def[0];
  console.log("\n[" + names + "] 可见 " + a.count + "，最大半径 " + a.maxR.toFixed(0) + "，最近 " + a.minDist.toFixed(1) + "，标签遮挡最小分 " + a.minClear.toFixed(2) + "，共线对 " + a.collinear);
  check(names + "：全部固定、不串区、带规则、无共线、最近 ≥ 60", a.pinned === a.count && a.sectorBad === 0 && a.bandBad === 0 && a.collinear === 0 && a.minDist >= 60, "固定 " + a.pinned + "/" + a.count + "，越界 " + a.sectorBad + "，带 " + a.bandBad + "，共线 " + a.collinear + "，最近 " + a.minDist.toFixed(1));
  check(names + "：标签遮挡最小分 ≥ 0.55", a.minClear >= 0.55, "最小 " + a.minClear.toFixed(2));
});
{
  /* 空仓库：只有根 */
  const v = { files: [], dirs: ["/"], links: {} };
  const e2 = loadPlugin(v, env.baseSettings);
  const S = Object.assign({}, env.baseSettings, { hiddenNodes: {} });
  Object.assign(e2.settings, S);
  const sub = { vault: v, baseSettings: S, settings: e2.settings, inj: e2.inj, hier: e2.hier, patcher: e2.patcher, app: e2.app, sandbox: e2.sandbox, origHover: [], origUnhover: 0 };
  let threw = null;
  try { const r = render(sub, {}, null); check("空仓库：只有根节点且固定在原点", r.renderer.nodeLookup["/"] && r.renderer.nodeLookup["/"].fx === 0 && r.renderer.nodeLookup["/"].fy === 0); } catch (e) { threw = e; }
  check("空仓库：不抛错", !threw, threw ? String(threw) : "");
}

console.log("\n== 五、悬停状态机（假时钟）==");
{
  const sb = env.sandbox;
  const real = { setTimeout: sb.setTimeout, clearTimeout: sb.clearTimeout, setInterval: sb.setInterval, clearInterval: sb.clearInterval, now: Date.now };
  let clock = 0, seq = 0;
  const timers = new Map();
  sb.setTimeout = (fn, ms) => { timers.set(++seq, { fn, at: clock + ms, int: false }); return seq; };
  sb.clearTimeout = id => { timers.delete(id); };
  sb.setInterval = (fn, ms) => { timers.set(++seq, { fn, at: clock + ms, int: true, ms }); return seq; };
  sb.clearInterval = id => { timers.delete(id); };
  const realDateNow = Date.now;
  Date.now = () => clock;
  const advance = ms => {
    const end = clock + ms;
    for (;;) {
    let next = null;
      timers.forEach((t, id) => { if (t.at <= end && (!next || t.at < next.t.at)) next = { id, t }; });
      if (!next) break;
      clock = next.t.at;
      if (next.t.int) next.t.at += next.t.ms; else timers.delete(next.id);
      next.t.fn();
    }
    clock = end;
  };
  const P = env.patcher;
  /* 选一篇「当前被折叠、且链接到的笔记里有被折叠的」笔记作为悬停对象 */
  const expectedOf = f => {
    const set = new Set();
    const add = p => {
      if (!p || p === f || p.slice(-3) !== ".md" || !diskHidden[p]) return;
      set.add(p);
      const parts = p.split("/"); parts.pop(); let acc = "";
      parts.forEach(seg => { acc += "/" + seg; if (diskHidden[acc]) set.add(acc); });
    };
    for (const k in (vault.links[f] || {})) add(k);
    for (const k in vault.links) if (vault.links[k] && vault.links[k][f]) add(k);
    return set;
  };
  let target = null, expectedReveal = new Set();
  vault.files.forEach(f => { if (!diskHidden[f]) return; const e = expectedOf(f); if (e.size > expectedReveal.size) { target = f; expectedReveal = e; } });
  check("测试前提：存在被折叠、且关联笔记也被折叠的笔记", !!target && expectedReveal.size > 0, target + " → " + [...expectedReveal].join("，"));
  env.refreshed = 0;
  const hiddenBefore = JSON.stringify(diskHidden);
  P.__f2gHoverKey = "x"; /* 模拟「悬停显示中」：布局不得改变缩放 */
  const r = render(env, diskHidden, new Set([target].concat([...expectedReveal])), { targetScale: 0.9, tick: true });
  P.__f2gHoverKey = null;
  env.inj.__f2gReveal = null;
  check("悬停期间 targetScale 不变（即使可见范围变大）", r.renderer.targetScale === 0.9, "targetScale=" + r.renderer.targetScale);
  P.__f2gHoverR = r.renderer;
  const node = r.renderer.nodeLookup[target];
  const states = [];
    P.refresh = () => { env.refreshed = (env.refreshed || 0) + 1; states.push("refresh@" + clock); };
  P.settings.hoverRevealDelay = 50;
  r.renderer.highlightNode = node;
  P.__f2gHover(target, r.renderer);
  advance(20);
  r.renderer.highlightNode = null;
  P.__f2gUnhover();
  advance(1500);
  check("快速扫过（20 毫秒就离开）：不刷新图谱", env.refreshed === 0 && !env.inj.__f2gReveal, states.join(","));
  check("快速扫过后悬停状态被清空", P.__f2gHoverKey === null);

  env.refreshed = 0; states.length = 0;
  r.renderer.highlightNode = node;
  P.__f2gHover(target, r.renderer);
  advance(80);
  const set = env.inj.__f2gReveal;
  check("停留超过阈值：刷新一次并放行关联笔记", env.refreshed === 1 && set && set.size > 0, set ? [...set].join("，") : "无");
  const same = set && set.size === expectedReveal.size && [...set].every(x => expectedReveal.has(x));
  check("放行集合 = 所有被折叠的双向关联笔记及其所在文件夹（不多不少）", same, set ? [...set].join("，") : "无");
  check("放行不改动 hiddenNodes", JSON.stringify(diskHidden) === hiddenBefore);
  advance(20000);
  check("鼠标一直停在节点上：20 秒后仍保持显示，不再 8 秒强制收起", env.refreshed === 1 && env.inj.__f2gReveal === set);
  r.renderer.highlightNode = null;
  advance(600);
  check("鼠标离开（即使没有收到离开事件）：自动恢复并刷新", env.refreshed === 2 && env.inj.__f2gReveal === null && P.__f2gHoverKey === null, states.join(","));
  check("恢复后轮询停止", P.__f2gWatchId === null);

  env.refreshed = 0;
  r.renderer.highlightNode = node;
  P.__f2gHover(target, r.renderer);
  advance(80);
  r.renderer.highlightNode = null;
  P.__f2gUnhover();
  advance(600);
  check("正常的「离开事件」同样恢复", env.refreshed === 2 && env.inj.__f2gReveal === null);

  env.refreshed = 0;
  P.settings.hoverReveal = false;
  r.renderer.highlightNode = node;
  P.__f2gHover(target, r.renderer);
  advance(600);
  check("hoverReveal=false：不显示也不刷新", env.refreshed === 0 && P.__f2gHoverKey === null);
  P.settings.hoverReveal = true;

  /* 渲染器悬停回调接管 */
  env.origHover.length = 0; env.origUnhover = 0;
  const r2 = render(env, diskHidden, new Set([target]), { tick: true });
  const wrapped = r2.renderer.onNodeHover;
  r2.renderer.highlightNode = r2.renderer.nodeLookup[target];
  r2.renderer.onNodeHover({}, target, "");
  advance(80);
  check("接管渲染器的 onNodeHover 后触发显示", env.inj.__f2gReveal && env.inj.__f2gReveal.size > 0);
  check("原始 onNodeHover 仍被调用（悬停预览不受影响）", env.origHover[env.origHover.length - 1] === target);
  r2.renderer.highlightNode = null;
  r2.renderer.onNodeUnhover();
  advance(600);
  check("原始 onNodeUnhover 仍被调用", env.origUnhover > 0);
  for (const id in r2.renderer.nodeLookup) P.__f2gTick({ id, renderer: r2.renderer });
  check("每帧重复调用不会重复接管", r2.renderer.onNodeHover === wrapped);
  /* 卸载还原 */
  const origHoverFn = r2.renderer.__f2gOrigHover, origUnhoverFn = r2.renderer.__f2gOrigUnhover;
  r2.renderer.nodes = [];
  P.unpatch(r2.renderer);
  check("卸载补丁后悬停回调被还原", !r2.renderer.__f2gHoverHooked && r2.renderer.onNodeHover === origHoverFn && r2.renderer.onNodeUnhover === origUnhoverFn);

  sb.setTimeout = real.setTimeout; sb.clearTimeout = real.clearTimeout; sb.setInterval = real.setInterval; sb.clearInterval = real.clearInterval;
  Date.now = realDateNow;
}

console.log("\n== 六、radialLayout=false 时的固定逻辑（回归）==");
{
  const S = Object.assign({}, env.baseSettings, { radialLayout: false, hiddenNodes: {} });
  const e2 = loadPlugin(vault, S);
  Object.assign(e2.settings, S);
  const r = render({ vault, baseSettings: S, settings: e2.settings, inj: e2.inj, hier: e2.hier, patcher: e2.patcher, app: e2.app, sandbox: e2.sandbox, origHover: [], origUnhover: 0 }, {}, null, { tick: false });
  const id = "/20_机器学习";
  const node = { id, type: "f2g_node", x: 5, y: 7, fx: null, fy: null, renderer: r.renderer };
  r.renderer.workerResults = null; r.renderer.idleFrames = 30;
  e2.patcher.__f2gPin(node);
  check("布局线程还没结果时不固定", node.fx === null);
  r.renderer.workerResults = {};
  e2.patcher.__f2gPin(node);
  check("有结果且静止后固定，并通知后台线程", node.fx === 5 && node.fy === 7 && r.posted.some(m => m.forceNode && m.forceNode.id === id));
  const before = r.posted.length;
  e2.patcher.__f2gPin(node);
  check("已固定的节点不重复通知", r.posted.length === before);
}

console.log("\n== 七、transparentFolders + hidePathPatterns（合成 PML 结构）==");
{
  const syn = {
    files: [
      "CONTRIBUTING.md",
      "TASK_STATE.md",
      "概率机器学习导论.md",
      "1_Theoretical_Basics/Linear_Algebra/README.md",
      "1_Theoretical_Basics/Linear_Algebra/notebooks/README.md",
      "1_Theoretical_Basics/Linear_Algebra/notebooks/线性代数目录.md",
      "1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_18.06SC/01_vectors.md",
      "1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_18.06SC/课程内容串联.md",
      "1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_18.065/00_overview.md",
    ],
    dirs: [
      "/",
      "/1_Theoretical_Basics",
      "/1_Theoretical_Basics/Linear_Algebra",
      "/1_Theoretical_Basics/Linear_Algebra/notebooks",
      "/1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_18.06SC",
      "/1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_18.065",
    ],
    links: {
      "1_Theoretical_Basics/Linear_Algebra/notebooks/线性代数目录.md": {
        "1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_18.06SC/01_vectors.md": 1,
      },
      "CONTRIBUTING.md": {
        "概率机器学习导论.md": 1,
        "1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_18.06SC/01_vectors.md": 1,
      },
    },
  };
  const base = {
    showFolderNodes: true,
    hideRootNode: false,
    showHeadingNodes: false,
    folderFilterMode: "exclude",
    folderFilterList: [],
    folderFilterHideFiles: true,
    hiddenNodes: {},
    weightNodesBySubtree: true,
    radialLayout: true,
    radialLevels: [0, 420, 240, 140, 100],
    radialArcGap: 160,
    radialRingGap: 96,
    hoverReveal: false,
    transparentFolders: ["1_Theoretical_Basics/Linear_Algebra/notebooks"],
    hidePathPatterns: [
      "**/README.md",
      "**/*目录.md",
      "**/*串联.md",
      "**/CONTRIBUTING.md",
      "**/TASK_STATE.md",
    ],
    rootNodeLabel: "概率机器学习",
    rootNodeColor: "#d64545",
    layerNodeColor: "#2f7cf6",
    subjectNodeColor: "#1a9e5c",
    smallNodeColor: "#f0a020",
    nodeColor: "#2f7cf6",
  };
  const e3 = loadPlugin(syn, base);
  Object.assign(e3.settings, base);
  const env3 = {
    vault: syn, baseSettings: base, settings: e3.settings, inj: e3.inj, hier: e3.hier,
    patcher: e3.patcher, app: e3.app, sandbox: e3.sandbox, origHover: [], origUnhover: 0,
  };
  const r3 = render(env3, {}, null, { tick: true });
  const ids = Object.keys(r3.renderer.nodeLookup);
  const nb = "/1_Theoretical_Basics/Linear_Algebra/notebooks";
  const la = "/1_Theoretical_Basics/Linear_Algebra";
  const c06 = "/1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_18.06SC";
  const c65 = "/1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_18.065";
  const kp = "1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_18.06SC/01_vectors.md";
  const ov = "1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_18.065/00_overview.md";
  check("透明：notebooks 夹节点不存在", !r3.renderer.nodeLookup[nb] && ids.indexOf(nb) < 0);
  check("透明：两门课夹仍在", !!r3.renderer.nodeLookup[c06] && !!r3.renderer.nodeLookup[c65]);
  check("透明：知识点仍在", !!r3.renderer.nodeLookup[kp] && !!r3.renderer.nodeLookup[ov]);
  check("透明：课夹的父是 Linear_Algebra", e3.hier.getParent(c06) === la && e3.hier.getParent(c65) === la);
  check("透明：Linear_Algebra 的子含两门课", (e3.hier.getChildren(la) || []).indexOf(c06) >= 0 && (e3.hier.getChildren(la) || []).indexOf(c65) >= 0);
  check("模式隐藏：README / 目录 / 串联 不在图",
    !r3.renderer.nodeLookup["1_Theoretical_Basics/Linear_Algebra/README.md"]
    && !r3.renderer.nodeLookup["1_Theoretical_Basics/Linear_Algebra/notebooks/README.md"]
    && !r3.renderer.nodeLookup["1_Theoretical_Basics/Linear_Algebra/notebooks/线性代数目录.md"]
    && !r3.renderer.nodeLookup["1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_18.06SC/课程内容串联.md"]);
  check("模式隐藏：CONTRIBUTING / TASK_STATE 不在图",
    !r3.renderer.nodeLookup["CONTRIBUTING.md"] && !r3.renderer.nodeLookup["TASK_STATE.md"]
    && !r3.renderer.nodeLookup["CONTRIBUTING"] && !r3.renderer.nodeLookup["TASK_STATE"]);
  check("导论仍可显示（非协作元文件）", !!r3.renderer.nodeLookup["概率机器学习导论.md"]);
  check("深度：跳过 notebooks 后课夹为第 3 层", e3.patcher.__f2gDepth(c06) === 3);
  check("深度：Linear_Algebra 仍为第 2 层", e3.patcher.__f2gDepth(la) === 2);
  const fullPos = {};
  for (const id in r3.renderer.nodeLookup) {
    const n = r3.renderer.nodeLookup[id];
    fullPos[id] = { x: n.fx, y: n.fy };
  }
  const r3b = render(env3, { [kp]: true }, null, { tick: true });
  let moved = 0;
  for (const id in fullPos) {
    if (!r3b.renderer.nodeLookup[id]) continue;
    const n = r3b.renderer.nodeLookup[id];
    if (!eq(n.fx, fullPos[id].x) || !eq(n.fy, fullPos[id].y)) moved++;
  }
  check("透明结构下折叠知识点时其余节点位置不动", moved === 0, "moved=" + moved);
}

console.log("\n== 八、稀疏图：单大大节点 + 根级导论不共线 ==");
{
  const syn = {
    files: ["概率机器学习导论.md", "1_Theoretical_Basics/Linear_Algebra/note.md"],
    dirs: ["/", "/1_Theoretical_Basics", "/1_Theoretical_Basics/Linear_Algebra"],
    links: {},
  };
  const base = {
    showFolderNodes: true,
    hideRootNode: false,
    showHeadingNodes: false,
    folderFilterMode: "exclude",
    folderFilterList: [],
    folderFilterHideFiles: true,
    hiddenNodes: {},
    weightNodesBySubtree: true,
    radialLayout: true,
    radialLevels: [0, 420, 240, 140, 100],
    radialArcGap: 160,
    radialRingGap: 96,
    hoverReveal: false,
    transparentFolders: [],
    hidePathPatterns: [],
    rootNodeLabel: "概率机器学习",
    rootNodeColor: "#d64545",
    layerNodeColor: "#2f7cf6",
    subjectNodeColor: "#1a9e5c",
    smallNodeColor: "#f0a020",
    nodeColor: "#2f7cf6",
  };
  const e4 = loadPlugin(syn, base);
  Object.assign(e4.settings, base);
  const env4 = {
    vault: syn, baseSettings: base, settings: e4.settings, inj: e4.inj, hier: e4.hier,
    patcher: e4.patcher, app: e4.app, sandbox: e4.sandbox, origHover: [], origUnhover: 0,
  };
  const r4 = render(env4, {}, null, { tick: true });
  const basics = r4.renderer.nodeLookup["/1_Theoretical_Basics"];
  const intro = r4.renderer.nodeLookup["概率机器学习导论.md"];
  check("稀疏图：Basics 与导论都在", !!basics && !!intro);
  if (basics && intro) {
    const ang = (n) => Math.atan2(n.fy, n.fx);
    let d = Math.abs(ang(basics) - ang(intro));
    while (d > Math.PI) d = Math.abs(d - Math.PI * 2);
    check("稀疏图：Basics 与导论方位角差 ≥ 60°（目标近 180°）", d >= Math.PI / 3, "deltaDeg=" + (d * 180 / Math.PI).toFixed(1));
  }
}

console.log("\n== 九、课夹与课下知识点锁在 Linear_Algebra 子扇区（不侵占邻主题）==");
{
  const syn = {
    files: [
      "1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_A/a.md",
      "1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_A/a2.md",
      "1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_B/b.md",
      "1_Theoretical_Basics/Optimization_Theory/_骨架占位.md",
      "1_Theoretical_Basics/Probability/_骨架占位.md",
    ],
    dirs: [
      "/",
      "/1_Theoretical_Basics",
      "/1_Theoretical_Basics/Linear_Algebra",
      "/1_Theoretical_Basics/Linear_Algebra/notebooks",
      "/1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_A",
      "/1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_B",
      "/1_Theoretical_Basics/Optimization_Theory",
      "/1_Theoretical_Basics/Probability",
    ],
    links: {},
  };
  const base = {
    showFolderNodes: true,
    hideRootNode: false,
    showHeadingNodes: false,
    folderFilterMode: "exclude",
    folderFilterList: [],
    folderFilterHideFiles: true,
    hiddenNodes: {},
    weightNodesBySubtree: true,
    radialLayout: true,
    radialLevels: [0, 500, 300, 180, 130],
    radialArcGap: 220,
    radialRingGap: 130,
    radialLabelWidth: 320,
    hoverReveal: false,
    transparentFolders: ["1_Theoretical_Basics/Linear_Algebra/notebooks"],
    hidePathPatterns: ["**/_骨架占位.md"],
    rootNodeLabel: "概率机器学习",
    rootNodeColor: "#d64545",
    layerNodeColor: "#2f7cf6",
    subjectNodeColor: "#1a9e5c",
    smallNodeColor: "#f0a020",
    nodeColor: "#2f7cf6",
  };
  const e5 = loadPlugin(syn, base);
  Object.assign(e5.settings, base);
  const env5 = {
    vault: syn, baseSettings: base, settings: e5.settings, inj: e5.inj, hier: e5.hier,
    patcher: e5.patcher, app: e5.app, sandbox: e5.sandbox, origHover: [], origUnhover: 0,
  };
  const r5 = render(env5, {}, null, { tick: true });
  const la = r5.renderer.nodeLookup["/1_Theoretical_Basics/Linear_Algebra"];
  const opt = r5.renderer.nodeLookup["/1_Theoretical_Basics/Optimization_Theory"];
  const cA = r5.renderer.nodeLookup["/1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_A"];
  const cB = r5.renderer.nodeLookup["/1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_B"];
  const nA = r5.renderer.nodeLookup["1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_A/a.md"];
  const nA2 = r5.renderer.nodeLookup["1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_A/a2.md"];
  const nB = r5.renderer.nodeLookup["1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_B/b.md"];
  check("子扇区：LA / Opt / 两门课都在", !!la && !!opt && !!cA && !!cB);
  check("子扇区：课下知识点都在", !!nA && !!nA2 && !!nB);
  if (la && opt && cA && cB) {
    const ang = (n) => Math.atan2(n.fy, n.fx);
    const ad = (a, b) => {
      let d = Math.abs(a - b);
      while (d > Math.PI) d = Math.abs(d - Math.PI * 2);
      return d;
    };
    const laA = ang(la), optA = ang(opt), aA = ang(cA), aB = ang(cB);
    check("子扇区：MIT_A 更靠近 LA 而非 Opt", ad(aA, laA) < ad(aA, optA),
      "dLA=" + (ad(aA, laA) * 180 / Math.PI).toFixed(1) + " dOpt=" + (ad(aA, optA) * 180 / Math.PI).toFixed(1));
    check("子扇区：MIT_B 更靠近 LA 而非 Opt", ad(aB, laA) < ad(aB, optA),
      "dLA=" + (ad(aB, laA) * 180 / Math.PI).toFixed(1) + " dOpt=" + (ad(aB, optA) * 180 / Math.PI).toFixed(1));
    if (nA && nA2 && nB) {
      const kps = [nA, nA2, nB];
      let okLA = true, okCourse = true, detail = [];
      for (let i = 0; i < kps.length; i++) {
        const ka = ang(kps[i]);
        const dLA = ad(ka, laA), dOpt = ad(ka, optA);
        if (!(dLA < dOpt)) okLA = false;
        detail.push("kp" + i + " dLA=" + (dLA * 180 / Math.PI).toFixed(1) + " dOpt=" + (dOpt * 180 / Math.PI).toFixed(1));
      }
      check("子扇区：课下知识点更靠近 LA 而非 Opt", okLA, detail.join("; "));
      const dA = ad(ang(nA), aA), dA2 = ad(ang(nA2), aA), dB = ad(ang(nB), aB);
      const dAtoB = ad(ang(nA), aB), dA2toB = ad(ang(nA2), aB), dBtoA = ad(ang(nB), aA);
      okCourse = dA < dAtoB && dA2 < dA2toB && dB < dBtoA;
      check("子扇区：知识点更靠近所属课夹而非另一门课", okCourse,
        "a→A=" + (dA * 180 / Math.PI).toFixed(1) + " a→B=" + (dAtoB * 180 / Math.PI).toFixed(1)
        + " b→B=" + (dB * 180 / Math.PI).toFixed(1) + " b→A=" + (dBtoA * 180 / Math.PI).toFixed(1));
    }
  }
}

console.log("\n== 十、PML 实机同构角度诊断（课夹远离 Opt、导论远离 Prob/Stat）==");
{
  const subjects = [
    "Decision_Theory", "Information_Theory", "Linear_Algebra",
    "Optimization_Theory", "Probability", "Statistics",
  ];
  const files = [
    "概率机器学习导论.md",
    "1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_18.06SC/01_vectors.md",
    "1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_18.065/00_overview.md",
  ];
  const dirs = [
    "/",
    "/1_Theoretical_Basics",
    "/2_Linear_Model",
    "/3_Deep_Neural_Network",
    "/1_Theoretical_Basics/Linear_Algebra",
    "/1_Theoretical_Basics/Linear_Algebra/notebooks",
    "/1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_18.06SC",
    "/1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_18.065",
  ];
  for (let i = 0; i < subjects.length; i++) {
    const s = subjects[i];
    dirs.push("/1_Theoretical_Basics/" + s);
    if (s !== "Linear_Algebra") files.push("1_Theoretical_Basics/" + s + "/_骨架占位.md");
  }
  files.push("2_Linear_Model/_骨架占位.md", "3_Deep_Neural_Network/_骨架占位.md");
  const syn = { files, dirs, links: {} };
  const base = {
    showFolderNodes: true,
    hideRootNode: false,
    showHeadingNodes: false,
    folderFilterMode: "exclude",
    folderFilterList: [],
    folderFilterHideFiles: true,
    hiddenNodes: {},
    weightNodesBySubtree: true,
    radialLayout: true,
    radialLevels: [0, 500, 300, 180, 130],
    radialArcGap: 220,
    radialRingGap: 130,
    radialLabelWidth: 320,
    hoverReveal: false,
    transparentFolders: ["1_Theoretical_Basics/Linear_Algebra/notebooks"],
    hidePathPatterns: ["**/_骨架占位.md"],
    rootNodeLabel: "概率机器学习",
    rootNodeColor: "#d64545",
    layerNodeColor: "#2f7cf6",
    subjectNodeColor: "#1a9e5c",
    smallNodeColor: "#f0a020",
    nodeColor: "#2f7cf6",
  };
  const e6 = loadPlugin(syn, base);
  Object.assign(e6.settings, base);
  const env6 = {
    vault: syn, baseSettings: base, settings: e6.settings, inj: e6.inj, hier: e6.hier,
    patcher: e6.patcher, app: e6.app, sandbox: e6.sandbox, origHover: [], origUnhover: 0,
  };
  const r6 = render(env6, {}, null, { tick: true });
  const ang = (n) => Math.atan2(n.fy, n.fx);
  const ad = (a, b) => {
    let d = Math.abs(a - b);
    while (d > Math.PI) d = Math.abs(d - Math.PI * 2);
    return d;
  };
  const deg = (x) => (x * 180 / Math.PI).toFixed(1);
  const la = r6.renderer.nodeLookup["/1_Theoretical_Basics/Linear_Algebra"];
  const opt = r6.renderer.nodeLookup["/1_Theoretical_Basics/Optimization_Theory"];
  const prob = r6.renderer.nodeLookup["/1_Theoretical_Basics/Probability"];
  const stat = r6.renderer.nodeLookup["/1_Theoretical_Basics/Statistics"];
  const c06 = r6.renderer.nodeLookup["/1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_18.06SC"];
  const c65 = r6.renderer.nodeLookup["/1_Theoretical_Basics/Linear_Algebra/notebooks/MIT_18.065"];
  const intro = r6.renderer.nodeLookup["概率机器学习导论.md"];
  check("PML：骨架主题 / 课夹 / 导论都在", !!la && !!opt && !!prob && !!stat && !!c06 && !!c65 && !!intro);
  if (la && opt && c06 && c65) {
    const laA = ang(la), optA = ang(opt);
    const dLAOpt = ad(laA, optA);
    const d06Opt = ad(ang(c06), optA), d65Opt = ad(ang(c65), optA);
    const d06LA = ad(ang(c06), laA), d65LA = ad(ang(c65), laA);
    /* 主题相邻时 |LA−Opt| 常 <35°，故用「贴 LA」+「不比 LA 更靠近 Opt」 */
    check("PML：MIT_18.06SC 贴 LA 且不侵占 Opt 半隙",
      d06LA < 12 * Math.PI / 180 && d06LA < d06Opt && d06Opt + 1e-6 >= dLAOpt * 0.85,
      "dLA=" + deg(d06LA) + " dOpt=" + deg(d06Opt) + " LA−Opt=" + deg(dLAOpt));
    check("PML：MIT_18.065 贴 LA 且不侵占 Opt 半隙",
      d65LA < 12 * Math.PI / 180 && d65LA < d65Opt && d65Opt + 1e-6 >= dLAOpt * 0.85,
      "dLA=" + deg(d65LA) + " dOpt=" + deg(d65Opt) + " LA−Opt=" + deg(dLAOpt));
  }
  if (intro && prob && stat) {
    const iA = ang(intro), pA = ang(prob), sA = ang(stat);
    const dP = ad(iA, pA), dS = ad(iA, sA);
    check("PML：导论距 Probability ≥ 40°", dP >= 40 * Math.PI / 180, "dProb=" + deg(dP));
    check("PML：导论距 Statistics ≥ 40°", dS >= 40 * Math.PI / 180, "dStat=" + deg(dS));
  }
}

if (exportPath) fs.writeFileSync(exportPath, JSON.stringify(exported));
console.log("\n通过 " + pass + "，失败 " + fail);
process.exit(fail ? 1 : 0);
}
