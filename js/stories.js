(function () {
  "use strict";
  var CATS = ["历史文明", "建筑奇观", "自然地理", "城市人文"];
  var FIELDS = ["name", "en", "country", "continent", "category", "hook", "fact"];
  function clean(v) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim(); }
  function source() { return Array.isArray(window.STORIES) ? window.STORIES : []; }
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
    var cats = {}, places = {};
    for (var i = 0; i < data.length; i++) { cats[clean(data[i].category)] = true; places[clean(data[i].id)] = true; }
    var fc = $(box, "#storyFigCount"), fct = $(box, "#storyFigCats"), fpl = $(box, "#storyFigPlaces");
    if (fc) fc.textContent = String(data.length);
    if (fct) fct.textContent = String(Object.keys(cats).length);
    if (fpl) fpl.textContent = String(Object.keys(places).length);
  }
  function catCount(data, cat) {
    var n = 0;
    for (var i = 0; i < data.length; i++) if (clean(data[i].category) === cat) n++;
    return n;
  }
  function renderCats(box, data) {
    var host = $(box, "#storyCats");
    if (!host) return;
    host.textContent = "";
    var chips = [{ key: "全部", label: "全部", count: data.length }];
    for (var i = 0; i < CATS.length; i++) chips.push({ key: CATS[i], label: CATS[i], count: catCount(data, CATS[i]) });
    for (var c = 0; c < chips.length; c++) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sto-chip" + (state.category === chips[c].key ? " is-active" : "");
      btn.setAttribute("data-category", chips[c].key);
      btn.setAttribute("aria-pressed", state.category === chips[c].key ? "true" : "false");
      var sp = document.createElement("span"); sp.textContent = chips[c].label;
      var ic = document.createElement("i"); ic.textContent = String(chips[c].count);
      btn.appendChild(sp); btn.appendChild(ic); host.appendChild(btn);
    }
  }
  function card(box, data, it, index) {
    var art = document.createElement("article");
    art.className = "story-card";
    art.setAttribute("data-id", String(it.id == null ? "" : it.id));
    art.setAttribute("data-category", clean(it.category));
    var top = document.createElement("div"); top.className = "story-top";
    var no = document.createElement("span"); no.className = "story-no"; no.textContent = "No." + pad(index + 1);
    var cat = document.createElement("span"); cat.className = "story-cat"; cat.textContent = clean(it.category);
    top.appendChild(no); top.appendChild(cat); art.appendChild(top);
    var hook = document.createElement("h3"); hook.className = "story-hook"; hook.textContent = clean(it.hook); art.appendChild(hook);
    var fact = document.createElement("p"); fact.className = "story-fact"; fact.textContent = clean(it.fact); art.appendChild(fact);
    var foot = document.createElement("div"); foot.className = "story-foot";
    var meta = document.createElement("p"); meta.className = "story-meta";
    var b = document.createElement("b"); b.textContent = clean(it.name);
    var em = document.createElement("em"); em.setAttribute("lang", "en"); em.textContent = clean(it.en);
    meta.appendChild(b); meta.appendChild(em); foot.appendChild(meta);
    var place = document.createElement("p"); place.className = "story-place"; place.textContent = clean(it.country) + " · " + clean(it.continent); foot.appendChild(place);
    var go = document.createElement("a"); go.className = "story-go"; go.href = "landmarks.html"; go.textContent = "去图鉴看看 →"; foot.appendChild(go);
    art.appendChild(foot);
    return art;
  }
  function renderGrid(box, data) {
    var grid = $(box, "#storyGrid"), empty = $(box, "#storyEmpty"), count = $(box, "#storyCount");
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
      count.textContent = (filtered ? "找到 " : "共 ") + list.length + " 条冷知识";
    }
  }
  function current(box) { return Array.isArray(box._stoData) ? box._stoData : []; }
  function bind(box) {
    if (box._stoBound) return;
    box._stoBound = true;
    var cats = $(box, "#storyCats");
    if (cats) cats.addEventListener("click", function (e) {
      var t = e.target;
      while (t && t !== cats && !(t.tagName === "BUTTON" && t.getAttribute("data-category"))) t = t.parentNode;
      if (!t || t === cats) return;
      state.category = t.getAttribute("data-category") || "全部";
      renderCats(box, current(box)); renderGrid(box, current(box));
    });
    var search = $(box, "#storySearch");
    if (search) search.addEventListener("input", function () {
      state.keyword = clean(search.value); renderGrid(box, current(box));
    });
    var reset = $(box, "#storyReset");
    if (reset) reset.addEventListener("click", function () {
      state.category = "全部"; state.keyword = "";
      if (search) search.value = "";
      renderCats(box, current(box)); renderGrid(box, current(box));
    });
  }
  function mount(root, items) {
    var box = typeof root === "string" || root == null ? document.querySelector(root || "#storiesPage") : root;
    var data = items === undefined ? source() : items;
    var valid = Array.isArray(data) && data.length > 0;
    state.total = valid ? data.length : 0;
    state.category = "全部";
    state.keyword = "";
    if (!box || !valid) {
      state.shown = 0;
      if (box) {
        box._stoData = [];
        var g = $(box, "#storyGrid"); if (g) g.hidden = true;
        var e = $(box, "#storyEmpty"); if (e) e.hidden = false;
      }
      return false;
    }
    try {
      box._stoData = data;
      var search = $(box, "#storySearch");
      if (search) search.value = "";
      renderFigures(box, data); renderCats(box, data); renderGrid(box, data); bind(box);
      return true;
    } catch (err) {
      state.shown = 0; if (box) box.hidden = true; return false;
    }
  }
  function boot() { mount("#storiesPage"); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  window.WFStories = { get: get, filter: filter, mount: mount, state: state };
})();
