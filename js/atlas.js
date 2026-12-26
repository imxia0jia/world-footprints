/* ============================================================
   地标图鉴页 · atlas.js
   网格渲染 / 大洲筛选 / 搜索 / 详情弹窗 / 打卡深链
   ============================================================ */
(function () {
  "use strict";

  const state = {
    rows: [],
    active: "全部",
    keyword: "",
    current: null,
    shots: [],
    lbIndex: 0,
    loadFailed: false
  };

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function list() {
    return typeof LANDMARKS !== "undefined" ? LANDMARKS : [];
  }

  function photoCountOf(id) {
    return state.rows.filter(function (r) {
      return r.kind !== "custom" && r.landmark_id === id;
    }).length;
  }

  function shotsOf(id) {
    return state.rows
      .filter(function (r) {
        return r.kind !== "custom" && r.landmark_id === id && r.photo_url;
      })
      .sort(function (a, b) {
        return window.WFNet.cmpTime(a.visit_date || a.created_at, b.visit_date || b.created_at, -1);
      });
  }

  function shortDate(value) {
    const d = new Date(value);
    if (isNaN(d.getTime())) return String(value || "").slice(5, 10);
    return (
      String(d.getMonth() + 1).padStart(2, "0") + "." + String(d.getDate()).padStart(2, "0")
    );
  }

  function fullDate(value) {
    const d = new Date(value);
    if (isNaN(d.getTime())) return String(value || "").slice(0, 10);
    return (
      d.getFullYear() +
      "." +
      String(d.getMonth() + 1).padStart(2, "0") +
      "." +
      String(d.getDate()).padStart(2, "0")
    );
  }

  function noOf(lm) {
    const idx = list().findIndex(function (x) {
      return x.id === lm.id;
    });
    return "No." + String(idx + 1).padStart(2, "0");
  }

  /* ================= 统计 ================= */
  function renderFigures() {
    const all = list();
    const continents = new Set(
      all.map(function (x) {
        return x.continent;
      })
    );
    const photos = state.rows.filter(function (r) {
      return r.kind !== "custom";
    }).length;

    $("#figSpots").textContent = String(all.length);
    $("#figContinents").textContent = String(continents.size);
    /* 读取失败时显示「—」而不是误导性的 0（老秦 P2-28） */
    $("#figPhotos").textContent = state.loadFailed ? "—" : String(photos);
  }

  /* ================= 大洲 tab ================= */
  function renderTabs() {
    const box = $("#atlasTabs");
    if (!box) return;

    const order = ["全部", "亚洲", "欧洲", "非洲", "北美洲", "南美洲", "大洋洲", "其他"];
    const present = new Set(
      list().map(function (x) {
        return x.continent;
      })
    );
    const tabs = order.filter(function (c) {
      return c === "全部" || present.has(c);
    });

    box.innerHTML = tabs
      .map(function (c) {
        return (
          '<button type="button" class="atlas-tab' + (c === state.active ? " is-active" : "") +
          '" role="tab" aria-selected="' + (c === state.active) + '" data-cont="' + esc(c) + '">' +
          esc(c) + "</button>"
        );
      })
      .join("");
  }

  /* ================= 卡片 ================= */
  function filtered() {
    const kw = state.keyword.trim().toLowerCase();
    return list().filter(function (lm) {
      if (state.active !== "全部" && lm.continent !== state.active) return false;
      if (!kw) return true;
      const hay = [lm.name, lm.en, lm.country, lm.continent, lm.spot].join(" ").toLowerCase();
      return hay.indexOf(kw) >= 0;
    });
  }

  function renderGrid() {
    const grid = $("#atlasGrid");
    if (!grid) return;

    const items = filtered();
    $("#atlasNone").hidden = items.length > 0;

    grid.innerHTML = items
      .map(function (lm) {
        const n = photoCountOf(lm.id);
        return (
          '<button type="button" class="atlas-card" data-lm="' + esc(lm.id) + '">' +
          "<figure>" +
          '<img src="' + esc((window.WFNet && window.WFNet.safeMediaUrl ? window.WFNet.safeMediaUrl(lm.cover) : lm.cover)) + '" alt="' + esc(lm.name) + '" loading="lazy">' +
          '<span class="ac-no">' + noOf(lm) + "</span>" +
          '<span class="ac-stamp">' + esc(lm.stamp) + "</span>" +
          "<figcaption>" +
          "<h3>" + esc(lm.name) + "</h3>" +
          '<span class="ac-en">' + esc(lm.en) + "</span>" +
          '<div class="ac-meta"><span>' + esc(lm.country) + " · " + esc(lm.continent) + "</span>" +
          "<span>已有 <b>" + n + "</b> 张留影</span></div>" +
          "</figcaption></figure></button>"
        );
      })
      .join("");
  }

  /* ================= 详情里的留影条 ================= */
  function renderStrip(lm) {
    const list = $("#amStripList");
    const empty = $("#amStripEmpty");
    const count = $("#amStripCount");
    if (!list) return;

    state.shots = shotsOf(lm.id);
    count.textContent = state.shots.length ? "共 " + state.shots.length + " 张" : "还没有";
    empty.hidden = state.shots.length > 0;

    list.innerHTML =
      state.shots
        .map(function (row, i) {
          const who = String(row.nickname || "匿名旅人").trim();
          return (
            '<button type="button" class="am-shot" data-shot="' + i + '" aria-label="看大图">' +
            '<img src="' + esc((window.WFNet && window.WFNet.safeMediaUrl ? window.WFNet.safeMediaUrl(row.photo_url) : row.photo_url)) + '" alt="' + esc(who) + " 的留影\" loading=\"lazy\">" +
            "<em>" + (row.mood ? esc(row.mood) : esc(shortDate(row.visit_date || row.created_at))) + "</em>" +
            "<span>" + esc(who) + " · " + esc(shortDate(row.visit_date || row.created_at)) + "</span>" +
            "</button>"
          );
        })
        .join("") +
      '<a class="am-shot am-shot--add" href="index.html?lm=' + encodeURIComponent(lm.id) + '#checkin">' +
      "<b>＋</b><span>留下你的照片</span></a>";
  }

  /* ================= 大图 ================= */
  function paintLightbox() {
    const row = state.shots[state.lbIndex];
    if (!row) return;
    $("#lbImg").src = (window.WFNet && window.WFNet.safeMediaUrl ? window.WFNet.safeMediaUrl(row.photo_url) : row.photo_url);
    const who = String(row.nickname || "匿名旅人").trim();
    $("#lbImg").alt = who + " 在" + (state.current ? state.current.name : "这里") + " 的留影"; /* alt 随留影变化（老秦 P2-28） */
    $("#lbCap").innerHTML =
      "<b>" + esc(state.current ? state.current.name : "") + "</b>" +
      esc(who) + " · " + esc(fullDate(row.visit_date || row.created_at)) +
      (row.message ? "　" + esc(row.message) : "");
  }

  function openLightbox(i) {
    if (!state.shots.length) return;
    state.lbIndex = i;
    paintLightbox();
    const box = $("#lightbox");
    box.classList.add("is-open");
    box.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
  }

  function stepLightbox(dir) {
    if (!state.shots.length) return;
    state.lbIndex = (state.lbIndex + dir + state.shots.length) % state.shots.length;
    paintLightbox();
  }

  function closeLightbox() {
    const box = $("#lightbox");
    box.classList.remove("is-open");
    box.setAttribute("aria-hidden", "true");
    if (!document.querySelector(".modal.is-open, .atlas-modal.is-open")) {
      document.body.classList.remove("is-locked");
    }
  }

  /* ================= 详情 ================= */
  function openModal(id) {
    const lm = list().find(function (x) {
      return x.id === id;
    });
    if (!lm) return;

    state.current = lm;

    $("#amCover").src = (window.WFNet && window.WFNet.safeMediaUrl ? window.WFNet.safeMediaUrl(lm.cover) : lm.cover);
    $("#amCover").alt = lm.name;
    $("#amStamp").textContent = lm.stamp;
    $("#amIndex").textContent = noOf(lm) + " · " + lm.continent;
    $("#amName").textContent = lm.name;
    $("#amEn").textContent = lm.en;
    $("#amDesc").textContent = lm.desc;
    $("#amSpot").textContent = lm.spot;
    $("#amBest").textContent = lm.best;
    $("#amCoord").textContent =
      typeof lm.lat === "number" && typeof lm.lng === "number" && isFinite(lm.lat) && isFinite(lm.lng)
        ? lm.lat.toFixed(2) + "°, " + lm.lng.toFixed(2) + "°"
        : "—";
    $("#amCheckin").href = "index.html?lm=" + encodeURIComponent(lm.id) + "#checkin";
    /* v3.8：攻略入口 → guide.html?lm=<地标 id> 直达这份单站攻略页 */
    const amGuide = $("#amGuide");
    if (amGuide) amGuide.href = "guide.html?lm=" + encodeURIComponent(lm.id);

    renderStrip(lm);
    if (window.WFNotes) window.WFNotes.show(lm, state.rows);

    const modal = $("#atlasModal");
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
  }

  function closeModal() {
    const modal = $("#atlasModal");
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    if (!document.querySelector(".modal.is-open, .lightbox.is-open")) {
      document.body.classList.remove("is-locked");
    }
  }

  /* ================= 启动 ================= */
  function renderModeBadge(mode) {
    const el = $("#modeBadge");
    if (!el) return;
    if (mode === "cloud") {
      el.textContent = "云端共享 · 所有人可见";
      el.classList.add("is-cloud");
    } else {
      el.textContent = "本地演示 · 仅本机可见";
      if (window.WFStore.reason) el.title = window.WFStore.reason();
    }
  }

  document.addEventListener("DOMContentLoaded", async function () {
    const mode = window.WFStore.init();
    renderModeBadge(mode);

    try {
      state.rows = await window.WFStore.list();
      const stale = window.WFStore.staleInfo && window.WFStore.staleInfo();
      if (stale && window.WFUI) window.WFUI.toast("当前显示的是 " + stale.age + " 分钟前的缓存，网络恢复后会自动刷新");
    } catch (err) {
      state.rows = state.rows || [];
      state.loadFailed = true;
      if (window.WFUI) window.WFUI.toast(window.WFNet ? window.WFNet.friendlyError(err, "读取图鉴") : "读取数据失败，稍后再试");
    }

    renderFigures();
    renderTabs();
    renderGrid();

    /* 大洲筛选 */
    $("#atlasTabs").addEventListener("click", function (e) {
      const btn = e.target.closest("[data-cont]");
      if (!btn) return;
      state.active = btn.getAttribute("data-cont");
      renderTabs();
      renderGrid();
    });

    /* 搜索 */
    const search = $("#atlasSearch");
    let timer = null;
    search.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        state.keyword = search.value;
        renderGrid();
      }, 140);
    });

    $("#atlasReset").addEventListener("click", function () {
      state.keyword = "";
      state.active = "全部";
      if (search) search.value = "";
      renderTabs();
      renderGrid();
    });

    /* 打开 / 关闭详情 */
    $("#atlasGrid").addEventListener("click", function (e) {
      const card = e.target.closest("[data-lm]");
      if (card) openModal(card.getAttribute("data-lm"));
    });

    /* 详情里的留影 → 大图 */
    $("#amStripList").addEventListener("click", function (e) {
      const btn = e.target.closest("[data-shot]");
      if (btn) openLightbox(Number(btn.getAttribute("data-shot")));
    });

    const lb = $("#lightbox");
    lb.addEventListener("click", function (e) {
      if (e.target.closest("[data-lb-close]") || e.target === lb) closeLightbox();
      if (e.target.closest("[data-lb-prev]")) stepLightbox(-1);
      if (e.target.closest("[data-lb-next]")) stepLightbox(1);
    });

    $("#atlasModal").addEventListener("click", function (e) {
      if (e.target.closest("[data-am-close]") || e.target.id === "atlasModal") closeModal();
    });

    document.addEventListener("keydown", function (e) {
      const lbOpen = $("#lightbox").classList.contains("is-open");
      if (lbOpen) {
        if (e.key === "Escape") closeLightbox();
        if (e.key === "ArrowLeft") stepLightbox(-1);
        if (e.key === "ArrowRight") stepLightbox(1);
        return;
      }

      if (e.key === "Escape" && $("#atlasModal").classList.contains("is-open")) closeModal();
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        if (!$("#atlasModal").classList.contains("is-open") || !state.current) return;
        const all = list();
        const i = all.findIndex(function (x) {
          return x.id === state.current.id;
        });
        const next = (i + (e.key === "ArrowRight" ? 1 : -1) + all.length) % all.length;
        openModal(all[next].id);
      }
    });

    /* 支持 landmarks.html?lm=great-wall 与 landmarks.html#great-wall 直接看某一个（v2.6：攻略页「看地标详情」用 #<id>） */
    const hashId = String(location.hash || "").replace(/^#/, "");
    const preset = new URLSearchParams(location.search).get("lm") || (hashId ? decodeURIComponent(hashId) : "");
    if (preset) setTimeout(function () { openModal(preset); }, 200);
  });
})();
