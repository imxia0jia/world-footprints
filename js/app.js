/* ============================================================
   交互主程序
   ------------------------------------------------------------
   负责：渲染足迹墙、首屏数字、景点面板、打卡弹窗（地标 / 自由地点）、
        足迹详情 + 评论、灯箱、筛选、滚动动效、提示条
   ============================================================ */
(function () {
  "use strict";

  const LANDMARKS = window.LANDMARKS || [];
  const NICK_KEY = "wf_nickname";

  const MOOD_EMOJI = {
    开心: "😄",
    震撼: "😮",
    平静: "😌",
    想念: "🥹",
    疲惫: "😮‍💨",
    自由: "🕊️"
  };

  function lockBody() {
    if (window.WFUI && window.WFUI.lockBody) { try { window.WFUI.lockBody(); } catch (e) {} }
    else document.body.classList.add("is-locked");
  }

  function unlockBody() {
    if (window.WFUI && window.WFUI.unlockBody) { try { window.WFUI.unlockBody(); } catch (e) {} }
    else document.body.classList.remove("is-locked");
  }

  const state = {
    rows: [],
    comments: [],
    likes: [],
    favs: [],
    follows: [],
    stats: { total: 0, photos: 0, travelers: 0, customPlaces: 0, byLandmark: {} },
    wallFilter: "all",
    activeLandmark: null,
    pendingFile: null,
    pendingIsVideo: false,
    pendingPoster: "",
    pendingPreviewUrl: null,
    mapReady: false,
    currentKind: "landmark",
    mood: "",
    detailId: null,
    detailFresh: false,
    freshStamp: null,
    freshNote: null,
    freshRow: null,
    justAdded: null,
    lightboxItems: [],
    lightboxIndex: 0,
    staleTimer: null,
    freshDefaultHTML: "",
    submitting: false, /* 提交中锁定：禁止关闭 / Esc / 重复提交（老秦 P1-05） */
    fileToken: 0, /* 校验文件时的竞态令牌 */
    pendingDuration: null,
    detailOpener: null, /* 打开详情前的焦点元素，关闭后归还（老秦 P2-12） */
    checkinOpener: null, /* 打开打卡弹窗前焦点 */
    lightboxOpener: null /* 打开灯箱前焦点 */
  };

  const $ = function (sel, root) {
    return (root || document).querySelector(sel);
  };

  /* ================= 身份 ================= */
  function meUser() {
    try {
      return window.WFAuth && window.WFAuth.user ? window.WFAuth.user() : null;
    } catch (err) {
      return null;
    }
  }

  function whoNick() {
    const u = meUser();
    const authNick = u && u.nickname ? String(u.nickname).trim() : "";
    return authNick || (localStorage.getItem(NICK_KEY) || "").trim();
  }

  function needAuth() {
    if (meUser()) return false;
    if (window.WFAuth && window.WFAuth.open) window.WFAuth.open("in");
    return true;
  }

  /* ================= 启动 ================= */
  document.addEventListener("DOMContentLoaded", function () {
    /* 导航、滚动入场等全站在 js/site.js 中统一处理 */
    const df = $("#detailFresh");
    if (df) state.freshDefaultHTML = df.innerHTML;
    bindGlobalClicks();
    bindWallFilters();
    bindContinentTabs();
    bindCheckinForm();
    bindDetail();
    bindKeyboard();

    fillLandmarkSelect();
    renderHeroMarquee();

    const mode = window.WFStore.init();
    renderModeBadge(mode);

    /* 暴露给其它模块（D2 ticker 点击条目 → 复用详情弹层） */
    window.WFApp = { openDetail: openDetail, refresh: refresh, state: state, focusLandmark: focusLandmark, openCheckin: openCheckin };

    /* 订阅登录态变更：会话晚到 / 另一标签页登录退出时，重绘详情、统计与列表（老秦 P1-06） */
    if (window.WFAuth && window.WFAuth.onChange) {
      window.WFAuth.onChange(function () {
        try { renderStats(); } catch (e) {}
        try { renderWall(); } catch (e) {}
        try { renderPicks(); } catch (e) {}
        if (state.detailId) { try { paintDetail(state.detailId); } catch (e) {} }
      });
    }

    if (window.WFMap) initMap();
    refresh({ initial: true });

    /* 支持从其它页面用 index.html#checkin 直接唤起打卡弹窗，可带 ?lm=地标id 预选 */
    function openFromHash() {
      if (location.hash !== "#checkin") return;
      setTimeout(function () {
        const params = new URLSearchParams(location.search);
        const placeId = params.get("place");
        if (placeId && window.WFPlaces && typeof WFPlaces.get === "function") {
          const p = WFPlaces.get(placeId);
          if (p) {
            openCheckin("custom", "custom");
            const nameEl = $("#placeName");
            if (nameEl) nameEl.value = p.name;
            const contEl = $("#customContinent");
            if (contEl) {
              let has = false;
              for (let oi = 0; oi < contEl.options.length; oi++) {
                if (contEl.options[oi].value === p.continent) { has = true; break; }
              }
              if (has) contEl.value = p.continent;
            }
            history.replaceState(null, "", location.pathname);
            return;
          }
        }
        const wonderId = params.get("wonder");
        if (wonderId && window.WFWonders && typeof WFWonders.get === "function") {
          const w = WFWonders.get(wonderId);
          if (w) {
            openCheckin("custom", "custom");
            const nameEl = $("#placeName");
            if (nameEl) nameEl.value = w.name;
            const contEl = $("#customContinent");
            if (contEl) {
              let has = false;
              for (let oi = 0; oi < contEl.options.length; oi++) {
                if (contEl.options[oi].value === w.continent) { has = true; break; }
              }
              if (has) contEl.value = w.continent;
            }
            history.replaceState(null, "", location.pathname);
            return;
          }
        }
        const lm = params.get("lm");
        openCheckin(lm && findLandmark(lm) ? lm : undefined);
        history.replaceState(null, "", location.pathname);
      }, 260);
    }

    openFromHash();
    /* 已经在本页时点顶栏「发布足迹」不会再触发加载，所以也听一下 hash 变化 */
    window.addEventListener("hashchange", openFromHash);
  });

  /* ================= 数据刷新 ================= */
  function initMap() {
    const ok = window.WFMap.init(
      function (lm) {
        state.activeLandmark = lm;
        renderSpotPanel(lm);
      },
      function (group) {
        if (group.items && group.items.length) openDetail(group.items[0].id);
      }
    );
    state.mapReady = ok;
    if (ok) {
      window.WFMap.setCounts(state.stats.byLandmark, customGroups());
      window.WFMap.refreshSize();
    }
  }

  async function refresh(opts) {
    opts = opts || {};
    state.staleTimer = null;
    try {
      state.rows = await window.WFStore.list();
      /* 其余社交数据并行读，任一失败保留旧值，不影响主内容 */
      const social = await Promise.all([
        window.WFStore.allComments().catch(function () { return state.comments || []; }),
        window.WFStore.allLikes().catch(function () { return state.likes || []; }),
        window.WFStore.allFavorites().catch(function () { return state.favs || []; }),
        window.WFStore.allFollows().catch(function () { return state.follows || []; })
      ]);
      state.comments = social[0] || [];
      state.likes = social[1] || [];
      state.favs = social[2] || [];
      state.follows = social[3] || [];
      state.stats = window.WFStore.statsFromRows(state.rows);
    } catch (err) {
      if (!state.rows.length) {
        state.rows = [];
        state.comments = [];
      }
      toast(window.WFNet ? window.WFNet.friendlyError(err, "读取数据") : ("读取数据失败：" + (err.message || "未知错误")));
    }
    scheduleStaleRetry();

    renderStats();
    renderWall();
    renderPicks();
    if (state.activeLandmark) renderSpotPanel(state.activeLandmark);
    if (state.detailId) paintDetail(state.detailId);
    /* v2.3 今日一景 · 世界日历：用同一份 rows 刷新留影人数与本周最热 TOP3（本地演示 / 云端一致，失败不影响主流程） */
    try { if (window.WFDaily && typeof window.WFDaily.update === "function") window.WFDaily.update(state.rows); } catch (e) {}
    /* v3.4 足迹盲盒：用同一份 rows 抽一张陌生人的车票（本地演示 / 云端一致，失败不影响主流程） */
    try { if (window.WFBlindbox && typeof window.WFBlindbox.update === "function") window.WFBlindbox.update(state.rows); } catch (e) {}
    try { if (window.WFWeather && typeof window.WFWeather.update === "function") window.WFWeather.update(state.rows); } catch (e) {}
    /* v3.6 那年今日 · 给一年后的自己：用同一份 rows 匹配同月同日的旧留言（失败不影响主流程） */
    try {
      if (window.WFTimeLetter && typeof window.WFTimeLetter.mountHome === "function") {
        const tlMount = document.getElementById("timeLetterMount");
        if (tlMount) window.WFTimeLetter.mountHome(tlMount, state.rows);
      }
    } catch (e) {}

    if (opts.initial && !state.mapReady) {
      initMap();
    } else if (state.mapReady) {
      window.WFMap.setCounts(state.stats.byLandmark, customGroups());
    }
  }

  /* 云端读失败但用缓存兜底时：提示一次，并 12s 后自动重试 */
  function scheduleStaleRetry() {
    const info = window.WFStore.staleInfo && window.WFStore.staleInfo();
    if (!info) return;
    if (!state._staleShown) {
      state._staleShown = true;
      toast("当前显示的是 " + info.age + " 分钟前的缓存，网络恢复后会自动刷新");
    }
    if (state.staleTimer) clearTimeout(state.staleTimer);
    state.staleTimer = setTimeout(function () {
      if (!window.WFStore.staleInfo || !window.WFStore.staleInfo()) { state._staleShown = false; return; }
      refresh().then(function () {
        if (!window.WFStore.staleInfo()) {
          state._staleShown = false;
          toast("已刷新为最新数据");
        }
      }).catch(function () {});
    }, 12000);
  }

  /* 把同一地点的自由打卡聚合成一个地图点 */
  function customGroups() {
    const bucket = {};
    state.rows.forEach(function (r) {
      if (r.kind !== "custom") return;
      if (typeof r.lat !== "number" || typeof r.lng !== "number") return;

      const key =
        (r.place_name || "未命名地点") + "|" + r.lat.toFixed(2) + "|" + r.lng.toFixed(2);
      if (!bucket[key]) {
        bucket[key] = {
          key: key,
          name: r.place_name || "未命名地点",
          lat: r.lat,
          lng: r.lng,
          continent: r.continent || "其他",
          items: []
        };
      }
      bucket[key].items.push(r);
    });

    const groups = Object.keys(bucket).map(function (k) {
      return bucket[k];
    });

    if (state.mapReady) window.WFMap.setCustomPoints(groups, function (group) {
      if (group.items && group.items.length) openDetail(group.items[0].id);
    });

    return groups;
  }

  /* ================= 首屏统计 ================= */
  function renderStats() {
    const places = LANDMARKS.length + (state.stats.customPlaces || 0);
    countUp($("#statPlaces"), places);
    countUp($("#statPhotos"), state.stats.photos);
    countUp($("#statTravelers"), state.stats.travelers);

    const live = $("#livePins");
    if (live) live.textContent = String(places);
  }

  /* 首屏：把地标与示例照片铺成四条缓慢流动的相册带 */
  function renderHeroMarquee() {
    const rows = ["#mqRowA", "#mqRowB", "#mqRowC", "#mqRowD"].map(function (sel) {
      return $(sel);
    });
    if (rows.some(function (el) { return !el; })) return;

    const pool = LANDMARKS.map(function (l) {
      return l.cover;
    }).concat(["assets/img/rice-field.jpg", "assets/img/hill-night.jpg"]);

    const lists = [
      pool.slice(0, 7),
      pool.slice(4, 11),
      pool.slice(2, 9),
      pool.slice(6).concat(pool.slice(0, 3))
    ];

    function cells(list) {
      return list
        .map(function (src) {
          return '<figure class="mq-item"><img src="' + esc(safeMedia(src)) + '" alt="" loading="lazy"></figure>';
        })
        .join("");
    }

    /* 内容复制一份，配合 translateX(-50%) 实现无缝循环 */
    rows.forEach(function (el, i) {
      el.innerHTML = cells(lists[i]) + cells(lists[i]);
    });
  }

  function countUp(el, target) {
    if (!el) return;
    target = Number(target) || 0;
    if (el.dataset.done === String(target)) return;
    el.dataset.done = String(target);

    const dur = 900;
    const t0 = performance.now();

    function tick(now) {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = String(target);
    }
    requestAnimationFrame(tick);
  }

  /* ================= 地标面板 ================= */
  function findLandmark(id) {
    return LANDMARKS.find(function (x) {
      return x.id === id;
    });
  }

  /* 统一解析一条足迹对应的地点信息 */
  function placeOf(row) {
    if (!row) return { name: "未知地点", sub: "", continent: "其他", cover: "" };
    if (row.kind === "custom") {
      return {
        name: row.place_name || "未命名地点",
        sub: row.continent || "其他",
        continent: row.continent || "其他",
        cover: row.photo_url || ""
      };
    }
    const lm = findLandmark(row.landmark_id);
    if (lm) {
      return { name: lm.name, sub: lm.country, continent: lm.continent, cover: lm.cover };
    }
    return { name: "未知地标", sub: "", continent: "其他", cover: "" };
  }

  function renderSpotPanel(lm) {
    const panel = $("#spotPanel");
    if (!panel || !lm) return;

    const photos = state.rows.filter(function (r) {
      return r.landmark_id === lm.id && r.photo_url;
    });
    const latest = photos.slice(0, 3);

    const gallery = latest.length
      ? latest
          .map(function (r, i) {
            return (
              '<button class="spot-thumb" type="button" data-open-detail="' + esc(r.id) + '">' +
              '<img src="' + esc(safeMedia(r.photo_url)) + '" alt="留影" loading="lazy">' +
              "</button>"
            );
          })
          .join("")
      : '<span class="spot-more">还没有人在这里留下照片</span>';

    panel.innerHTML =
      '<button class="spot-cover" type="button" data-cover="' + esc(lm.id) + '" aria-label="放大看 ' + esc(lm.name) + ' 的照片">' +
      '<img src="' + esc(safeMedia(lm.cover)) + '" alt="' + esc(lm.name) + '">' +
      '<span class="spot-zoom">看大图</span>' +
      '<span class="spot-stamp">' + esc(lm.stamp) + "</span>" +
      "</button>" +
      '<div class="spot-body">' +
      '<div class="spot-title"><h3>' + esc(lm.name) + '</h3>' +
      '<span class="spot-en">' + esc(lm.en) + "</span></div>" +
      '<p class="spot-desc">' + esc(lm.desc) + "</p>" +
      '<div class="spot-meta">' +
      "<div><span>国家 / 大洲</span><strong>" + esc(lm.country) + " · " + esc(lm.continent) + "</strong></div>" +
      "<div><span>坐标</span><strong>" + lm.lat.toFixed(2) + "°, " + lm.lng.toFixed(2) + "°</strong></div>" +
      "<div><span>推荐机位</span><strong>" + esc(lm.spot) + "</strong></div>" +
      "<div><span>最佳时间</span><strong>" + esc(lm.best) + "</strong></div>" +
      "</div>" +
      '<span class="spot-count">已被 <b>' + photos.length + "</b> 位旅人留下脚印</span>" +
      '<div class="spot-gallery">' + gallery +
      (photos.length > 3 ? '<span class="spot-more">+' + (photos.length - 3) + " 张</span>" : "") +
      "</div>" +
      '<div class="spot-actions">' +
      '<button class="btn btn-primary btn-sm" type="button" data-checkin data-place="' + lm.id + '">我在现场</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-gallery="' + lm.id + '">看全部留影</button>' +
      "</div>" +
      "</div>";
  }

  function renderEmptyPanel() {
    const panel = $("#spotPanel");
    if (!panel) return;
    panel.innerHTML =
      '<div class="spot-empty">' +
      '<div class="spot-empty-mark">◎</div>' +
      "<h3>选一个坐标</h3>" +
      "<p>金色光点是三十六座世界级地标，青色光点是大家自己记录的地方——田间、街角、某个只属于自己的角落。点开任意一个，看看这里发生过的抵达。</p>" +
      "</div>";
  }

  /* ================= 足迹墙 ================= */
  function currentFilterRows() {
    const rows = state.rows;
    if (state.wallFilter === "all") return rows;

    if (state.wallFilter === "mine") {
      const nick = localStorage.getItem(NICK_KEY);
      if (!nick) return [];
      return rows.filter(function (r) {
        return r.nickname === nick;
      });
    }

    if (state.wallFilter === "custom") {
      return rows.filter(function (r) {
        return r.kind === "custom";
      });
    }

    return rows.filter(function (r) {
      const p = placeOf(r);
      if (state.wallFilter === "美洲") {
        return p.continent === "北美洲" || p.continent === "南美洲";
      }
      return p.continent === state.wallFilter;
    });
  }

  function commentCountOf(id) {
    return state.comments.filter(function (c) {
      return String(c.footprint_id) === String(id);
    }).length;
  }

  function likeCountOf(id) {
    return state.likes.filter(function (x) {
      return String(x.footprint_id) === String(id);
    }).length;
  }

  function renderWall() {
    const grid = $("#wallGrid");
    const empty = $("#wallEmpty");
    const countEl = $("#wallCount");
    if (!grid) return;

    const rows = currentFilterRows();

    if (countEl) {
      countEl.textContent = state.wallFilter === "all"
        ? "共 " + rows.length + " 张留影"
        : "筛选出 " + rows.length + " 张 / 共 " + state.stats.total + " 张";
    }

    if (!rows.length) {
      grid.innerHTML = "";
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;

    grid.innerHTML = rows
      .map(function (row, i) {
        const p = placeOf(row);
        const src = row.photo_url || p.cover;
        const nick = row.nickname || "匿名旅人";
        const msg = row.message || "";
        const date = formatDate(row.visit_date || row.created_at);
        const cmt = commentCountOf(row.id);

        return (
          '<article class="fp-card' + (String(row.id) === String(state.justAdded) ? " fp-card--new" : "") +
          '" data-open-detail="' + esc(row.id) + '" role="button" tabindex="0" style="animation-delay:' +
          Math.min(i * 45, 420) + 'ms">' +
          '<img src="' + esc(safeMedia(src)) + '" alt="' + esc(p.name) + ' 留影" loading="lazy">' +
          (row.media_type === "video" ? '<span class="fp-vbadge">▶ 视频</span>' : "") +
          '<div class="fp-top">' +
          '<span class="fp-place">' + esc(p.name) + (p.sub ? " · " + esc(p.sub) : "") + "</span>" +
          '<span class="fp-date">' + esc(date) + "</span>" +
          "</div>" +
          '<div class="fp-body">' +
          (msg ? '<p class="fp-msg">' + esc(msg) + "</p>" : "") +
          '<div class="fp-user"><span class="fp-avatar">' + esc(Array.from(nick || "")[0] || "") + "</span>" +
          esc(nick) +
          '<span class="fp-like">♥ ' + likeCountOf(row.id) + "</span>" +
          '<span class="fp-cmt">💬 ' + cmt + "</span>" +
          "</div>" +
          "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  /* ================= 首页精选 ================= */
  function renderPicks() {
    const grid = $("#picksGrid");
    if (!grid) return;

    const rows = state.rows
      .slice()
      .sort(function (a, b) {
        const hot =
          (commentCountOf(b.id) * 2 + likeCountOf(b.id) * 3) -
          (commentCountOf(a.id) * 2 + likeCountOf(a.id) * 3);
        if (hot) return hot;
        return window.WFNet.cmpTime(a.visit_date || a.created_at, b.visit_date || b.created_at, -1);
      })
      .slice(0, 8);

    grid.innerHTML = rows
      .map(function (row, i) {
        const p = placeOf(row);
        const src = row.photo_url || p.cover;
        const nick = row.nickname || "匿名旅人";
        const msg = row.message || "";
        const date = formatDate(row.visit_date || row.created_at);
        const cmt = commentCountOf(row.id);

        return (
          '<article class="fp-card' + (String(row.id) === String(state.justAdded) ? " fp-card--new" : "") +
          '" data-open-detail="' + esc(row.id) + '" role="button" tabindex="0" style="animation-delay:' +
          Math.min(i * 60, 420) + 'ms">' +
          '<img src="' + esc(safeMedia(src)) + '" alt="' + esc(p.name) + ' 留影" loading="lazy">' +
          (row.media_type === "video" ? '<span class="fp-vbadge">▶ 视频</span>' : "") +
          '<div class="fp-top">' +
          '<span class="fp-place">' + esc(p.name) + (p.sub ? " · " + esc(p.sub) : "") + "</span>" +
          '<span class="fp-date">' + esc(date) + "</span>" +
          "</div>" +
          '<div class="fp-body">' +
          (msg ? '<p class="fp-msg">' + esc(msg) + "</p>" : "") +
          '<div class="fp-user"><span class="fp-avatar">' + esc(Array.from(nick || "")[0] || "") + "</span>" +
          esc(nick) +
          '<span class="fp-like">♥ ' + likeCountOf(row.id) + "</span>" +
          '<span class="fp-cmt">💬 ' + cmt + "</span>" +
          "</div>" +
          "</div>" +
          "</article>"
        );
      })
      .join("");

    const note = $("#picksNote");
    if (note && state.stats) {
      note.textContent =
        "全站共 " + state.stats.total + " 张留影 · " + state.stats.travelers + " 位旅人";
    }
  }

  function formatDate(value) {
    if (!value) return "";
    const d = new Date(value);
    if (isNaN(d.getTime())) return String(value).slice(0, 10);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "." + m + "." + day;
  }

  function relTime(value) {
    const d = new Date(value);
    if (isNaN(d.getTime())) return "";
    const diff = Date.now() - d.getTime();
    const min = Math.floor(diff / 60000);
    if (min < 1) return "刚刚";
    if (min < 60) return min + " 分钟前";
    const hour = Math.floor(min / 60);
    if (hour < 24) return hour + " 小时前";
    const day = Math.floor(hour / 24);
    if (day < 7) return day + " 天前";
    return formatDate(value);
  }

  /* ================= 详情 + 评论 ================= */
  function openDetail(id, fresh, opener) {
    const row = state.rows.find(function (r) {
      return String(r.id) === String(id);
    });
    if (!row) return;

    state.detailId = row.id;
    state.detailFresh = !!fresh;
    paintDetail(row.id);

    const modal = $("#detailModal");
    const wasOpen = modal.classList.contains("is-open");
    if (!wasOpen) state.detailOpener = opener || (window.WFUI ? window.WFUI.rememberFocus() : null);
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    if (!wasOpen) lockBody();
    /* 焦点圈定在弹层内，并先把焦点移进弹层（老秦 P2-12）
       弹层用 visibility 过渡显隐，刚加 is-open 的同一帧 focus 可能落空，所以补两次延迟重试 */
    if (window.WFUI) {
      const card = modal.querySelector(".detail-card");
      if (card) window.WFUI.trapFocus(card);
      /* 注意：弹层里第一个 [data-close-detail] 是不可聚焦的遮罩层，要取卡片里的关闭键 */
      const closeBtn = modal.querySelector(".detail-card [data-close-detail]");
      const focusClose = function () {
        if (!modal.classList.contains("is-open") || !closeBtn) return;
        try { closeBtn.focus({ preventScroll: true }); } catch (e) { try { closeBtn.focus(); } catch (e2) {} }
      };
      focusClose();
      setTimeout(focusClose, 80);
      setTimeout(focusClose, 240);
    }

    const nameInput = $("#commentName");
    if (nameInput && !nameInput.value) {
      nameInput.value = localStorage.getItem(NICK_KEY) || "";
    }
  }

  function paintDetail(id) {
    const row = state.rows.find(function (r) {
      return String(r.id) === String(id);
    });
    if (!row) return;

    const p = placeOf(row);
    const img = row.photo_url || p.cover;
    const isVideo = row.media_type === "video" && !!row.video_src;

    const detailImg = $("#detailImg");
    const detailVideo = $("#detailVideo");
    const detailZoom = $("#detailZoom");

    if (isVideo) {
      detailImg.hidden = true;
      detailImg.removeAttribute("src");
      detailVideo.hidden = false;
      detailVideo.poster = safeMedia(row.photo_url || p.cover || "");
      detailVideo.src = safeVideo(row.video_src);
      if (detailZoom) detailZoom.hidden = true;
    } else {
      detailVideo.hidden = true;
      detailVideo.pause();
      detailVideo.removeAttribute("src");
      detailVideo.removeAttribute("poster");
      detailImg.hidden = false;
      detailImg.src = safeMedia(img);
      detailImg.alt = p.name + " 留影";
      if (detailZoom) detailZoom.hidden = !!row.media_type && row.media_type === "video";
    }
    $("#detailTitle").textContent = p.name;
    $("#detailDate").textContent = formatDate(row.visit_date || row.created_at);
    $("#detailAvatar").textContent = Array.from(row.nickname || "匿名旅人")[0] || "";
    $("#detailUser").textContent = row.nickname || "匿名旅人";

    const moodEl = $("#detailMood");
    if (row.mood) {
      moodEl.hidden = false;
      moodEl.textContent = (MOOD_EMOJI[row.mood] || "") + " " + row.mood;
    } else {
      moodEl.hidden = true;
    }

    const msgEl = $("#detailMsg");
    msgEl.textContent = row.message || "（只留了一张照片，没说话）";

    /* v3.8：地标足迹 → 「看这份攻略」直达单站攻略页 guide.html?lm=<地标 id>；自由地点没有攻略，隐藏 */
    const guideEl = $("#detailGuide");
    if (guideEl) {
      const lmGuide = row.kind !== "custom" && row.landmark_id ? findLandmark(row.landmark_id) : null;
      if (lmGuide) {
        guideEl.hidden = false;
        guideEl.setAttribute("href", "guide.html?lm=" + encodeURIComponent(lmGuide.id));
      } else {
        guideEl.hidden = true;
        guideEl.setAttribute("href", "guides.html");
      }
    }

    const freshEl = $("#detailFresh");
    if (freshEl) {
      if (state.detailFresh && state.freshStamp) {
        const fs = state.freshStamp;
        const lm = fs.lm;
        const nick = fs.nick || "";
        const nickEnc = encodeURIComponent(nick);
        let title = "发布完成", sub = "你的这张留影已经钉在地图上了", href = "", linkText = "", seal = "";
        if (fs.type === "new") {
          const totalAll = fs.total || LANDMARKS.length || 36;
          const full = fs.count >= totalAll;
          title = full ? "发布完成 · 最后一枚印章入册" : "发布完成 · 新章入册";
          sub = full
            ? fs.count + " / " + totalAll + " 集章完成，" + nick + " 的世界护照已集满！"
            : lm.name + "「" + lm.stamp + "」已盖进 " + nick + " 的世界护照（" + fs.count + " / " + totalAll + "）";
          href = "passport.html?nick=" + nickEnc + "&stamp=" + encodeURIComponent(lm.id);
          linkText = full ? "去翻开护照 →" : "翻开护照看看 →";
          if (window.WFStamp) seal = window.WFStamp.sealHTML(lm, { on: true, size: "mini", fresh: true });
        } else if (fs.type === "repeat") {
          title = "发布完成 · 第 " + fs.count + " 次留影";
          sub = lm.name + "「" + lm.stamp + "」已经在你护照里了，这次是第 " + fs.count + " 次打卡";
          href = "passport.html?nick=" + nickEnc;
          linkText = "翻开护照看看 →";
          if (window.WFStamp) seal = window.WFStamp.sealHTML(lm, { on: true, size: "mini" });
        } else if (fs.type === "custom") {
          title = "发布完成 · 已收进足迹";
          sub = "自由地点不占护照的 " + (LANDMARKS.length || 36) + " 枚章，但会留在你的足迹地图里";
          href = "me.html?nick=" + nickEnc;
          linkText = "看我的足迹 →";
        } else if (fs.type === "anon") {
          title = "发布完成 · 未署名的留影不入章";
          sub = "署上你的名字，再把这一处盖进你的世界护照";
          href = "passport.html";
          linkText = "翻开世界护照 →";
        }
        let noteHTML = "";
        if (state.freshNote && state.freshNote.lmId) {
          const nt = state.freshNote.text.length > 18 ? state.freshNote.text.slice(0, 18) + "…" : state.freshNote.text;
          noteHTML =
            '<a class="detail-fresh-note" href="landmarks.html#' + encodeURIComponent(state.freshNote.lmId) +
            '">已留给下一位：「' + esc(nt) + "」 · 去图鉴翻翻 →</a>";
        }
        let stampBtn = "";
        if (state.freshRow && String(state.freshRow.id) === String(row.id) && window.WFStamps) {
          stampBtn = '<button class="detail-fresh-stamp" type="button" data-ws-open="' + esc(row.id) + '">领取这张邮票 →</button>';
        }
        freshEl.innerHTML =
          '<span class="detail-fresh-mark">✓</span>' + seal +
          "<span><strong>" + esc(title) + "</strong><em>" + esc(sub) + "</em>" + noteHTML + "</span>" +
          stampBtn +
          (href ? '<a class="detail-fresh-link" href="' + href + '">' + esc(linkText) + "</a>" : "");
        freshEl.hidden = false;
      } else {
        freshEl.innerHTML = state.freshDefaultHTML;
        freshEl.hidden = !state.detailFresh;
      }
    }

    paintDetailActs(row);
    renderComments(id);
  }

  function paintDetailActs(row) {
    const likeBtn = $("#detailLike");
    if (!likeBtn) return;

    const n = whoNick();
    const fid = String(row.id);
    const likes = state.likes.filter(function (x) {
      return String(x.footprint_id) === fid;
    });
    const liked = !!n && likes.some(function (x) { return x.nickname === n; });
    const saved = !!n && state.favs.some(function (x) {
      return String(x.footprint_id) === fid && x.nickname === n;
    });

    likeBtn.classList.toggle("is-on", liked);
    likeBtn.setAttribute("aria-pressed", liked ? "true" : "false");
    likeBtn.querySelector("i").textContent = liked ? "♥" : "♡";
    const num = $("#detailLikeNum");
    if (num) num.textContent = String(likes.length);

    const favBtn = $("#detailFav");
    if (favBtn) {
      favBtn.classList.toggle("is-on", saved);
      favBtn.setAttribute("aria-pressed", saved ? "true" : "false");
      favBtn.querySelector("i").textContent = saved ? "★" : "☆";
    }

    const delBtn = $("#detailDel");
    if (delBtn) {
      const u = meUser();
      const mine =
        !!n &&
        (String(row.nickname || "").trim() === n ||
          (!!u && !!row.owner_id && String(row.owner_id) === String(u.id)));
      delBtn.hidden = !mine;
    }
  }

  function renderComments(id) {
    const list = $("#commentList");
    const countEl = $("#commentCount");
    if (!list) return;

    const items = state.comments
      .filter(function (c) {
        return String(c.footprint_id) === String(id);
      })
      .sort(function (a, b) {
        return window.WFNet.cmpTime(a.created_at, b.created_at, 1);
      });

    if (countEl) countEl.textContent = String(items.length);

    if (!items.length) {
      list.innerHTML = '<p class="comment-empty">还没有人评论，来说第一句吧。</p>';
      return;
    }

    list.innerHTML = items
      .map(function (c) {
        const nick = c.nickname || "匿名旅人";
        const mine = whoNick() && nick === whoNick();
        return (
          '<div class="comment-item">' +
          '<span class="comment-avatar">' + esc(Array.from(nick || "")[0] || "") + "</span>" +
          '<div class="comment-main">' +
          '<div class="comment-meta"><b>' + esc(nick) + "</b><span>" + esc(relTime(c.created_at)) + "</span>" +
          (mine ? '<button class="comment-del" type="button" data-cmt-del="' + esc(c.id) + '">删除</button>' : "") +
          "</div>" +
          '<p class="comment-text">' + esc(c.content) + "</p>" +
          "</div>" +
          "</div>"
        );
      })
      .join("");

    list.scrollTop = list.scrollHeight;
  }

  function closeDetail() {
    const modal = $("#detailModal");
    if (!modal) return;
    const wasOpen = modal.classList.contains("is-open");
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    state.detailId = null;
    state.detailFresh = false;
    const dv = $("#detailVideo");
    if (dv) {
      dv.pause();
      dv.removeAttribute("src");
    }
    const freshEl = $("#detailFresh");
    if (freshEl) {
      freshEl.hidden = true;
      freshEl.innerHTML = state.freshDefaultHTML;
    }
    state.freshStamp = null;
    state.freshRow = null;
    if (wasOpen) unlockBody();
    /* 关闭后焦点还给触发按钮（老秦 P2-12） */
    if (window.WFUI) window.WFUI.restoreFocus(state.detailOpener);
    state.detailOpener = null;
  }

  function bindDetail() {
    const form = $("#commentForm");
    if (!form) return;

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!state.detailId) return;
      /* 未登录先拦：弹登录框，不发起写入（找茬 P1-2 / 老秦 P0-01） */
      if (needAuth()) return;

      const input = $("#commentInput");
      const nameInput = $("#commentName");
      const btn = $("#commentSubmit");
      const content = (input.value || "").trim();

      if (!content) {
        input.focus();
        return;
      }

      btn.disabled = true;
      const origLabel = btn.textContent;
      btn.textContent = "发布中…";
      const u = meUser();
      try {
        const nickname = u && u.nickname ? String(u.nickname).trim() : ((nameInput.value || "").trim() || "匿名旅人");
        const row = await window.WFStore.addComment({
          footprint_id: state.detailId,
          nickname: nickname,
          content: content,
          owner_id: u && u.id ? String(u.id) : null,
          client_id: window.WFNet ? window.WFNet.genId() : "c-" + Date.now()
        });
        localStorage.setItem(NICK_KEY, nickname);

        if (!state.comments.some(function (c) { return String(c.id) === String(row.id); })) {
          state.comments.push(row);
        }
        renderComments(state.detailId);
        renderWall();
        input.value = "";
        toast("评论已发布");
      } catch (err) {
        toast(window.WFNet ? window.WFNet.friendlyError(err, "评论") : (err.message || "评论失败，稍后再试"));
      } finally {
        btn.disabled = false;
        btn.textContent = origLabel;
      }
    });

    const zoom = $("#detailZoom");
    if (zoom) {
      zoom.addEventListener("click", function () {
        const row = state.rows.find(function (r) {
          return String(r.id) === String(state.detailId);
        });
        if (!row) return;
        const p = placeOf(row);
        openLightbox(
          [{
            src: row.photo_url || p.cover,
            place: p.name,
            msg: row.message,
            user: row.nickname || "匿名旅人",
            date: formatDate(row.visit_date || row.created_at)
          }],
          0
        );
      });
    }

    bindDetailActs();
  }

  /* 详情里的 赞 / 收藏 / 删除 */
  function bindDetailActs() {
    const likeBtn = $("#detailLike");
    if (likeBtn) {
      likeBtn.addEventListener("click", async function () {
        if (!state.detailId || needAuth()) return;
        const myNick = whoNick();
        const fid = String(state.detailId);
        const liked = state.likes.some(function (x) { return String(x.footprint_id) === fid && x.nickname === myNick; });
        likeBtn.disabled = true;
        try {
          const want = !liked;
          /* 乐观更新 */
          if (want) {
            state.likes.push({ id: "tmp-" + Date.now(), footprint_id: fid, nickname: myNick });
          } else {
            state.likes = state.likes.filter(function (x) { return !(String(x.footprint_id) === fid && x.nickname === myNick); });
          }
          paintDetail(state.detailId);
          const res = await window.WFStore.setLike(state.detailId, myNick, want);
          toast(res.liked ? "点了个赞" : "取消点赞");
          await reloadSocial();
        } catch (err) {
          await reloadSocial();
          toast(window.WFNet ? window.WFNet.friendlyError(err, "点赞") : (err.message || "点赞没成功"));
        } finally {
          likeBtn.disabled = false;
          if (state.detailId) paintDetail(state.detailId);
        }
      });
    }

    const favBtn = $("#detailFav");
    if (favBtn) {
      favBtn.addEventListener("click", async function () {
        if (!state.detailId || needAuth()) return;
        const myNick = whoNick();
        const fid = String(state.detailId);
        const saved0 = state.favs.some(function (x) { return String(x.footprint_id) === fid && x.nickname === myNick; });
        favBtn.disabled = true;
        try {
          const want = !saved0;
          if (want) {
            state.favs.push({ id: "tmp-f-" + Date.now(), footprint_id: fid, nickname: myNick });
          } else {
            state.favs = state.favs.filter(function (x) { return !(String(x.footprint_id) === fid && x.nickname === myNick); });
          }
          paintDetail(state.detailId);
          const res = await window.WFStore.setFavorite(state.detailId, myNick, want);
          toast(res.saved ? "已收进收藏" : "取消收藏");
          await reloadSocial();
        } catch (err) {
          await reloadSocial();
          toast(window.WFNet ? window.WFNet.friendlyError(err, "收藏") : (err.message || "收藏没成功"));
        } finally {
          favBtn.disabled = false;
          if (state.detailId) paintDetail(state.detailId);
        }
      });
    }

    const delBtn = $("#detailDel");
    if (delBtn) {
      delBtn.addEventListener("click", async function () {
        if (!state.detailId) return;
        const row = state.rows.find(function (r) {
          return String(r.id) === String(state.detailId);
        });
        if (!row) return;
        if (needAuth()) return;
        const p = placeOf(row);
        if (!window.confirm("删掉「" + p.name + "」这条足迹？照片、评论、点赞都会一起清掉，删了收不回来。")) return;

        delBtn.disabled = true;
        try {
          const u = meUser();
          await window.WFStore.removeFootprint(row.id, {
            nickname: whoNick(),
            id: u && u.id ? String(u.id) : "",
            row: row
          });
          closeDetail();
          await refresh();
          toast("那条足迹已经删掉了");
        } catch (err) {
          toast(window.WFNet ? window.WFNet.friendlyError(err, "删除") : (err.message || "删除失败"));
        } finally {
          delBtn.disabled = false;
        }
      });
    }
  }

  /* 删掉自己在详情里发的评论 */
  async function removeOwnComment(id) {
    if (!window.confirm("删掉这条评论？")) return;
    try {
      await window.WFStore.removeComment(id, { nickname: whoNick() });
      state.comments = state.comments.filter(function (c) {
        return String(c.id) !== String(id);
      });
      if (state.detailId) {
        renderComments(state.detailId);
        paintDetail(state.detailId);
      }
      renderWall();
      toast("评论已删除");
    } catch (err) {
      toast(err.message || "删除失败");
    }
  }

  async function reloadSocial() {    try {
      state.likes = await window.WFStore.allLikes();
      state.favs = await window.WFStore.allFavorites();
      state.follows = await window.WFStore.allFollows();
    } catch (err) {
      /* 社交数据读失败不影响主流程 */
    }
  }

  /* ================= 打卡弹窗 ================= */
  function fillLandmarkSelect() {
    const sel = $("#landmarkSelect");
    if (!sel) return;
    sel.innerHTML = LANDMARKS.map(function (lm) {
      return (
        '<option value="' + lm.id + '">' + esc(lm.name) + " · " + esc(lm.country) +
        "（" + esc(lm.continent) + "）</option>"
      );
    }).join("");
  }

  function openCheckin(placeId, kind) {
    const modal = $("#checkinModal");
    if (!modal) return;
    /* v2 方案 A：未登录不能发布（先弹登录框） */
    if (!meUser()) {
      needAuth();
      return;
    }

    setKind(kind === "custom" || placeId === "custom" ? "custom" : "landmark");

    const sel = $("#landmarkSelect");
    if (placeId && placeId !== "custom" && findLandmark(placeId) && sel) {
      sel.value = placeId;
    } else if (sel && !sel.value) {
      sel.value = LANDMARKS[0] && LANDMARKS[0].id;
    }

    const nick = $("#nickname");
    if (nick && !nick.value) nick.value = localStorage.getItem(NICK_KEY) || "";

    const dateInput = $("#visitDate");
    if (dateInput && !dateInput.value) {
      dateInput.value = new Date().toISOString().slice(0, 10);
    }

    const wasOpen = modal.classList.contains("is-open");
    if (!wasOpen && window.WFUI) state.checkinOpener = window.WFUI.rememberFocus();
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    if (!wasOpen) lockBody();
    if (window.WFUI) {
      const card = modal.querySelector(".modal-card");
      if (card) window.WFUI.trapFocus(card);
    }
    setFormNote("照片会压缩后保存，仅用于这个展示页面。", false);

    if (state.currentKind === "custom") {
      window.WFMap.initPicker(function (coord) {
        const label = $("#coordLabel");
        if (label) label.textContent = coord.lat + "°, " + coord.lng + "°";
      });
    }

    setTimeout(function () {
      const focusEl = state.currentKind === "custom" ? $("#placeName") : sel;
      if (focusEl) focusEl.focus();
    }, 260);
  }

  function closeCheckin(force) {
    const modal = $("#checkinModal");
    if (!modal) return;
    /* 提交中禁止关闭（老秦 P1-05 / PRD v2 §3.4 ⑤） */
    if (state.submitting && !force) {
      setFormNote("正在上传，完成后会自动打开", false);
      return;
    }
    const wasOpen = modal.classList.contains("is-open");
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    /* 关闭时释放预览 objectURL、清空选点（老秦 P2-14） */
    try { resetPhoto(true); } catch (e) {}
    try { if (window.WFMap && window.WFMap.clearPick) window.WFMap.clearPick(); } catch (e) {}
    if (wasOpen) unlockBody();
    /* 关闭后焦点还给「发布足迹 / 去打卡」等触发按钮（老秦 P2-12） */
    if (window.WFUI) window.WFUI.restoreFocus(state.checkinOpener);
    state.checkinOpener = null;
  }

  function setKind(kind) {
    state.currentKind = kind;

    const wrap = $("#kindSwitch");
    if (wrap) {
      wrap.querySelectorAll(".kind-btn").forEach(function (btn) {
        const active = btn.getAttribute("data-kind") === kind;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
        btn.setAttribute("tabindex", active ? "0" : "-1"); /* roving tabindex（老秦 P2-13） */
      });
    }

    document.querySelectorAll(".kind-pane").forEach(function (pane) {
      pane.hidden = pane.getAttribute("data-pane") !== kind;
    });

    if (kind === "custom") {
      window.WFMap.initPicker(function (coord) {
        const label = $("#coordLabel");
        if (label) label.textContent = coord.lat + "°, " + coord.lng + "°";
      });
      window.WFMap.refreshPicker();
    }
  }

  function bindCheckinForm() {
    const form = $("#checkinForm");
    const uploader = $("#uploader");
    const input = $("#photoInput");
    const clearBtn = $("#uploaderClear");
    const msg = $("#message");
    const msgCount = $("#msgCount");
    const kindSwitch = $("#kindSwitch");
    const moodRow = $("#moodRow");

    if (kindSwitch) {
      kindSwitch.addEventListener("click", function (e) {
        const btn = e.target.closest("[data-kind]");
        if (!btn) return;
        setKind(btn.getAttribute("data-kind"));
      });
      /* 方向键 / Home / End 切换打卡类型（老秦 P2-13） */
      kindSwitch.addEventListener("keydown", function (e) {
        const target = rovingTarget(kindSwitch, ".kind-btn", e);
        if (!target) return;
        e.preventDefault();
        target.focus();
        setKind(target.getAttribute("data-kind"));
      });
      /* 初始 roving tabindex */
      const cur = state.currentKind || "landmark";
      kindSwitch.querySelectorAll(".kind-btn").forEach(function (btn) {
        const on = btn.getAttribute("data-kind") === cur;
        btn.setAttribute("aria-selected", on ? "true" : "false");
        btn.setAttribute("tabindex", on ? "0" : "-1");
      });
    }

    if (moodRow) {
      moodRow.addEventListener("click", function (e) {
        const btn = e.target.closest("[data-mood]");
        if (!btn) return;
        const value = btn.getAttribute("data-mood");
        if (state.mood === value) {
          state.mood = "";
          btn.classList.remove("is-active");
        } else {
          state.mood = value;
          moodRow.querySelectorAll(".mood").forEach(function (m) {
            m.classList.toggle("is-active", m === btn);
          });
        }
      });
    }

    if (uploader && input) {
      uploader.addEventListener("click", function (e) {
        if (e.target === clearBtn) return;
        input.click();
      });
      uploader.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          input.click();
        }
      });
      input.addEventListener("change", function () {
        if (input.files && input.files[0]) handleFile(input.files[0]);
      });

      ["dragenter", "dragover"].forEach(function (ev) {
        uploader.addEventListener(ev, function (e) {
          e.preventDefault();
          uploader.classList.add("is-drag");
        });
      });
      ["dragleave", "drop"].forEach(function (ev) {
        uploader.addEventListener(ev, function (e) {
          e.preventDefault();
          uploader.classList.remove("is-drag");
        });
      });
      uploader.addEventListener("drop", function (e) {
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (file) handleFile(file);
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        resetPhoto();
      });
    }

    if (msg && msgCount) {
      msg.addEventListener("input", function () {
        msgCount.textContent = msg.value.length + " / 80";
      });
    }

    if (form) form.addEventListener("submit", onSubmit);
  }

  /* ① 魔数：读文件前 12 字节判断真实类型（PRD v2 §3.4：改后缀名也能识破） */
  async function sniffMime(file) {
    try {
      const buf = new Uint8Array(await file.slice(0, 12).arrayBuffer());
      if (buf.length < 12) return "";
      const hex = Array.from(buf).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
      if (hex.startsWith("ffd8ff")) return "image/jpeg";
      if (hex.startsWith("89504e47")) return "image/png";
      if (hex.startsWith("47494638")) return "image/gif";
      if (hex.startsWith("52494646") && hex.slice(16, 24) === "57454250") return "image/webp"; /* RIFF....WEBP */
      if (hex.slice(8, 16) === "66747970") return "video/mp4"; /* ....ftyp（mp4 / mov 共用） */
      if (hex.startsWith("1a45dfa3")) return "video/webm";
      return "";
    } catch (e) {
      return "";
    }
  }

  /* ② 视频时长：用 <video> 读 metadata，时长读不到时返回 null（不阻断） */
  function probeVideoDuration(file) {
    return new Promise(function (resolve) {
      const url = URL.createObjectURL(file);
      const v = document.createElement("video");
      let done = false;
      const fin = function (d) {
        if (done) return;
        done = true;
        try { v.removeAttribute("src"); } catch (e) {}
        URL.revokeObjectURL(url);
        resolve(d);
      };
      v.preload = "metadata";
      v.muted = true;
      v.onloadedmetadata = function () { fin(isFinite(v.duration) && v.duration > 0 ? v.duration : null); };
      v.onerror = function () { fin(null); };
      setTimeout(function () { fin(null); }, 6000);
      v.src = url;
    });
  }

  async function handleFile(file) {
    if (!file) return;
    const token = ++state.fileToken;
    const isVideo = /^video\//.test(file.type);
    if (!isVideo && !/^image\//.test(file.type)) {
      setFormNote("请选择图片或视频文件（JPG / PNG / MP4）", true);
      return;
    }
    if (isVideo && file.size > 40 * 1024 * 1024) {
      setFormNote("视频请控制在 40MB 以内（手机拍的一分钟以内短片就够）", true);
      return;
    }
    if (!isVideo && file.size > 20 * 1024 * 1024) {
      setFormNote("照片有点大，请选择 20MB 以内的图片", true);
      return;
    }

    /* 魔数校验：文件内容必须真的是它声称的图片 / 视频类型 */
    setFormNote("正在检查文件…", false);
    const real = await sniffMime(file);
    if (token !== state.fileToken) return;
    const okImage = isVideo ? false : (/^image\//.test(real) && (real === "image/gif" ? /^image\/gif$/.test(file.type) : true));
    const okVideo = isVideo ? (/^video\//.test(real) && (real === "video/webm" ? /^video\/webm/.test(file.type) : /mp4|quicktime|x-m4v|3gpp/.test(file.type))) : false;
    if (!okImage && !okVideo) {
      setFormNote("这个文件的内容不是图片或视频（只改后缀名是不行的），换一张真实拍的照片或视频吧", true);
      return;
    }

    /* 视频时长校验：≤ 60 秒（PRD v2 §3.4） */
    let duration = null;
    if (isVideo) {
      setFormNote("正在读取视频时长…", false);
      duration = await probeVideoDuration(file);
      if (token !== state.fileToken) return;
      if (duration != null && duration > 60.5) {
        setFormNote("视频最长 60 秒，现在这段约 " + Math.round(duration) + " 秒，剪短一点再传吧", true);
        return;
      }
    }

    resetPhoto(true);
    state.pendingFile = file;
    state.pendingIsVideo = isVideo;
    state.pendingPoster = "";
    state.pendingDuration = duration;

    if (state.pendingPreviewUrl) URL.revokeObjectURL(state.pendingPreviewUrl);
    state.pendingPreviewUrl = URL.createObjectURL(file);

    const preview = $("#uploaderPreview");
    const video = $("#uploaderVideo");
    const emptyBox = $("#uploaderEmpty");
    const clearBtn = $("#uploaderClear");

    if (isVideo) {
      if (preview) {
        preview.hidden = true;
        preview.removeAttribute("src");
      }
      if (video) {
        video.src = state.pendingPreviewUrl;
        video.hidden = false;
      }
      if (emptyBox) emptyBox.hidden = true;
      if (clearBtn) clearBtn.hidden = false;
      setFormNote("视频已就绪" + (duration ? "（约 " + Math.round(duration) + " 秒）" : "") + "，提交时会自动截一张封面。", false);
      /* 抓首帧当封面，失败也不影响发布：截帧失败时用一张纯色占位封面兜底（老秦 P2-15） */
      grabPoster(file).then(function (dataUrl) {
        if (state.pendingFile === file) state.pendingPoster = dataUrl || makeFallbackPoster();
      });
      return;
    }

    if (video) {
      video.hidden = true;
      video.removeAttribute("src");
    }
    if (preview) {
      preview.src = state.pendingPreviewUrl;
      preview.hidden = false;
    }
    if (emptyBox) emptyBox.hidden = true;
    if (clearBtn) clearBtn.hidden = false;
    setFormNote("照片已就绪，提交后会压缩上传。", false);
  }

  /* 视频截帧失败时的兜底封面：暖棕渐变 + 播放三角（老秦 P2-15） */
  function makeFallbackPoster() {
    try {
      const c = document.createElement("canvas");
      c.width = 720;
      c.height = 405;
      const ctx = c.getContext("2d");
      if (!ctx) return "";
      const g = ctx.createLinearGradient(0, 0, 720, 405);
      g.addColorStop(0, "#3f3a33");
      g.addColorStop(1, "#6b5c45");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 720, 405);
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.beginPath();
      ctx.moveTo(330, 162);
      ctx.lineTo(330, 242);
      ctx.lineTo(402, 202);
      ctx.closePath();
      ctx.fill();
      return c.toDataURL("image/jpeg", 0.8);
    } catch (e) {
      return "";
    }
  }

  /* 用 canvas 截视频前段一帧：0.2s 下限 / 时长 20% / 1.5s 上限，缩到 720 宽当封面 */
  function grabPoster(file) {
    return new Promise(function (resolve) {
      const url = URL.createObjectURL(file);
      const v = document.createElement("video");
      let settled = false;
      const finish = function (dataUrl) {
        if (settled) return;
        settled = true;
        URL.revokeObjectURL(url);
        resolve(dataUrl || "");
      };

      v.preload = "auto";
      v.muted = true;
      v.playsInline = true;

      const draw = function () {
        try {
          const w = 720;
          const ratio = v.videoHeight && v.videoWidth ? v.videoHeight / v.videoWidth : 9 / 16;
          const h = Math.round(w * ratio) || 405;
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(v, 0, 0, w, h);

          /* 抓到的要是黑屏/纯色（有些浏览器首帧还没解码），就当没抓到 */
          let min = 255;
          let max = 0;
          const data = ctx.getImageData(0, 0, w, h).data;
          for (let y = 0; y < h; y += 12) {
            for (let x = 0; x < w; x += 12) {
              const i = (y * w + x) * 4;
              const lum = (data[i] * 299 + data[i + 1] * 587 + data[i + 2] * 114) / 1000;
              if (lum < min) min = lum;
              if (lum > max) max = lum;
            }
          }
          if (max - min < 12) {
            finish("");
            return;
          }
          finish(canvas.toDataURL("image/jpeg", 0.82));
        } catch (err) {
          finish("");
        }
      };

      const seekToFrame = function () {
        const dur = isFinite(v.duration) && v.duration > 0 ? v.duration : 1;
        const target = Math.min(Math.max(0.2, dur * 0.2), 1.5);
        try {
          v.currentTime = target;
          if (Math.abs(v.currentTime - target) < 0.01 && v.readyState >= 2) draw();
        } catch (err) {
          finish("");
        }
      };

      v.ondurationchange = function () {
        if (v.readyState >= 1) seekToFrame();
      };
      v.onloadeddata = function () {
        if (!v._sought) {
          v._sought = true;
          seekToFrame();
        }
      };
      v.onseeked = draw;
      v.onerror = function () {
        finish("");
      };
      setTimeout(function () {
        finish("");
      }, 8000);
      v.src = url;
    });
  }

  function resetPhoto(silent) {
    state.pendingFile = null;
    state.pendingIsVideo = false;
    state.pendingPoster = "";
    state.pendingDuration = null;
    /* 让还在异步校验中的 handleFile 失效（避免清空后旧文件又落回来） */
    state.fileToken = (state.fileToken || 0) + 1;
    if (state.pendingPreviewUrl) {
      URL.revokeObjectURL(state.pendingPreviewUrl);
      state.pendingPreviewUrl = null;
    }
    const preview = $("#uploaderPreview");
    const video = $("#uploaderVideo");
    const emptyBox = $("#uploaderEmpty");
    const clearBtn = $("#uploaderClear");
    const input = $("#photoInput");

    if (preview) {
      preview.hidden = true;
      preview.removeAttribute("src");
    }
    if (video) {
      video.hidden = true;
      video.pause();
      video.removeAttribute("src");
    }
    if (emptyBox) emptyBox.hidden = false;
    if (clearBtn) clearBtn.hidden = true;
    if (input) input.value = "";
    if (!silent) setFormNote("照片或视频会压缩后保存，仅用于这个展示页面。", false);
  }

  async function onSubmit(e) {
    e.preventDefault();
    /* 提交中锁定：忽略重复提交（老秦 P1-05） */
    if (state.submitting) return;
    if (!meUser()) {
      needAuth();
      setFormNote("登录后才能发布足迹，发完还能盖进你的世界护照", true);
      return;
    }

    const sel = $("#landmarkSelect");
    const placeName = $("#placeName");
    const continentSel = $("#customContinent");
    const nickInput = $("#nickname");
    const msgInput = $("#message");
    const dateInput = $("#visitDate");
    const btn = $("#submitBtn");
    const isCustom = state.currentKind === "custom";

    if (isCustom) {
      if (!(placeName.value || "").trim()) {
        setFormNote("给你的地点起个名字吧", true);
        placeName.focus();
        return;
      }
    } else if (!sel || !sel.value) {
      setFormNote("请先选择要打卡的地标", true);
      return;
    }

    if (!state.pendingFile) {
      setFormNote("请先选一张你在现场拍的照片，或者一段视频", true);
      return;
    }

    const pick = window.WFMap.getPick();
    const payload = {
      kind: isCustom ? "custom" : "landmark",
      landmark_id: isCustom ? "custom" : sel.value,
      place_name: isCustom ? placeName.value : null,
      continent: isCustom
        ? continentSel.value
        : (findLandmark(sel.value) || {}).continent,
      lat: isCustom && pick ? pick.lat : null,
      lng: isCustom && pick ? pick.lng : null,
      mood: state.mood || null,
      nickname: nickInput ? nickInput.value : "",
      message: msgInput ? msgInput.value : "",
      visit_date: dateInput ? dateInput.value : "",
      owner_id: (function () {
        const u = meUser();
        return u && u.id ? String(u.id) : null;
      })(),
      client_id: window.WFNet ? window.WFNet.genId() : undefined
    };

    /* 发布前先算一遍「盖这枚章之前」的护照状态（用于四分支提示条） */
    const nickNow = String(payload.nickname || "").trim() || "匿名旅人";
    const anonymous = nickNow === "匿名旅人";
    const isLm = !isCustom && !anonymous && window.WFStamp && window.WFStamp.isCollectible(payload);
    const lmObj = isLm ? findLandmark(payload.landmark_id) : null;
    const beforePP = isLm ? window.WFStamp.collect(state.rows, nickNow) : null;
    const prevRec = beforePP && beforePP.stamps.get(payload.landmark_id);

    btn.disabled = true;
    if (!btn.dataset.baseLabel) btn.dataset.baseLabel = (btn.textContent || "").trim() || "发布";
    const original = btn.dataset.baseLabel;
    state.submitting = true;
    /* 分步进度：压缩 → 上传 → 入库（老秦 P2-15） */
    const cloudMode = !!(window.WFStore.isCloud && window.WFStore.isCloud());
    const stageUI = function (stage) {
      if (stage === "compress") {
        btn.textContent = "正在压缩…";
        setFormNote(cloudMode ? "第 1/3 步 · 正在压缩照片…" : (state.pendingIsVideo ? "第 1/3 步 · 正在准备视频…" : "第 1/3 步 · 正在压缩照片…"), false);
      } else if (stage === "upload") {
        btn.textContent = state.pendingIsVideo ? (cloudMode ? "正在上传视频…" : "正在保存视频…") : (cloudMode ? "正在上传…" : "正在保存…");
        setFormNote(cloudMode ? (state.pendingIsVideo ? "第 2/3 步 · 正在上传视频…" : "第 2/3 步 · 正在上传照片…") : (state.pendingIsVideo ? "第 2/3 步 · 正在保存视频到本地…" : "第 2/3 步 · 正在保存照片到本地…"), false);
      } else if (stage === "insert") {
        btn.textContent = "正在入库…";
        setFormNote(cloudMode ? "第 3/3 步 · 正在写入足迹记录…" : "第 3/3 步 · 正在写入本地记录…", false);
      }
    };
    btn.textContent = "正在准备…";
    const closeBtn = document.querySelector("#checkinModal [data-close-modal]");
    if (closeBtn) { closeBtn.setAttribute("aria-disabled", "true"); closeBtn.disabled = true; }
    let failed = false;

    try {
      if (state.pendingIsVideo && !state.pendingPoster) state.pendingPoster = makeFallbackPoster();
      const newRow = await window.WFStore.add(payload, state.pendingFile, {
        isVideo: state.pendingIsVideo,
        poster: state.pendingPoster,
        clientId: payload.client_id,
        onStage: stageUI
      });
      state.freshRow = newRow || null;
      const savedNick = (payload.nickname || "").trim();
      if (savedNick) localStorage.setItem(NICK_KEY, savedNick);

      const noteText = String(payload.message || "").trim();
      const noteLm = isCustom ? null : findLandmark(payload.landmark_id);
      state.freshNote = noteLm && noteText ? { text: noteText, lmId: noteLm.id } : null;

      /* 四分支：新章 / 重复 / 自由地点 / 匿名 */
      if (anonymous) {
        state.freshStamp = { type: "anon", lm: lmObj, nick: "匿名旅人" };
      } else if (isCustom) {
        state.freshStamp = { type: "custom", lm: null, nick: nickNow };
      } else if (isLm && lmObj) {
        const prevCount = prevRec ? prevRec.count : 0;
        if (prevCount === 0) {
          state.freshStamp = { type: "new", lm: lmObj, nick: nickNow, count: (beforePP ? beforePP.count : 0) + 1, total: (beforePP && beforePP.total) || LANDMARKS.length || 36 };
        } else {
          state.freshStamp = { type: "repeat", lm: lmObj, nick: nickNow, count: prevCount + 1 };
        }
      } else {
        state.freshStamp = null;
      }

      resetPhoto(true);
      if (msgInput) msgInput.value = "";
      if (placeName) placeName.value = "";
      if ($("#msgCount")) $("#msgCount").textContent = "0 / 80";
      if ($("#coordLabel")) $("#coordLabel").textContent = "可选，不选则只进足迹墙";
      state.mood = "";
      document.querySelectorAll("#moodRow .mood").forEach(function (m) {
        m.classList.remove("is-active");
      });
      window.WFMap.clearPick();

      closeCheckin(true);

      state.wallFilter = "all";
      syncChips("wallFilters", "data-filter", "all");

      await refresh();

      if (newRow) {
        /* D2：通知「此刻世界」滚动条即时刷新 */
        try { window.dispatchEvent(new CustomEvent("wf:footprint", { detail: { id: newRow.id } })); } catch (e) {}
        /* 把页面直接带到足迹墙，高亮刚发布的那一张，并弹出发布完成 */
        state.justAdded = newRow.id;
        renderWall();
        renderPicks();

        const wall = $("#picks");
        if (wall) {
          const html = document.documentElement;
          const prevBehavior = html.style.scrollBehavior;
          html.style.scrollBehavior = "auto";
          window.scrollTo(0, Math.max(0, wall.offsetTop - 72));
          html.style.scrollBehavior = prevBehavior;
        }

        if (newRow.kind !== "custom" && newRow.landmark_id) {
          window.WFMap.select(newRow.landmark_id, { fly: true });
        }

        /* “发布完成”由详情弹窗顶部的提示条呈现，不再叠一条 toast */
        setTimeout(function () {
          openDetail(newRow.id, true);
        }, 220);
        setTimeout(function () {
          state.justAdded = null;
          document.querySelectorAll(".fp-card--new").forEach(function (el) {
            el.classList.remove("fp-card--new");
          });
        }, 8000);
      }
    } catch (err) {
      /* 失败：保留表单 / 预览 / 文案，中文报错，主按钮变「重新上传」（找茬 P2-7 / PRD v2 A3） */
      failed = true;
      setFormNote(window.WFNet ? window.WFNet.friendlyError(err, "发布") : "发布没成功，请稍后再试", true);
    } finally {
      state.submitting = false;
      btn.disabled = false;
      btn.textContent = failed ? "重新上传" : original;
      if (closeBtn) { closeBtn.removeAttribute("aria-disabled"); closeBtn.disabled = false; }
    }
  }

  function setFormNote(text, isError) {
    const note = $("#formNote");
    if (!note) return;
    note.textContent = text;
    note.classList.toggle("is-error", !!isError);
  }

  /* ================= 灯箱 ================= */
  function openLightbox(items, index) {
    if (!items.length) return;
    const box = $("#lightbox");
    state.lightboxItems = items;
    state.lightboxIndex = Math.max(0, Math.min(index, items.length - 1));

    paintLightbox();
    const wasOpen = box.classList.contains("is-open");
    if (!wasOpen && window.WFUI) state.lightboxOpener = window.WFUI.rememberFocus();
    box.classList.add("is-open");
    box.setAttribute("aria-hidden", "false");
    if (!wasOpen) lockBody();
    if (window.WFUI) {
      window.WFUI.trapFocus(box);
      const cb = box.querySelector("[data-lb-close]");
      const focusClose = function () {
        if (!box.classList.contains("is-open") || !cb) return;
        try { cb.focus({ preventScroll: true }); } catch (e) { try { cb.focus(); } catch (e2) {} }
      };
      focusClose();
      setTimeout(focusClose, 80);
      setTimeout(focusClose, 240);
    }
  }

  function paintLightbox() {
    const item = state.lightboxItems[state.lightboxIndex];
    if (!item) return;
    const img = $("#lbImg");
    const cap = $("#lbCap");
    const prev = $("[data-lb-prev]");
    const next = $("[data-lb-next]");

    img.src = safeMedia(item.src);
    img.alt = item.place + " 留影";
    cap.innerHTML =
      "<b>" + esc(item.place) + "</b>" +
      (item.msg ? esc(item.msg) + "<br>" : "") +
      '<span style="opacity:.65">' + esc(item.user) + " · " + esc(item.date) + "</span>";

    const single = state.lightboxItems.length <= 1;
    prev.style.visibility = single ? "hidden" : "visible";
    next.style.visibility = single ? "hidden" : "visible";
  }

  function closeLightbox() {
    const box = $("#lightbox");
    if (!box) return;
    const wasOpen = box.classList.contains("is-open");
    box.classList.remove("is-open");
    box.setAttribute("aria-hidden", "true");
    if (wasOpen) unlockBody();
    if (window.WFUI) window.WFUI.restoreFocus(state.lightboxOpener);
    state.lightboxOpener = null;
  }

  function stepLightbox(dir) {
    if (state.lightboxItems.length <= 1) return;
    const len = state.lightboxItems.length;
    state.lightboxIndex = (state.lightboxIndex + dir + len) % len;
    paintLightbox();
  }

  function openGallery(landmarkId) {
    const lm = findLandmark(landmarkId);
    if (!lm) return;
    const rows = state.rows.filter(function (r) {
      return r.landmark_id === landmarkId && r.photo_url;
    });
    const items = rows.map(function (r) {
      return {
        src: safeMedia(r.photo_url),
        place: lm.name,
        msg: r.message,
        user: r.nickname || "匿名旅人",
        date: formatDate(r.visit_date || r.created_at)
      };
    });
    openLightbox(items, 0);
  }

  /* ================= 事件绑定 ================= */
  function bindGlobalClicks() {
    document.addEventListener("click", function (e) {
      const stampBtn = e.target.closest("[data-ws-open]");
      if (stampBtn) {
        e.preventDefault();
        const opened = window.WFStamps && window.WFStamps.openById
          ? window.WFStamps.openById(stampBtn.getAttribute("data-ws-open"), state.rows, { opener: stampBtn })
          : false;
        if (!opened) toast("没有找到这张留影的邮票");
        return;
      }

      const checkinBtn = e.target.closest("[data-checkin]");
      if (checkinBtn) {
        openCheckin(checkinBtn.getAttribute("data-place"));
        return;
      }

      const galleryBtn = e.target.closest("[data-gallery]");
      if (galleryBtn) {
        openGallery(galleryBtn.getAttribute("data-gallery"));
        return;
      }

      /* 地标面板顶部的封面：点一下放大看 */
      const coverBtn = e.target.closest("[data-cover]");
      if (coverBtn) {
        const lm = findLandmark(coverBtn.getAttribute("data-cover"));
        if (lm) {
          openLightbox(
            [
              {
                src: lm.cover,
                place: lm.name + (lm.en ? " · " + lm.en : ""),
                msg: lm.desc,
                user: "地标档案",
                date: lm.best
              }
            ],
            0
          );
        }
        return;
      }

      const detailTrigger = e.target.closest("[data-open-detail]");
      if (detailTrigger) {
        openDetail(detailTrigger.getAttribute("data-open-detail"), false, detailTrigger);
        return;
      }

      const cmtDel = e.target.closest("[data-cmt-del]");
      if (cmtDel) {
        removeOwnComment(cmtDel.getAttribute("data-cmt-del"));
        return;
      }

      if (e.target.closest("[data-close-modal]")) {
        closeCheckin();
        return;
      }
      if (e.target.closest("[data-close-detail]")) {
        closeDetail();
        return;
      }
      if (e.target.closest("[data-lb-close]")) {
        closeLightbox();
        return;
      }
      if (e.target.closest("[data-lb-prev]")) {
        stepLightbox(-1);
        return;
      }
      if (e.target.closest("[data-lb-next]")) {
        stepLightbox(1);
      }
    });

    const resetBtn = $("#mapReset");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        window.WFMap.reset();
        syncChips("continentTabs", "data-continent", "全部");
        state.activeLandmark = null;
        renderEmptyPanel();
      });
    }
  }

  function bindWallFilters() {
    const wrap = $("#wallFilters");
    if (!wrap) return;
    wrap.addEventListener("click", function (e) {
      const chip = e.target.closest("[data-filter]");
      if (!chip) return;
      const value = chip.getAttribute("data-filter");

      if (value === "mine" && !whoNick()) {
        toast("你还没有打卡记录，先去地图上留一张照片吧");
        return;
      }

      state.wallFilter = value;
      syncChips("wallFilters", "data-filter", value);
      renderWall();
    });
  }

  function bindContinentTabs() {
    const wrap = $("#continentTabs");
    if (!wrap) return;
    function pick(value) {
      syncChips("continentTabs", "data-continent", value);
      if (state.mapReady) window.WFMap.filterContinent(value);

      if (state.activeLandmark) {
        const lm = state.activeLandmark;
        const match = value === "全部" || lm.continent === value;
        if (!match) {
          state.activeLandmark = null;
          renderEmptyPanel();
        }
      }
    }
    syncChips("continentTabs", "data-continent", "全部");
    wrap.addEventListener("click", function (e) {
      const tab = e.target.closest("[data-continent]");
      if (!tab) return;
      pick(tab.getAttribute("data-continent"));
    });
    /* 方向键 / Home / End 切大洲（老秦 P2-13） */
    wrap.addEventListener("keydown", function (e) {
      const target = rovingTarget(wrap, "[data-continent]", e);
      if (!target) return;
      e.preventDefault();
      target.focus();
      pick(target.getAttribute("data-continent"));
    });
  }

  /* 在 tablist 中按方向键 / Home / End 算出目标项（老秦 P2-13） */
  function rovingTarget(wrap, itemSel, e) {
    if (!wrap) return null;
    const items = Array.prototype.slice.call(wrap.querySelectorAll(itemSel)).filter(function (el) {
      return !el.hidden && !el.disabled;
    });
    if (!items.length) return null;
    let idx = items.indexOf(document.activeElement);
    if (idx < 0) idx = items.findIndex(function (el) { return el.getAttribute("aria-selected") === "true" || el.classList.contains("is-active"); });
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = idx < 0 ? 0 : (idx + 1) % items.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = idx < 0 ? items.length - 1 : (idx - 1 + items.length) % items.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = items.length - 1;
    return next < 0 ? null : items[next];
  }

  function syncChips(wrapId, attr, value) {
    const wrap = document.getElementById(wrapId);
    if (!wrap) return;
    const isTabs = wrap.getAttribute("role") === "tablist";
    wrap.querySelectorAll("[" + attr + "]").forEach(function (el) {
      const on = el.getAttribute(attr) === value;
      el.classList.toggle("is-active", on);
      /* ARIA 选中态 + roving tabindex 同步（老秦 P2-13） */
      if (isTabs || el.getAttribute("role") === "tab") {
        el.setAttribute("aria-selected", on ? "true" : "false");
        el.setAttribute("tabindex", on ? "0" : "-1");
      } else {
        el.setAttribute("aria-pressed", on ? "true" : "false");
      }
    });
  }

  function bindKeyboard() {
    document.addEventListener("keydown", function (e) {
      const lightboxOpen = $("#lightbox").classList.contains("is-open");
      const detailOpen = $("#detailModal").classList.contains("is-open");
      const modalOpen = $("#checkinModal").classList.contains("is-open");

      /* 足迹卡片支持键盘 Enter / Space 打开详情（老秦 P2-12/13 配套） */
      if ((e.key === "Enter" || e.key === " ") && !lightboxOpen && !detailOpen && !modalOpen) {
        const tr = e.target && e.target.closest ? e.target.closest("[data-open-detail]") : null;
        if (tr) {
          e.preventDefault();
          openDetail(tr.getAttribute("data-open-detail"), false, tr);
          return;
        }
      }

      if (e.key === "Escape") {
        if (lightboxOpen) closeLightbox();
        else if (modalOpen) closeCheckin();
        else if (detailOpen) closeDetail();
        return;
      }
      if (lightboxOpen) {
        if (e.key === "ArrowLeft") stepLightbox(-1);
        if (e.key === "ArrowRight") stepLightbox(1);
      }
    });
  }

  /* ================= 小工具 ================= */
  function renderModeBadge(mode) {
    const el = $("#modeBadge");
    if (!el) return;
    if (mode === "cloud") {
      el.textContent = "云端共享 · 所有人可见";
      el.classList.add("is-cloud");
    } else {
      el.textContent = "本地演示 · 仅本机可见";
      el.title = window.WFStore.reason();
    }
  }

  function toast(text, opts) {
    if (window.WFUI && window.WFUI.toast) { window.WFUI.toast(text, opts); return; }
    const stack = $("#toastStack");
    if (!stack) return;
    const item = document.createElement("div");
    item.className = "toast";
    item.textContent = text;
    stack.appendChild(item);

    setTimeout(function () {
      item.classList.add("is-out");
      setTimeout(function () {
        item.remove();
      }, 380);
    }, 2600);
  }

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (ch) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[ch];
    });
  }

  /* 图片/视频地址协议白名单（老秦 P2-20）：只放行 https: / 站内相对路径 / data:image/ */
  function safeMedia(src) {
    try {
      if (window.WFNet && window.WFNet.safeMediaUrl) return window.WFNet.safeMediaUrl(src);
    } catch (e) {}
    const s = String(src == null ? "" : src).trim();
    if (!s || /^\/\//.test(s) || /[\u0000-\u001f]/.test(s)) return "";
    const m = /^([a-zA-Z][a-zA-Z0-9+.\-]*):/.exec(s);
    if (!m) return s;
    const sc = m[1].toLowerCase();
    if (sc === "https") return s;
    if (sc === "data") return /^data:image\/(png|jpe?g|gif|webp|avif|bmp|x-icon)([;,]|$)/i.test(s) ? s : "";
    return "";
  }
  /* 视频地址：统一委托 WFNet.safeVideoUrl（放行本页 blob:，其余按 safeMediaUrl 白名单），回退保留本地逻辑 */
  function safeVideo(src) {
    try {
      if (window.WFNet && typeof window.WFNet.safeVideoUrl === "function") return window.WFNet.safeVideoUrl(src);
    } catch (e) {}
    const s = String(src == null ? "" : src).trim();
    if (/^blob:/i.test(s) && !/[\u0000-\u001f\u007f]/.test(s)) return s;
    return safeMedia(s);
  }
  /* v2.3 今日一景 CTA：把首页地图/地标筛选切到目标地标，再打开对应打卡弹层 */
  function focusLandmark(id) {
    const lm = findLandmark(id);
    if (!lm) return false;
    try {
      const tabs = $("#continentTabs");
      if (tabs) {
        syncChips("continentTabs", "data-continent", "全部");
        if (state.mapReady && window.WFMap && typeof window.WFMap.filterContinent === "function") window.WFMap.filterContinent("全部");
      }
      if (state.mapReady && window.WFMap && typeof window.WFMap.select === "function") window.WFMap.select(lm.id, { fly: true });
      state.activeLandmark = lm;
      renderSpotPanel(lm);
      const explore = $("#explore");
      if (explore && typeof explore.scrollIntoView === "function") {
        try { explore.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { explore.scrollIntoView(); }
      }
    } catch (e) {}
    return true;
  }
})();
