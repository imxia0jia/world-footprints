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
    sort: "default",
    favOnly: false,
    favs: [],
    current: null,
    shots: [],
    lbIndex: 0,
    loadFailed: false
  };

  function lockBody() {
    if (window.WFUI && window.WFUI.lockBody) { try { window.WFUI.lockBody(); } catch (e) {} }
    else document.body.classList.add("is-locked");
  }

  function unlockBody() {
    if (window.WFUI && window.WFUI.unlockBody) { try { window.WFUI.unlockBody(); } catch (e) {} }
    else document.body.classList.remove("is-locked");
  }

  const FAV_KEY = "wf_atlas_favs_v1";
  const CONT_ORDER = ["亚洲", "欧洲", "非洲", "北美洲", "南美洲", "大洋洲", "其他"];

  function loadFavs() {
    let stored = [];
    try {
      const raw = window.localStorage ? window.localStorage.getItem(FAV_KEY) : null;
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) stored = parsed.filter(function (x) { return typeof x === "string" && x; });
    } catch (e) {
      stored = [];
    }
    return stored;
  }

  function persistFavs() {
    try {
      if (window.localStorage) window.localStorage.setItem(FAV_KEY, JSON.stringify(state.favs));
    } catch (e) {
      /* 存储不可用时回退内存态 */
    }
  }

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
    let pages = "—";
    if (!state.loadFailed && window.WFChronicle && typeof window.WFChronicle.pagesOf === "function") {
      try { pages = String(window.WFChronicle.pagesOf(state.rows)); } catch (e) { pages = "—"; }
    }
    $("#figPages").textContent = pages;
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

  /* ================= 收藏 ================= */
  function isFav(id) {
    return state.favs.indexOf(id) !== -1;
  }

  function toggleFav(id) {
    const i = state.favs.indexOf(id);
    if (i === -1) state.favs.push(id);
    else state.favs.splice(i, 1);
    persistFavs();
    renderFavUI();
    renderGrid();
    syncModalFav();
  }

  /* ================= 卡片 ================= */
  function applySort(arr) {
    const indexed = arr.map(function (lm, i) { return { lm: lm, i: i }; });
    if (state.sort === "alpha") {
      indexed.sort(function (a, b) {
        return String(a.lm.en || "").localeCompare(String(b.lm.en || "")) || a.i - b.i;
      });
    } else if (state.sort === "continent") {
      indexed.sort(function (a, b) {
        const ca = CONT_ORDER.indexOf(a.lm.continent);
        const cb = CONT_ORDER.indexOf(b.lm.continent);
        return (ca < 0 ? 99 : ca) - (cb < 0 ? 99 : cb) || a.i - b.i;
      });
    } else if (state.sort === "photos") {
      indexed.sort(function (a, b) {
        return photoCountOf(b.lm.id) - photoCountOf(a.lm.id) || a.i - b.i;
      });
    }
    return indexed.map(function (x) { return x.lm; });
  }

  function filtered() {
    const kw = state.keyword.trim().toLowerCase();
    const base = list().filter(function (lm) {
      if (state.active !== "全部" && lm.continent !== state.active) return false;
      if (state.favOnly && !isFav(lm.id)) return false;
      if (!kw) return true;
      const hay = [lm.name, lm.en, lm.country, lm.continent, lm.spot].join(" ").toLowerCase();
      return hay.indexOf(kw) >= 0;
    });
    return applySort(base);
  }

  function filteredIds() {
    return filtered().map(function (lm) { return lm.id; });
  }

  function setSort(key) {
    if (["default", "continent", "alpha", "photos"].indexOf(key) !== -1) state.sort = key;
    const sortSel = $("#atlasSort");
    if (sortSel) sortSel.value = state.sort;
    renderGrid();
  }

  function setFavOnly(v) {
    state.favOnly = !!v;
    renderFavUI();
    renderGrid();
  }

  function reset() {
    state.keyword = "";
    state.active = "全部";
    state.favOnly = false;
    state.sort = "default";
    const search = $("#atlasSearch");
    if (search) search.value = "";
    const sortSel = $("#atlasSort");
    if (sortSel) sortSel.value = "default";
    renderTabs();
    renderFavUI();
    renderGrid();
  }

  function renderFavUI() {
    const btn = $("#atlasFavOnly");
    const count = $("#atlasFavCount");
    if (btn) {
      btn.setAttribute("aria-pressed", String(state.favOnly));
      btn.classList.toggle("is-on", state.favOnly);
      const star = btn.querySelector(".afo-star");
      if (star) star.textContent = state.favOnly ? "★" : "☆";
    }
    if (count) count.textContent = String(state.favs.length);
  }

  function renderGrid() {
    const grid = $("#atlasGrid");
    if (!grid) return;

    const items = filtered();
    const noneBox = $("#atlasNone");
    if (noneBox) {
      noneBox.hidden = items.length > 0;
      const p = noneBox.querySelector("p");
      if (p) {
        if (state.favOnly && state.favs.length === 0) {
          p.textContent = "还没有收藏的地方——点卡片上的 ☆ 把想去的地方收进来。";
        } else if (state.favOnly) {
          p.textContent = "当前大洲或关键词下没有已收藏的地方，换个筛选，或先收藏一处。";
        } else {
          p.textContent = "没有匹配的地方，换个关键词或大洲试试。";
        }
      }
    }

    grid.innerHTML = items
      .map(function (lm) {
        const n = photoCountOf(lm.id);
        const fav = isFav(lm.id);
        const wb = window.WFWeather && typeof window.WFWeather.badgeOf === "function"
          ? (function () { try { return window.WFWeather.badgeOf(state.rows || [], lm.id); } catch (e) { return null; } })()
          : null;
        return (
          '<div class="atlas-item' + (fav ? " is-fav" : "") + '">' +
          '<button type="button" class="atlas-card" data-lm="' + esc(lm.id) + '" aria-label="打开 ' + esc(lm.name) + " 的详情\">" +
          "<figure>" +
          '<img src="' + esc((window.WFNet && window.WFNet.safeMediaUrl ? window.WFNet.safeMediaUrl(lm.cover) : lm.cover)) + '" alt="' + esc(lm.name) + '" loading="lazy">' +
          '<span class="ac-no">' + noOf(lm) + "</span>" +
          '<span class="ac-stamp">' + esc(lm.stamp) + "</span>" +
          "<figcaption>" +
          "<h3>" + esc(lm.name) + "</h3>" +
          '<span class="ac-en">' + esc(lm.en) + "</span>" +
          '<div class="ac-meta"><span>' + esc(lm.country) + " · " + esc(lm.continent) + "</span>" +
          "<span>已有 <b>" + n + "</b> 张留影</span></div>" +
          "</figcaption></figure></button>" +
          '<button type="button" class="atlas-fav' + (fav ? " is-on" : "") + '" data-fav="' + esc(lm.id) + '"' +
          ' aria-pressed="' + String(fav) + '" aria-label="' + (fav ? "取消收藏" : "收藏") + " " + esc(lm.name) + '">' +
          (fav ? "★" : "☆") + "</button>" +
          '<span class="ac-weather' + (wb ? "" : " is-empty") + '" data-weather="' + esc(wb ? wb.weather : "") + '" aria-hidden="true">' + (wb ? "今日心情：" + esc(wb.icon + " " + wb.weather) : "今日无风，等你来写") + "</span>" +
          '<span class="sr-only">' + esc(wb ? "今日心情：" + wb.weather : "今日无风，等你来写") + "</span>" +
          "</div>"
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
    const wasOpen = box.classList.contains("is-open");
    box.classList.add("is-open");
    box.setAttribute("aria-hidden", "false");
    if (!wasOpen) lockBody();
  }

  function stepLightbox(dir) {
    if (!state.shots.length) return;
    state.lbIndex = (state.lbIndex + dir + state.shots.length) % state.shots.length;
    paintLightbox();
  }

  function closeLightbox() {
    const box = $("#lightbox");
    if (!box.classList.contains("is-open")) return;
    box.classList.remove("is-open");
    box.setAttribute("aria-hidden", "true");
    unlockBody();
  }

  /* ================= 详情 ================= */
  function syncModalFav() {
    const b = $("#amFav");
    if (!b) return;
    if (!state.current) {
      b.setAttribute("aria-pressed", "false");
      b.classList.remove("is-on");
      b.textContent = "☆ 收藏";
      return;
    }
    const f = isFav(state.current.id);
    b.setAttribute("aria-pressed", String(f));
    b.classList.toggle("is-on", f);
    b.textContent = f ? "★ 已收藏" : "☆ 收藏";
  }

  function openModal(id) {
    const lm = list().find(function (x) {
      return x.id === id;
    });
    if (!lm) return;

    state.current = lm;
    syncModalFav();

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
    try { if (window.WFChronicle && typeof window.WFChronicle.show === "function") window.WFChronicle.show(lm, state.rows); } catch (e) {}

    const modal = $("#atlasModal");
    const wasOpen = modal.classList.contains("is-open");
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    if (!wasOpen) lockBody();
  }

  function closeModal() {
    const modal = $("#atlasModal");
    if (!modal.classList.contains("is-open")) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    unlockBody();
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

    state.favs = loadFavs();

    renderFigures();
    renderTabs();
    renderFavUI();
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

    /* 排序 */
    const sortSel = $("#atlasSort");
    if (sortSel) {
      sortSel.addEventListener("change", function () {
        state.sort = sortSel.value;
        renderGrid();
      });
    }

    /* 只看收藏 */
    const favOnlyBtn = $("#atlasFavOnly");
    if (favOnlyBtn) {
      favOnlyBtn.addEventListener("click", function () {
        state.favOnly = !state.favOnly;
        renderFavUI();
        renderGrid();
      });
    }

    $("#atlasReset").addEventListener("click", function () {
      state.keyword = "";
      state.active = "全部";
      state.favOnly = false;
      state.sort = "default";
      if (search) search.value = "";
      if (sortSel) sortSel.value = "default";
      renderTabs();
      renderFavUI();
      renderGrid();
    });

    /* 打开 / 关闭详情；收藏开关只切收藏，不打开详情 */
    $("#atlasGrid").addEventListener("click", function (e) {
      const fav = e.target.closest("[data-fav]");
      if (fav) {
        toggleFav(fav.getAttribute("data-fav"));
        return;
      }
      const card = e.target.closest("[data-lm]");
      if (card) openModal(card.getAttribute("data-lm"));
    });

    /* 详情弹窗里的收藏 */
    const amFav = $("#amFav");
    if (amFav) {
      amFav.addEventListener("click", function () {
        if (state.current) toggleFav(state.current.id);
      });
    }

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

  window.WFAtlas = {
    state: state,
    setSort: setSort,
    setFavOnly: setFavOnly,
    toggleFav: toggleFav,
    isFav: isFav,
    favs: function () { return state.favs.slice(); },
    filtered: filtered,
    filteredIds: filteredIds,
    reset: reset
  };
})();
