/* ============================================================
   v2.6 · 「世界攻略」页面逻辑（js/guides.js）
   ------------------------------------------------------------
   数据：data/landmarks.js（LANDMARKS：id / name / en / country / continent / cover / stamp …）
         data/guides.js（GUIDES[<id>]：hook / days / season / transport / highlights[3] / tips[3] / photo / route / nearby）
   功能：24 张攻略卡片 + 大洲筛选（计数动态）+ 关键词搜索（名称 / 英文名 / 国家）
         攻略详情弹层（Esc 关、焦点圈定 / 归还、aria-modal、可分享的 #<id> 深链）
         「行程拼盘」：按 GUIDES[id].days 做确定性装箱（同一大洲优先连排、不重复、尽量刚好用满天数）
   安全：注入的每个字段一律 esc() 后才拼进 HTML；封面走 WFNet.safeMediaUrl 协议白名单；不信任任何数据里的 HTML
   降级：纯前端，本地演示 / 云端模式都能完整使用；不依赖登录态
   测试钩子：window.WFGuides = { state, items, filtered, planTrip, openGuide, closeGuide, render, refresh, … }
   ============================================================ */
window.WFGuides = (function () {
  "use strict";

  var CONTINENTS = ["全部", "亚洲", "欧洲", "非洲", "北美洲", "南美洲", "大洋洲"];
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  var EPS = 1e-9;

  var state = {
    active: "全部",
    keyword: "",
    current: null, /* 当前打开的攻略 id */
    planDays: 3,
    planRound: 0,
    plan: null /* 最近一次 planTrip 的结果 */
  };
  var lastFocus = null;
  var booted = false;
  var bound = false;
  var searchTimer = null;

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safeUrl(u) {
    if (window.WFNet && typeof window.WFNet.safeMediaUrl === "function") return window.WFNet.safeMediaUrl(u);
    var s = String(u == null ? "" : u).trim();
    return /^\s*(javascript|vbscript|data:text)/i.test(s) ? "" : s;
  }
  function landmarks() {
    return Array.isArray(window.LANDMARKS) ? window.LANDMARKS : [];
  }
  function guidesMap() {
    return window.GUIDES && typeof window.GUIDES === "object" ? window.GUIDES : {};
  }

  /* LANDMARKS × GUIDES 配对（没有攻略的地标不进列表；24 条应一一对应） */
  function items() {
    var G = guidesMap();
    var out = [];
    landmarks().forEach(function (lm) {
      if (!lm || !lm.id) return;
      var g = G[lm.id];
      if (!g || typeof g !== "object") return;
      out.push({ lm: lm, g: g });
    });
    return out;
  }
  function byId(id) {
    var key = String(id == null ? "" : id);
    if (!key) return null;
    var list = items();
    for (var i = 0; i < list.length; i++) if (list[i].lm.id === key) return list[i];
    return null;
  }
  function noOf(lm) {
    var i = landmarks().indexOf(lm);
    return "No." + String(i + 1).padStart(2, "0");
  }
  function daysText(n) {
    var v = Number(n);
    if (!isFinite(v)) return "—";
    return String(Math.round(v * 10) / 10);
  }
  function dayTag(n) {
    return "建议 " + daysText(n) + " 天";
  }

  /* ---------- 筛选（大洲 + 关键词：名称 / 英文名 / 国家） ---------- */
  function filtered() {
    var kw = String(state.keyword || "").trim().toLowerCase();
    return items().filter(function (it) {
      if (state.active !== "全部" && it.lm.continent !== state.active) return false;
      if (!kw) return true;
      var hay = [it.lm.name, it.lm.en, it.lm.country].join(" ").toLowerCase();
      return hay.indexOf(kw) !== -1;
    });
  }

  function continentCounts() {
    var all = items();
    var counts = { "全部": all.length };
    all.forEach(function (it) {
      var c = String(it.lm.continent || "");
      counts[c] = (counts[c] || 0) + 1;
    });
    return counts;
  }

  function renderTabs() {
    var box = $("#gdTabs");
    if (!box) return;
    var counts = continentCounts();
    box.innerHTML = CONTINENTS.map(function (c) {
      var n = counts[c] || 0;
      var on = state.active === c;
      return (
        '<button type="button" class="gd-tab' + (on ? " is-on" : "") + '" role="tab" aria-selected="' + (on ? "true" : "false") + '" data-cont="' + esc(c) + '">' +
          esc(c) + '<span class="gd-tab-n" aria-hidden="true">' + n + "</span>" +
        "</button>"
      );
    }).join("");
  }

  function cardHTML(it) {
    var lm = it.lm, g = it.g;
    var cover = safeUrl(lm.cover);
    return (
      '<article class="gd-card" data-guide="' + esc(lm.id) + '" data-continent="' + esc(lm.continent) + '">' +
        '<button type="button" class="gd-card-btn" data-open-guide="' + esc(lm.id) + '" aria-label="打开 ' + esc(lm.name) + " 的攻略（" + esc(lm.country) + "，" + esc(dayTag(g.days)) + '）">' +
          '<span class="gd-card-cover">' +
            (cover ? '<img src="' + esc(cover) + '" alt="' + esc(lm.name) + '" loading="lazy" decoding="async" />' : '<span class="gd-card-nocover" aria-hidden="true">' + esc(lm.stamp || "游") + "</span>") +
            '<span class="gd-card-shade" aria-hidden="true"></span>' +
            '<span class="gd-card-no"><span>GUIDE</span> ' + esc(noOf(lm)) + "</span>" +
            '<span class="gd-card-stamp" aria-hidden="true">' + esc(lm.stamp || "") + "</span>" +
            '<span class="gd-card-days">' + esc(dayTag(g.days)) + "</span>" +
          "</span>" +
          '<span class="gd-card-body">' +
            '<span class="gd-card-title"><b>' + esc(lm.name) + "</b><em>" + esc(lm.en) + "</em></span>" +
            '<span class="gd-card-loc"><span class="gd-card-country">' + esc(lm.country) + '</span><span class="gd-card-dot" aria-hidden="true">·</span><span>' + esc(lm.continent) + "</span></span>" +
            '<span class="gd-card-hook">' + esc(g.hook) + "</span>" +
            '<span class="gd-card-season"><span class="gd-card-season-k">最佳季节</span><span>' + esc(g.season) + "</span></span>" +
            '<span class="gd-card-more">翻开攻略 <span aria-hidden="true">→</span></span>' +
          "</span>" +
        "</button>" +
      "</article>"
    );
  }

  function renderGrid() {
    var grid = $("#gdGrid");
    if (!grid) return;
    var all = items();
    var list = filtered();
    grid.innerHTML = list.map(cardHTML).join("");
    grid.hidden = list.length === 0;
    var none = $("#gdNone");
    if (none) none.hidden = list.length > 0;
    var isFiltered = state.active !== "全部" || String(state.keyword || "").trim() !== "";
    var countEl = $("#gdCount");
    if (countEl) countEl.textContent = isFiltered ? "找到 " + list.length + " 份攻略（共 " + all.length + " 份）" : "共 " + all.length + " 份攻略";
    var clear = $("#gdSearchClear");
    if (clear) clear.hidden = !String(state.keyword || "").trim();
    var reset = $("#gdReset");
    if (reset) reset.textContent = "看全部 " + all.length + " 份攻略";
  }

  function renderFigures() {
    var all = items();
    var totalEl = $("#gdTotal");
    if (totalEl) totalEl.textContent = String(all.length);
    var sumEl = $("#gdDaysSum");
    if (sumEl) {
      var sum = 0;
      all.forEach(function (it) { sum += Number(it.g.days) || 0; });
      sumEl.textContent = daysText(sum);
    }
    var northEl = $("#gdNorth");
    if (northEl) {
      var set = {};
      all.forEach(function (it) { set[String(it.lm.continent || "")] = 1; });
      northEl.textContent = String(Object.keys(set).length);
    }
  }

  /* ================= 行程拼盘：确定性装箱（纯函数） =================
   - 池子 = items()（LANDMARKS 顺序）；第 round 组把池子轮换 round*5 位作起点（「换一组」= round+1，确定性可复现）
   - 每步：在「未选过 && 建议天数 ≤ 剩余天数」的候选里，
       ① 同一大洲优先连排（有上一站时先看同大洲候选；没有就跨洲）
       ② 能刚好填满剩余天数的优先，其次建议天数大的优先，再同则按池中顺序
   - 不重复（按地标 id 去重）；凑不满（剩余 < 0.5 天）就收手
   返回 { days, round, used, full, items:[{lm,g}], ids:[...] } */
  function rotate(arr, n) {
    if (!arr.length) return arr.slice();
    var k = ((n % arr.length) + arr.length) % arr.length;
    return arr.slice(k).concat(arr.slice(0, k));
  }

  function planTrip(days, round) {
    var budget = Number(days);
    round = Math.max(0, Math.floor(Number(round) || 0));
    if (!isFinite(budget) || budget <= 0) return { days: 0, round: round, used: 0, full: false, items: [], ids: [] };
    var all = items();
    var pool = rotate(all, round * 5);
    var picked = [];
    var taken = {};
    var used = 0;
    var guard = 0;
    while (guard++ < 64) {
      var remain = budget - used;
      if (remain < 0.5 - EPS) break;
      var cands = pool.filter(function (it) {
        return !taken[it.lm.id] && Number(it.g.days) <= remain + EPS;
      });
      if (!cands.length) break;
      var last = picked.length ? picked[picked.length - 1].lm.continent : null;
      var same = last ? cands.filter(function (it) { return it.lm.continent === last; }) : [];
      var list = same.length ? same : cands;
      var best = list.slice().sort(function (a, b) {
        var da = Number(a.g.days), db = Number(b.g.days);
        var fa = Math.abs(da - remain) < EPS ? 0 : 1;
        var fb = Math.abs(db - remain) < EPS ? 0 : 1;
        if (fa !== fb) return fa - fb;
        if (db !== da) return db - da;
        return pool.indexOf(a) - pool.indexOf(b);
      })[0];
      taken[best.lm.id] = true;
      picked.push(best);
      used = Math.round((used + Number(best.g.days)) * 100) / 100;
    }
    return {
      days: budget,
      round: round,
      used: used,
      full: Math.abs(used - budget) < EPS,
      items: picked,
      ids: picked.map(function (it) { return it.lm.id; })
    };
  }

  function renderPlanner() {
    var out = $("#gdPlannerOut");
    var sumEl = $("#gdPlannerSum");
    var chips = $("#gdDaysChips");
    if (!out) return;
    if (chips) {
      Array.prototype.forEach.call(chips.querySelectorAll(".gd-day-chip"), function (b) {
        var on = Number(b.getAttribute("data-days")) === Number(state.planDays);
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
    var plan = planTrip(state.planDays, state.planRound);
    state.plan = plan;
    if (!plan.items.length) {
      out.innerHTML = '<p class="gd-plan-empty">这组天数暂时拼不出行程，换一个天数试试。</p>';
      if (sumEl) sumEl.textContent = "";
      return;
    }
    out.innerHTML =
      '<ol class="gd-plan-steps" aria-label="推荐行程顺序">' +
      plan.items.map(function (it, i) {
        var lm = it.lm, g = it.g;
        return (
          '<li class="gd-plan-step" data-id="' + esc(lm.id) + '" data-days="' + esc(daysText(g.days)) + '">' +
            '<button type="button" class="gd-plan-item" data-open-guide="' + esc(lm.id) + '" aria-label="第 ' + (i + 1) + ' 站 ' + esc(lm.name) + "，打开攻略\">" +
              '<span class="gd-plan-no" aria-hidden="true">' + (i + 1) + "</span>" +
              '<span class="gd-plan-main">' +
                '<span class="gd-plan-name">' + esc(lm.name) + "</span>" +
                '<span class="gd-plan-meta">' + esc(lm.country) + " · " + esc(lm.continent) + "</span>" +
              "</span>" +
              '<span class="gd-plan-days">' + esc(dayTag(g.days)) + "</span>" +
            "</button>" +
            (i < plan.items.length - 1 ? '<span class="gd-plan-arrow" aria-hidden="true">→</span>' : "") +
          "</li>"
        );
      }).join("") +
      "</ol>";
    if (sumEl) {
      var rest = Math.round((plan.days - plan.used) * 10) / 10;
      sumEl.innerHTML =
        "合计 <b>" + esc(daysText(plan.used)) + " 天</b> · " + plan.items.length + " 站" +
        (rest > 0
          ? '<span class="gd-plan-rest">（还差 ' + esc(daysText(rest)) + " 天没排满，可以换一组或换个天数）</span>"
          : '<span class="gd-plan-ok"> · 刚好用满 ' + esc(daysText(plan.days)) + " 天</span>") +
        '<span class="gd-plan-round">第 ' + (plan.round + 1) + " 组</span>";
    }
  }

  /* 「换一组」：确定性轮换到下一组；若结果与当前完全相同就继续轮（最多转一圈） */
  function nextPlan() {
    var total = Math.max(1, items().length);
    var cur = state.plan && state.plan.ids ? state.plan.ids.join(",") : "";
    for (var k = 0; k < total; k++) {
      state.planRound = (state.planRound + 1) % total;
      var p = planTrip(state.planDays, state.planRound);
      if (p.ids.join(",") !== cur) break;
    }
    renderPlanner();
  }

  /* ================= 攻略详情弹层 ================= */
  function modalHTML(it) {
    var lm = it.lm, g = it.g;
    var cover = safeUrl(lm.cover);
    var hl = (Array.isArray(g.highlights) ? g.highlights : []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
    var tips = (Array.isArray(g.tips) ? g.tips : []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
    return (
      '<div class="gdm-cover">' +
        (cover ? '<img src="' + esc(cover) + '" alt="' + esc(lm.name) + '" />' : "") +
        '<span class="gdm-cover-shade" aria-hidden="true"></span>' +
        '<span class="gdm-stamp" aria-hidden="true">' + esc(lm.stamp || "") + "</span>" +
        '<span class="gdm-cover-tags"><span class="gdm-tag">' + esc(dayTag(g.days)) + '</span><span class="gdm-tag gdm-tag--ghost">' + esc(lm.continent) + "</span></span>" +
      "</div>" +
      '<div class="gdm-body">' +
        '<p class="gdm-index">GUIDE ' + esc(noOf(lm)) + " · " + esc(lm.country) + " · " + esc(lm.continent) + "</p>" +
        '<h2 class="gdm-title" id="gdmTitle">' + esc(lm.name) + " <em>" + esc(lm.en) + "</em></h2>" +
        '<p class="gdm-hook" id="gdmHook">' + esc(g.hook) + "</p>" +
        '<dl class="gdm-facts">' +
          "<div><dt>建议天数</dt><dd>" + esc(daysText(g.days)) + " 天</dd></div>" +
          "<div><dt>最佳季节</dt><dd>" + esc(g.season) + "</dd></div>" +
          "<div><dt>图鉴机位</dt><dd>" + esc(lm.spot || "—") + "</dd></div>" +
        "</dl>" +
        '<section class="gdm-sec"><h3><span>01</span>怎么去</h3><p>' + esc(g.transport) + "</p></section>" +
        '<section class="gdm-sec"><h3><span>02</span>亮点玩法</h3><ol class="gdm-list">' + hl + "</ol></section>" +
        '<section class="gdm-sec"><h3><span>03</span>实用贴士</h3><ol class="gdm-list">' + tips + "</ol></section>" +
        '<div class="gdm-pair">' +
          '<section class="gdm-sec"><h3><span>04</span>怎么拍</h3><p>' + esc(g.photo) + "</p></section>" +
          '<section class="gdm-sec"><h3><span>05</span>推荐路线</h3><p>' + esc(g.route) + "</p></section>" +
        "</div>" +
        '<section class="gdm-sec"><h3><span>06</span>顺路去</h3><p>' + esc(g.nearby) + "</p></section>" +
        '<p class="gdm-notice"><span aria-hidden="true">※</span> 出行前请以官方最新公告为准（开放时间 / 预约 / 门票以景区官方发布为准）。</p>' +
        '<div class="gdm-actions">' +
          '<a class="btn btn-primary" id="gdmCheckin" href="index.html?lm=' + encodeURIComponent(lm.id) + '#checkin">去打卡 →</a>' +
          '<a class="btn btn-ghost" id="gdmAtlas" href="landmarks.html#' + encodeURIComponent(lm.id) + '">看地标详情 →</a>' +
          '<button type="button" class="btn btn-ghost" id="gdmCloseBtn" data-gd-close>收起攻略</button>' +
        "</div>" +
      "</div>"
    );
  }

  function focusCardOf(id) {
    var btns = document.querySelectorAll(".gd-card-btn[data-open-guide]");
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].getAttribute("data-open-guide") === id) return btns[i];
    }
    return null;
  }

  function openGuide(id, opts) {
    var it = byId(id);
    if (!it) return false;
    var modal = $("#gdModal"), body = $("#gdmBody");
    if (!modal || !body) return false;
    opts = opts || {};
    if (!opts.fromHash) lastFocus = document.activeElement;
    state.current = it.lm.id;
    body.innerHTML = modalHTML(it);
    body.scrollTop = 0;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
    try { history.replaceState(null, "", "#" + encodeURIComponent(it.lm.id)); } catch (e) {}
    var closeBtn = $("#gdmClose");
    var focusClose = function () {
      if (!closeBtn) return;
      try { closeBtn.focus({ preventScroll: true }); } catch (e) { try { closeBtn.focus(); } catch (e2) {} }
    };
    focusClose();
    /* 弹层刚加上 is-open，个别情况下首帧样式还没落到 visibility:visible → 下一拍确认一次焦点仍在弹层内 */
    setTimeout(function () {
      if (state.current !== it.lm.id) return;
      var a = document.activeElement;
      if (!a || !a.closest || !a.closest("#gdmPanel")) focusClose();
    }, 40);
    var live = $("#gdLive");
    if (live) live.textContent = "已打开攻略：" + it.lm.name + "，" + it.lm.country + "，建议 " + daysText(it.g.days) + " 天。按 Esc 关闭。";
    return true;
  }

  function closeGuide() {
    var modal = $("#gdModal");
    if (!modal || !modal.classList.contains("is-open")) return;
    var id = state.current;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-locked");
    state.current = null;
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    var back = lastFocus && document.contains(lastFocus) ? lastFocus : (id ? focusCardOf(id) : null);
    lastFocus = null;
    if (back && typeof back.focus === "function") {
      try { back.focus({ preventScroll: true }); } catch (e) { try { back.focus(); } catch (e2) {} }
    }
  }

  function openFromHash() {
    var raw = String(location.hash || "").replace(/^#/, "");
    if (!raw) return false;
    var id = raw;
    try { id = decodeURIComponent(raw); } catch (e) { id = raw; }
    if (!byId(id)) return false;
    return openGuide(id, { fromHash: true });
  }

  function render() {
    renderFigures();
    renderTabs();
    renderGrid();
    renderPlanner();
  }

  /* ---------- 事件绑定（只绑一次） ---------- */
  function bind() {
    if (bound) return;
    bound = true;

    var tabs = $("#gdTabs");
    if (tabs) {
      tabs.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-cont]");
        if (!btn) return;
        var c = btn.getAttribute("data-cont");
        if (CONTINENTS.indexOf(c) === -1) return;
        state.active = c;
        renderTabs();
        renderGrid();
        var live = $("#gdLive");
        if (live) live.textContent = "已筛选：" + c + "，" + filtered().length + " 份攻略";
      });
    }

    var search = $("#gdSearch");
    if (search) {
      search.addEventListener("input", function () {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(function () {
          state.keyword = search.value || "";
          renderGrid();
        }, 120);
      });
      search.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && search.value) {
          e.stopPropagation();
          search.value = "";
          state.keyword = "";
          renderGrid();
        }
      });
    }

    var clear = $("#gdSearchClear");
    if (clear) {
      clear.addEventListener("click", function () {
        if (search) { search.value = ""; try { search.focus(); } catch (e) {} }
        state.keyword = "";
        renderGrid();
      });
    }

    var reset = $("#gdReset");
    if (reset) {
      reset.addEventListener("click", function () {
        state.keyword = "";
        state.active = "全部";
        if (search) search.value = "";
        renderTabs();
        renderGrid();
        if (search) { try { search.focus(); } catch (e) {} }
      });
    }

    var grid = $("#gdGrid");
    if (grid) {
      grid.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-open-guide]");
        if (!btn) return;
        openGuide(btn.getAttribute("data-open-guide"));
      });
    }

    var chips = $("#gdDaysChips");
    if (chips) {
      chips.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-days]");
        if (!btn) return;
        var d = Number(btn.getAttribute("data-days"));
        if (!(d > 0)) return;
        state.planDays = d;
        state.planRound = 0;
        renderPlanner();
      });
    }

    var shuffle = $("#gdShuffle");
    if (shuffle) shuffle.addEventListener("click", nextPlan);

    var out = $("#gdPlannerOut");
    if (out) {
      out.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-open-guide]");
        if (!btn) return;
        openGuide(btn.getAttribute("data-open-guide"));
      });
    }

    var modal = $("#gdModal");
    if (modal) {
      modal.addEventListener("click", function (e) {
        if (e.target.closest("[data-gd-close]")) closeGuide();
      });
    }

    document.addEventListener("keydown", function (e) {
      var m = $("#gdModal");
      if (!m || !m.classList.contains("is-open")) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeGuide();
        return;
      }
      if (e.key === "Tab") {
        var panel = $("#gdmPanel") || m;
        var nodes = Array.prototype.filter.call(panel.querySelectorAll(FOCUSABLE), function (el) {
          return el.offsetParent !== null || el === document.activeElement;
        });
        if (!nodes.length) return;
        var first = nodes[0], last = nodes[nodes.length - 1];
        var inside = panel.contains(document.activeElement);
        if (e.shiftKey && (document.activeElement === first || !inside)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    window.addEventListener("hashchange", function () {
      if (location.hash) openFromHash();
      else closeGuide();
    });
  }

  function boot() {
    if (booted) return;
    booted = true;
    bind();
    render();
    /* guides.html#<landmark-id> 深链：直接打开这份攻略 */
    if (!openFromHash()) {
      /* 允许在渲染后稍等一下再试一次（极端情况下脚本先于节点解析完毕） */
      setTimeout(function () { if (!state.current) openFromHash(); }, 60);
    }
  }

  if (document.readyState !== "complete") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  return {
    state: state,
    CONTINENTS: CONTINENTS,
    items: items,
    byId: byId,
    filtered: filtered,
    continentCounts: continentCounts,
    planTrip: planTrip,
    nextPlan: nextPlan,
    render: render,
    refresh: render,
    renderPlanner: renderPlanner,
    renderGrid: renderGrid,
    openGuide: openGuide,
    closeGuide: closeGuide,
    daysText: daysText,
    dayTag: dayTag
  };
})();