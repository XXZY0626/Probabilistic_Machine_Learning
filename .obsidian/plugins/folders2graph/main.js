(()=>{var i={152(e,t,i){t.SettingsTab=void 0;var s=i(117);let n=i(795);class a extends n.PluginSettingTab{__i18n=(0,s.getI18n)();__plugin;__filterListRefreshTimer=null;constructor(e,t){super(e,t),this.__plugin=t}hide(){null!==this.__filterListRefreshTimer&&(window.clearTimeout(this.__filterListRefreshTimer),this.__filterListRefreshTimer=null)}__createSettingsGroup(e,t){e=e.createDiv({cls:"setting-group"});return new n.Setting(e).setName(t).setHeading(),e.createDiv({cls:"setting-items"})}display(){null!==this.__filterListRefreshTimer&&(window.clearTimeout(this.__filterListRefreshTimer),this.__filterListRefreshTimer=null);var e=this.containerEl,t=(e.empty(),this.__createSettingsGroup(e,this.__i18n.settings.sections.folders)),t=(new n.Setting(t).setName(this.__i18n.settings.showFolderNodes.name).setDesc(this.__i18n.settings.showFolderNodes.desc).addToggle(e=>{e.setValue(this.__plugin.settings.showFolderNodes).onChange(async e=>{this.__plugin.settings.showFolderNodes=e,await this.__plugin.saveSettings(),this.__plugin.refreshGraphLeaves()})}),new n.Setting(t).setName(this.__i18n.settings.hideRootNode.name).setDesc(this.__i18n.settings.hideRootNode.desc).addToggle(e=>{e.setValue(this.__plugin.settings.hideRootNode).onChange(async e=>{this.__plugin.settings.hideRootNode=e,await this.__plugin.saveSettings(),this.__plugin.refreshGraphLeaves()})}),new n.Setting(t).setName(this.__i18n.settings.nodeColor.name).setDesc(this.__i18n.settings.nodeColor.desc).addColorPicker(e=>{e.setValue(this.__plugin.settings.nodeColor).onChange(async e=>{this.__plugin.settings.nodeColor=e,await this.__plugin.saveSettings(),this.__plugin.refreshGraphLeaves()})}),this.__createSettingsGroup(e,this.__i18n.settings.sections.headings)),t=(new n.Setting(t).setName(this.__i18n.settings.showHeadingNodes.name).setDesc(this.__i18n.settings.showHeadingNodes.desc).addToggle(e=>{e.setValue(this.__plugin.settings.showHeadingNodes).onChange(async e=>{this.__plugin.settings.showHeadingNodes=e,await this.__plugin.saveSettings(),this.__plugin.refreshGraphLeaves()})}),new n.Setting(t).setName(this.__i18n.settings.headingNodeColor.name).setDesc(this.__i18n.settings.headingNodeColor.desc).addColorPicker(e=>{e.setValue(this.__plugin.settings.headingNodeColor).onChange(async e=>{this.__plugin.settings.headingNodeColor=e,await this.__plugin.saveSettings(),this.__plugin.refreshGraphLeaves()})}),new n.Setting(t).setName(this.__i18n.settings.headingLinkAnchorMode.name).setDesc(this.__i18n.settings.headingLinkAnchorMode.desc).addDropdown(e=>{e.addOption("file-file",this.__i18n.settings.headingLinkAnchorMode.optionFileFile).addOption("file-heading",this.__i18n.settings.headingLinkAnchorMode.optionFileHeading).addOption("heading-file",this.__i18n.settings.headingLinkAnchorMode.optionHeadingFile).addOption("heading-heading",this.__i18n.settings.headingLinkAnchorMode.optionHeadingHeading).setValue(this.__plugin.settings.headingLinkAnchorMode).onChange(async e=>{this.__plugin.settings.headingLinkAnchorMode=e,await this.__plugin.saveSettings(),this.__plugin.refreshGraphLeaves()})}),this.__createSettingsGroup(e,this.__i18n.settings.sections.folderFilter)),t=(new n.Setting(t).setName(this.__i18n.settings.folderFilterMode.name).setDesc(this.__i18n.settings.folderFilterMode.desc).addDropdown(e=>{e.addOption("exclude",this.__i18n.settings.folderFilterMode.optionExclude).addOption("include",this.__i18n.settings.folderFilterMode.optionInclude).setValue(this.__plugin.settings.folderFilterMode).onChange(async e=>{this.__plugin.settings.folderFilterMode=e,await this.__plugin.saveSettings(),this.__plugin.refreshGraphLeaves()})}),new n.Setting(t).setName(this.__i18n.settings.folderFilterList.name).setDesc(this.__i18n.settings.folderFilterList.desc).addTextArea(e=>{e.setValue(this.__plugin.settings.folderFilterList.join("\n")).onChange(e=>{e=[...new Set(e.split("\n").map(e=>e.trim().replace(/\\/g,"/").replace(/^\/+|\/+$/g,"")).filter(e=>0<e.length))];this.__plugin.settings.folderFilterList=e,this.__plugin.saveSettings(),null!==this.__filterListRefreshTimer&&window.clearTimeout(this.__filterListRefreshTimer),this.__filterListRefreshTimer=window.setTimeout(()=>{this.__filterListRefreshTimer=null,this.__plugin.refreshGraphLeaves()},600)})}),new n.Setting(t).setName(this.__i18n.settings.folderFilterHideFiles.name).setDesc(this.__i18n.settings.folderFilterHideFiles.desc).addToggle(e=>{e.setValue(this.__plugin.settings.folderFilterHideFiles).onChange(async e=>{this.__plugin.settings.folderFilterHideFiles=e,await this.__plugin.saveSettings(),this.__plugin.refreshGraphLeaves()})}),this.__createSettingsGroup(e,this.__i18n.settings.sections.weighting));new n.Setting(t).setName(this.__i18n.settings.weightNodesBySubtree.name).setDesc(this.__i18n.settings.weightNodesBySubtree.desc).addToggle(e=>{e.setValue(this.__plugin.settings.weightNodesBySubtree).onChange(async e=>{this.__plugin.settings.weightNodesBySubtree=e,await this.__plugin.saveSettings(),this.__plugin.refreshGraphLeaves()})})}}t.SettingsTab=a},131(e,t,i){t.FoldingManager=void 0;let n=i(795);t.FoldingManager=class{app;settings;hierarchy;save;refresh;isCurrentlyInGraph;constructor(e,t,i,s,n,a){this.app=e,this.settings=t,this.hierarchy=i,this.save=s,this.refresh=n,this.isCurrentlyInGraph=a}handleFoldToggle(e){var t=this.hierarchy.getChildren(e);if(0!==t.length){e=this.hierarchy.getAllDescendants(e);if(0!==e.length){if(e.every(e=>this.settings.hiddenNodes[e]))for(var i of t)delete this.settings.hiddenNodes[i];else for(var s of e)this.settings.hiddenNodes[s]=!0;this.save(),this.refresh()}}}handleRecursiveUnfold(e){e=this.hierarchy.getAllDescendants(e).filter(e=>this.settings.hiddenNodes[e]);if(0!==e.length){for(var t of e)delete this.settings.hiddenNodes[t];this.save(),this.refresh()}}purge(){let e=!1;for(var t of Object.keys(this.settings.hiddenNodes))this.isCurrentlyInGraph(t)||this.isNodeIdValidInVault(t)||(delete this.settings.hiddenNodes[t],e=!0);return e}isNodeIdValidInVault(e){if(e.startsWith("/"))return"/"===e||(i=e.slice(1),this.app.vault.getAbstractFileByPath(i)instanceof n.TFolder);var i=e.indexOf("#");if(0<=i){var s=e.slice(0,i);let t=e.slice(i+1);i=this.app.metadataCache.getFirstLinkpathDest(s,"");return i?!!(s=this.app.metadataCache.getFileCache(i)?.headings)&&s.some(e=>e.heading===t):!1}return null!==this.app.metadataCache.getFirstLinkpathDest(e,"")||null!==this.app.vault.getAbstractFileByPath(e)}}},363(e,t,i){t.GraphDataInjector=void 0;let S=i(795),f="f2g_node",u="f2g_heading_node";t.GraphDataInjector=class{app;settings;hierarchy;foldingManager;save;folderNodeIds=new Set;allNodeIds=new Set;ghostFolderIds=new Set;ghostHeadingIds=new Set;constructor(e,t,i,s,n){this.app=e,this.settings=t,this.hierarchy=i,this.foldingManager=s,this.save=n}getFolderNodeIds(){return this.folderNodeIds}getAllNodeIds(){return this.allNodeIds}getGhostFolderIds(){return this.ghostFolderIds}getGhostHeadingIds(){return this.ghostHeadingIds}/*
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

install(c,p){null==c.originalSetData&&(c.originalSetData=c.setData),c.setData=d=>{if(!c.originalSetData)throw new Error("originalSetData is undefined.");this.folderNodeIds.clear(),this.ghostFolderIds.clear(),this.ghostHeadingIds.clear(),this.hierarchy.reset();let h=new Set;if(this.settings.showFolderNodes){let s=this.settings.folderFilterList,i=this.settings.folderFilterMode,n=0<s.length,a=new Set,r=(a.add("/"),new Map),o=(Object.entries(d.nodes).forEach(([e,t])=>{if(!t.folderNode&&t.type!==f&&"tag"!==t.type)if(n)if("exclude"===i){t=this.getNodeContainingFolder(e);this.isPathCoveredByList(t,s)?h.add(e):(this.getNodeParentFolders(e).filter(e=>"/"===e||!this.isPathCoveredByList(e.slice(1),s)).forEach(e=>a.add(e)),r.set(e,this.getNodeParentFolder(e)))}else{let i=this.findShallowestCoveringEntry(this.getNodeContainingFolder(e),s);null===i?h.add(e):(t="/"+i,a.add(t),this.getNodeParentFolders(e).forEach(e=>{var t;"/"===e||(t=e.slice(1))!==i&&!t.startsWith(i+"/")||a.add(e)}),r.set(e,this.getNodeParentFolder(e)))}else this.getNodeParentFolders(e).forEach(e=>a.add(e)),r.set(e,this.getNodeParentFolder(e))}),new Map),t=e=>{var t;return"/"===e||(void 0!==(t=o.get(e))?t:(t=e.slice(1),t=this.app.vault.getAbstractFileByPath(t)instanceof S.TFolder,o.set(e,t),t))};if(a.forEach(e=>{d.nodes[e]={type:f,links:{},folderNode:!0},this.folderNodeIds.add(e),t(e)||this.ghostFolderIds.add(e)}),a.forEach(e=>{var t;"/"!==e&&(t=this.getNodeParentFolder(e),t=a.has(t)?t:"/",d.nodes[t].links[e]=!0,this.hierarchy.addChild(t,e))}),r.forEach((e,t)=>{a.has(e)&&(d.nodes[e].links[t]=!0,this.hierarchy.addChild(e,t))}),this.settings.hideRootNode&&d.nodes["/"]&&delete d.nodes["/"],this.settings.folderFilterHideFiles&&0<h.size){for(var e of h)delete d.nodes[e];for(var l of Object.values(d.nodes))for(var g of Object.keys(l.links))h.has(g)&&delete l.links[g]}}if(this.settings.showHeadingNodes){var s=Object.keys(d.nodes).filter(e=>{e=d.nodes[e];return e.type!==f&&e.type!==u}),n=this.settings.headingLinkAnchorMode;let t="heading-file"===n||"heading-heading"===n,i="file-heading"===n||"heading-heading"===n;if(s.forEach(e=>this.injectHeadingNodesForFile(d,e,t,i)),s.forEach(e=>this.injectGhostHeadingNodesForFile(d,e)),s.forEach(e=>this.rewireFragmentLinksForFile(d,e,t,i)),this.settings.folderFilterHideFiles&&0<h.size)for(var a of Object.values(d.nodes))for(var r of Object.keys(a.links))h.has(r)&&delete a.links[r]}this.__f2gApplyVaultFilters(d),this.allNodeIds=new Set(Object.keys(d.nodes)),c.__f2gUniverse=this.allNodeIds,c.__f2gInjector=this,this.foldingManager.purge()&&this.save(),this.hierarchy.computeCollapsedSet(),this.hierarchy.computeVisibleDescendantCounts();for(var t of Object.keys(this.settings.hiddenNodes))this.__f2gReveal&&this.__f2gReveal.has(t)||delete d.nodes[t];for(var i of Object.values(d.nodes))for(var o of Object.keys(i.links))this.settings.hiddenNodes[o]&&!(this.__f2gReveal&&this.__f2gReveal.has(o))&&delete i.links[o];n=c.originalSetData(d);c.__f2gNeedLayout=!0;return p(c),n}}injectHeadingNodesForFile(a,r,o,d){let h=this.app.metadataCache.getFirstLinkpathDest(r,"");if(h&&"md"===h.extension){var e=this.app.metadataCache.getFileCache(h);if(e&&e.headings&&0!==e.headings.length){let n=e.headings;e=[...e.links??[],...e.embeds??[]];n.forEach(e=>{e=this.buildHeadingNodeId(r,e.heading);a.nodes[e]={type:u,links:{}}});let s=[];n.forEach(e=>{for(;0<s.length&&s[s.length-1].level>=e.level;)s.pop();var t=this.buildHeadingNodeId(r,e.heading),i=s[s.length-1],i=i?this.buildHeadingNodeId(r,i.heading):r;a.nodes[i].links[t]=!0,this.hierarchy.addChild(i,t),s.push(e)}),e.forEach(e=>{var t,i,s=this.findOwningHeading(n,e.position.start.line);s&&(t=(t=this.app.metadataCache.getFirstLinkpathDest((0,S.getLinkpath)(e.link),h.path))&&this.resolveGraphNodeId(a,t))&&(!(0<=(i=e.link.indexOf("#")))||e.link.slice(i+1).startsWith("^")||o||d)&&(e=o?this.buildHeadingNodeId(r,s.heading):r,a.nodes[e].links[t]=!0)})}}}rewireFragmentLinksForFile(e,s,a,r){if(a||r){var t=this.app.metadataCache.getFirstLinkpathDest(s,"");if(t&&"md"===t.extension){var o=this.app.metadataCache.getFileCache(t);if(o){var d=o.headings??[],o=[...o.links??[],...o.embeds??[]];let n=new Map;var h=(e,t)=>{let i=n.get(e),s=(i||(i=new Map,n.set(e,i)),i.get(t));return s||(s={hasBareLink:!1,hasFragmentRef:!1,headingNodes:new Set},i.set(t,s)),s};let i=new Map;var l,g,c,p=e=>{let t=i.get(e);return t||(t={hasBareLink:!1,hasFragmentRef:!1},i.set(e,t)),t};for(l of o){var f=this.findOwningHeading(d,l.position.start.line);if(!a||r||f){var u=this.app.metadataCache.getFirstLinkpathDest((0,S.getLinkpath)(l.link),t.path);if(u){var _=this.resolveGraphNodeId(e,u);if(_&&e.nodes[_]){var v=h(a&&f?this.buildHeadingNodeId(s,f.heading):s,_),w=l.link.indexOf("#");if(w<0)v.hasBareLink=!0,a&&!r&&(p(_).hasBareLink=!0);else{w=l.link.slice(w+1);if(w.startsWith("^"))v.hasBareLink=!0,a&&!r&&(p(_).hasBareLink=!0);else if(r){u=this.app.metadataCache.getFileCache(u);let t=w.toLowerCase();w=u?.headings?.find(e=>e.heading.toLowerCase()===t);w&&(u=this.buildHeadingNodeId(_,w.heading),e.nodes[u])&&(v.headingNodes.add(u),v.hasFragmentRef=!0)}else v.hasFragmentRef=!0,p(_).hasFragmentRef=!0}}}else{if(!r)continue;w=l.link.indexOf("#");if(w<0)continue;u=l.link.slice(w+1);if(u.startsWith("^"))continue;v=(0,S.getLinkpath)(l.link.slice(0,w));let t=this.findUnresolvedNodeId(e,v);if(!t||!e.nodes[t])continue;let i=u.toLowerCase();_=[...this.ghostHeadingIds].find(e=>e.startsWith(t+"#")&&e.slice(t.length+1).toLowerCase()===i)??null;if(!_||!e.nodes[_])continue;u=h(a&&f?this.buildHeadingNodeId(s,f.heading):s,t);u.headingNodes.add(_),u.hasFragmentRef=!0}}}for([g,c]of n){var m=e.nodes[g];if(m)for(var[y,F]of c){for(var N of F.headingNodes)m.links[N]=!0;F.hasFragmentRef&&!F.hasBareLink&&delete m.links[y]}}if(a&&!r){var C=e.nodes[s];if(C)for(var[L,k]of i)k.hasFragmentRef&&!k.hasBareLink&&delete C.links[L]}}}}}injectGhostHeadingNodesForFile(e,t){var i=this.app.metadataCache.getFirstLinkpathDest(t,"");if(i&&"md"===i.extension){var s,t=this.app.metadataCache.getFileCache(i);if(t)for(s of[...t.links??[],...t.embeds??[]]){var n=s.link,a=n.indexOf("#");if(!(a<0)){var r=n.slice(0,a),n=n.slice(a+1);if(!n.startsWith("^")){a=this.app.metadataCache.getFirstLinkpathDest((0,S.getLinkpath)(r),i.path);if(a&&"md"===a.extension){var o=this.resolveGraphNodeId(e,a);if(o&&e.nodes[o]){var a=this.app.metadataCache.getFileCache(a)?.headings??[];let t=n.toLowerCase();a.some(e=>e.heading.toLowerCase()===t)||(a=this.buildHeadingNodeId(o,n),e.nodes[a])||(e.nodes[a]={type:u,links:{}},e.nodes[o].links[a]=!0,this.hierarchy.addChild(o,a),this.ghostHeadingIds.add(a))}}else{o=(0,S.getLinkpath)(r),a=this.findUnresolvedNodeId(e,o);a&&(r=this.buildHeadingNodeId(a,n),e.nodes[r]||(e.nodes[r]={type:u,links:{}},e.nodes[a].links[r]=!0,this.hierarchy.addChild(a,r),this.ghostHeadingIds.add(r)))}}}}}}findOwningHeading(e,t){let i=null;for(var s of e){if(!(s.position.start.line<=t))break;i=s}return i}buildHeadingNodeId(e,t){return e+"#"+t}resolveGraphNodeId(e,t){var i;return e.nodes[t.path]?t.path:(i="md"===t.extension?t.path.slice(0,-3):t.path,e.nodes[i]?i:e.nodes[t.basename]?t.basename:t.path)}findUnresolvedNodeId(e,t){var i;return e.nodes[t]?t:(i=t.endsWith(".md")?t.slice(0,-3):null)&&e.nodes[i]?i:(t=(i=0<=(i=t.lastIndexOf("/"))?t.slice(i+1):t).endsWith(".md")?i.slice(0,-3):i,e.nodes[t]?t:null)}getNodeContainingFolder(e){return this.getNodeParentFolder(e).slice(1)}isPathCoveredByList(t,e){return e.some(e=>t===e||t.startsWith(e+"/"))}findShallowestCoveringEntry(e,t){let i=null,s=1/0;for(var n of t){var a;(e===n||e.startsWith(n+"/"))&&(a=n.split("/").length)<s&&(s=a,i=n)}return i}getNodeParentFolders(e){let t=["/"];e=e.split("/"),e=e.slice(0,e.length-1).filter(e=>""!==e);let i="";return e.forEach(e=>{i+="/"+e,t.push(i)}),t}getNodeParentFolder(e){e=e.split("/");return"/"+e.slice(0,e.length-1).filter(e=>""!==e).join("/")}}},822(e,t,i){t.GraphInteractions=void 0;let a=i(795);class s{app;getFolderNodeIds;getAllNodeIds;handleFoldToggle;getGhostFolderIds;getGhostHeadingIds;refreshGraphLeaves;shiftHeld=!1;modHeld=!1;suppressNextContextMenu=!1;originalOpenLinkText=null;contextMenuAbortControllers=new WeakMap;activeAbortControllers=new Set;onKeyDown=e=>{"Shift"===e.key&&(this.shiftHeld=!0),"Control"!==e.key&&"Meta"!==e.key||(this.modHeld=!0)};onKeyUp=e=>{"Shift"===e.key&&(this.shiftHeld=!1),"Control"!==e.key&&"Meta"!==e.key||(this.modHeld=!1)};onBlur=()=>{this.shiftHeld=!1,this.modHeld=!1};constructor(e,t,i,s,n,a,r){this.app=e,this.getFolderNodeIds=t,this.getAllNodeIds=i,this.handleFoldToggle=s,this.getGhostFolderIds=n,this.getGhostHeadingIds=a,this.refreshGraphLeaves=r}getSuppressNextContextMenu(){return this.suppressNextContextMenu}setSuppressNextContextMenu(e){this.suppressNextContextMenu=e}registerKeyListeners(){window.addEventListener("keydown",this.onKeyDown,!0),window.addEventListener("keyup",this.onKeyUp,!0),window.addEventListener("blur",this.onBlur,!0)}unregisterKeyListeners(){window.removeEventListener("keydown",this.onKeyDown,!0),window.removeEventListener("keyup",this.onKeyUp,!0),window.removeEventListener("blur",this.onBlur,!0)}abortAllContextMenuSuppressors(){this.activeAbortControllers.forEach(e=>e.abort()),this.activeAbortControllers.clear()}wrapOpenLinkText(){var e=this.app.workspace;this.originalOpenLinkText=e.openLinkText.bind(e),e.openLinkText=(e,t,i,s)=>{var n="graph"===this.app.workspace.getMostRecentLeaf()?.view?.getViewType?.();return this.shiftHeld&&n&&this.getAllNodeIds().has(e)?(this.handleFoldToggle(e),Promise.resolve()):this.modHeld&&n&&this.getFolderNodeIds().has(e)?(this.applyFolderPathFilter(e),Promise.resolve()):this.getGhostFolderIds().has(e)?this.createGhostFolder(e):this.getGhostHeadingIds().has(e)?this.createGhostHeading(e):this.getFolderNodeIds().has(e)?(this.revealFolderInExplorer(e),Promise.resolve()):this.originalOpenLinkText(e,t,i,s)}}unwrapOpenLinkText(){this.originalOpenLinkText&&(this.app.workspace.openLinkText=this.originalOpenLinkText,this.originalOpenLinkText=null)}async createGhostFolder(e){var t=e.slice(1);try{await this.app.vault.createFolder(t)}catch{}this.refreshGraphLeaves(),this.revealFolderInExplorer(e)}async createGhostHeading(e){var s=e.indexOf("#");if(!(s<0)){var n=e.slice(0,s);let i=e.slice(s+1);s=this.app.metadataCache.getFirstLinkpathDest((0,a.getLinkpath)(n),"");let t=s;if(s)await this.app.vault.process(s,e=>{var t=""===e||e.endsWith("\n")?"":"\n";return e+t+"## "+i+"\n"});else{let e=n.startsWith("/")?n.slice(1):n;s=e.lastIndexOf("/"),n=((0<=s?e.slice(s+1):e).includes(".")||(e+=".md"),0<=s?e.slice(0,s):"");if(n)try{await this.app.vault.createFolder(n)}catch{}try{t=await this.app.vault.create(e,"## "+i+"\n")}catch{}}this.refreshGraphLeaves(),this.__openAtHeadingOnceIndexed(e,t,i)}}__openAtHeadingOnceIndexed(e,t,i){let s=()=>{this.originalOpenLinkText?.(e,"",!1)};if(!t)return void s();let n=i.toLowerCase(),a=()=>!!(this.app.metadataCache.getFileCache(t)?.headings)?.some(e=>e.heading.toLowerCase()===n);if(a())return void s();let r=!1,o=()=>{r||(r=!0,this.app.metadataCache.offref(d),window.clearTimeout(h),s())},d=this.app.metadataCache.on("changed",e=>{e.path===t.path&&a()&&o()}),h=window.setTimeout(o,2e3)}applyFolderPathFilter(e){var t=this.app.workspace.getMostRecentLeaf(),i=t?.view?.dataEngine,s=i?.filterOptions?.search;if(s?.setValue){var n=e.slice(1);s.setValue(""===n?"":'path:"'+n+'"'),i?.updateSearch?i.updateSearch():i?.requestUpdateSearch?.run?.();try{t?.view?.showSearch?.()}catch{}}else this.revealFolderInExplorer(e)}revealFolderInExplorer(t){var i,t="/"===t?"":t.slice(1),t=""===t?this.app.vault.getRoot():this.app.vault.getAbstractFileByPath(t);if(t){let e=this.app.workspace.getLeavesOfType("file-explorer")[0];e||(i=this.app.workspace.getLeftLeaf(!1))&&(i.setViewState({type:"file-explorer"}),e=i),e&&(this.app.workspace.revealLeaf(e),(this.app.internalPlugins?.getPluginById?.("file-explorer")?.instance)?.revealInFolder?.(t))}}installContextMenuSuppressor(e){var e=e.view.containerEl,t=this.contextMenuAbortControllers.get(e),t=(t&&(t.abort(),this.activeAbortControllers.delete(t)),new AbortController);this.contextMenuAbortControllers.set(e,t),this.activeAbortControllers.add(t),e.addEventListener("contextmenu",e=>{this.suppressNextContextMenu&&(e.preventDefault(),e.stopPropagation(),this.suppressNextContextMenu=!1)},{capture:!0,signal:t.signal})}}t.GraphInteractions=s},72(e,t){t.NodePrototypePatcher=void 0;let a="f2g_heading_node";t.NodePrototypePatcher=class{settings;hierarchy;handleRecursiveUnfold;setSuppressNextContextMenu;getSuppressNextContextMenu;isGhostNode;constructor(e,t,i,s,n,a,o,r){this.settings=e,this.hierarchy=t,this.handleRecursiveUnfold=i,this.getSuppressNextContextMenu=s,this.setSuppressNextContextMenu=n,this.isGhostNode=a,this.app=o,this.refresh=r}/*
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

patch(n){if(0!==n.nodes.length){let s=Object.getPrototypeOf(n.nodes[0]);if(!s.__f2gPatched){let e=s.getFillColor,u=this,t=(s.__f2gOriginalGetFillColor=e,s.getFillColor=function(){return"f2g_node"===this.type?{a:1,rgb:u.getColorNumber(u.__f2gColor(this.id))}:this.type===a?{a:1,rgb:u.getColorNumber(u.settings.headingNodeColor)}:e.call(this)},s.getDisplayText),i=("function"==typeof t&&(s.__f2gOriginalGetDisplayText=t,s.getDisplayText=function(){return this.type===a?u.extractHeadingFromNodeId(this.id):"f2g_node"===this.type&&"/"===this.id&&u.settings.rootNodeLabel?u.settings.rootNodeLabel:t.call(this)}),s.getSize);"function"==typeof i&&(s.__f2gOriginalGetSize=i,s.getSize=function(){if(u.settings.weightNodesBySubtree){var e=u.hierarchy.getIndirectVisibleDescendantCount(this.id);if(!(e<=0)){var t=this.weight;if("number"==typeof t){this.weight=t+e;try{return i.call(this)}finally{this.weight=t}}}}return i.call(this)});n=["render","draw","updateGraphics"].find(e=>"function"==typeof s[e]);if(n){let f=s[n];s["__f2gOriginal_"+n]=f,s[n]=function(...t){if(u.__f2gTick(this),f.apply(this,t),this.circle){if(!this.__f2gRightClickWrapped){this.__f2gRightClickWrapped=!0;try{let s=this.circle,i=this.id;var e=e=>{var t,i=s.listeners?.(e)??[];for(t of i)s.off?.(e,t);return i};let n=(e,t)=>{for(var i of e)i.call(void 0,t)},t=e("rightdown"),a=(s.on?.("rightdown",e=>{(e?.data?.originalEvent??e?.nativeEvent)?.shiftKey&&u.hierarchy.hasHiddenDescendant(i)?(u.setSuppressNextContextMenu(!0),u.handleRecursiveUnfold(i)):n(t,e)}),e("rightup")),r=(s.on?.("rightup",e=>{u.getSuppressNextContextMenu()||n(a,e)}),e("rightclick")),o=(s.on?.("rightclick",e=>{u.getSuppressNextContextMenu()||n(r,e)}),e("pointerdown"));s.on?.("pointerdown",e=>{var t=e?.data?.originalEvent??e?.nativeEvent;2===t?.button&&t?.shiftKey&&u.hierarchy.hasHiddenDescendant(i)||n(o,e)})}catch(e){}}var s,e=u.hierarchy.isCollapsed(this.id),r="unresolved"===this.type||u.isGhostNode(this.id);if((e||r)&&!this.__f2gBaseRadius){let e=0,t=0,i=0;"function"==typeof this.circle.getLocalBounds&&(s=this.circle.getLocalBounds(),e=Math.max(s.width,s.height)/2,t=s.x+s.width/2,i=s.y+s.height/2),this.__f2gBaseRadius=0<e&&isFinite(e)?e:100,this.__f2gBaseCenter={x:t,y:i}}if(e)try{let i=this.__f2gBaseRadius??100;var o,d,h=this.__f2gBaseCenter??{x:0,y:0};let s=h.x,n=h.y,t=-Math.PI/2,a=u.hierarchy.getParent(this.id);if(void 0!==a){var l=this.renderer;let e;l?.nodeLookup?e=l.nodeLookup[a]:l?.nodes&&(e=l.nodes.find(e=>e.id===a)),e&&(t=Math.atan2(e.y-this.y,e.x-this.x))}this.circle.clear(),r?(o=.18*i,d=i-o/2,this.circle.hitArea={contains:(e,t)=>{e-=s,t-=n;return e*e+t*t<=i*i}},this.circle.lineStyle(o,16777215,1),this.circle.moveTo(s+d*Math.cos(t-Math.PI/2),n+d*Math.sin(t-Math.PI/2)),this.circle.arc(s,n,d,t-Math.PI/2,t+Math.PI/2),"function"==typeof this.circle.closePath&&this.circle.closePath()):(this.circle.hitArea=null,this.circle.beginFill(16777215,1),this.circle.moveTo(s,n),this.circle.arc(s,n,i,t-Math.PI/2,t+Math.PI/2),"function"==typeof this.circle.closePath&&this.circle.closePath(),this.circle.endFill()),this.__f2gHalfDrawn=!0,this.__f2gGhostDrawn=!1}catch(e){try{f.apply(this,t)}catch(e){}}else if(r)try{let i=this.__f2gBaseRadius??100;var a=this.__f2gBaseCenter??{x:0,y:0};let s=a.x,n=a.y;var g=.18*i;this.circle.clear(),this.circle.lineStyle(g,16777215,1),this.circle.drawCircle(s,n,i-g/2),this.circle.endFill(),this.circle.hitArea={contains:(e,t)=>{e-=s,t-=n;return e*e+t*t<=i*i}},this.__f2gGhostDrawn=!0,this.__f2gHalfDrawn=!1}catch(e){try{f.apply(this,t)}catch(e){}}else if(this.__f2gHalfDrawn){try{var i=this.__f2gBaseRadius??100,n=this.__f2gBaseCenter??{x:0,y:0};this.circle.clear(),this.circle.hitArea=null,this.circle.beginFill(16777215,1),"function"==typeof this.circle.drawCircle?this.circle.drawCircle(n.x,n.y,i):(this.circle.moveTo(n.x,n.y),this.circle.arc(n.x,n.y,i,0,2*Math.PI)),this.circle.endFill()}catch(e){try{f.apply(this,t)}catch(e){}}this.__f2gHalfDrawn=!1,this.__f2gGhostDrawn=!1}else if(this.__f2gGhostDrawn){try{var c=this.__f2gBaseRadius??100,p=this.__f2gBaseCenter??{x:0,y:0};this.circle.clear(),this.circle.lineStyle(0),this.circle.hitArea=null,this.circle.beginFill(16777215,1),"function"==typeof this.circle.drawCircle?this.circle.drawCircle(p.x,p.y,c):(this.circle.moveTo(p.x,p.y),this.circle.arc(p.x,p.y,c,0,2*Math.PI)),this.circle.endFill()}catch(e){try{f.apply(this,t)}catch(e){}}this.__f2gGhostDrawn=!1,this.__f2gHalfDrawn=!1}}}}s.__f2gPatched=!0}}}unpatch(e){this.__f2gRestore(!1);if(e.__f2gHoverHooked){e.onNodeHover=e.__f2gOrigHover,e.onNodeUnhover=e.__f2gOrigUnhover,delete e.__f2gHoverHooked}if(0!==e.nodes.length){var t=Object.getPrototypeOf(e.nodes[0]);if(t.__f2gPatched){t.getFillColor=t.__f2gOriginalGetFillColor,delete t.__f2gOriginalGetFillColor,t.__f2gOriginalGetDisplayText&&(t.getDisplayText=t.__f2gOriginalGetDisplayText,delete t.__f2gOriginalGetDisplayText),t.__f2gOriginalGetSize&&(t.getSize=t.__f2gOriginalGetSize,delete t.__f2gOriginalGetSize);for(var i of["render","draw","updateGraphics"]){var s="__f2gOriginal_"+i;t[s]&&(t[i]=t[s],delete t[s])}delete t.__f2gPatched}}}getColorNumber(e){var t=parseInt(e.substring(1,3),16).toString(2).padStart(8,"0"),i=parseInt(e.substring(3,5),16).toString(2).padStart(8,"0"),e=parseInt(e.substring(5,7),16).toString(2).padStart(8,"0");return parseInt(t+i+e,2)}extractHeadingFromNodeId(e){var t=e.indexOf("#");return 0<=t?e.slice(t+1):e}}},137(e,t){t.StructuralHierarchy=void 0;t.StructuralHierarchy=class{children={};parent={};collapsedNodeIds=new Set;visibleDescendantCounts=new Map;indirectVisibleDescendantCounts=new Map;settings;constructor(e){this.settings=e}reset(){this.children={},this.parent={},this.collapsedNodeIds=new Set,this.visibleDescendantCounts=new Map,this.indirectVisibleDescendantCounts=new Map}addChild(e,t){e!==t&&(this.children[e]||(this.children[e]=[]),this.children[e].push(t),this.parent[t]=e)}getAllDescendants(e){for(var t=[],i=new Set,s=[...this.children[e]??[]];0<s.length;){var n=s.pop();if(!i.has(n)){i.add(n),t.push(n);n=this.children[n];if(n)for(var a of n)s.push(a)}}return t}getChildren(e){return this.children[e]??[]}getParent(e){return this.parent[e]}isNodeCollapsed(e){var t=this.children[e];return!(!t||0===t.length)&&0!==(t=this.getAllDescendants(e)).length&&t.every(e=>this.settings.hiddenNodes[e])}computeCollapsedSet(){var e,t=new Set;for(e of Object.keys(this.children))this.isNodeCollapsed(e)&&t.add(e);this.collapsedNodeIds=t}isCollapsed(e){return this.collapsedNodeIds.has(e)}computeVisibleDescendantCounts(){this.visibleDescendantCounts=new Map,this.indirectVisibleDescendantCounts=new Map;let a=new Set,r=e=>{var t=this.visibleDescendantCounts.get(e);if(void 0!==t)return t;if(a.has(e))return 0;var i,t=this.children[e];if(!t||0===t.length)return this.visibleDescendantCounts.set(e,0),this.indirectVisibleDescendantCounts.set(e,0),0;a.add(e);let s=0,n=0;for(i of t)this.settings.hiddenNodes[i]||(n++,s+=1+r(i));return a.delete(e),this.visibleDescendantCounts.set(e,s),this.indirectVisibleDescendantCounts.set(e,s-n),s};for(var e of Object.keys(this.children))r(e)}getIndirectVisibleDescendantCount(e){return this.indirectVisibleDescendantCounts.get(e)??0}hasHiddenDescendant(e){return this.getAllDescendants(e).some(e=>this.settings.hiddenNodes[e])}}},786(e,t){t.enUS=void 0,t.enUS={settings:{sections:{folders:"Folders",folderFilter:"Folder filtering",headings:"Headings",weighting:"Weighting"},showFolderNodes:{name:"Show folders",desc:"Display the vault's folder structure in the graph view. (displayed by default)"},hideRootNode:{name:"Hide root folder",desc:"Hide or show the root folder node ('/') in the graph view. (displayed by default)"},nodeColor:{name:"Folder node color",desc:"Color used to display folder nodes in the graph view. (defaulted to #5c8af5)"},showHeadingNodes:{name:"Show heading nodes",desc:"Display each note's heading structure in the graph view. (hidden by default)"},headingNodeColor:{name:"Heading node color",desc:"Color used to display heading nodes in the graph view. (defaulted to #f5a55c)"},headingLinkAnchorMode:{name:"Heading link anchoring",desc:"How wikilinks to a heading ([[note#Heading]]) are anchored in the graph — which end (file or heading node) is used on each side. (heading → heading by default)",optionFileFile:"File → file",optionFileHeading:"File → heading",optionHeadingFile:"Heading → file",optionHeadingHeading:"Heading → heading"},weightNodesBySubtree:{name:"Weight nodes by their descendants",desc:"When enabled, the size of a node is proportional to the number of linked descendants displayed in the graph. (disabled by default)"},folderFilterMode:{name:"Folder filter mode",desc:"Include: only the listed folders appear in the graph. Exclude: the listed folders are hidden from the graph.",optionExclude:"Exclude",optionInclude:"Include"},folderFilterList:{name:"Folder filter list",desc:"The list of folders to include in or exclude from the graph, depending on the selected filter mode. A list of paths relative to the vault root. One folder path per line."},folderFilterHideFiles:{name:"Hide filtered-out files",desc:"When enabled, files and headings whose folders are excluded from the graph are excluded as well."}},commands:{toggleFolderNodes:{name:"Show or hide folder nodes"},toggleHeadingNodes:{name:"Show or hide heading nodes"},unfoldAllNodes:{name:"Unfold all graph nodes"},toggleWeightNodesBySubtree:{name:"Enable or disable weighting by descendants"},toggleRootNode:{name:"Show or hide the root node"}}}},177(e,t){t.frFR=void 0,t.frFR={settings:{sections:{folders:"Dossiers",folderFilter:"Filtrage des dossiers",headings:"Titres",weighting:"Pondération"},showFolderNodes:{name:"Afficher les dossiers",desc:"Afficher la structure des dossiers du coffre dans la vue graphique. (affiché par défaut)"},hideRootNode:{name:"Cacher le dossier racine",desc:"Cacher ou afficher le nœud du dossier racine ('/') dans la vue graphique. (affiché par défaut)"},nodeColor:{name:"Couleur des nœuds de dossier",desc:"Couleur avec laquelle afficher les nœuds des dossiers dans la vue graphique. (par défaut à #5c8af5)"},showHeadingNodes:{name:"Afficher les nœuds de titre",desc:"Afficher la structure des titres de chaque note dans la vue graphique. (caché par défaut)"},headingNodeColor:{name:"Couleur des nœuds de titre",desc:"Couleur avec laquelle afficher les nœuds des titres dans la vue graphique. (par défaut à #f5a55c)"},headingLinkAnchorMode:{name:"Ancrage des liens vers les titres",desc:"Comment les liens vers un titre ([[note#Titre]]) sont ancrés dans le graphe — quel bout (fichier ou nœud de titre) est utilisé de chaque côté. (titre → titre par défaut)",optionFileFile:"Fichier → fichier",optionFileHeading:"Fichier → titre",optionHeadingFile:"Titre → fichier",optionHeadingHeading:"Titre → titre"},weightNodesBySubtree:{name:"Pondérer les nœuds par leurs descendants",desc:"Lorsqu'activé, la taille d'un nœud est proportionnelle au nombre de descendants liés et affichés dans le graphe. (désactivé par défaut)"},folderFilterMode:{name:"Mode de filtrage des dossiers",desc:"Inclure : seuls les dossiers listés apparaissent dans le graphe. Exclure : les dossiers listés sont masqués du graphe.",optionExclude:"Exclure",optionInclude:"Inclure"},folderFilterList:{name:"Liste de filtrage des dossiers",desc:"La liste des dossiers à inclure ou exclure du graphe, selon le mode de filtrage sélectionné. Est une liste de chemins relatifs à la racine du coffre. Un chemin de dossier par ligne."},folderFilterHideFiles:{name:"Masquer les fichiers hors filtre",desc:"Lorsqu'activé, les fichiers et titres dont les dossiers sont exclus du graphe sont également exclus."}},commands:{toggleFolderNodes:{name:"Afficher ou masquer les nœuds de dossier"},toggleHeadingNodes:{name:"Afficher ou masquer les nœuds de titre"},unfoldAllNodes:{name:"Déplier tous les nœuds du graphe"},toggleWeightNodesBySubtree:{name:"Activer ou désactiver la pondération par les descendants"},toggleRootNode:{name:"Afficher ou masquer le nœud racine"}}}},117(e,t,i){t.getI18n=function(){{if("fr"!==window.localStorage.getItem("language"))return s.enUS;return n.frFR}};let s=i(786),n=i(177)},795(e){e.exports=require("obsidian")}},s={};function d(e){var t=s[e];return void 0!==t||(t=s[e]={exports:{}},i[e](t,t.exports,d)),t.exports}var e={};{var h=e,l=(Object.defineProperty(h,"__esModule",{value:!0}),d(795));let t=d(117),i=d(152),s=d(137),n=d(131),a=d(363),r=d(72),o=d(822);class g extends l.Plugin{settings={showFolderNodes:!0,hideRootNode:!1,nodeColor:"#5c8af5",showHeadingNodes:!1,headingNodeColor:"#f5a55c",headingLinkAnchorMode:"heading-heading",hiddenNodes:{},weightNodesBySubtree:!1,folderFilterMode:"exclude",folderFilterList:[],folderFilterHideFiles:!1};__savePromise=Promise.resolve();__vaultRefreshTimer=null;__hierarchy;__foldingManager;__injector;__patcher;__interactions;async onload(){await this.__loadSettings(),this.addSettingTab(new i.SettingsTab(this.app,this)),this.__hierarchy=new s.StructuralHierarchy(this.settings),this.__foldingManager=new n.FoldingManager(this.app,this.settings,this.__hierarchy,()=>this.saveSettings(),()=>this.refreshGraphLeaves(),e=>this.__injector.getAllNodeIds().has(e)),this.__injector=new a.GraphDataInjector(this.app,this.settings,this.__hierarchy,this.__foldingManager,()=>this.saveSettings()),this.__interactions=new o.GraphInteractions(this.app,()=>this.__injector.getFolderNodeIds(),()=>this.__injector.getAllNodeIds(),e=>this.__foldingManager.handleFoldToggle(e),()=>this.__injector.getGhostFolderIds(),()=>this.__injector.getGhostHeadingIds(),()=>this.refreshGraphLeaves()),this.__patcher=new r.NodePrototypePatcher(this.settings,this.__hierarchy,e=>this.__foldingManager.handleRecursiveUnfold(e),()=>this.__interactions.getSuppressNextContextMenu(),e=>this.__interactions.setSuppressNextContextMenu(e),e=>this.__injector.getGhostFolderIds().has(e)||this.__injector.getGhostHeadingIds().has(e),this.app,()=>this.refreshGraphLeaves()),this.addCommand({id:"toggle-folder-nodes",name:(0,t.getI18n)().commands.toggleFolderNodes.name,hotkeys:[{modifiers:["Mod","Shift"],key:"G"}],callback:async()=>{this.settings.showFolderNodes=!this.settings.showFolderNodes,await this.saveSettings(),this.refreshGraphLeaves()}}),this.addCommand({id:"toggle-heading-nodes",name:(0,t.getI18n)().commands.toggleHeadingNodes.name,hotkeys:[{modifiers:["Mod","Shift"],key:"H"}],callback:async()=>{this.settings.showHeadingNodes=!this.settings.showHeadingNodes,await this.saveSettings(),this.refreshGraphLeaves()}}),this.addCommand({id:"unfold-all-nodes",name:(0,t.getI18n)().commands.unfoldAllNodes.name,callback:async()=>{this.settings.hiddenNodes={},await this.saveSettings(),this.refreshGraphLeaves()}}),this.addCommand({id:"toggle-weight-nodes-by-subtree",name:(0,t.getI18n)().commands.toggleWeightNodesBySubtree.name,callback:async()=>{this.settings.weightNodesBySubtree=!this.settings.weightNodesBySubtree,await this.saveSettings(),this.refreshGraphLeaves()}}),this.addCommand({id:"toggle-root-node",name:(0,t.getI18n)().commands.toggleRootNode.name,callback:async()=>{this.settings.hideRootNode=!this.settings.hideRootNode,await this.saveSettings(),this.refreshGraphLeaves()}}),this.__interactions.wrapOpenLinkText(),this.__interactions.registerKeyListeners(),this.registerEvent(this.app.workspace.on("active-leaf-change",e=>{this.refreshGraphLeaves([e],!1)})),this.registerEvent(this.app.workspace.on("layout-change",()=>{this.refreshGraphLeaves(this.__getLeavesOfTypeGraph(),!1)}));var e=()=>{null!==this.__vaultRefreshTimer&&clearTimeout(this.__vaultRefreshTimer),this.__vaultRefreshTimer=setTimeout(()=>{this.__vaultRefreshTimer=null,this.refreshGraphLeaves()},300)};this.registerEvent(this.app.vault.on("create",e)),this.registerEvent(this.app.vault.on("delete",e)),this.registerEvent(this.app.vault.on("rename",e)),this.registerEvent(this.app.metadataCache.on("changed",e)),this.refreshGraphLeaves()}onunload(){null!==this.__vaultRefreshTimer&&(clearTimeout(this.__vaultRefreshTimer),this.__vaultRefreshTimer=null),this.__interactions.unwrapOpenLinkText(),this.__interactions.unregisterKeyListeners(),this.__interactions.abortAllContextMenuSuppressors(),this.__getLeavesOfTypeGraph().forEach(e=>{var t=e.view.renderer;t&&(t.originalSetData&&(t.setData=t.originalSetData,delete t.originalSetData),this.__patcher.unpatch(t),t=e.view.dataEngine?.getOptions?.(),e.view.unload(),e.view.load(),void 0!==t&&e.view.dataEngine?.setOptions?.(t),e.view.renderer?.changed())})}refreshGraphLeaves(e=this.__getLeavesOfTypeGraph(),i=!0){e.forEach(e=>{var t;!this.__isReadyGraphLeaf(e)||!i&&e.view.renderer.originalSetData||(this.__injectDataInLeaf(e),t=e.view.dataEngine?.getOptions?.(),e.view.unload(),e.view.load(),void 0!==t&&e.view.dataEngine?.setOptions?.(t),this.__interactions.installContextMenuSuppressor(e),e.view.renderer.changed())})}__isReadyGraphLeaf(e){return!!e&&!!e.view&&"graph"===e.view.getViewType()&&!!e.view.renderer}__injectDataInLeaf(e){e=e.view.renderer;this.__injector.install(e,e=>this.__patcher.patch(e))}__getLeavesOfTypeGraph(){return this.app.workspace.getLeavesOfType("graph")}async __loadSettings(){this.settings=Object.assign({},this.settings,await this.loadData())}saveSettings(){return this.__savePromise=this.__savePromise.then(()=>this.saveData(this.settings)).catch(e=>{console.error("folders2graph: failed to save settings",e)}),this.__savePromise}}h.default=g}var t,n=exports;for(t in e)n[t]=e[t];e.__esModule&&Object.defineProperty(n,"__esModule",{value:!0})})();