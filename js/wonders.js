(function () {
  "use strict";
  var CATS = ["高度", "深度", "面积", "水之最", "历史", "位置"];
  var FIELDS = ["name", "en", "country", "continent", "category", "record", "metric", "metricNote", "desc", "tip"];
  function clean(v) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim(); }
  function source() { return Array.isArray(window.WONDERS) ? window.WONDERS : []; }
  function get(id) {
    if (id == null) return null;
    var key = String(id);
    if (!key) return null;
    var data = source();
    for (var i = 0; i < data.length; i++) {
      if (data[i] && String(data[i].id) === key) return data[i];
    }
    return null;
  }
  function filter(items, opts) {
    if (!Array.isArray(items)) return [];
    opts = opts || {};
    var cat = clean(opts.category), kw = clean(opts.keyword).toLowerCase(), out = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it) continue;
      if (cat && cat !== "全部" && clean(it.category) !== cat) continue;
      if (kw) {
        var text = "";
        for (var f = 0; f < FIELDS.length; f++) text += clean(it[FIELDS[f]]).toLowerCase() + " ";
        if (text.indexOf(kw) < 0) continue;
      }
      out.push(it);
    }
    return out;
  }
  var state = { category: "全部", keyword: "", shown: 0, total: 0 };
  function $(root, sel) { return root.querySelector(sel); }
  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function renderFigures(box, data) {
    var cats = {}, conts = {};
    for (var i = 0; i < data.length; i++) { cats[clean(data[i].category)] = true; conts[clean(data[i].continent)] = true; }
    var fc = $(box, "#wndFigCount"), fct = $(box, "#wndFigCats"), fco = $(box, "#wndFigContinents");
    if (fc) fc.textContent = String(data.length);
    if (fct) fct.textContent = String(Object.keys(cats).length);
    if (fco) fco.textContent = String(Object.keys(conts).length);
  }
  function catCount(data, cat) {
    var n = 0;
    for (var i = 0; i < data.length; i++) if (clean(data[i].category) === cat) n++;
    return n;
  }
  function renderCats(box, data) {
    var host = $(box, "#wndCats");
    if (!host) return;
    host.textContent = "";
    var chips = [{ key: "全部", label: "全部", count: data.length }];
    for (var i = 0; i < CATS.length; i++) chips.push({ key: CATS[i], label: CATS[i], count: catCount(data, CATS[i]) });
    for (var c = 0; c < chips.length; c++) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "wnd-chip" + (state.category === chips[c].key ? " is-active" : "");
      btn.setAttribute("data-wnd-cat", chips[c].key);
      btn.setAttribute("aria-pressed", state.category === chips[c].key ? "true" : "false");
      var sp = document.createElement("span"); sp.textContent = chips[c].label;
      var ic = document.createElement("i"); ic.textContent = String(chips[c].count);
      btn.appendChild(sp); btn.appendChild(ic); host.appendChild(btn);
    }
  }
  function card(box, data, it, index) {
    var art = document.createElement("article");
    art.className = "wnd-card";
    art.setAttribute("data-id", String(it.id == null ? "" : it.id));
    art.setAttribute("data-category", clean(it.category));
    var no = document.createElement("span"); no.className = "wnd-no"; no.textContent = "No." + pad(index + 1);
    var cat = document.createElement("span"); cat.className = "wnd-cat"; cat.textContent = clean(it.category);
    art.appendChild(no); art.appendChild(cat);
    var rec = document.createElement("p"); rec.className = "wnd-record"; rec.textContent = clean(it.record); art.appendChild(rec);
    var met = document.createElement("p"); met.className = "wnd-metric"; met.textContent = clean(it.metric); art.appendChild(met);
    var note = document.createElement("p"); note.className = "wnd-metric-note"; note.textContent = clean(it.metricNote); art.appendChild(note);
    var h3 = document.createElement("h3"); h3.className = "wnd-name"; h3.textContent = clean(it.name) + " ";
    var em = document.createElement("em"); em.setAttribute("lang", "en"); em.textContent = clean(it.en); h3.appendChild(em); art.appendChild(h3);
    var meta = document.createElement("p"); meta.className = "wnd-meta"; meta.textContent = clean(it.country) + " · " + clean(it.continent); art.appendChild(meta);
    var desc = document.createElement("p"); desc.className = "wnd-desc"; desc.textContent = clean(it.desc); art.appendChild(desc);
    var tip = document.createElement("p"); tip.className = "wnd-tip";
    var tsp = document.createElement("span"); tsp.textContent = "旅行者提示";
    tip.appendChild(tsp); tip.appendChild(document.createTextNode(" " + clean(it.tip))); art.appendChild(tip);
    if (clean(it.coords)) {
      var coords = document.createElement("p"); coords.className = "wnd-coords"; coords.textContent = clean(it.coords); art.appendChild(coords);
    }
    var acts = document.createElement("div"); acts.className = "wnd-acts";
    var go = document.createElement("a"); go.className = "btn btn-primary btn-sm wnd-go";
    go.href = "index.html?wonder=" + encodeURIComponent(String(it.id)) + "#checkin";
    go.textContent = "去这里打卡 →"; acts.appendChild(go); art.appendChild(acts);
    return art;
  }
  function renderGrid(box, data) {
    var grid = $(box, "#wndGrid"), empty = $(box, "#wndEmpty"), count = $(box, "#wndCount");
    var list = filter(data, { category: state.category, keyword: state.keyword });
    state.shown = list.length;
    if (grid) {
      grid.textContent = "";
      for (var i = 0; i < list.length; i++) {
        var idx = data.indexOf(list[i]);
        grid.appendChild(card(box, data, list[i], idx < 0 ? i : idx));
      }
    }
    if (empty) empty.hidden = list.length > 0;
    if (count) {
      var filtered = state.keyword || state.category !== "全部";
      count.textContent = (filtered ? "找到 " : "共 ") + list.length + " 个纪录";
    }
  }
  function bind(box, data) {
    if (box._wndBound) return;
    box._wndBound = true;
    var cats = $(box, "#wndCats");
    if (cats) cats.addEventListener("click", function (e) {
      var t = e.target;
      while (t && t !== cats && !(t.tagName === "BUTTON" && t.getAttribute("data-wnd-cat"))) t = t.parentNode;
      if (!t || t === cats) return;
      state.category = t.getAttribute("data-wnd-cat") || "全部";
      renderCats(box, data); renderGrid(box, data);
    });
    var search = $(box, "#wndSearch");
    if (search) search.addEventListener("input", function () {
      state.keyword = clean(search.value); renderGrid(box, data);
    });
    var reset = $(box, "#wndReset");
    if (reset) reset.addEventListener("click", function () {
      state.category = "全部"; state.keyword = "";
      if (search) search.value = "";
      renderCats(box, data); renderGrid(box, data);
    });
  }
  function mount(root, items) {
    var box = typeof root === "string" || root == null ? document.querySelector(root || "#wondersPage") : root;
    var data = Array.isArray(items) ? items : source();
    state.total = data.length;
    state.category = state.category || "全部";
    state.keyword = state.keyword || "";
    if (!box || !Array.isArray(data) || !data.length) {
      state.shown = 0;
      if (box) {
        var g = $(box, "#wndGrid"); if (g) g.hidden = true;
        var e = $(box, "#wndEmpty"); if (e) e.hidden = false;
      }
      return false;
    }
    try {
      renderFigures(box, data); renderCats(box, data); renderGrid(box, data); bind(box, data);
      return true;
    } catch (err) {
      state.shown = 0; if (box) box.hidden = true; return false;
    }
  }
  function boot() { mount("#wondersPage"); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  window.WFWonders = { get: get, filter: filter, mount: mount, state: state };
})();
