(function () {
  "use strict";
  var FIELDS = ["name", "en", "country", "continent", "category", "desc", "spot", "best"];
  var CONTINENTS = ["亚洲", "欧洲", "非洲", "北美洲", "南美洲", "大洋洲"];
  var SORTS = ["default", "name", "category", "reverse"];
  var CATEGORY_ORDER = ["历史文明", "建筑奇观", "自然地理"];
  function clean(v) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim(); }
  function source() { return Array.isArray(window.PLACES) ? window.PLACES : []; }
  function list() {
    var data = source(), out = [];
    for (var i = 0; i < data.length; i++) {
      if (data[i] && clean(data[i].tier) === "extended") out.push(data[i]);
    }
    return out;
  }
  function get(id) {
    if (id == null) return null;
    var key = String(id);
    if (!key) return null;
    var data = list();
    for (var i = 0; i < data.length; i++) {
      if (String(data[i].id) === key) return data[i];
    }
    return null;
  }
  function filter(items, opts) {
    if (!Array.isArray(items)) return [];
    opts = opts || {};
    var cont = clean(opts.continent), kw = clean(opts.keyword).toLowerCase(), out = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it) continue;
      if (cont && cont !== "全部" && clean(it.continent) !== cont) continue;
      if (kw) {
        var text = "";
        for (var f = 0; f < FIELDS.length; f++) text += clean(it[FIELDS[f]]).toLowerCase() + " ";
        if (text.indexOf(kw) < 0) continue;
      }
      out.push(it);
    }
    return out;
  }
  var state = { shown: 0, total: 0, continent: "全部", keyword: "", sort: "default", lucky: "", detail: "" };
  var detailCtrl = null;
  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function $(root, sel) { return root.querySelector(sel); }
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function card(it, index, mode, lucky) {
    var art = el("article", "pl-card" + (mode === "home" ? " pl-card--home" : "") + (lucky ? " pl-card--lucky" : ""));
    art.setAttribute("data-place", String(it.id == null ? "" : it.id));
    var visual = el("div", "pl-visual");
    visual.appendChild(el("span", "pl-no", "No." + pad(index + 1)));
    visual.appendChild(el("span", "pl-tag", "新收录"));
    visual.appendChild(el("strong", "pl-index", pad(index + 1)));
    visual.appendChild(el("span", "pl-cat", clean(it.category)));
    art.appendChild(visual);
    art.appendChild(el("h3", "pl-name", clean(it.name)));
    var en = el("p", "pl-en", clean(it.en));
    en.setAttribute("lang", "en");
    art.appendChild(en);
    art.appendChild(el("p", "pl-meta", clean(it.country) + " · " + clean(it.continent)));
    art.appendChild(el("p", "pl-desc", clean(it.desc)));
    var tip = el("p", "pl-tip");
    tip.appendChild(el("span", "", "机位"));
    tip.appendChild(document.createTextNode(" " + clean(it.spot)));
    art.appendChild(tip);
    var best = el("p", "pl-best");
    best.appendChild(el("span", "", "时间"));
    best.appendChild(document.createTextNode(" " + clean(it.best)));
    art.appendChild(best);
    var acts = el("div", "pl-acts");
    if (mode === "atlas") {
      var detail = el("button", "btn btn-ghost btn-sm pl-detail", "查看详情");
      detail.type = "button";
      detail.setAttribute("data-pl-detail", String(it.id == null ? "" : it.id));
      detail.setAttribute("aria-label", "查看" + clean(it.name) + "详情");
      acts.appendChild(detail);
    }
    var go = el("a", "btn btn-primary btn-sm pl-go", "去这里打卡 →");
    go.href = "index.html?place=" + encodeURIComponent(String(it.id)) + "#checkin";
    acts.appendChild(go);
    art.appendChild(acts);
    return art;
  }
  function currentContinent() {
    var c = clean(state.continent);
    if (!c || (c !== "全部" && CONTINENTS.indexOf(c) < 0)) return "全部";
    return c;
  }
  function filterActive() {
    return !!(clean(state.keyword) || currentContinent() !== "全部");
  }
  function currentSort() {
    var s = clean(state.sort);
    return SORTS.indexOf(s) >= 0 ? s : "default";
  }
  function sortData(items) {
    var key = currentSort();
    var out = items.slice();
    if (key === "reverse") return out.reverse();
    if (key === "name") {
      var rows = [];
      for (var i = 0; i < out.length; i++) rows.push({ it: out[i], i: i });
      rows.sort(function (a, b) {
        var cmp = clean(a.it.name).localeCompare(clean(b.it.name), "zh-CN");
        return cmp || a.i - b.i;
      });
      var names = [];
      for (var j = 0; j < rows.length; j++) names.push(rows[j].it);
      return names;
    }
    if (key === "category") {
      var bins = [];
      for (var k = 0; k < out.length; k++) bins.push({ it: out[k], i: k });
      bins.sort(function (a, b) {
        var ca = CATEGORY_ORDER.indexOf(clean(a.it.category));
        var cb = CATEGORY_ORDER.indexOf(clean(b.it.category));
        if (ca < 0) ca = 99;
        if (cb < 0) cb = 99;
        return (ca - cb) || (a.i - b.i);
      });
      var cats = [];
      for (var m = 0; m < bins.length; m++) cats.push(bins[m].it);
      return cats;
    }
    return out;
  }
  function countContinent(items, c) {
    var n = 0;
    for (var i = 0; i < items.length; i++) if (items[i] && clean(items[i].continent) === c) n++;
    return n;
  }
  function buildChips(box) {
    var chips = box.querySelector("#placesChips");
    if (!chips) return;
    var all = list();
    chips.textContent = "";
    var names = ["全部"].concat(CONTINENTS);
    for (var i = 0; i < names.length; i++) {
      var name = names[i];
      var btn = el("button", "pl-chip");
      btn.type = "button";
      btn.setAttribute("data-continent", name);
      btn.setAttribute("aria-pressed", name === currentContinent() ? "true" : "false");
      btn.appendChild(el("span", "pl-chip-name", name));
      btn.appendChild(el("span", "pl-chip-count", String(name === "全部" ? all.length : countContinent(all, name))));
      chips.appendChild(btn);
    }
  }
  function syncTools(box, full, shown, data) {
    if (!box) return;
    var count = box.querySelector("#placesExtendedCount");
    if (count) count.textContent = full.length + " 处新坐标 · 自由地点足迹";
    var chips = box.querySelector("#placesChips");
    if (chips) {
      var btns = chips.querySelectorAll(".pl-chip");
      var cur = currentContinent();
      for (var i = 0; i < btns.length; i++) {
        btns[i].setAttribute("aria-pressed", btns[i].getAttribute("data-continent") === cur ? "true" : "false");
      }
    }
    var sortSel = box.querySelector("#placesSort");
    if (sortSel) sortSel.value = currentSort();
    var luckyBtn = box.querySelector("#placesLucky");
    if (luckyBtn) luckyBtn.disabled = shown === 0;
    var reset = box.querySelector("#placesReset");
    var active = filterActive();
    if (reset) reset.hidden = !active;
    var stateEl = box.querySelector("#placesState");
    if (stateEl) {
      var text = "共 " + full.length + " 处 · " + (active ? "找到 " + shown + " 处" : "当前显示 " + shown + " 处");
      if (state.lucky && Array.isArray(data)) {
        for (var d = 0; d < data.length; d++) {
          if (String(data[d].id) === state.lucky) {
            var origIdx = full.indexOf(data[d]);
            if (origIdx >= 0) text += " · 手气选中 No." + pad(origIdx + 1) + " " + clean(data[d].name);
            break;
          }
        }
      }
      stateEl.textContent = text;
    }
  }
  function setEmptyText(box, active) {
    var empty = box.querySelector("#placesAtlasEmpty");
    if (!empty) return;
    empty.textContent = active ? "没有找到匹配的扩展馆藏，试试别的大洲或关键词。" : "扩展馆藏暂时没有可展示的地点。";
  }
  function ensureTools(box) {
    if (!box) return;
    if (box.getAttribute("data-pl-tools") !== "1") {
      buildChips(box);
      box.setAttribute("data-pl-tools", "1");
    }
    if (box.getAttribute("data-pl-bound") === "1") return;
    box.setAttribute("data-pl-bound", "1");
    var chips = box.querySelector("#placesChips");
    var search = box.querySelector("#placesSearch");
    var reset = box.querySelector("#placesReset");
    var sortSel = box.querySelector("#placesSort");
    var luckyBtn = box.querySelector("#placesLucky");
    if (chips) {
      chips.addEventListener("click", function (e) {
        var target = e.target;
        var btn = target && target.closest ? target.closest(".pl-chip") : null;
        if (!btn || !chips.contains(btn)) return;
        var c = clean(btn.getAttribute("data-continent"));
        state.continent = CONTINENTS.indexOf(c) >= 0 ? c : "全部";
        state.lucky = "";
        mountOne(document.getElementById("atlasExtended"), undefined, "atlas");
      });
    }
    if (search) {
      search.addEventListener("input", function () {
        state.keyword = search.value;
        state.lucky = "";
        mountOne(document.getElementById("atlasExtended"), undefined, "atlas");
      });
    }
    if (reset) {
      reset.addEventListener("click", function () {
        resetFilter();
        var allBtn = chips ? chips.querySelector('.pl-chip[data-continent="全部"]') : null;
        if (allBtn) allBtn.focus();
      });
    }
    if (sortSel) {
      sortSel.addEventListener("change", function () {
        setSort(sortSel.value);
      });
    }
    if (luckyBtn) {
      luckyBtn.addEventListener("click", function () {
        pickLucky();
      });
    }
    var grid = box.querySelector("#placesAtlasGrid");
    if (grid && grid.getAttribute("data-pl-detail-bound") !== "1") {
      grid.setAttribute("data-pl-detail-bound", "1");
      grid.addEventListener("click", function (e) {
        var target = e.target;
        var btn = target && target.closest ? target.closest(".pl-detail") : null;
        if (!btn || !grid.contains(btn)) return;
        openDetail(btn.getAttribute("data-pl-detail"), btn);
      });
    }
  }
  function setFilter(opts) {
    opts = opts || {};
    var c = clean(opts.continent);
    if (!c || c === "全部" || CONTINENTS.indexOf(c) < 0) c = "全部";
    var kw = opts.keyword == null ? "" : String(opts.keyword);
    state.continent = c;
    state.keyword = kw;
    state.lucky = "";
    var box = document.getElementById("atlasExtended");
    var search = box ? box.querySelector("#placesSearch") : null;
    if (search) search.value = kw;
    if (box) {
      ensureTools(box);
      return mountOne(box, undefined, "atlas");
    }
    return true;
  }
  function resetFilter() {
    state.continent = "全部";
    state.keyword = "";
    state.lucky = "";
    var box = document.getElementById("atlasExtended");
    var search = box ? box.querySelector("#placesSearch") : null;
    if (search) search.value = "";
    if (box) {
      ensureTools(box);
      return mountOne(box, undefined, "atlas");
    }
    return true;
  }
  function setSort(value) {
    var s = clean(value);
    if (SORTS.indexOf(s) < 0) s = "default";
    state.sort = s;
    state.lucky = "";
    var box = document.getElementById("atlasExtended");
    var sortSel = box ? box.querySelector("#placesSort") : null;
    if (sortSel) sortSel.value = s;
    if (box) {
      ensureTools(box);
      return mountOne(box, undefined, "atlas");
    }
    return true;
  }
  function pickLucky() {
    var box = document.getElementById("atlasExtended");
    if (!box) return "";
    var full = list();
    var data = sortData(filter(full, { continent: currentContinent(), keyword: state.keyword }));
    if (!data.length) {
      state.lucky = "";
      ensureTools(box);
      mountOne(box, undefined, "atlas");
      return "";
    }
    state.lucky = String(data[Math.floor(Math.random() * data.length)].id);
    ensureTools(box);
    mountOne(box, undefined, "atlas");
    var cards = box.querySelectorAll("#placesAtlasGrid .pl-card");
    for (var i = 0; i < cards.length; i++) {
      if (cards[i].getAttribute("data-place") === state.lucky) {
        if (cards[i].scrollIntoView) cards[i].scrollIntoView({ block: "center", behavior: "instant" });
        break;
      }
    }
    return state.lucky;
  }
  function coordText(it) {
    var lat = Number(it.lat), lng = Number(it.lng);
    if (!isFinite(lat) || !isFinite(lng)) return "";
    return Math.abs(lat).toFixed(3) + "°" + (lat >= 0 ? "N" : "S") + " · " + Math.abs(lng).toFixed(3) + "°" + (lng >= 0 ? "E" : "W");
  }
  function visibleData() {
    return sortData(filter(list(), { continent: currentContinent(), keyword: state.keyword }));
  }
  function setDetailText(id, text) {
    var node = document.getElementById(id);
    if (node) node.textContent = text;
  }
  function renderDetail(it) {
    var full = list();
    var idx = full.indexOf(it);
    var no = idx >= 0 ? "No." + pad(idx + 1) : "";
    setDetailText("plDetailEyebrow", "EXTENDED COLLECTION" + (no ? " · " + no : ""));
    setDetailText("plDetailTitle", clean(it.name));
    setDetailText("plDetailEn", clean(it.en));
    setDetailText("plDetailMeta", clean(it.country) + " · " + clean(it.continent) + " · " + clean(it.category));
    setDetailText("plDetailDesc", clean(it.desc));
    setDetailText("plDetailCoord", coordText(it));
    setDetailText("plDetailSpot", clean(it.spot));
    setDetailText("plDetailBest", clean(it.best));
    var go = document.getElementById("plDetailGo");
    if (go) go.href = "index.html?place=" + encodeURIComponent(String(it.id)) + "#checkin";
    renderRelated(it);
  }
  function renderRelated(it) {
    var wrap = document.getElementById("plDetailRelatedWrap");
    var host = document.getElementById("plDetailRelated");
    if (!wrap || !host) return;
    while (host.firstChild) host.removeChild(host.firstChild);
    var cont = clean(it.continent);
    var all = Array.isArray(window.LANDMARKS) ? window.LANDMARKS : [];
    var picks = [];
    for (var i = 0; i < all.length && picks.length < 4; i++) {
      var x = all[i];
      if (x && x.id != null && clean(x.continent) === cont) picks.push(x);
    }
    if (!picks.length) {
      wrap.hidden = true;
      return;
    }
    var title = document.getElementById("plDetailRelTitle");
    if (title) title.textContent = "同洲 36 站馆藏 · " + cont + " · 前 " + picks.length + " 站";
    wrap.hidden = false;
    for (var j = 0; j < picks.length; j++) {
      var p = picks[j];
      var a = document.createElement("a");
      a.className = "pl-detail-rel-link";
      a.href = "landmarks.html?lm=" + encodeURIComponent(String(p.id));
      a.textContent = clean(p.name);
      a.setAttribute("aria-label", "看 36 站馆藏：" + clean(p.name));
      host.appendChild(a);
    }
  }
  function stepDetail(delta) {
    var cur = get(state.detail);
    if (!cur) return "";
    var order = visibleData();
    var idx = order.indexOf(cur);
    if (idx < 0) {
      order = list();
      idx = order.indexOf(cur);
    }
    if (!order.length || idx < 0) return "";
    var next = order[(idx + delta + order.length) % order.length];
    state.detail = String(next.id);
    renderDetail(next);
    return state.detail;
  }
  function ensureDetail() {
    var modal = document.getElementById("plDetailModal");
    if (!modal) return null;
    if (!detailCtrl && window.WFUI && window.WFUI.bindModal) {
      detailCtrl = window.WFUI.bindModal(modal, {
        panel: "#plDetailPanel",
        labelledBy: "plDetailTitle",
        closeSelector: "[data-pl-detail-close]",
        focusFirst: "#plDetailClose",
        onClose: function () { state.detail = ""; }
      });
      var prev = document.getElementById("plDetailPrev");
      var next = document.getElementById("plDetailNext");
      if (prev) prev.addEventListener("click", function () { stepDetail(-1); });
      if (next) next.addEventListener("click", function () { stepDetail(1); });
    }
    return detailCtrl;
  }
  function openDetail(id, opener) {
    var it = get(id);
    if (!it) return false;
    if (!document.getElementById("atlasExtended")) return false;
    var ctrl = ensureDetail();
    if (!ctrl) return false;
    state.detail = String(it.id);
    renderDetail(it);
    if (!ctrl.isOpen()) ctrl.open(opener || null);
    return true;
  }
  function closeDetail() {
    if (!detailCtrl || !detailCtrl.isOpen()) {
      state.detail = "";
      return false;
    }
    detailCtrl.close();
    state.detail = "";
    return true;
  }
  function mountOne(box, items, mode) {
    var auto = items === undefined;
    var full = auto ? list() : (Array.isArray(items) ? items : []);
    var data = full;
    if (mode === "home" && auto) {
      var feat = [];
      for (var i = 0; i < full.length; i++) if (full[i] && full[i].featured === true) feat.push(full[i]);
      data = feat;
    }
    if (mode === "atlas" && auto) {
      state.continent = currentContinent();
      state.sort = currentSort();
      data = sortData(filter(full, { continent: state.continent, keyword: state.keyword }));
      if (state.lucky) {
        var keep = false;
        for (var q = 0; q < data.length; q++) if (String(data[q].id) === state.lucky) keep = true;
        if (!keep) state.lucky = "";
      }
    }
    if (!box) return false;
    if (mode === "atlas" && auto) ensureTools(box);
    var grid = $(box, mode === "home" ? "#placesGrid" : "#placesAtlasGrid");
    var empty = $(box, mode === "home" ? "#placesEmpty" : "#placesAtlasEmpty");
    if (!grid || !Array.isArray(data) || !data.length) {
      state.shown = 0;
      state.total = (mode === "atlas" && auto) ? full.length : 0;
      if (mode === "atlas" && auto) state.lucky = "";
      if (grid) { grid.textContent = ""; grid.hidden = true; }
      if (empty) {
        if (mode === "atlas") setEmptyText(box, auto && filterActive());
        empty.hidden = false;
      }
      box.hidden = false;
      if (mode === "atlas" && auto) syncTools(box, full, 0, []);
      return false;
    }
    try {
      grid.textContent = "";
      for (var j = 0; j < data.length; j++) {
        var noIdx = j;
        if (mode === "atlas" && auto) {
          var orig = full.indexOf(data[j]);
          if (orig >= 0) noIdx = orig;
        }
        grid.appendChild(card(data[j], noIdx, mode, mode === "atlas" && auto && state.lucky === String(data[j].id)));
      }
      grid.hidden = false;
      if (empty) {
        if (mode === "atlas" && auto) setEmptyText(box, false);
        empty.hidden = true;
      }
      box.hidden = false;
      state.total = (mode === "atlas" && auto) ? full.length : data.length;
      state.shown = data.length;
      if (mode === "atlas" && auto) syncTools(box, full, data.length, data);
      return true;
    } catch (err) {
      state.shown = 0;
      state.total = (mode === "atlas" && auto) ? full.length : 0;
      if (mode === "atlas" && auto) state.lucky = "";
      grid.hidden = true;
      if (empty) {
        if (mode === "atlas") setEmptyText(box, auto && filterActive());
        empty.hidden = false;
      }
      if (mode === "atlas" && auto) syncTools(box, full, 0, []);
      return false;
    }
  }
  function mount(root, items) {
    if (root !== undefined && root !== null) {
      var box = typeof root === "string" ? document.querySelector(root) : root;
      if (!box) return false;
      var mode = box.id === "placesStrip" ? "home" : "atlas";
      return mountOne(box, items, mode);
    }
    var okHome = mountOne(document.getElementById("placesStrip"), items, "home");
    var okAtlas = mountOne(document.getElementById("atlasExtended"), items, "atlas");
    return okHome || okAtlas;
  }
  function scrollToTarget() {
    if (String(document.URL || "").indexOf("#atlasExtended") < 0) return;
    var box = document.getElementById("atlasExtended");
    if (box && box.scrollIntoView) box.scrollIntoView();
  }
  function watchAnchor() {
    if (String(document.URL || "").indexOf("#atlasExtended") < 0) return;
    var stop = false;
    var onUser = function () { stop = true; };
    var events = ["wheel", "touchstart", "keydown", "mousedown"];
    for (var i = 0; i < events.length; i++) window.addEventListener(events[i], onUser, { once: true, passive: true });
    var grid = document.getElementById("atlasGrid");
    var mo = null;
    if (grid && window.MutationObserver) {
      mo = new MutationObserver(function () { if (!stop) scrollToTarget(); });
      mo.observe(grid, { childList: true });
    }
    setTimeout(scrollToTarget, 0);
    window.addEventListener("load", function () { if (!stop) scrollToTarget(); }, { once: true });
    setTimeout(function () {
      if (mo) mo.disconnect();
      for (var j = 0; j < events.length; j++) window.removeEventListener(events[j], onUser);
    }, 8000);
  }
  function boot() {
    if (document.getElementById("placesStrip")) mountOne(document.getElementById("placesStrip"), undefined, "home");
    if (document.getElementById("atlasExtended")) {
      ensureTools(document.getElementById("atlasExtended"));
      mountOne(document.getElementById("atlasExtended"), undefined, "atlas");
      watchAnchor();
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  window.WFPlaces = { get: get, list: list, filter: filter, mount: mount, setFilter: setFilter, resetFilter: resetFilter, setSort: setSort, pickLucky: pickLucky, openDetail: openDetail, closeDetail: closeDetail, state: state };
})();
