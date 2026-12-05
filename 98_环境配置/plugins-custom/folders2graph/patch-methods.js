/*
 * folders2graph 补丁方法（补丁版本 1.2.0+layered.16）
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

/* 层级：仓库根节点为 0，第一层文件夹为 1，依此类推 */
__f2gDepth(e) {
  return "/" === e ? 0 : e.slice(1).split("/").length;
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

    const CAPF = 1.1;         /* 每圈留 10% 余量，节点才有错位的空间 */
    const LAT = ARC * 0.25;   /* 与里面两圈、同圈相邻扇区的节点至少错开这么多弧长，避免落在同一条射线上 */
    const TAU2 = Math.PI * 2;

    /* 某个候选角度的得分（1 最好）：
       ① 与周围节点的射线错开至少 LAT；② 标签不与周围节点相撞。
       标签在节点正下方居中、宽度按 ARC 计：同一行（纵向差 < 32）要横向相差 ARC；
       纵向差在 32~70 之间要横向相差 0.62×ARC（半个标签 + 节点圆）；纵向差 ≥ 70 不遮挡。 */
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
        if (dy < 70) {
          const need = dy < 32 ? ARC : ARC * 0.62;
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

    /* 逐个扇区、逐圈落位 */
    const rings = [];
    groups.forEach((g, j) => {
      const A = -Math.PI / 2 + j * step, Hj = H[j];
      pos[g.id] = { x: Math.cos(A) * R1, y: Math.sin(A) * R1 };
      const local = Object.create(null); /* 节点相对扇区中心线的角度，子节点排序用 */
      local[g.id] = 0;
      let k = 0;                          /* 当前扇区用到第几圈（所有深度带共用，带与带之间不共用一圈） */
      Object.keys(g.byDepth).map(Number).sort((a, b) => a - b).forEach(dep => {
        const list = g.byDepth[dep].slice().sort((p, q) => {
          const a = local[hier.getParent(p)] || 0, b = local[hier.getParent(q)] || 0;
          return a - b || (p < q ? -1 : p > q ? 1 : 0);
        });
        let i = 0;
        while (i < list.length) {
          const R = R0 + k * DR;
          const cap = Math.max(1, Math.floor(2 * Hj * R / (ARC * CAPF)));
          const c = Math.min(cap, list.length - i);
          const ring = rings[k] || (rings[k] = []);
          /* 周围已经放好的节点：同圈的其它扇区、里面两圈（全部扇区） */
          const near = ring.concat(rings[k - 1] || [], rings[k - 2] || []);
          const ts = placeRing(A, Hj, R, c, near, N === 1);
          for (let m = 0; m < c; m++) {
            const id = list[i + m], t = ts[m];
            const p = { x: Math.cos(A + t) * R, y: Math.sin(A + t) * R, ga: A + t, t, r: R, g: j };
            pos[id] = p;
            local[id] = t;
            ring.push(p);
          }
          i += c;
          k++;
        }
      });
    });

    /* 不在层级里的节点（孤立笔记、仓库根目录下的笔记）：放到最外圈，按名称排序 */
    const rest = Object.keys(vis).filter(id => !pos[id]);
    if (rest.length) {
      let mx = 0;
      for (const id in pos) {
        const p = pos[id];
        mx = Math.max(mx, Math.sqrt(p.x * p.x + p.y * p.y));
      }
      const R = Math.max(mx + 150, rest.length * ARC / TAU);
      rest.sort().forEach((id, i) => {
        const a = -Math.PI / 2 + i * TAU / rest.length;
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
