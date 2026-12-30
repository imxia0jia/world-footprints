(function () {
  "use strict";
  var FIELDS = ["name", "en", "country", "continent", "category", "desc", "spot", "best"];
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
  var state = { shown: 0, total: 0 };
  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function $(root, sel) { return root.querySelector(sel); }
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function card(it, index, mode) {
    var art = el("article", "pl-card" + (mode === "home" ? " pl-card--home" : ""));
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
    var go = el("a", "btn btn-primary btn-sm pl-go", "去这里打卡 →");
    go.href = "index.html?place=" + encodeURIComponent(String(it.id)) + "#checkin";
    acts.appendChild(go);
    art.appendChild(acts);
    return art;
  }
  function mountOne(box, items, mode) {
    var auto = items === undefined;
    var data = auto ? list() : (Array.isArray(items) ? items : []);
    if (mode === "home" && auto) {
      var feat = [];
      for (var i = 0; i < data.length; i++) if (data[i] && data[i].featured === true) feat.push(data[i]);
      data = feat;
    }
    if (!box) return false;
    var grid = $(box, mode === "home" ? "#placesGrid" : "#placesAtlasGrid");
    var empty = $(box, mode === "home" ? "#placesEmpty" : "#placesAtlasEmpty");
    if (!grid || !Array.isArray(data) || !data.length) {
      state.shown = 0;
      state.total = 0;
      if (grid) { grid.textContent = ""; grid.hidden = true; }
      if (empty) empty.hidden = false;
      box.hidden = false;
      return false;
    }
    try {
      grid.textContent = "";
      for (var j = 0; j < data.length; j++) grid.appendChild(card(data[j], j, mode));
      grid.hidden = false;
      if (empty) empty.hidden = true;
      box.hidden = false;
      state.total = data.length;
      state.shown = data.length;
      return true;
    } catch (err) {
      state.shown = 0;
      state.total = 0;
      grid.hidden = true;
      if (empty) empty.hidden = false;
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
      mountOne(document.getElementById("atlasExtended"), undefined, "atlas");
      watchAnchor();
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  window.WFPlaces = { get: get, list: list, filter: filter, mount: mount, state: state };
})();
