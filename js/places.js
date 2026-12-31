(function () {
  "use strict";
  var FIELDS = ["name", "en", "country", "continent", "category", "desc", "spot", "best"];
  var CONTINENTS = ["亚洲", "欧洲", "非洲", "北美洲", "南美洲", "大洋洲"];
  var SORTS = ["default", "name", "category", "reverse"];
  var CATEGORY_ORDER = ["历史文明", "建筑奇观", "自然地理"];
  var SVG_NS = ["http:", "", "www.w3.org", "2000", "svg"].join("/");
  var GLYPHS = {
    "mogao-caves": ["M6 54H58", "M14 54V32H34V54", "M18 54V42H30V54", "M14 44H34", "M16 36H32", "M18 28H30", "M24 14V32", "M38 54V42Q38 36 44 36Q50 36 50 42V54", "M52 54V46Q52 42 56 42V54"],
    "leshan-buddha": ["M12 54C12 45 20 41 32 41C44 41 52 45 52 54", "M22 36C22 26 26 19 32 19C38 19 42 26 42 36C42 42 38 44 32 44C26 44 22 42 22 36Z", "M26 23Q32 18 38 23", "M27 32Q28.5 33.5 30 32", "M34 32Q35.5 33.5 37 32", "M32 35V39", "M29 41Q32 43 35 41"],
    "fujian-tulou": ["M32 10A22 22 0 1 0 32 54A22 22 0 1 0 32 10", "M32 20A12 12 0 1 0 32 44A12 12 0 1 0 32 20", "M28 54V44H36V54", "M32 4V10", "M50 14L45 19", "M14 14L19 19"],
    "jiuzhaigou": ["M6 39L20 16L30 32L38 22L58 40", "M8 49Q16 45 24 49T40 49T56 49", "M8 56Q16 52 24 56T40 56T56 56", "M48 13A4 4 0 1 0 48 21A4 4 0 1 0 48 13"],
    "cappadocia": ["M6 54H58", "M12 54V34L18 14L24 34V54", "M10 34H26", "M26 54V42L31 26L36 42V54", "M24 42H38", "M40 54V38L46 22L52 38V54", "M38 38H54", "M18 30V34", "M46 34V38"],
    "acropolis": ["M8 54H56", "M10 50H54", "M16 50V28", "M24 50V28", "M32 50V28", "M40 50V28", "M48 50V28", "M12 28L32 14L52 28Z", "M14 28H50", "M6 58H58"],
    "versailles": ["M6 54H58", "M14 54V32H50V54", "M20 32L27 25L37 25L44 32", "M6 54V42H14", "M50 54V42H58", "M24 54V36H30V54", "M34 54V36H40V54", "M31 54V46Q32 44 33 46V54", "M18 38V44", "M46 38V44"],
    "cologne-cathedral": ["M6 54H58", "M16 54V28L20 8L24 28V54", "M40 54V28L44 8L48 28V54", "M24 54V38H40V54", "M24 38L32 29L40 38", "M29 54V46Q32 42 35 46V54", "M20 28V54", "M44 28V54"],
    "abu-simbel": ["M8 54H56", "M10 54V30H54V54", "M6 30V26H58V30", "M12 54V43H18V54", "M15 43V33", "M22 54V43H26V54", "M24 43V33", "M29 54V41Q32 37 35 41V54", "M38 54V43H42V54", "M40 43V33", "M46 54V43H52V54", "M49 43V33"],
    "lalibela": ["M8 56H56", "M12 54V22H52V54", "M26 22H38V30H34V44H38V52H26V44H30V30H26Z", "M20 22V30", "M44 22V30"],
    "antelope-canyon": ["M8 56C18 42 22 28 24 8", "M20 56C30 42 34 28 36 8", "M32 56C42 42 46 28 48 8", "M44 56C52 44 56 30 58 12", "M6 56H58", "M27 20Q32 16 37 20"],
    "easter-island": ["M10 56H54", "M24 56V49C18 47 16 41 17 35C18 27 23 19 31 16C39 13 46 18 46 28V56", "M17 32H22", "M18 36H21", "M16 39L13 45L18 45", "M38 34V43", "M25 18Q30 11 37 14", "M30 49V56"],
    "fallback": ["M32 8L37 27L56 32L37 37L32 56L27 37L8 32L27 27Z", "M32 26A6 6 0 1 0 32 38A6 6 0 1 0 32 26"]
  };
  var COORD_LAND = [
    "M38 26L58 18L80 20L94 30L104 38L98 48L88 52L80 44L72 50L66 60L58 64L54 56L56 48L46 44L40 36Z",
    "M116 15L132 12L146 16L152 25L144 34L134 30L128 36L120 31L114 23Z",
    "M80 70L94 66L104 72L108 86L104 102L98 118L90 126L84 116L82 102L78 88Z",
    "M166 34L178 28L196 30L204 38L198 44L188 42L182 48L174 46L170 42Z",
    "M168 54L188 50L204 54L212 66L210 82L202 96L194 110L186 114L180 100L178 84L170 72L166 62Z",
    "M206 24L232 18L262 20L286 26L304 34L312 44L304 52L292 56L282 50L270 56L260 50L248 54L238 46L226 50L216 42L208 34Z",
    "M250 62L266 60L278 66L286 74L280 82L268 78L258 74L250 70Z",
    "M286 98L304 92L322 96L330 110L326 122L312 128L298 122L290 112Z",
    "M18 160L48 156L82 158L120 156L160 158L200 156L240 158L280 156L318 158L342 162L338 170L300 172L260 170L220 172L180 170L140 172L100 170L60 172L24 170L18 166Z",
    "M198 78L208 74L216 80L218 90L212 98L204 102L200 94Z",
    "M212 104L220 100L226 106L222 114L214 112Z",
    "M230 118L236 114L242 120L238 126L232 124Z",
    "M254 126L262 122L268 130L262 136L256 134Z"
  ];
  function glyphId(id) {
    var key = clean(id);
    return Object.prototype.hasOwnProperty.call(GLYPHS, key) ? key : "fallback";
  }
  function glyphNode(id) {
    var key = glyphId(id);
    var paths = GLYPHS[key];
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "pl-glyph");
    svg.setAttribute("viewBox", "0 0 64 64");
    svg.setAttribute("width", "64");
    svg.setAttribute("height", "64");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("data-glyph", key);
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.7");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    for (var i = 0; i < paths.length; i++) {
      var p = document.createElementNS(SVG_NS, "path");
      p.setAttribute("d", paths[i]);
      svg.appendChild(p);
    }
    return svg;
  }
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
    art.setAttribute("data-glyph", glyphId(it.id));
    var visual = el("div", "pl-visual");
    visual.appendChild(glyphNode(it.id));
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
  function createCoordSvg() {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "pl-coord-svg");
    svg.setAttribute("viewBox", "0 0 360 180");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var grid = document.createElementNS(SVG_NS, "path");
    grid.setAttribute("class", "pl-coord-grid");
    grid.setAttribute("d", "M0 30H360M0 90H360M0 150H360M180 0V180");
    svg.appendChild(grid);
    for (var i = 0; i < COORD_LAND.length; i++) {
      var land = document.createElementNS(SVG_NS, "path");
      land.setAttribute("class", "pl-coord-land");
      land.setAttribute("d", COORD_LAND[i]);
      svg.appendChild(land);
    }
    return svg;
  }
  function coordXY(it) {
    var lat = Number(it.lat), lng = Number(it.lng);
    if (!isFinite(lat) || !isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
    return { x: ((lng + 180) / 360) * 100, y: ((90 - lat) / 180) * 100 };
  }
  function renderCoordFacts(box) {
    if (!box) return;
    var wrap = box.querySelector("#plCoordFactsWrap");
    var host = box.querySelector("#plCoordFacts");
    if (!host) return;
    while (host.firstChild) host.removeChild(host.firstChild);
    var full = list();
    var picks = { north: null, south: null, east: null, west: null };
    for (var i = 0; i < full.length; i++) {
      var it = full[i];
      if (!it || !coordXY(it)) continue;
      var lat = Number(it.lat), lng = Number(it.lng);
      if (!picks.north || lat > Number(picks.north.lat)) picks.north = it;
      if (!picks.south || lat < Number(picks.south.lat)) picks.south = it;
      if (!picks.east || lng > Number(picks.east.lng)) picks.east = it;
      if (!picks.west || lng < Number(picks.west.lng)) picks.west = it;
    }
    var order = [["north", "最北", "NORTH"], ["south", "最南", "SOUTH"], ["east", "最东", "EAST"], ["west", "最西", "WEST"]];
    var count = 0;
    for (var k = 0; k < order.length; k++) {
      var key = order[k][0], label = order[k][1], en = order[k][2], row = picks[key];
      if (!row) continue;
      var btn = el("button", "pl-coord-fact");
      btn.type = "button";
      btn.setAttribute("data-coord-fact", key);
      btn.setAttribute("data-coord-id", String(row.id == null ? "" : row.id));
      btn.setAttribute("aria-label", "查看" + clean(row.name) + "详情（" + label + "）");
      btn.appendChild(el("span", "pl-coord-fact-tag", label + " · " + en));
      btn.appendChild(el("strong", "pl-coord-fact-name", clean(row.name)));
      btn.appendChild(el("span", "pl-coord-fact-val", coordText(row)));
      host.appendChild(btn);
      count++;
    }
    if (wrap) wrap.hidden = count === 0;
  }
  function renderCoord(box, data, full) {
    if (!box) return;
    var plate = box.querySelector("#plCoordPlate");
    var sub = box.querySelector("#plCoordSub");
    var empty = box.querySelector("#plCoordEmpty");
    var legend = box.querySelector("#plCoordLegend");
    var rows = Array.isArray(data) ? data : [];
    var total = Array.isArray(full) ? full.length : 0;
    var shown = 0;
    if (plate) {
      while (plate.firstChild) plate.removeChild(plate.firstChild);
      plate.appendChild(createCoordSvg());
      for (var i = 0; i < rows.length; i++) {
        var it = rows[i];
        if (!it) continue;
        var pt = coordXY(it);
        if (!pt) continue;
        var dot = el("button", "pl-coord-dot");
        dot.type = "button";
        dot.setAttribute("data-coord-id", String(it.id == null ? "" : it.id));
        dot.setAttribute("aria-label", "查看" + clean(it.name) + "详情");
        dot.style.left = pt.x.toFixed(3) + "%";
        dot.style.top = pt.y.toFixed(3) + "%";
        var pin = el("span", "pl-coord-pin");
        pin.setAttribute("aria-hidden", "true");
        dot.appendChild(pin);
        var name = el("span", "pl-coord-name", clean(it.name));
        name.setAttribute("aria-hidden", "true");
        dot.appendChild(name);
        plate.appendChild(dot);
        shown++;
      }
    }
    if (sub) {
      if (!shown) sub.textContent = "当前筛选下暂无可落点馆藏 · 清空筛选可恢复全图";
      else if (total && shown !== total) sub.textContent = "当前显示 " + shown + " / 共 " + total + " 处 · 按经纬度落点 · 点击金点查看详情";
      else sub.textContent = "共 " + shown + " 处馆藏 · 按经纬度落点 · 点击金点查看详情";
    }
    if (empty) empty.hidden = shown > 0;
    if (legend) {
      while (legend.firstChild) legend.removeChild(legend.firstChild);
      for (var c = 0; c < CONTINENTS.length; c++) {
        var cont = CONTINENTS[c];
        var n = 0;
        for (var k = 0; k < rows.length; k++) {
          if (!rows[k] || !coordXY(rows[k])) continue;
          if (clean(rows[k].continent) === cont) n++;
        }
        if (!n) continue;
        var li = el("li", "pl-coord-leg");
        li.setAttribute("data-continent", cont);
        li.appendChild(el("span", "pl-coord-leg-name", cont));
        li.appendChild(el("span", "pl-coord-leg-count", String(n)));
        legend.appendChild(li);
      }
      legend.hidden = legend.children.length === 0;
    }
    renderCoordFacts(box);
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
    var plate = box.querySelector("#plCoordPlate");
    if (plate && plate.getAttribute("data-pl-coord-bound") !== "1") {
      plate.setAttribute("data-pl-coord-bound", "1");
      plate.addEventListener("click", function (e) {
        var target = e.target;
        var dot = target && target.closest ? target.closest(".pl-coord-dot") : null;
        if (!dot || !plate.contains(dot)) return;
        openDetail(dot.getAttribute("data-coord-id"), dot);
      });
    }
    var facts = box.querySelector("#plCoordFacts");
    if (facts && facts.getAttribute("data-pl-coord-facts-bound") !== "1") {
      facts.setAttribute("data-pl-coord-facts-bound", "1");
      facts.addEventListener("click", function (e) {
        var target = e.target;
        var card = target && target.closest ? target.closest(".pl-coord-fact") : null;
        if (!card || !facts.contains(card)) return;
        openDetail(card.getAttribute("data-coord-id"), card);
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
    var mark = document.getElementById("plDetailGlyph");
    if (mark) {
      while (mark.firstChild) mark.removeChild(mark.firstChild);
      mark.appendChild(glyphNode(it.id));
    }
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
      if (mode === "atlas") renderCoord(box, [], full);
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
      if (mode === "atlas") renderCoord(box, data, full);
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
      if (mode === "atlas") renderCoord(box, [], full);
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
