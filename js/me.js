/* ============================================================
   个人足迹页 · me.js
   按昵称聚合足迹 → 统计 / 专属地图 / 时间线 / 大图
   ============================================================ */
(function () {
  "use strict";

  const NICK_KEY = "wf_nickname";

  const state = {
    rows: [],
    comments: [],
    likes: [],
    follows: [],
    profiles: [],
    nick: "",
    view: [],
    tlRows: [],
    tlFilter: { y: "", c: "", p: "" },
    lbItems: [],
    lbIndex: 0,
    ready: false
  };

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  /* 图片地址协议白名单（老秦 P2-20）：只放行 https: / 站内相对路径 / data:image/ */
  function safeSrc(src) {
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

  /* 视频地址：同上，但额外放行本页自己创建的 blob:（本地演示视频从 IndexedDB 解出来就是 blob:） */
  function safeVideoSrc(src) {
    /* v2.3：统一委托 WFNet.safeVideoUrl（放行本页 blob:，其余按 safeMediaUrl 白名单），回退保留本地逻辑 */
    try { if (window.WFNet && typeof window.WFNet.safeVideoUrl === "function") return window.WFNet.safeVideoUrl(src); } catch (e) {}
    const s = String(src == null ? "" : src).trim();
    if (/^blob:/i.test(s) && !/[\u0000-\u001f\u007f]/.test(s)) return s;
    return safeSrc(s);
  }

  function formatDate(value) {
    if (!value) return "";
    const d = new Date(value);
    if (isNaN(d.getTime())) return String(value).slice(0, 10);
    return (
      d.getFullYear() +
      "." +
      String(d.getMonth() + 1).padStart(2, "0") +
      "." +
      String(d.getDate()).padStart(2, "0")
    );
  }

  function shortDate(value) {
    if (!value) return { md: "", y: "" };
    const d = new Date(value);
    if (isNaN(d.getTime())) return { md: String(value).slice(5, 10), y: String(value).slice(0, 4) };
    return {
      md: String(d.getMonth() + 1).padStart(2, "0") + "." + String(d.getDate()).padStart(2, "0"),
      y: String(d.getFullYear())
    };
  }

  function findLandmark(id) {
    const list = typeof LANDMARKS !== "undefined" ? LANDMARKS : [];
    return list.find(function (x) {
      return x.id === id;
    });
  }

  /* 一条足迹对应的地点信息 */
  function placeOf(row) {
    if (row.kind === "custom") {
      return {
        name: row.place_name || "我的地点",
        sub: row.continent || "",
        continent: row.continent || "其他",
        cover: row.photo_url
      };
    }
    const lm = findLandmark(row.landmark_id);
    if (!lm) return { name: "未知地点", sub: "", continent: "其他", cover: row.photo_url };
    return {
      name: lm.name,
      sub: lm.country || "",
      continent: lm.continent || "其他",
      cover: lm.cover
    };
  }

  function coordOf(row, place) {
    if (row.kind === "custom") {
      const lat = parseFloat(row.lat);
      const lng = parseFloat(row.lng);
      if (!isNaN(lat) && !isNaN(lng)) return [lat, lng];
      return null;
    }
    const lm = findLandmark(row.landmark_id);
    if (lm && typeof lm.lat === "number" && typeof lm.lng === "number") return [lm.lat, lm.lng];
    return null;
  }

  function commentCountOf(id) {
    return state.comments.filter(function (c) {
      return String(c.footprint_id) === String(id);
    }).length;
  }

  /* ================= 首屏：右侧三张留影卡 ================= */
  function renderDeck() {
    const box = $("#meHeroDeck");
    if (!box) return;

    const withPhoto = state.rows
      .filter(function (r) {
        return r.photo_url;
      })
      .sort(function (a, b) {
        return window.WFNet.cmpTime(a.visit_date || a.created_at, b.visit_date || b.created_at, -1);
      })
      .slice(0, 3);

    box.innerHTML = withPhoto
      .map(function (row) {
        const p = placeOf(row);
        return (
          '<figure class="deck-card" style="margin:0">' +
          '<img src="' + esc(safeSrc(row.photo_url)) + '" alt="">' +
          "<span>" + esc(p.name) + " · " + esc(shortDate(row.visit_date || row.created_at).md) + "</span>" +
          "</figure>"
        );
      })
      .join("");
  }

  /* ================= 首屏：推荐几个名字 ================= */
  function renderQuick() {
    const box = $("#nickQuick");
    const list = $("#nickQuickList");
    if (!box || !list || !state.rows.length) return;

    const map = new Map();
    state.rows.forEach(function (r) {
      const name = String(r.nickname || "匿名旅人").trim();
      map.set(name, (map.get(name) || 0) + 1);
    });

    const top = Array.from(map.entries())
      .sort(function (a, b) {
        return b[1] - a[1] || a[0].localeCompare(b[0], "zh");
      })
      .slice(0, 6);

    $("#nickQuickLabel").textContent =
      "现在站里已经有 " + map.size + " 位旅人留下 " + state.rows.length + " 张留影，试着点一个名字";

    list.innerHTML = top
      .map(function (item) {
        return (
          '<button type="button" class="nick-chip" data-nick="' + esc(item[0]) + '">' +
          "<b>" + esc(item[0]) + "</b><i>" + item[1] + "</i></button>"
        );
      })
      .join("");

    if (!list.dataset.bound) {
      list.dataset.bound = "1";
      list.addEventListener("click", function (e) {
        const chip = e.target.closest("[data-nick]");
        if (!chip) return;
        const nick = chip.getAttribute("data-nick");
        const input = $("#nickInput");
        input.value = nick;
        search(nick);
        const url = new URL(location.href);
        url.searchParams.set("nick", nick);
        history.replaceState(null, "", url);
      });
    }

    box.hidden = false;
  }

  /* ================= 搜索 ================= */
  function search(raw, opts) {
    opts = opts || {};
    const nick = String(raw || "").trim();
    const hint = $("#nickHint");

    if (!nick) {
      if (hint) hint.textContent = "先输入一个昵称，比如你打卡时写下的名字。";
      $("#nickInput").focus();
      return;
    }

    state.nick = nick;
    const key = nick.toLowerCase();
    state.view = state.rows
      .filter(function (r) {
        return String(r.nickname || "匿名旅人").trim().toLowerCase() === key;
      })
      .sort(function (a, b) {
        return window.WFNet.cmpTime(a.visit_date || a.created_at, b.visit_date || b.created_at, -1);
      });

    if (!state.view.length) {
      $("#meResult").hidden = true;
      const fbox = $("#meTlFilter");
      if (fbox) fbox.hidden = true;
      $("#meEmpty").hidden = false;
      $("#meMain").classList.remove("is-idle");
      const meName = whoNick();
      const isSelf = !!meName && meName === nick;
      $("#meEmptyText").textContent = isSelf
        ? "「" + nick + "」名下还没有留影，去留下第一张属于你的足迹吧。"
        : "「" + nick + "」名下还没有留影，换个昵称试试，或者现在就去留下第一张。";
      $("#nickHint").textContent = isSelf
        ? "你还没有留影，点下面的「去打卡」留下第一张，地图上就会亮起你的第一颗光点。"
        : "没有找到「" + nick + "」。可以试试上面推荐的名字，或者去打卡留下第一张。";
      if (opts.scroll !== false) scrollToBlock($("#meEmpty"));
      return;
    }

    $("#meEmpty").hidden = true;
    $("#meResult").hidden = false;
    $("#meMain").classList.remove("is-idle");
    $("#nickHint").textContent = "已找到 " + state.view.length + " 张属于「" + nick + "」的留影。";

    renderProfile();
    renderStats();
    renderPersona();
    renderContinents();
    renderPassportCard();
    renderMsgBtn();
    refreshTimelineFilter();
    renderStamps();
    renderYearCal();
    renderTimeLetter();
    renderMap();
    renderYearbookBtn();

    /* 把结果区带到视野里（缓存先画 → 云端刷新时不再二次滚动） */
    if (opts.scroll !== false) scrollToBlock($("#meResult"));
  }

  /* 平滑滚到某个区块，留出吸顶导航的高度 */
  function scrollToBlock(el) {
    if (!el) return;
    const html = document.documentElement;
    const prev = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 90));
    html.style.scrollBehavior = prev;
  }

  function renderProfile() {
    const name = state.nick;
    $("#profileAvatar").textContent = Array.from(String(name || ""))[0] || "旅";
    $("#profileName").textContent = name;

    paintFollowBtn();

    const dates = state.view
      .map(function (r) {
        return new Date(r.visit_date || r.created_at).getTime();
      })
      .filter(function (t) {
        return !isNaN(t);
      })
      .sort(function (a, b) {
        return a - b;
      });

    const first = dates.length ? formatDate(new Date(dates[0])) : "";
    const last = dates.length ? formatDate(new Date(dates[dates.length - 1])) : "";
    $("#profileMeta").textContent = first
      ? "第一次 " + first + " · 最近一次 " + last
      : "还没有填写日期";
  }

  function renderStats() {
    const placeKeys = new Set();
    const continents = new Set();
    let comments = 0;
    let likes = 0;

    state.view.forEach(function (r) {
      const p = placeOf(r);
      placeKeys.add(r.kind === "custom" ? "c:" + p.name : "l:" + r.landmark_id);
      continents.add(p.continent);
      comments += commentCountOf(r.id);
      likes += likeCountOf(r.id);
    });

    $("#stPhotos").textContent = String(state.view.length);
    $("#stPlaces").textContent = String(placeKeys.size);
    $("#stContinents").textContent = String(continents.size);
    $("#stComments").textContent = String(comments);
    const stLikes = $("#stLikes");
    if (stLikes) stLikes.textContent = String(likes);
  }

  function likeCountOf(id) {
    return state.likes.filter(function (x) {
      return String(x.footprint_id) === String(id);
    }).length;
  }

  /* ---------- D3 · 六大洲点亮徽标（与护照页同一套派生） ---------- */
  const CONTINENT_ORDER = ["亚洲", "欧洲", "非洲", "北美洲", "南美洲", "大洋洲"];

  function renderContinents() {
    const stats = $(".me-stats");
    if (!stats || !window.WFStamp || !window.WFStamp.collect) return;
    let box = $("#meContinents");
    if (!box) {
      box = document.createElement("div");
      box.id = "meContinents";
      box.className = "me-continents";
      stats.insertAdjacentElement("afterend", box);
    }
    const pp = window.WFStamp.collect(state.rows, state.nick);
    let lit = 0;
    const badges = CONTINENT_ORDER.map(function (c) {
      const got = pp.continents && pp.continents[c] ? pp.continents[c].got : 0;
      const on = got > 0;
      if (on) lit += 1;
      return (
        '<span class="me-cont-badge' + (on ? " is-on" : "") + '"' +
        ' title="' + esc(c) + (on ? " · 已点亮" : " · 还没点亮") + '">' +
        esc(c) + (on ? " ✓" : "") + "</span>"
      );
    }).join("");
    box.innerHTML =
      '<span class="me-cont-label">已点亮 <b>' + lit + "</b> / 6 大洲</span>" + badges;
  }

  /* ---------- 世界护照摘要卡（D2 前置，v1 §7 / 视觉交付说明 §七） ---------- */
  function renderPassportCard() {
    const stats = $(".me-stats");
    if (!stats || !window.WFStamp) return;
    let card = $("#mePassportCard");
    if (!card) {
      card = document.createElement("a");
      card.id = "mePassportCard";
      card.className = "me-passport-card";
      stats.insertAdjacentElement("afterend", card);
    }
    const pp = window.WFStamp.collect(state.rows, state.nick);
    const me = whoNick();
    const self = !!me && me === state.nick;
    card.href = "passport.html?nick=" + encodeURIComponent(state.nick);
    /* 已收集在前，未收集补空圈，共展示 4 枚 */
    const onList = pp.ordered.filter(function (o) { return o.on; });
    const offList = pp.ordered.filter(function (o) { return !o.on; });
    const seals = onList.slice(0, 4).concat(offList.slice(0, Math.max(0, 4 - Math.min(4, onList.length))));
    card.innerHTML =
      '<span class="me-passport-seals" aria-hidden="true">' +
      seals.map(function (o) { return window.WFStamp.sealHTML(o.lm, { on: o.on }); }).join("") +
      "</span>" +
      '<span class="me-passport-main">' +
      '<b class="me-passport-title">世界护照 · 已集 ' + pp.count + " / " + pp.total + " 枚</b>" +
      '<em class="me-passport-title-tag">' + esc(window.WFStamp.titleFor ? window.WFStamp.titleFor(pp.count) : "") + "</em>" +
      '<span class="me-passport-track"><i class="me-passport-fill" style="width:' + (pp.total ? (pp.count / pp.total) * 100 : 0).toFixed(2) + '%"></i></span>' +
      "</span>" +
      '<span class="me-passport-cta">' + (self ? "翻开护照 →" : "看 TA 的护照 →") + "</span>";
  }

  function renderMsgBtn() {
    const anchor = $("#profileFollow");
    if (!anchor || !anchor.parentNode) return;
    let btn = $("#profileMsg");
    if (!btn) {
      btn = document.createElement("a");
      btn.id = "profileMsg";
      btn.className = "btn btn-primary btn-sm profile-follow";
      btn.hidden = true;
      anchor.parentNode.insertBefore(btn, anchor);
    }
    const me = whoNick();
    const self = !!me && me === state.nick;
    let show = false;
    let uid = "";
    if (me && !self) {
      const mutual = state.follows.some(function (f) { return f.follower === me && f.followee === state.nick; }) &&
        state.follows.some(function (f) { return f.follower === state.nick && f.followee === me; });
      const prof = (state.profiles || []).find(function (p) {
        return String(p.nickname || "").trim().toLowerCase() === String(state.nick || "").trim().toLowerCase();
      });
      if (mutual && prof) { show = true; uid = prof.id; }
    }
    btn.hidden = !show;
    if (show) {
      btn.href = "messages.html?with=" + encodeURIComponent(uid);
      btn.textContent = "发消息";
    }
  }

  function renderYearbookBtn() {
    const btn = $("#meYearbookBtn");
    if (!btn) return;
    btn.hidden = state.view.length === 0;
  }

  /* ---------- 关注这个人 ---------- */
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

  function isFollowingName(nick) {
    const me = whoNick();
    if (!me) return false;
    return state.follows.some(function (f) {
      return f.follower === me && f.followee === nick;
    });
  }

  function paintFollowBtn() {
    const btn = $("#profileFollow");
    const listLink = $("#profileFollows");
    const me = whoNick();
    const isSelf = !!me && me === state.nick;
    if (listLink) listLink.hidden = !isSelf;
    if (!btn) return;
    const show = !!me && !isSelf;
    btn.hidden = !show;
    if (!show) return;
    const on = isFollowingName(state.nick);
    btn.textContent = on ? "已关注" : "+ 关注";
  }

  async function bindFollow() {
    const btn = $("#profileFollow");
    if (!btn) return;
    btn.addEventListener("click", async function () {
      const me = whoNick();
      if (!me) {
        if (window.WFAuth && window.WFAuth.open) window.WFAuth.open("in");
        return;
      }
      btn.disabled = true;
      const following0 = isFollowingName(state.nick);
      const want = !following0;
      try {
        await window.WFStore.setFollow(me, state.nick, want);
        state.follows = state.follows.filter(function (f) { return !(f.follower === me && f.followee === state.nick); });
        if (want) state.follows.push({ id: "tmp-" + Date.now(), follower: me, followee: state.nick });
        paintFollowBtn();
        renderMsgBtn();
        if (window.WFUI) window.WFUI.toast(want ? "已关注 " + state.nick : "已取消关注 " + state.nick);
      } catch (err) {
        if (window.WFUI) window.WFUI.toast(window.WFNet ? window.WFNet.friendlyError(err, "关注") : "关注没成功，稍后再试");
      } finally {
        btn.disabled = false;
        /* 失败后按当前真实 state.follows 重绘按钮文案（老秦 P1-07） */
        paintFollowBtn();
        renderMsgBtn();
      }
    });
  }

  /* ---------- 时间线筛选（v3.23） ---------- */
  function yearOf(row) {
    const d = new Date(row.visit_date || row.created_at);
    if (isNaN(d.getTime())) return "";
    return String(d.getFullYear());
  }

  function contOf(row) {
    return placeOf(row).continent || "其他";
  }

  function placeNameOf(row) {
    return placeOf(row).name;
  }

  function fillSelect(sel, values, allLabel) {
    const cur = sel.value;
    sel.innerHTML = '<option value="">' + esc(allLabel) + "</option>" +
      values.map(function (v) {
        return '<option value="' + esc(v) + '">' + esc(v) + "</option>";
      }).join("");
    const keep = Array.prototype.some.call(sel.options, function (o) { return o.value === cur; });
    if (keep) sel.value = cur;
  }

  function buildFilterOptions() {
    const fy = $("#tlFY"), fc = $("#tlFC"), fp = $("#tlFP");
    if (!fy || !fc || !fp) return;
    const years = [];
    const conts = new Map();
    const places = new Map();
    state.view.forEach(function (r) {
      const y = yearOf(r);
      if (y && years.indexOf(y) < 0) years.push(y);
      const c = contOf(r);
      conts.set(c, (conts.get(c) || 0) + 1);
      const p = placeNameOf(r);
      places.set(p, (places.get(p) || 0) + 1);
    });
    years.sort(function (a, b) { return Number(b) - Number(a); });
    const otherConts = Array.from(conts.keys()).filter(function (c) { return CONTINENT_ORDER.indexOf(c) < 0; })
      .sort(function (a, b) { return a.localeCompare(b, "zh"); });
    const contList = CONTINENT_ORDER.filter(function (c) { return conts.has(c); }).concat(otherConts);
    const placeList = Array.from(places.keys()).sort(function (a, b) { return a.localeCompare(b, "zh"); });
    fillSelect(fy, years, "全部年份");
    fillSelect(fc, contList, "全部大洲");
    fillSelect(fp, placeList, "全部目的地");
  }

  function applyTlFilter() {
    const f = state.tlFilter;
    state.tlRows = state.view.filter(function (r) {
      if (f.y && yearOf(r) !== f.y) return false;
      if (f.c && contOf(r) !== f.c) return false;
      if (f.p && placeNameOf(r) !== f.p) return false;
      return true;
    });
    const countEl = $("#tlFCount");
    const clear = $("#tlFClear");
    const empty = $("#meTlEmpty");
    const filtering = !!(f.y || f.c || f.p);
    if (countEl) countEl.textContent = filtering
      ? "筛出 " + state.tlRows.length + " / 共 " + state.view.length + " 条"
      : "共 " + state.view.length + " 条";
    if (clear) clear.hidden = !filtering;
    if (empty) empty.hidden = !(filtering && state.tlRows.length === 0 && state.view.length > 0);
    renderTimeline();
  }

  function refreshTimelineFilter() {
    state.tlFilter = { y: "", c: "", p: "" };
    state.tlRows = state.view.slice();
    buildFilterOptions();
    const filterBox = $("#meTlFilter");
    if (filterBox) filterBox.hidden = state.view.length === 0;
    applyTlFilter();
  }

  function renderTimeline() {
    const tl = $("#meTimeline");
    if (!tl) return;

    const rows = state.tlRows;
    tl.innerHTML = rows
      .map(function (row) {
        const p = placeOf(row);
        const d = shortDate(row.visit_date || row.created_at);
        const img = row.photo_url || p.cover;
        const cmt = commentCountOf(row.id);
        const mood = row.mood ? "· " + esc(row.mood) : "";
        const noteTag = row.message && row.kind !== "custom" ? '<span class="tl-note-tag">便签 · 留给下一位</span>' : "";

        return (
          '<article class="tl-item' + (row.kind === "custom" ? " tl-item--custom" : "") +
          '" data-id="' + esc(row.id) + '">' +
          '<div class="tl-date"><b>' + esc(d.md) + "</b>" + esc(d.y) + "</div>" +
          '<span class="tl-dot" aria-hidden="true"></span>' +
          '<div class="tl-card" data-open-lb="' + esc(row.id) + '">' +
          '<img src="' + esc(safeSrc(img)) + '" alt="' + esc(p.name) + ' 留影" loading="lazy">' +
          (row.media_type === "video" ? '<span class="fp-vbadge">▶ 视频</span>' : "") +
          '<div class="tl-body">' +
          '<span class="tl-chip">' + esc(formatDate(row.visit_date || row.created_at)) + "</span>" +
          '<span class="tl-place">' + esc(p.name) + (p.sub ? " · " + esc(p.sub) : "") + "</span>" +
          noteTag +
          (row.message ? '<p class="tl-msg">' + esc(row.message) + "</p>" : "") +
          (row.mood ? '<div class="tl-tags"><span>' + esc(row.mood) + "</span></div>" : "") +
          "</div>" +
          '<div class="tl-meta">' +
          '<span class="tl-kind">' + (row.kind === "custom" ? "自由地点" : "经典地标") + "</span>" +
          '<span class="tl-comments">♥ ' + likeCountOf(row.id) + "　💬 " + cmt + "</span>" +
          '<span class="tl-zoom">看大图 ↗</span>' +
          "</div>" +
          "</div></article>"
        );
      })
      .join("");
  }

  function renderStamps() {
    const box = $("#meStamps");
    if (!box) return;
    if (!window.WFStamps || !window.WFStamps.mount) {
      box.hidden = true;
      return;
    }
    const ok = window.WFStamps.mount(box, state.view, { nick: state.nick, limit: 12, source: "me" });
    box.hidden = !ok;
  }

  function renderTimeLetter() {
    const box = $("#meTimeLetter");
    if (!box) return;
    if (!window.WFTimeLetter || !window.WFTimeLetter.mountMe) {
      box.hidden = true;
      return;
    }
    const ok = window.WFTimeLetter.mountMe(box, state.view, { nick: state.nick, source: "me" });
    box.hidden = !ok;
  }

  function renderPersona() {
    const box = $("#mePersona");
    if (!box) return;
    if (!window.WFPersona || !window.WFPersona.mount) {
      box.hidden = true;
      return;
    }
    const ok = window.WFPersona.mount(box, state.view, { nick: state.nick, source: "me" });
    box.hidden = !ok;
  }

  function renderYearCal() {
    const box = $("#meCalendar");
    if (!box) return;
    if (!window.WFCalendar || !window.WFCalendar.mount) {
      box.hidden = true;
      return;
    }
    const ok = window.WFCalendar.mount(box, state.view, { nick: state.nick, source: "me" });
    box.hidden = !ok;
  }

  /* ================= 专属地图 ================= */
  let meMap = null;
  let meLayer = null;
  let meRouteOn = true; /* 路线开关：状态只存内存（PRD v2 §6 D3） */
  let meRouteBtn = null;

  function renderMap() {
    const el = $("#meMap");
    if (!el || typeof L === "undefined") return;

    const points = [];
    state.view.forEach(function (row) {
      const c = coordOf(row, placeOf(row));
      if (c) points.push({ row: row, coord: c });
    });

    /* D3 · 路线：按时间先后升序（优先 visit_date，没有就用 created_at），相邻重复坐标去重 */
    const routePts = points
      .map(function (pt) {
        const t = new Date(pt.row.visit_date || pt.row.created_at || 0).getTime();
        return { coord: pt.coord, ts: isNaN(t) ? 0 : t };
      })
      .sort(function (a, b) {
        return a.ts - b.ts;
      });
    const routeCoords = [];
    routePts.forEach(function (pt) {
      const last = routeCoords[routeCoords.length - 1];
      if (last && Math.abs(last[0] - pt.coord[0]) < 1e-6 && Math.abs(last[1] - pt.coord[1]) < 1e-6) return;
      routeCoords.push(pt.coord);
    });

    if (!meMap) {
      meMap = L.map(el, {
        zoomControl: true,
        attributionControl: false,
        scrollWheelZoom: false,
        worldCopyJump: true
      });

      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 16 }
      ).addTo(meMap);

      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 16, pane: "shadowPane" }
      ).addTo(meMap);
    }

    if (meLayer) meLayer.remove();
    meLayer = L.layerGroup().addTo(meMap);

    points.forEach(function (pt) {
      const custom = pt.row.kind === "custom";
      const color = custom ? "#5ad2c4" : "#e3b56a";
      const marker = L.circleMarker(pt.coord, {
        radius: 6,
        color: color,
        weight: 2,
        fillColor: color,
        fillOpacity: 0.35
      });

      marker.bindTooltip(placeOf(pt.row).name, { direction: "top", offset: [0, -6] });
      marker.on("click", function () {
        focusItem(pt.row.id);
      });
      marker.addTo(meLayer);
    });

    /* D3 · 金色虚线路线（≥2 个有效点才画；>20 个点降透明度） */
    if (meRouteOn && routeCoords.length >= 2) {
      L.polyline(routeCoords, {
        color: "#e3b56a",
        weight: 2,
        dashArray: "6 8",
        opacity: routeCoords.length > 20 ? 0.42 : 0.8,
        lineCap: "round",
        lineJoin: "round",
        interactive: false
      }).addTo(meLayer);
    }

    /* D3 · 地图右上角「路线 · 开/关」小开关（只创建一次） */
    if (!meRouteBtn && el.parentNode) {
      if (window.getComputedStyle(el.parentNode).position === "static") {
        el.parentNode.style.position = "relative";
      }
      meRouteBtn = document.createElement("button");
      meRouteBtn.type = "button";
      meRouteBtn.id = "meRouteToggle";
      meRouteBtn.className = "me-route-toggle";
      meRouteBtn.addEventListener("click", function () {
        meRouteOn = !meRouteOn;
        paintRouteBtn();
        renderMap();
      });
      el.parentNode.appendChild(meRouteBtn);
    }
    paintRouteBtn();

    if (points.length === 1) {
      meMap.setView(points[0].coord, 5);
    } else if (points.length > 1) {
      meMap.fitBounds(
        L.latLngBounds(points.map(function (p) {
          return p.coord;
        })),
        { padding: [40, 40], maxZoom: 5 }
      );
    } else {
      meMap.setView([30, 105], 2);
    }

    setTimeout(function () {
      meMap.invalidateSize();
    }, 200);
  }

  function paintRouteBtn() {
    if (!meRouteBtn) return;
    meRouteBtn.setAttribute("aria-pressed", meRouteOn ? "true" : "false");
    meRouteBtn.textContent = "路线 · " + (meRouteOn ? "开" : "关");
    meRouteBtn.title = meRouteOn ? "点击收起足迹路线" : "点击显示足迹路线";
  }

  function focusItem(id) {
    const item = document.querySelector('.tl-item[data-id="' + String(id).replace(/"/g, '\\"') + '"]');
    if (!item) return;
    item.scrollIntoView({ behavior: "smooth", block: "center" });
    item.classList.add("is-flash");
    setTimeout(function () {
      item.classList.remove("is-flash");
    }, 1600);
  }

  /* ================= 大图 ================= */
  function openLightbox(id) {
    const list = state.view.filter(function (r) {
      return r.photo_url;
    });
    if (!list.length) return;

    state.lbItems = list;
    const idx = list.findIndex(function (r) {
      return String(r.id) === String(id);
    });
    state.lbIndex = idx < 0 ? 0 : idx;

    paintLightbox();
    const box = $("#lightbox");
    const wasOpen = box.classList.contains("is-open");
    box.classList.add("is-open");
    box.setAttribute("aria-hidden", "false");
    if (!wasOpen) {
      if (window.WFUI && window.WFUI.lockBody) { try { window.WFUI.lockBody(); } catch (e) {} }
      else document.body.classList.add("is-locked");
    }
  }

  function paintLightbox() {
    const row = state.lbItems[state.lbIndex];
    if (!row) return;
    const p = placeOf(row);
    const img = $("#lbImg");
    const video = $("#lbVideo");
    const isVideo = row.media_type === "video" && !!row.video_src;

    if (isVideo) {
      img.hidden = true;
      img.removeAttribute("src");
      video.hidden = false;
      video.poster = safeSrc(row.photo_url || p.cover || "");
      video.src = safeVideoSrc(row.video_src);
    } else {
      video.hidden = true;
      video.pause();
      video.removeAttribute("src");
      video.removeAttribute("poster");
      img.hidden = false;
      img.src = safeSrc(row.photo_url || p.cover);
    }
    $("#lbCap").textContent = p.name + " · " + formatDate(row.visit_date || row.created_at);
  }

  function stepLightbox(dir) {
    if (!state.lbItems.length) return;
    state.lbIndex = (state.lbIndex + dir + state.lbItems.length) % state.lbItems.length;
    paintLightbox();
  }

  function closeLightbox() {
    const box = $("#lightbox");
    const wasOpen = box && box.classList.contains("is-open");
    box.classList.remove("is-open");
    box.setAttribute("aria-hidden", "true");
    const video = $("#lbVideo");
    if (video) {
      video.pause();
      video.removeAttribute("src");
    }
    if (wasOpen) {
      if (window.WFUI && window.WFUI.unlockBody) { try { window.WFUI.unlockBody(); } catch (e) {} }
      else document.body.classList.remove("is-locked");
    }
  }

  function bindLightbox() {
    const box = $("#lightbox");
    if (!box) return;

    box.addEventListener("click", function (e) {
      if (e.target.closest("[data-lb-close]") || e.target === box) closeLightbox();
      if (e.target.closest("[data-lb-prev]")) stepLightbox(-1);
      if (e.target.closest("[data-lb-next]")) stepLightbox(1);
    });

    document.addEventListener("keydown", function (e) {
      if (!box.classList.contains("is-open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
    });

    $("#meTimeline").addEventListener("click", function (e) {
      const card = e.target.closest("[data-open-lb]");
      if (card) openLightbox(card.getAttribute("data-open-lb"));
    });
  }

  function bindFilter() {
    const fy = $("#tlFY"), fc = $("#tlFC"), fp = $("#tlFP"), clear = $("#tlFClear");
    if (fy) fy.addEventListener("change", function () { state.tlFilter.y = fy.value; applyTlFilter(); });
    if (fc) fc.addEventListener("change", function () { state.tlFilter.c = fc.value; applyTlFilter(); });
    if (fp) fp.addEventListener("change", function () { state.tlFilter.p = fp.value; applyTlFilter(); });
    if (clear) clear.addEventListener("click", function () {
      state.tlFilter = { y: "", c: "", p: "" };
      if (fy) fy.value = "";
      if (fc) fc.value = "";
      if (fp) fp.value = "";
      applyTlFilter();
    });
    const yb = $("#meYearbookBtn");
    if (yb) yb.addEventListener("click", function () {
      if (!window.WFPoster || !window.WFPoster.shareYearbook) return;
      window.WFPoster.shareYearbook({ nick: state.nick, data: state.view });
    });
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
      el.title = window.WFStore.reason ? window.WFStore.reason() : "";
    }
  }

  /* v3.0 秒开：加载态 / 出错态 / 缓存先画（点「我的」不再干等白屏） */
  function showLoading(text, sub) {
    const box = $("#meLoading");
    if (!box) return;
    box.hidden = false;
    box.classList.remove("is-error");
    const ring = box.querySelector(".me-loading-ring");
    if (ring) ring.hidden = false;
    const retry = $("#meRetry");
    if (retry) retry.hidden = true;
    if (text && $("#meLoadingText")) $("#meLoadingText").textContent = text;
    if (sub && $("#meLoadingSub")) $("#meLoadingSub").textContent = sub;
    const main = $("#meMain");
    if (main) main.classList.remove("is-idle");
    if (!state.ready) {
      const res = $("#meResult");
      if (res) res.hidden = true;
      const empty = $("#meEmpty");
      if (empty) empty.hidden = true;
    }
  }

  function hideLoading() {
    const box = $("#meLoading");
    if (box) box.hidden = true;
  }

  function showLoadError(nick, err) {
    const box = $("#meLoading");
    if (!box) return;
    box.hidden = false;
    box.classList.add("is-error");
    const ring = box.querySelector(".me-loading-ring");
    if (ring) ring.hidden = true;
    if ($("#meLoadingText")) {
      $("#meLoadingText").textContent = nick
        ? "「" + nick + "」的足迹还没读出来"
        : "大家的留影还没读出来";
    }
    if ($("#meLoadingSub")) {
      const why = err && err.isTimeout
        ? "网络有点慢，云端数据还没传过来。不用刷新，点下面再试一次。"
        : "网络开小差了，云端数据还没读出来。检查网络后点下面再试一次。";
      $("#meLoadingSub").textContent = why;
    }
    const retry = $("#meRetry");
    if (retry) retry.hidden = false;
    const main = $("#meMain");
    if (main) main.classList.remove("is-idle");
  }

  /* 云端模式：有 10 分钟内的只读缓存就先画出来，网络回来后再原地刷新 */
  function paintFromCache(preset) {
    if (!window.WFNet || !window.WFNet.readCache) return false;
    try {
      const cRows = window.WFNet.readCache("rows");
      if (!cRows || !Array.isArray(cRows.data) || !cRows.data.length) return false;
      state.rows = cRows.data.map(function (r) {
        const row = Object.assign({}, r);
        if (row.media_type === "video" && row.video_url && !row.video_src) row.video_src = row.video_url;
        return row;
      });
      const cC = window.WFNet.readCache("comments");
      const cL = window.WFNet.readCache("likes");
      const cF = window.WFNet.readCache("follows");
      state.comments = cC && Array.isArray(cC.data) ? cC.data : [];
      state.likes = cL && Array.isArray(cL.data) ? cL.data : [];
      state.follows = cF && Array.isArray(cF.data) ? cF.data : [];
      state.ready = true;
      if (preset) search(preset);
      renderDeck();
      renderQuick();
      return true;
    } catch (e) {
      return false;
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    bindLightbox();
    bindFilter();

    const input = $("#nickInput");
    const form = $("#nickForm");

    const saved = localStorage.getItem(NICK_KEY) || "";
    const fromUrl = new URLSearchParams(location.search).get("nick") || "";
    const preset0 = fromUrl || saved;

    const mode = window.WFStore.init();
    renderModeBadge(mode);
    if (input && preset0) input.value = preset0;

    let paintedFromCache = false;
    if (mode === "cloud") paintedFromCache = paintFromCache(preset0);

    let pendingNick = "";
    let loading = false;

    function loadingTitle(nick) {
      return nick ? "正在翻开「" + nick + "」的足迹…" : "正在把大家的留影搬过来…";
    }
    if (!paintedFromCache) {
      showLoading(loadingTitle(preset0), "网络有点慢时会自动多试几次，不用重复点");
      if (preset0) scrollToBlock($("#meLoading"));
    }

    /* 登录后如果没带 ?nick=，自动看自己的那一页 */
    if (!fromUrl && !saved && window.WFAuth && window.WFAuth.ready) {
      window.WFAuth.ready.then(function () {
        const u = window.WFAuth.user();
        if (!u || !u.nickname) return;
        const nm = String(u.nickname).trim();
        if (!nm) return;
        if (input) input.value = nm;
        try { history.replaceState(null, "", location.pathname + "?nick=" + encodeURIComponent(nm)); } catch (e) {}
        if (state.ready) search(nm);
        else pendingNick = nm;
      }).catch(function () {});
    }

    async function loadAll(fromRetry) {
      if (loading) return;
      loading = true;
      if (fromRetry) {
        showLoading(loadingTitle(preset0 || pendingNick), "网络有点慢时会自动多试几次，不用重复点");
        scrollToBlock($("#meLoading"));
      }
      const meNow = whoNick();
      const target0 = (preset0 || pendingNick || "").trim();
      const needSocial = !!meNow && ((!!target0 && meNow !== target0) || (!!pendingNick && meNow !== pendingNick));

      /* 所有云端读一次性并行发出：总等待 ≈ 最慢的一个请求，而不是逐个相加 */
      const pRows = window.WFStore.list().then(
        function (rows) { return { ok: true, rows: rows || [] }; },
        function (err) { return { ok: false, err: err }; }
      );
      const pComments = window.WFStore.allComments().catch(function () { return null; });
      const pLikes = window.WFStore.allLikes().catch(function () { return null; });
      const pFollows = needSocial ? window.WFStore.allFollows().catch(function () { return null; }) : Promise.resolve(null);
      const pProfiles = needSocial ? window.WFStore.listProfiles().catch(function () { return null; }) : Promise.resolve(null);

      const rres = await pRows;
      if (!rres.ok) {
        loading = false;
        if (paintedFromCache) {
          if (window.WFUI) window.WFUI.toast(window.WFNet ? window.WFNet.friendlyError(rres.err, "刷新足迹") : "刷新失败，先显示上次的内容");
        } else {
          showLoadError(target0, rres.err);
        }
        return;
      }
      const rest = await Promise.all([pComments, pLikes, pFollows, pProfiles]);
      state.rows = rres.rows;
      state.ready = true;
      if (rest[0]) state.comments = rest[0];
      if (rest[1]) state.likes = rest[1];
      if (rest[2]) state.follows = rest[2];
      if (rest[3]) state.profiles = rest[3];
      loading = false;

      const stale = window.WFStore.staleInfo && window.WFStore.staleInfo();
      if (stale && window.WFUI && !paintedFromCache) {
        window.WFUI.toast("当前显示的是 " + stale.age + " 分钟前的缓存，网络恢复后会自动刷新");
      }

      hideLoading();
      const target = (pendingNick || preset0 || "").trim();
      if (paintedFromCache) {
        /* 先用缓存画过一版：拿到云端新数据后原地刷新，不再二次滚动 */
        const cur = state.nick || (input ? String(input.value || "").trim() : "") || target;
        if (cur) {
          if (input) input.value = cur;
          search(cur, { scroll: false });
        }
      } else if (target) {
        if (input) input.value = target;
        search(target);
      } else {
        const main = $("#meMain");
        if (main) main.classList.add("is-idle");
      }
      renderDeck();
      renderQuick();
      pendingNick = "";
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const nick = String(input.value || "").trim();
      if (!nick) {
        search("");
        return;
      }
      const url = new URL(location.href);
      url.searchParams.set("nick", nick);
      history.replaceState(null, "", url);
      if (!state.ready) {
        pendingNick = nick;
        showLoading(loadingTitle(nick), "马上就好");
        scrollToBlock($("#meLoading"));
        return;
      }
      search(nick);
    });

    const retryBtn = $("#meRetry");
    if (retryBtn) retryBtn.addEventListener("click", function () { loadAll(true); });

    /* 横幅「立即重试」/ 网络恢复：还在出错态就重新拉一次；有缓存就静默刷新 */
    if (window.WFNet && window.WFNet.onOnline) {
      window.WFNet.onOnline(function () {
        if (loading) return;
        if (!state.ready || paintedFromCache) loadAll(false);
      });
    }

    bindFollow();

    /* 登录态变化（本页内登录 / 退出 / 跨标签页）时刷新关注按钮与「发消息」入口（老秦 P2-23） */
    if (window.WFAuth && window.WFAuth.onChange) {
      window.WFAuth.onChange(function () {
        paintFollowBtn();
        renderMsgBtn();
      });
    }

    if (saved && input) input.placeholder = "上次用的昵称：" + saved;

    loadAll(false);
  });
})();
