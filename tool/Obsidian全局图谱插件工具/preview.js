/*
 * 生成图谱布局预览页：用真实的补丁代码算出坐标，再按 Obsidian 的画法近似渲染成网页。
 *
 * 用法：
 *   python apply.py --out <新版 main.js>
 *   node preview.js <旧版 main.js> <新版 main.js> <输出 html>
 *
 * 页面里可以切换「之前 / 现在」「全部展开 / 当前折叠状态」，可以缩放和拖动。
 * 近似程度：节点大小、标签位置、标签淡出公式都取自 Obsidian 1.15.1 的渲染代码；
 *          颜色取自插件 data.json；连线只画文件夹层级和笔记之间的链接。
 */
const fs = require("fs");
const path = require("path");
const T = require("./test_patch.js");

const VAULT = process.env.VAULT || "F:/Product/test";
const [, , oldFile, newFile, outFile] = process.argv;
if (!oldFile || !newFile || !outFile) {
  console.error("usage: node preview.js <old main.js> <new main.js> <out html>");
  process.exit(2);
}
const dataJson = path.join(VAULT, ".obsidian/plugins/folders2graph/data.json");
const vault = T.loadVault(VAULT, dataJson);
const base = JSON.parse(fs.readFileSync(dataJson, "utf8"));

function layout(file, hidden) {
  const hiddenNodes = hidden;
  const env0 = T.loadPlugin(vault, Object.assign({}, base, { hiddenNodes }), file);
  const env = { vault, baseSettings: Object.assign({}, base, { hiddenNodes: hidden }), settings: env0.settings, inj: env0.inj, hier: env0.hier, patcher: env0.patcher, app: env0.app, sandbox: env0.sandbox, origHover: [], origUnhover: 0 };
  const t0 = Date.now();
  const res = T.render(env, hidden, null, { width: 1400, height: 1000 });
  const ms = Date.now() - t0;
  const vis = res.renderer.nodeLookup;
  const nodes = [];
  const maxR = Math.max(...Object.keys(vis).map(id => Math.hypot(vis[id].x, vis[id].y)), 1);
  for (const id in vis) {
    const isDir = id.charAt(0) === "/";
    const depth = isDir ? (id === "/" ? 0 : id.slice(1).split("/").length) : id.split("/").length;
    let weight = 0;
    for (const k in vault.links) { if (k === id) weight += Object.keys(vault.links[k]).length; if (vault.links[k] && vault.links[k][id]) weight++; }
    if (isDir) weight += env.hier.getAllDescendants(id).filter(d => vis[d]).length;
    nodes.push({
      id, x: vis[id].x, y: vis[id].y, dir: isDir, depth, weight,
      color: isDir ? (depth === 0 ? base.rootNodeColor : depth === 1 ? base.layerNodeColor : depth === 2 ? base.subjectNodeColor : base.smallNodeColor) : "#8a8a8a",
      label: id === "/" ? base.rootNodeLabel : path.basename(id, ".md"),
      pinned: vis[id].fx != null,
    });
  }
  const links = [];
  nodes.forEach(n => {
    if (n.dir || n.depth === 0) return;
    const p = env.hier.getParent(n.id);
    /* 文件夹 → 笔记 的层级线 */
    if (vis[p]) links.push([p, n.id]);
    for (const k in (vault.links[n.id] || {})) if (vis[k] && k !== p) links.push([n.id, k]);
  });
  return { nodes, links, maxR, ms, count: nodes.length };
}

const allHidden = {};
vault.files.forEach(f => { allHidden[f] = true; });
vault.dirs.forEach(d => { if (d.slice(1).split("/").length >= 3) allHidden[d] = true; });
const diskHidden = base.hiddenNodes || {};

const data = {
  scenarios: [
    { key: "expanded", name: "全部展开", before: layout(oldFile, {}), after: layout(newFile, {}) },
    { key: "collapsed", name: "默认折叠（只到中节点）", before: layout(oldFile, allHidden), after: layout(newFile, allHidden) },
    { key: "current", name: "保存时的折叠状态（data.json）", before: layout(oldFile, diskHidden), after: layout(newFile, diskHidden) },
  ],
};
data.scenarios.forEach(sc => {
  console.log(sc.name);
  console.log("  之前 " + sc.before.count + " 个节点，最大半径 " + sc.before.maxR.toFixed(0) + "，计算 " + sc.before.ms + " 毫秒");
  console.log("  现在 " + sc.after.count + " 个节点，最大半径 " + sc.after.maxR.toFixed(0) + "，计算 " + sc.after.ms + " 毫秒");
});

const html = fs.readFileSync(path.join(__dirname, "preview.template.html"), "utf8")
  .replace("/*__DATA__*/", JSON.stringify(data));
fs.writeFileSync(outFile, html);
console.log("written " + outFile);
