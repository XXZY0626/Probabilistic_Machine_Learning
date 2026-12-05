/*
 * folders2graph 补丁方法（补丁版本 1.2.0+layered.23）
 *
 * 相对 .16：__f2gDepth 计算时跳过 transparentFolders 中的路径段，
 * 使「藏夹显子」后课程夹 / 知识点的着色深度与视觉层级一致。
 * 相对 .17：注入器侧 hidePathPatterns 兼容 .md 有无（见 patch-injector-methods.js）。
 * 相对 .18：孤立/根级笔记外圈起始角相对大节点错开半格，避免与唯一大节点共线。
 * 相对 .19：标签碰撞宽度可用 radialLabelWidth；环容量余量加大，减轻长课名与邻主题重叠。
 * 相对 .20–.22：深度≥3 课夹/知识点 Voronoi 锁定。
 * 相对 .22：.23 非对称留白（空邻主题多留角）+ 收紧半角；根级 rest 落在深度≤2 最大角空隙。
 *
 * 这个文件里的内容会被 apply.py 原样拼接进插件「节点补丁类」的类体，
 * 所以这里只能写类方法，不能有 class 外面的语句。
 * 测试脚本 test_patch.js 运行的是「生成后的 main.js」，走的是真实代码路径。
 *
 * 一、布局思路（__f2gRadial）
 *   1. 「固定地址」：位置按「全量节点」计算（含当前被折叠的笔记），而不是只按当前可见节点计算。
 *      所以展开、收起、悬停显示关联笔记，都只是让节点出现或消失，已经在界面上的节点一格都不动。
 *   2. 大节点沿圆周等分，按名称顺时针排列（第一个在正上方）。
 *   3. 每个大节点一个扇区，扇区半角按「后代数量的平方根」分配（内容越多越宽），
 *      再逐对压缩，保证相邻两个扇区半角之和不超过大节点间隔角，扇区之间不串区。
 *   4. 扇区内按深度分「带」：中节点（第 2 层）先排，笔记（第 3 层）从中节点用过的最后一圈
 *      的下一圈开始，第 4 层再往后，依此类推。同一带里的节点按「父节点的角度」排序，
 *      所以每个节点都落在自己父节点的大致方向上。
 *   5. 每一圈能放多少个由弧长决定：相邻两个节点的弧长不小于 radialArcGap（默认 160），
 *      每圈再留 10% 余量让节点有错位的空间；圈与圈之间的径向间距为 radialRingGap（默认 96）。
 *   6. 每一圈的角度用动态规划挑选：在「相邻间隔不小于 radialArcGap」的前提下，
 *      让「错位得分的最小值」尽量大——与里面一圈、同圈相邻扇区的节点至少错开四分之一个间隔
 *      （隔两圈的只要求一半），并且「标签框」不与周围节点相撞；得分相同时取最接近均匀铺开的方案。
 *      所以不会出现两圈节点落在同一条射线上、标签左右叠在一起的情况。
 *   7. 不在文件夹层级里的节点（孤立笔记、仓库根目录下的笔记）放到最外圈。
 *
 * 二、悬停（__f2gHover 系列）
 *   直接接管 Obsidian 渲染器的 onNodeHover / onNodeUnhover，并以渲染器的 highlightNode
 *   （Obsidian 自己维护的「鼠标当前停在哪个节点上」）为准判断鼠标是否还在节点上。
 *   停留超过 hoverRevealDelay（默认 120 毫秒）才显示关联笔记，所以鼠标快速扫过不会触发。
 *   关联笔记通过注入器上的 __f2gReveal 集合放行，不再改动 hiddenNodes，不会和折叠操作互相覆盖。
 *   悬停显示期间不改变缩放。
 */

/* 层级：仓库根节点为 0，第一层文件夹为 1；跳过 transparentFolders 路径段 */
__f2gDepth(e) {
  if ("/" === e) return 0;
  const raw = Array.isArray(this.settings.transparentFolders) ? this.settings.transparentFolders : [];
  const skip = new Set();
  for (let i = 0; i < raw.length; i++) {
    let p = String(raw[i] || "").replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
    if (p) skip.add(p);
  }
  const parts = e.slice(1).split("/").filter(Boolean);
  let depth = 0, acc = "";
  for (let i = 0; i < parts.length; i++) {
    acc = acc ? acc + "/" + parts[i] : parts[i];
    if (!skip.has(acc)) depth++;
  }
  return depth;
}

/* 按层级取色：根 / 大 / 中 / 小节点分别取 data.json 里对应的颜色，缺省回退 nodeColor */
__f2gColor(e) {
  const t = this.settings;
  if ("/" === e) return t.rootNodeColor || t.nodeColor;
  const i = this.__f2gDepth(e);
  return 1 === i ? t.layerNodeColor || t.nodeColor
    : 2 === i ? t.subjectNodeColor || t.nodeColor
    : t.smallNodeColor || t.nodeColor;
}

/* radialLayout=false 时使用：布局静止后把 pinnedDepths 里的层级固定在当前位置 */
__f2gPin(e) {
  try {
    const t = this.settings.pinnedDepths;
    if (!Array.isArray(t) || "f2g_node" !== e.type || t.indexOf(this.__f2gDepth(e.id)) < 0) return;
    const i = e.renderer;
    if (!i) return;
    if (null != e.fx && null != e.fy) return;
    if (!i.workerResults || i.idleFrames < 20 || null == e.x || null == e.y) return;
    e.fx = e.x;
    e.fy = e.y;
    i.worker && i.worker.postMessage({ forceNode: { id: e.id, x: e.fx, y: e.fy } });
  } catch (err) {}
}

/* 放射状布局：按全量节点算出固定地址，然后把当前可见的节点固定到各自地址上 */
__f2gRadial(r) {
  try {
    const S = this.settings, hier = this.hierarchy, vis = r.nodeLookup || {};
    if (!S.radialLayout || !vis["/"]) return;
    const num = (v, d) => (Number.isFinite(v) && v > 0 ? v : d);
    const lvl = Array.isArray(S.radialLevels) && S.radialLevels.length ? S.radialLevels : [0, 420, 240, 140, 100];
    const R1 = num(lvl[1], 420);            /* 中心到大节点的距离 */
    const R0 = R1 + num(lvl[2], 240);       /* 第一圈（中节点）的半径 */
    const ARC = num(S.radialArcGap, 160);   /* 同一圈上相邻两个节点的最小弧长 */
    const DR = num(S.radialRingGap, 96);    /* 相邻两圈的径向间距 */
    const uni = r.__f2gUniverse || null;    /* 全量节点 id（注入器在删除隐藏节点前记下的快照） */
    const has = id => !!vis[id] || (uni !== null && uni.has(id));
    const kids = id => {
      const out = [], ch = hier.getChildren(id) || [];
      for (let i = 0; i < ch.length; i++) {
        const c = ch[i];
        if (c !== "/" && has(c) && out.indexOf(c) < 0) out.push(c);
      }
      return out;
    };
    const isDir = id => id.charAt(0) === "/";
    const TAU = Math.PI * 2;
    const pos = Object.create(null);
    pos["/"] = { x: 0, y: 0 };
    const roots = kids("/").filter(isDir).sort();
    const N = roots.length, step = TAU / Math.max(1, N);

    /* 每个大节点：后代按深度分组，并统计总数 */
    const groups = roots.map(id => {
      const byDepth = {};
      let total = 0;
      const seen = new Set([id]);
      const st = [[id, 1]];
      while (st.length) {
        const top = st.pop(), d = top[1], ch = kids(top[0]);
        for (let i = 0; i < ch.length; i++) {
          const c = ch[i];
          if (seen.has(c)) continue;
          seen.add(c);
          total++;
          (byDepth[d + 1] || (byDepth[d + 1] = [])).push(c);
          st.push([c, d + 1]);
        }
      }
      return { id, byDepth, total };
    });

    /* 扇区半角：按后代数量的平方根分配，再逐对压缩到「相邻之和不超过间隔角」 */
    let tot = 0;
    groups.forEach(g => { tot += Math.sqrt(g.total || 1); });
    const H = groups.map(g => Math.min(Math.PI, Math.PI * Math.sqrt(g.total || 1) / tot));
    for (let it = 0; it < 16; it++) {
      for (let j = 0; j < N; j++) {
        const k = (j + 1) % N, sum = H[j] + H[k];
        if (sum > step + 1e-9) {
          const ex = sum - step;
          H[j] -= ex * H[j] / sum;
          H[k] -= ex * H[k] / sum;
        }
      }
    }

    const CAPF = 1.22;        /* 每圈留约 22% 余量，长标签时更早溢到外圈 */
    const LW = num(S.radialLabelWidth, ARC * 1.75); /* 标签碰撞宽度（可大于 ARC，适配中文长课名） */
    const LAT = Math.max(ARC, LW) * 0.28; /* 与里圈/邻扇区至少错开的弧长 */
    const TAU2 = Math.PI * 2;

    /* 某个候选角度的得分（1 最好）：
       ① 与周围节点的射线错开至少 LAT；② 标签不与周围节点相撞。
       标签在节点正下方居中、宽度按 LW 计：同一行（纵向差 < 40）要横向相差 LW；
       纵向差在 40~96 之间要横向相差 0.62×LW；纵向差 ≥ 96 不遮挡。 */
    const ringScore = (ga, x, y, R, near) => {
      let sc = 1;
      for (let b = 0; b < near.length; b++) {
        const q = near[b];
        let d = ga - q.ga;
        while (d > Math.PI) d -= TAU2;
        while (d < -Math.PI) d += TAU2;
        /* 隔两圈的节点只要求错开一半：它们径向已经相隔 2×DR，标签不会相撞，只是避免排成一条线 */
        let v = Math.abs(d) * Math.min(R, q.r) / (Math.abs(R - q.r) > DR * 1.5 ? LAT * 0.5 : LAT);
        if (v < sc) sc = v;
        const dx = Math.abs(x - q.x), dy = Math.abs(y - q.y);
        if (dy < 96) {
          const need = dy < 40 ? LW : LW * 0.62;
          v = dx >= need ? 1 : dx / need;
          if (v < sc) sc = v;
        }
      }
      return sc;
    };

    /* 在一个扇区里放一圈（c 个节点，半径 R）。角度在 ±Hj 之间按「最小间隔 ÷ 24」的步长取网格，
       用动态规划选出一组递增的角度：相邻间隔不小于 ARC，并且
       「所有节点得分的最小值」尽可能大；得分相同时，取离均匀铺开位置最近的方案。
       所以既不会和里面两圈落在同一条射线上，标签也不会左右相撞。
       sole 为 true 表示整个圆只有这一个扇区，这时两端各留半个间隔，避免首尾两个节点贴在一起。 */
    const placeRing = (A, Hj, R, c, near, sole) => {
      const sa = ARC / R, K = 24, g = sa / K;
      const half = Math.max(0, Math.floor((sole ? Hj - sa * 0.5 : Hj) / g + 1e-6));
      const G = 2 * half + 1;
      const fs = new Float64Array(G);
      for (let p = 0; p < G; p++) {
        const t = (p - half) * g;
        fs[p] = ringScore(A + t, Math.cos(A + t) * R, Math.sin(A + t) * R, R, near);
      }
      const span = 2 * half * g;
      const ideal = i => (c === 1 ? 0 : -span / 2 + (i + 0.5) * span / c);
      const better = (sc, cost, sc2, cost2) => sc > sc2 + 1e-9 || (Math.abs(sc - sc2) <= 1e-9 && cost > cost2 + 1e-9);
      const layers = [];
      let psc = new Float64Array(G), pcost = new Float64Array(G), ppar = new Int32Array(G).fill(-1);
      for (let p = 0; p < G; p++) { psc[p] = fs[p]; pcost[p] = -Math.abs((p - half) * g - ideal(0)); }
      layers.push(ppar);
      for (let i = 1; i < c; i++) {
        const sc = new Float64Array(G).fill(-1), cost = new Float64Array(G), par = new Int32Array(G).fill(-1);
        let b = -1;
        for (let p = 0; p < G; p++) {
          const cand = p - K;
          if (cand >= 0 && (b < 0 || psc[cand] > psc[b] + 1e-9 || (Math.abs(psc[cand] - psc[b]) <= 1e-9 && pcost[cand] > pcost[b] + 1e-9))) b = cand;
          if (b < 0) continue;
          sc[p] = Math.min(psc[b], fs[p]);
          cost[p] = pcost[b] - Math.abs((p - half) * g - ideal(i));
          par[p] = b;
        }
        psc = sc; pcost = cost; ppar = par;
        layers.push(ppar);
      }
      let bp = -1;
      for (let p = 0; p < G; p++) if (psc[p] >= 0 && (bp < 0 || better(psc[p], pcost[p], psc[bp], pcost[bp]))) bp = p;
      const out = [];
      for (let i = c - 1; i >= 0; i--) {
        if (bp < 0) { out[i] = ideal(i); continue; }
        out[i] = (bp - half) * g;
        bp = layers[i][bp];
      }
      return out;
    };

    /* 逐个扇区、逐圈落位。
       深度 2（中节点）：大节点整扇区。
       深度 ≥ 3：文件夹一律锁父锥；笔记在父锥够宽时同样锁定。
       锥按邻主题后代数非对称切分（空邻多留白），再收紧半角，避免摊到 Opt 边界。 */
    const rings = [];
    const TIGHT = 0.6; /* 相对非对称半角再收紧，子树更贴父射线 */
    const subWeight = (id) => {
      let n = 0;
      const st = [id], seen = new Set([id]);
      while (st.length) {
        const ch = kids(st.pop());
        for (let i = 0; i < ch.length; i++) {
          const c = ch[i];
          if (seen.has(c)) continue;
          seen.add(c);
          n++;
          st.push(c);
        }
      }
      return 1 + n;
    };
    groups.forEach((g, j) => {
      const A = -Math.PI / 2 + j * step, Hj = H[j];
      pos[g.id] = { x: Math.cos(A) * R1, y: Math.sin(A) * R1 };
      const local = Object.create(null); /* 节点相对扇区中心线的角度 */
      local[g.id] = 0;
      let k = 0;
      const halfAround = (parentId) => {
        const gp = hier.getParent(parentId) || g.id;
        const sibs = kids(gp).filter(s => local[s] != null).sort((a, b) => local[a] - local[b]);
        const tP = local[parentId];
        if (tP == null) return Math.max(0.08, Hj * 0.35 * TIGHT);
        if (!sibs.length) return Math.max(0.08, Hj * 0.5 * TIGHT);
        const ix = sibs.indexOf(parentId);
        const wSelf = subWeight(parentId);
        const leftEdge = ix > 0 ? local[sibs[ix - 1]] : -Hj;
        const rightEdge = ix >= 0 && ix < sibs.length - 1 ? local[sibs[ix + 1]] : Hj;
        const gapL = tP - leftEdge, gapR = rightEdge - tP;
        /* 邻主题越「空」，本侧自用半角越小 → 给未来扩张留角 */
        const wL = ix > 0 ? subWeight(sibs[ix - 1]) : wSelf;
        const wR = ix >= 0 && ix < sibs.length - 1 ? subWeight(sibs[ix + 1]) : wSelf;
        const halfL = gapL * (wL / (wSelf + wL));
        const halfR = gapR * (wR / (wSelf + wR));
        const h = Math.min(halfL, halfR) * TIGHT;
        return Math.max(0.05, h);
      };
      /* 课夹等深度≥3 文件夹：知识点一律锁父锥（窄则径向叠圈）。
         深度 2 主题下的笔记：仅当锥够宽才锁，否则整扇区（密图压测）。 */
      const canLockNotes = (parentId) => {
        if (parentId.charAt(0) === "/" && this.__f2gDepth(parentId) >= 3 && local[parentId] != null) return true;
        const Rref = Math.max(R0, 200);
        return 2 * halfAround(parentId) * Rref >= ARC * 1.1;
      };
      const placeLocked = (ids) => {
        if (!ids.length) return;
        const byPar = Object.create(null);
        for (let i = 0; i < ids.length; i++) {
          const id = ids[i], p = hier.getParent(id) || g.id;
          (byPar[p] || (byPar[p] = [])).push(id);
        }
        const queues = Object.keys(byPar).sort((a, b) => (local[a] || 0) - (local[b] || 0) || (a < b ? -1 : 1))
          .map(p => ({ p, ids: byPar[p], i: 0 }));
        while (queues.some(q => q.i < q.ids.length)) {
          const R = R0 + k * DR;
          const ring = rings[k] || (rings[k] = []);
          const near = ring.concat(rings[k - 1] || [], rings[k - 2] || []);
          for (let qi = 0; qi < queues.length; qi++) {
            const q = queues[qi];
            if (q.i >= q.ids.length) continue;
            const tP = local[q.p] != null ? local[q.p] : 0;
            const Hsub = halfAround(q.p);
            const cap = Math.max(1, Math.floor(2 * Hsub * R / (ARC * CAPF)));
            const c = Math.min(cap, q.ids.length - q.i);
            const parentNear = pos[q.p]
              ? near.concat([{ ga: pos[q.p].ga, x: pos[q.p].x, y: pos[q.p].y, r: pos[q.p].r }])
              : near;
            const ts = placeRing(A + tP, Hsub, R, c, parentNear, false);
            for (let m = 0; m < c; m++) {
              const id = q.ids[q.i + m], t = tP + ts[m];
              const p = { x: Math.cos(A + t) * R, y: Math.sin(A + t) * R, ga: A + t, t, r: R, g: j };
              pos[id] = p;
              local[id] = t;
              ring.push(p);
            }
            q.i += c;
          }
          k++;
        }
      };
      const placeSector = (ids) => {
        if (!ids.length) return;
        let i = 0;
        while (i < ids.length) {
          const R = R0 + k * DR;
          const cap = Math.max(1, Math.floor(2 * Hj * R / (ARC * CAPF)));
          const c = Math.min(cap, ids.length - i);
          const ring = rings[k] || (rings[k] = []);
          const near = ring.concat(rings[k - 1] || [], rings[k - 2] || []);
          const ts = placeRing(A, Hj, R, c, near, N === 1);
          for (let m = 0; m < c; m++) {
            const id = ids[i + m], t = ts[m];
            const p = { x: Math.cos(A + t) * R, y: Math.sin(A + t) * R, ga: A + t, t, r: R, g: j };
            pos[id] = p;
            local[id] = t;
            ring.push(p);
          }
          i += c;
          k++;
        }
      };
      Object.keys(g.byDepth).map(Number).sort((a, b) => a - b).forEach(dep => {
        const list = g.byDepth[dep].slice().sort((p, q) => {
          const a = local[hier.getParent(p)] || 0, b = local[hier.getParent(q)] || 0;
          return a - b || (p < q ? -1 : p > q ? 1 : 0);
        });
        if (dep <= 2) {
          placeSector(list);
          return;
        }
        const folders = list.filter(id => id.charAt(0) === "/");
        const notes = list.filter(id => id.charAt(0) !== "/");
        placeLocked(folders);
        const lockedNotes = [], spillNotes = [];
        for (let i = 0; i < notes.length; i++) {
          const id = notes[i], p = hier.getParent(id) || g.id;
          (canLockNotes(p) ? lockedNotes : spillNotes).push(id);
        }
        placeLocked(lockedNotes);
        placeSector(spillNotes);
      });
    });

    /* 不在层级里的节点（孤立/根级笔记）：外圈落在「深度≤2 锚点」的最大角空隙中心，
       避开主题未来外扩带（如导论不再夹在 Probability/Statistics 之间）。
       仅 1 个大节点时最大空隙约在对面，仍保持与大节点错开。 */
    const rest = Object.keys(vis).filter(id => !pos[id]);
    if (rest.length) {
      let mx = 0;
      for (const id in pos) {
        const p = pos[id];
        mx = Math.max(mx, Math.sqrt(p.x * p.x + p.y * p.y));
      }
      const R = Math.max(mx + 150, rest.length * ARC / TAU);
      const anchors = [];
      for (const id in pos) {
        if (!isDir(id) || id === "/") continue;
        if (this.__f2gDepth(id) <= 2) anchors.push(Math.atan2(pos[id].y, pos[id].x));
      }
      anchors.sort((a, b) => a - b);
      let mid = -Math.PI / 2 + (N >= 1 ? step / 2 : 0), gap = TAU;
      if (anchors.length === 1) {
        mid = anchors[0] + Math.PI;
        if (mid > Math.PI) mid -= TAU;
        gap = TAU;
      } else if (anchors.length > 1) {
        gap = 0;
        for (let i = 0; i < anchors.length; i++) {
          const a0 = anchors[i], a1 = anchors[(i + 1) % anchors.length];
          let g = a1 - a0;
          if (g <= 0) g += TAU;
          if (g > gap) {
            gap = g;
            mid = a0 + g / 2;
            if (mid > Math.PI) mid -= TAU;
          }
        }
      }
      rest.sort();
      const spread = rest.length <= 1 ? 0 : Math.min(gap * 0.4, (rest.length - 1) * (ARC / Math.max(R, 1)));
      rest.forEach((id, i) => {
        const a = rest.length === 1 ? mid : mid - spread / 2 + i * spread / (rest.length - 1);
        pos[id] = { x: Math.cos(a) * R, y: Math.sin(a) * R };
      });
    }

    /* 把当前可见的节点固定到各自地址上，并通知后台布局线程 */
    let hMax = 0;
    for (const id in pos) {
      const v = vis[id];
      if (!v) continue;
      const p = pos[id];
      v.x = p.x;
      v.y = p.y;
      v.fx = p.x;
      v.fy = p.y;
      const d = Math.sqrt(p.x * p.x + p.y * p.y);
      if (d > hMax) hMax = d;
      r.worker && r.worker.postMessage({ forceNode: { id, x: p.x, y: p.y } });
    }

    /* 首次布局把原点移到视图中心；可见内容超出视野时缩小缩放（不主动放大）。
       悬停显示关联笔记期间不改变缩放，避免界面跳动。 */
    if (!r.__f2gRadialInit) {
      r.__f2gRadialInit = true;
      r.resetPan && r.resetPan();
    }
    const dpr = (typeof window !== "undefined" && window.devicePixelRatio) || 1;
    const w = Math.min(r.width || 800, r.height || 800) * dpr * 0.42 / Math.max(1, hMax);
    if (w < r.targetScale && !this.__f2gHoverKey) r.targetScale = w;
  } catch (err) {}
}

/* 每帧、每个节点进入绘制前调用：接管悬停、处理待重算的布局、执行固定 */
__f2gTick(e) {
  try {
    const r = e && e.renderer;
    if (!r) return;
    this.__f2gR = r;
    this.__f2gHookHover(r);
    if (r.__f2gNeedLayout) {
      r.__f2gNeedLayout = false;
      this.settings.radialLayout && this.__f2gRadial(r);
    }
    this.__f2gPin(e);
  } catch (err) {}
}

/* 接管 Obsidian 渲染器的悬停回调（每个渲染器只接管一次；卸载补丁时由 unpatch 还原） */
__f2gHookHover(r) {
  if (r.__f2gHoverHooked || "function" != typeof r.onNodeHover) return;
  r.__f2gHoverHooked = true;
  r.__f2gOrigHover = r.onNodeHover;
  r.__f2gOrigUnhover = r.onNodeUnhover;
  const me = this, rd = r;
  r.onNodeHover = function () {
    me.__f2gHover(arguments[1], rd);
    return rd.__f2gOrigHover.apply(this, arguments);
  };
  r.onNodeUnhover = function () {
    me.__f2gUnhover();
    return rd.__f2gOrigUnhover ? rd.__f2gOrigUnhover.apply(this, arguments) : void 0;
  };
}

/* 鼠标停在节点上：先等一小段「停留时间」，期间没有离开才显示关联笔记 */
__f2gHover(id, r) {
  try {
    const S = this.settings;
    if (!S.hoverReveal || !this.app || !this.app.metadataCache) return;
    if (this.__f2gHoverKey === id) {
      this.__f2gHoverAt = Date.now();
      return;
    }
    this.__f2gHoverKey = id;
    this.__f2gHoverR = r || this.__f2gR || null;
    this.__f2gHoverAt = Date.now();
    clearTimeout(this.__f2gHoverTimer);
    const me = this;
    const delay = Number.isFinite(S.hoverRevealDelay) && S.hoverRevealDelay >= 0 ? S.hoverRevealDelay : 120;
    this.__f2gHoverTimer = setTimeout(() => {
      me.__f2gHoverTimer = null;
      me.__f2gReveal();
    }, delay);
    this.__f2gWatch();
  } catch (err) {}
}

/* 找出双向关联的、当前被折叠的笔记及其所在文件夹，交给注入器放行，然后刷新图谱 */
__f2gReveal() {
  try {
    const r = this.__f2gHoverR, id = this.__f2gHoverKey;
    if (!id) return;
    if (r) {
      const hn = r.highlightNode;
      if (!hn || hn.id !== id) return; /* 停留时间内鼠标已经离开 */
    }
    const S = this.settings;
    const L = (this.app && this.app.metadataCache && this.app.metadataCache.resolvedLinks) || {};
    const set = new Set();
    const add = p => {
      if (!p || typeof p !== "string" || p === id || p.slice(-3) !== ".md" || !S.hiddenNodes[p]) return;
      set.add(p);
      const parts = p.split("/");
      parts.pop();
      let f = "";
      for (let i = 0; i < parts.length; i++) {
        f += "/" + parts[i];
        if (S.hiddenNodes[f]) set.add(f);
      }
    };
    for (const k in (L[id] || {})) add(k);
    for (const k in L) if (L[k] && L[k][id]) add(k);
    const inj = r && r.__f2gInjector;
    const had = inj && inj.__f2gReveal ? inj.__f2gReveal.size : 0;
    if (inj) inj.__f2gReveal = set;
    this.__f2gHoverAt = Date.now();
    if ((set.size || had) && this.refresh) this.refresh();
  } catch (err) {}
}

/* 鼠标离开节点：取消还没执行的显示；是否恢复由轮询按渲染器的真实悬停状态决定 */
__f2gUnhover() {
  try {
    clearTimeout(this.__f2gHoverTimer);
    this.__f2gHoverTimer = null;
  } catch (err) {}
}

/* 轮询：只要 Obsidian 仍认为鼠标停在这个节点上就一直保持，否则恢复折叠 */
__f2gPoll() {
  try {
    if (!this.__f2gHoverKey) return this.__f2gWatchStop();
    if (this.__f2gHoverTimer) return;                                    /* 还在停留时间内 */
    if (Date.now() - this.__f2gHoverAt < 350) return;                    /* 刚刷新过，给界面一点时间 */
    const r = this.__f2gHoverR, hn = r && r.highlightNode;
    if (r && hn && hn.id === this.__f2gHoverKey) return;
    this.__f2gRestore(true);
  } catch (err) {}
}

__f2gWatch() {
  if (this.__f2gWatchId) return;
  const me = this;
  this.__f2gWatchId = setInterval(() => { me.__f2gPoll(); }, 200);
}

__f2gWatchStop() {
  if (this.__f2gWatchId) clearInterval(this.__f2gWatchId);
  this.__f2gWatchId = null;
}

/* 恢复折叠状态；refresh 为 true 时刷新图谱让关联节点消失 */
__f2gRestore(refresh) {
  try {
    const r = this.__f2gHoverR || this.__f2gR;
    const inj = r && r.__f2gInjector;
    const had = !!(inj && inj.__f2gReveal && inj.__f2gReveal.size);
    if (inj) inj.__f2gReveal = null;
    this.__f2gHoverKey = null;
    this.__f2gHoverR = null;
    clearTimeout(this.__f2gHoverTimer);
    this.__f2gHoverTimer = null;
    this.__f2gWatchStop();
    if (refresh && had && this.refresh) this.refresh();
  } catch (err) {}
}
