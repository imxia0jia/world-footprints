/* ============================================================
   足迹墙页 · wall.js
   顶层分区：推荐 / 关注 / 最新
   消息流：点赞 · 收藏 · 关注 · 就地评论 · 删自己的 · 大图
   ============================================================ */
(function () {
  "use strict";

  const NICK_KEY = "wf_nickname";
  const PAGE = 8;

  const REGIONS = ["全部", "亚洲", "欧洲", "非洲", "北美洲", "南美洲", "大洋洲", "其他"];
  const TIMES = ["all", "7d", "30d", "year"];

  const state = {
    rows: [],
    comments: [],
    likes: [],
    favs: [],
    follows: [],
    tab: "rec",
    filter: "all",
    sort: "new",
    keyword: "",
    region: "全部",
    time: "all",
    nowOverride: null,
    shown: PAGE,
    threads: new Set(),
    expanded: new Set(),
    recRank: null,
    lb: [],
    lbIndex: 0,
    ready: false
  };

  function lockBody() {
    if (window.WFUI && window.WFUI.lockBody) { try { window.WFUI.lockBody(); } catch (e) {} }
    else document.body.classList.add("is-locked");
  }

  function unlockBody() {
    if (window.WFUI && window.WFUI.unlockBody) { try { window.WFUI.unlockBody(); } catch (e) {} }
    else document.body.classList.remove("is-locked");
  }

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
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
  /* 视频地址额外放行本页自己从 IndexedDB 解出来的 blob: */
  function safeVideo(src) {
    /* v2.3：统一委托 WFNet.safeVideoUrl（放行本页 blob:，其余按 safeMediaUrl 白名单），回退保留本地逻辑 */
    try { if (window.WFNet && typeof window.WFNet.safeVideoUrl === "function") return window.WFNet.safeVideoUrl(src); } catch (e) {}
    const s = String(src == null ? "" : src).trim();
    if (/^blob:/i.test(s) && !/[\u0000-\u001f\u007f]/.test(s)) return s;
    return safeMedia(s);
  }

  function findLandmark(id) {
    const list = typeof LANDMARKS !== "undefined" ? LANDMARKS : [];
    return list.find(function (x) {
      return x.id === id;
    });
  }

  function placeOf(row) {
    if (row.kind === "custom") {
      return {
        name: row.place_name || "我的地点",
        sub: "",
        custom: true,
        continent: row.continent || "其他",
        cover: row.photo_url
      };
    }
    const lm = findLandmark(row.landmark_id);
    if (!lm) return { name: "未知地点", sub: "", custom: false, continent: "其他", cover: row.photo_url };
    return { name: lm.name, sub: lm.country || "", custom: false, continent: lm.continent, cover: lm.cover };
  }

  function formatDate(value) {
    const d = new Date(value);
    if (isNaN(d.getTime())) return String(value || "").slice(0, 10);
    return (
      d.getFullYear() + "." +
      String(d.getMonth() + 1).padStart(2, "0") + "." +
      String(d.getDate()).padStart(2, "0")
    );
  }

  function dayKey(value) {
    const d = new Date(value);
    if (isNaN(d.getTime())) return "";
    return d.getFullYear() + " 年 " + (d.getMonth() + 1) + " 月 " + d.getDate() + " 日";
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
    if (day < 30) return day + " 天前";
    return formatDate(value);
  }

  /* ================= 登录 & 身份 ================= */
  function meUser() {
    try {
      return window.WFAuth && window.WFAuth.user ? window.WFAuth.user() : null;
    } catch (err) {
      return null;
    }
  }

  function myNick() {
    const u = meUser();
    const authNick = u && u.nickname ? String(u.nickname).trim() : "";
    return authNick || (localStorage.getItem(NICK_KEY) || "").trim();
  }

  function myId() {
    const u = meUser();
    return u && u.id ? String(u.id) : "";
  }

  /* 没登录就弹登录框，返回 true 表示「被拦下了」 */
  function needAuth() {
    if (meUser()) return false;
    if (window.WFAuth && window.WFAuth.open) window.WFAuth.open("in");
    return true;
  }

  function toast(text) {
    let el = $("#wallToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "wallToast";
      el.className = "auth-toast";
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.classList.add("is-show");
    clearTimeout(el._t);
    el._t = setTimeout(function () {
      el.classList.remove("is-show");
    }, 2000);
  }

  /* ================= 点赞 / 收藏 / 关注 数据 ================= */
  function commentsOf(id) {
    return state.comments.filter(function (c) {
      return String(c.footprint_id) === String(id);
    });
  }

  function likeRowsOf(id) {
    return state.likes.filter(function (x) {
      return String(x.footprint_id) === String(id);
    });
  }

  function likeCount(id) {
    return likeRowsOf(id).length;
  }

  function likedByMe(id) {
    const n = myNick();
    return !!n && likeRowsOf(id).some(function (x) {
      return x.nickname === n;
    });
  }

  function savedByMe(id) {
    const n = myNick();
    if (!n) return false;
    return state.favs.some(function (x) {
      return String(x.footprint_id) === String(id) && x.nickname === n;
    });
  }

  function followingSet() {
    const n = myNick();
    const set = new Set();
    if (!n) return set;
    state.follows.forEach(function (f) {
      if (f.follower === n) set.add(f.followee);
    });
    return set;
  }

  function isMine(row) {
    const n = myNick();
    if (!n) return false;
    if (String(row.nickname || "").trim() === n) return true;
    return !!myId() && String(row.owner_id || "") === myId();
  }

  /* 推荐排序：赞 ×3 + 评论 ×2，再加一点时间新鲜度 */
  function hotScore(row) {
    const d = new Date(row.created_at).getTime();
    const hours = isNaN(d) ? 240 : Math.max(0, (Date.now() - d) / 3600000);
    return likeCount(row.id) * 3 + commentsOf(row.id).length * 2 + 8 / Math.pow(hours + 2, 0.55);
  }

  /* 推荐顺序只算一次，点完赞不会让卡片当场跳走 */
  function recRank() {
    if (state.recRank) return state.recRank;
    const ordered = state.rows.slice().sort(function (a, b) {
      return hotScore(b) - hotScore(a);
    });
    const rank = {};
    ordered.forEach(function (r, i) {
      rank[String(r.id)] = i;
    });
    state.recRank = rank;
    return rank;
  }

  function nowMs() {
    return typeof state.nowOverride === "number" && isFinite(state.nowOverride) ? state.nowOverride : Date.now();
  }

  function regionOf(row) {
    const p = placeOf(row);
    return p.continent || "其他";
  }

  function timeMatch(row) {
    if (state.time === "all") return true;
    const t = new Date(row.created_at).getTime();
    if (isNaN(t)) return false;
    const now = nowMs();
    if (state.time === "7d") return t >= now - 7 * 86400000;
    if (state.time === "30d") return t >= now - 30 * 86400000;
    if (state.time === "year") {
      return new Date(t).getFullYear() === new Date(now).getFullYear();
    }
    return true;
  }

  /* ================= 过滤 ================= */
  function filtered() {
    const kw = state.keyword.trim().toLowerCase();
    const nick = myNick();

    let rows = state.rows.filter(function (r) {
      if (state.filter === "photo" && !r.photo_url) return false;
      if (state.filter === "commented" && !commentsOf(r.id).length) return false;
      if (state.filter === "custom" && r.kind !== "custom") return false;
      if (state.filter === "saved" && !savedByMe(r.id)) return false;
      if (state.filter === "mine" && !isMine(r)) return false;
      if (state.region !== "全部" && regionOf(r) !== state.region) return false;
      if (!timeMatch(r)) return false;
      if (!kw) return true;
      const p = placeOf(r);
      return (
        (p.name + " " + p.sub + " " + (r.nickname || "") + " " + (r.message || ""))
          .toLowerCase()
          .indexOf(kw) >= 0
      );
    });

    if (state.tab === "follow") {
      const fs = followingSet();
      rows = !nick || !fs.size
        ? []
        : rows.filter(function (r) {
            return fs.has(String(r.nickname || "").trim());
          });
    }

    if (state.tab === "rec") {
      const rank = recRank();
      rows = rows.slice().sort(function (a, b) {
        const ra = rank[String(a.id)];
        const rb = rank[String(b.id)];
        return (ra == null ? 1e6 : ra) - (rb == null ? 1e6 : rb);
      });
    } else if (state.sort === "hot") {
      rows = rows.slice().sort(function (a, b) {
        const hot = hotScore(b) - hotScore(a);
        if (hot) return hot;
        return window.WFNet.cmpTime(a.created_at, b.created_at, -1);
      });
    } else {
      rows = rows.slice().sort(function (a, b) {
        return window.WFNet.cmpTime(a.created_at, b.created_at, -1);
      });
    }
    return rows;
  }

  /* ================= 渲染 ================= */
  function renderFigures() {
    const people = new Set();
    state.rows.forEach(function (r) {
      if (r.nickname) people.add(String(r.nickname).trim());
    });
    $("#figShots").textContent = String(state.rows.filter(function (r) { return r.photo_url; }).length);
    $("#figPeople").textContent = String(people.size);
    $("#figWords").textContent = String(state.comments.length);
  }

  function renderWorldbook() {
    const box = $("#wallWorldbook");
    if (!box) return;
    if (!window.WFWorldbook || !window.WFWorldbook.mount) {
      box.hidden = true;
      return;
    }
    const ok = window.WFWorldbook.mount(box, state.rows, { source: "wall" });
    box.hidden = !ok;
  }

  /* ---- tablist 无障碍：aria-selected + roving tabindex + 方向键/Home/End（老秦 P2-13） ---- */
  function syncTablist(wrap, itemSel) {
    if (!wrap) return;
    const items = Array.prototype.slice.call(wrap.querySelectorAll(itemSel));
    let active = items.find(function (el) { return el.classList.contains("is-active"); });
    if (!active) active = items[0];
    items.forEach(function (el) {
      const on = el === active;
      el.setAttribute("aria-selected", on ? "true" : "false");
      el.setAttribute("tabindex", on ? "0" : "-1");
    });
  }
  function bindRovingKeys(wrap, itemSel, onPick) {
    if (!wrap) return;
    wrap.addEventListener("keydown", function (e) {
      const items = Array.prototype.slice.call(wrap.querySelectorAll(itemSel)).filter(function (el) { return !el.hidden && !el.disabled; });
      if (!items.length) return;
      let idx = items.indexOf(document.activeElement);
      if (idx < 0) idx = items.findIndex(function (el) { return el.getAttribute("aria-selected") === "true"; });
      let next = -1;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = idx < 0 ? 0 : (idx + 1) % items.length;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = idx < 0 ? items.length - 1 : (idx - 1 + items.length) % items.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = items.length - 1;
      if (next < 0) return;
      e.preventDefault();
      const el = items[next];
      el.focus();
      onPick(el);
    });
  }

  function renderTabs() {
    const box = $("#feedTabs");
    if (!box) return;
    box.querySelectorAll(".ftab").forEach(function (b) {
      const on = b.getAttribute("data-tab") === state.tab;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.setAttribute("tabindex", on ? "0" : "-1"); /* roving tabindex（老秦 P2-13） */
    });

    const num = $("#tabFollowNum");
    if (num) {
      const n = followingSet().size;
      num.hidden = !n;
      num.textContent = String(n);
    }

    const sort = $("#feedSort");
    if (sort) sort.hidden = state.tab === "rec";

    const manage = $("#feedManage");
    if (manage) manage.hidden = state.tab !== "follow";
  }

  function syncFilterChips() {
    const box = $("#feedChips");
    if (!box) return;
    box.querySelectorAll(".fchip").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-filter") === state.filter);
    });
  }

  function syncRegionChips() {
    const box = $("#feedRegions");
    if (!box) return;
    box.querySelectorAll("[data-region]").forEach(function (b) {
      const on = b.getAttribute("data-region") === state.region;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
  }

  function syncTimeChips() {
    const box = $("#feedTimes");
    if (!box) return;
    box.querySelectorAll("[data-time]").forEach(function (b) {
      const on = b.getAttribute("data-time") === state.time;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
  }

  function syncFilterMeta() {
    const count = $("#feedCount");
    if (count) count.textContent = "共 " + filtered().length + " 条";
    const clear = $("#feedClear");
    if (clear) {
      const dirty = state.filter !== "all" || state.region !== "全部" || state.time !== "all" || !!state.keyword.trim();
      clear.hidden = !dirty;
    }
  }

  function setRegionState(v) {
    if (REGIONS.indexOf(v) === -1) return false;
    state.region = v;
    state.shown = PAGE;
    syncRegionChips();
    render();
    return true;
  }

  function setTimeState(v) {
    if (TIMES.indexOf(v) === -1) return false;
    state.time = v;
    state.shown = PAGE;
    syncTimeChips();
    render();
    return true;
  }

  function resetFilters() {
    state.filter = "all";
    state.region = "全部";
    state.time = "all";
    state.keyword = "";
    const search = $("#feedSearch");
    if (search) search.value = "";
    state.shown = PAGE;
    syncFilterChips();
    syncRegionChips();
    syncTimeChips();
    renderTabs();
    render();
  }

  function threadHTML(row) {
    const list = commentsOf(row.id);
    const open = state.threads.has(String(row.id));
    const expanded = state.expanded.has(String(row.id));
    const preview = expanded ? list : list.slice(-2);
    const hiddenCount = list.length - preview.length;
    const me = myNick();

    const items = preview
      .map(function (c) {
        const canDel = me && String(c.nickname || "").trim() === me;
        return (
          '<div class="cmt"><b>' + esc(c.nickname || "匿名旅人") + "</b><span>" + esc(c.content) + "</span>" +
          (canDel ? '<button class="cmt-del" type="button" data-cmt-del="' + esc(c.id) + '">删</button>' : "") +
          "</div>"
        );
      })
      .join("");

    const more =
      hiddenCount > 0
        ? '<button class="cmt-more" type="button" data-expand="' + esc(row.id) + '">还有 ' +
          hiddenCount + " 条，展开看</button>"
        : "";

    return (
      '<div class="msg-thread" data-thread="' + esc(row.id) + '"' + (open ? "" : " hidden") + ">" +
      (items || '<div class="cmt"><span style="color:var(--muted)">还没有人接话，你可以先说一句。</span></div>') +
      more +
      '<form class="cmt-form" data-cmt-form="' + esc(row.id) + '">' +
      '<input type="text" maxlength="120" placeholder="说点什么…" aria-label="评论内容" />' +
      "<button type=\"submit\">发送</button>" +
      "</form>" +
      "</div>"
    );
  }

  function msgHTML(row, prevRow, index) {
    const p = placeOf(row);
    const nick = String(row.nickname || "匿名旅人").trim();
    const mine = isMine(row);
    const list = commentsOf(row.id);
    const likes = likeCount(row.id);
    const liked = likedByMe(row.id);
    const saved = savedByMe(row.id);
    const me = myNick();
    const followed = !!me && followingSet().has(nick);
    const showFollow = !!nick && nick !== me && nick !== "匿名旅人";
    const isCont =
      prevRow &&
      String(prevRow.nickname || "匿名旅人").trim() === nick &&
      Math.abs(new Date(row.created_at) - new Date(prevRow.created_at)) < 10 * 60 * 1000;

    return (
      '<article class="msg' + (isCont ? " is-cont" : "") + (mine ? " is-mine" : "") +
      '" data-id="' + esc(row.id) + '">' +
      '<span class="msg-avatar" aria-hidden="true">' + esc(Array.from(nick || "")[0] || "") + "</span>" +
      '<div class="msg-main">' +
      '<header class="msg-head"><b>' + esc(nick) + "</b>" +
      (showFollow
        ? '<button class="msg-follow' + (followed ? " is-on" : "") + '" type="button" data-follow="' + esc(nick) + '">' +
          (followed ? "已关注" : "+ 关注") + "</button>"
        : "") +
      '<span class="msg-time">' + esc(relTime(row.created_at)) + "</span>" +
      '<span class="msg-place' + (p.custom ? " msg-place--custom" : "") + '">' +
      esc(p.name) + (p.sub ? " · " + esc(p.sub) : "") + "</span>" +
      "</header>" +
      '<div class="msg-bubble">' +
      (row.media_type === "video" && row.video_src
        ? '<div class="msg-shot msg-shot--video">' +
          '<video src="' + esc(safeVideo(row.video_src)) + '"' +
          (row.photo_url ? ' poster="' + esc(safeMedia(row.photo_url)) + '"' : "") +
          ' controls playsinline preload="metadata"></video>' +
          '<span class="msg-vtag">▶ 视频</span>' +
          "</div>"
        : row.photo_url
        ? '<button class="msg-shot" type="button" data-shot-index="' + index + '" aria-label="看大图">' +
          '<img src="' + esc(safeMedia(row.photo_url)) + '" alt="' + esc(p.name) + ' 留影" loading="lazy" decoding="async">' +
          (row.media_type === "video" ? '<span class="msg-vtag">▶ 视频</span>' : "") +
          "</button>"
        : row.media_type === "video"
        ? '<div class="msg-shot msg-shot--lost">视频没找回来（本地缓存被清过？）</div>'
        : "") +
      (row.message ? '<p class="msg-text">' + esc(row.message) + "</p>" : "") +
      (row.mood ? '<span class="msg-mood">' + esc(row.mood) + "</span>" : "") +
      "</div>" +
      '<footer class="msg-foot">' +
      '<div class="msg-acts">' +
      '<button class="msg-act' + (liked ? " is-on" : "") + '" type="button" data-like="' + esc(row.id) + '"' +
      ' aria-pressed="' + (liked ? "true" : "false") + '" title="点赞">' +
      "<i>" + (liked ? "♥" : "♡") + "</i>" + likes +
      "</button>" +
      '<button class="msg-act' + (saved ? " is-on" : "") + '" type="button" data-fav="' + esc(row.id) + '"' +
      ' aria-pressed="' + (saved ? "true" : "false") + '" title="收藏">' +
      "<i>" + (saved ? "★" : "☆") + "</i>" +
      "</button>" +
      '<button class="msg-cmt-toggle" type="button" data-toggle="' + esc(row.id) + '">' +
      (list.length ? "💬 " + list.length + " 条评论" : "💬 说一句") +
      "</button>" +
      "</div>" +
      '<span title="抵达日期">' + esc(formatDate(row.visit_date || row.created_at)) + "</span>" +
      (mine
        ? '<button class="msg-act msg-act--del" type="button" data-del="' + esc(row.id) + '">删除</button>'
        : "") +
      "</footer>" +
      threadHTML(row) +
      "</div>" +
      "</article>"
    );
  }

  /* 关注区空着时，给几个「值得关注的人」 */
  function renderSuggest() {
    const box = $("#feedSuggest");
    if (!box) return;

    const show = state.tab === "follow" && !filtered().length && !!myNick();
    if (!show) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }

    const me = myNick();
    const followed = followingSet();
    const bucket = {};

    state.rows.forEach(function (r) {
      const nick = String(r.nickname || "").trim();
      if (!nick || nick === me || nick === "匿名旅人" || followed.has(nick)) return;
      if (!bucket[nick]) bucket[nick] = { nick: nick, shots: 0, likes: 0 };
      bucket[nick].shots += 1;
      bucket[nick].likes += likeCount(r.id);
    });

    const fans = {};
    state.follows.forEach(function (f) {
      fans[f.followee] = (fans[f.followee] || 0) + 1;
    });

    const people = Object.keys(bucket)
      .map(function (k) {
        return bucket[k];
      })
      .sort(function (a, b) {
        const sa = a.shots * 2 + a.likes + (fans[a.nick] || 0) * 3;
        const sb = b.shots * 2 + b.likes + (fans[b.nick] || 0) * 3;
        return sb - sa;
      })
      .slice(0, 4);

    if (!people.length) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }

    box.hidden = false;
    box.innerHTML =
      '<p class="fs-title">也许你会想看这几个人</p>' +
      '<div class="fs-list">' +
      people
        .map(function (p) {
          return (
            '<div class="fs-item">' +
            '<span class="fs-avatar">' + esc(Array.from(p.nick || "")[0] || "") + "</span>" +
            '<span class="fs-meta"><b>' + esc(p.nick) + "</b>" +
            "<span>" + p.shots + " 张留影" + (fans[p.nick] ? " · " + fans[p.nick] + " 位关注" : "") + "</span></span>" +
            '<button class="fs-btn" type="button" data-follow="' + esc(p.nick) + '">+ 关注</button>' +
            "</div>"
          );
        })
        .join("") +
      "</div>";
  }

  function render() {
    const feed = $("#feed");
    if (!feed) return;

    const rows = filtered();
    const shown = rows.slice(0, state.shown);
    const scrolled = window.scrollY;

    syncRegionChips();
    syncTimeChips();
    syncFilterMeta();

    state.lb = rows.filter(function (r) {
      return r.photo_url;
    });

    /* 大图索引需要和「有照片的行」对应，这里单独算一份顺序映射 */
    const photoRows = state.lb;

    let html = "";
    let prev = null;
    let lastDay = "";

    shown.forEach(function (row) {
      const day = dayKey(row.created_at);
      if (day && day !== lastDay && state.tab !== "rec") {
        html += '<div class="feed-day">' + esc(day) + "</div>";
        lastDay = day;
        prev = null;
      }
      const idx = photoRows.findIndex(function (r) {
        return String(r.id) === String(row.id);
      });
      html += msgHTML(row, prev, idx);
      prev = row;
    });

    feed.innerHTML = html;

    const empty = $("#feedEmpty");
    if (!rows.length) {
      empty.hidden = false;
      const title = $("#feedEmptyTitle");
      const text = $("#feedEmptyText");

      const regionTimeOn = state.region !== "全部" || state.time !== "all";
      if (regionTimeOn) {
        title.textContent = "这一片暂时没有足迹";
        text.textContent = "换个大洲或时间段试试，也可以清空筛选看看全部。";
      } else if (state.tab === "follow" && !myNick()) {
        title.textContent = "登录后，这里只留下你关注的人";
        text.textContent = "注册一个昵称，看到喜欢的人就点一下「+ 关注」。";
      } else if (state.tab === "follow") {
        title.textContent = "还没关注任何人";
        text.textContent = "往下翻到「最新」，在别人名字旁边点「+ 关注」，他的足迹就会聚到这儿。";
      } else if (state.filter === "mine" && !myNick()) {
        title.textContent = "还没有你的昵称";
        text.textContent = "打卡时留一个昵称，这里就会把你自己发过的都挑出来。";
      } else if (state.filter === "saved") {
        title.textContent = "收藏夹是空的";
        text.textContent = "看到想留着慢慢看的那条，点一下星星。";
      } else {
        title.textContent = "这里还没有人说话";
        text.textContent = "换个筛选条件试试，或者成为第一个留下照片的人。";
      }

      const cta = $("#feedEmptyCta");
      if (cta) {
        const jump = state.tab === "follow" || state.filter === "saved" || regionTimeOn;
        cta.textContent = regionTimeOn ? "清空筛选" : (jump ? "回「最新」看看" : "去打卡");
        cta.href = jump ? "#" : "index.html#checkin";
        cta.setAttribute("data-jump-all", jump ? "1" : "");
      }
    } else {
      empty.hidden = true;
    }

    const wrap = $("#feedMoreWrap");
    /* 容器只要有内容（还有更多，或已经到底了）就显示；空列表时整块隐藏（老秦 P2-17） */
    wrap.hidden = rows.length === 0;
    $("#feedMore").hidden = state.shown >= rows.length;
    $("#feedEnd").hidden = state.shown < rows.length;
    $("#feedEndNum").textContent = String(rows.length);

    renderSuggest();

    if (scrolled > 0) window.scrollTo(0, scrolled);
  }

  function renderNow() {
    const box = $("#wallNowList");
    if (!box) return;

    const rows = state.rows
      .slice()
      .sort(function (a, b) {
        return window.WFNet.cmpTime(a.created_at, b.created_at, -1);
      })
      .slice(0, 3);

    if (!rows.length) {
      box.innerHTML =
        '<p style="padding:10px 0 12px;font-size:0.8rem;color:var(--muted)">还没有人发，等你第一条。</p>';
      return;
    }

    box.innerHTML = rows
      .map(function (row) {
        const p = placeOf(row);
        const src = row.photo_url || p.cover || "";
        const idx = state.lb.findIndex(function (x) {
          return String(x.id) === String(row.id);
        });
        return (
          '<button class="wall-now-item" type="button" data-now-index="' + idx + '">' +
          '<span class="wall-now-thumb">' +
          (safeMedia(src) ? '<img src="' + esc(safeMedia(src)) + '" alt="" loading="lazy" decoding="async">' : "") +
          "</span>" +
          '<span class="wall-now-meta">' +
          "<b>" + esc(row.nickname || "匿名旅人") + " · " + esc(p.name) + "</b>" +
          "<span>" + esc(row.message || "只是留下了一张照片") + "</span>" +
          "</span>" +
          "</button>"
        );
      })
      .join("");
  }

  /* ================= 交互动作 ================= */
  /* 请求中防重（老秦 P1-01）：同一目标在飞时忽略再次点击，并给按钮 disabled + aria-busy */
  const socialBusy = new Set();
  function markSocialBusy(attr, value, busy) {
    let nodes = [];
    try {
      nodes = Array.prototype.slice.call(document.querySelectorAll("[" + attr + "]")).filter(function (b) {
        return String(b.getAttribute(attr)) === String(value);
      });
    } catch (e) { nodes = []; }
    nodes.forEach(function (b) {
      if (busy) {
        b.setAttribute("aria-busy", "true");
        b.disabled = true;
      } else {
        b.removeAttribute("aria-busy");
        b.disabled = false;
      }
    });
  }

  async function onLike(id) {
    if (needAuth()) return;
    const key = "like:" + String(id);
    if (socialBusy.has(key)) return;
    socialBusy.add(key);
    const nick = myNick();
    const fid = String(id);
    const liked = state.likes.some(function (x) { return String(x.footprint_id) === fid && x.nickname === nick; });
    const want = !liked;
    const prevLikes = state.likes.slice(); /* 回滚快照 = 点击前本地已确认的列表（老秦 P2-02） */
    try {
      /* 乐观更新 */
      if (want) {
        state.likes.push({ id: "tmp-" + Date.now(), footprint_id: fid, nickname: nick, created_at: new Date().toISOString() });
      } else {
        state.likes = state.likes.filter(function (x) { return !(String(x.footprint_id) === fid && x.nickname === nick); });
      }
      render();
      markSocialBusy("data-like", fid, true);
      try {
        await window.WFStore.setLike(id, nick, want);
        if (want) toast("点了个赞");
      } catch (err) {
        /* 回滚：能读到非 stale 的云端真值就用真值；否则保留点击前本地已确认快照（不能拿陈旧缓存盖掉） */
        let fresh = null;
        try { fresh = await window.WFStore.allLikes(); } catch (e) {}
        const stale = window.WFStore.staleInfo && window.WFStore.staleInfo("likes");
        state.likes = (!stale && fresh) ? fresh : prevLikes;
        render();
        markSocialBusy("data-like", fid, true);
        toast(window.WFNet ? window.WFNet.friendlyError(err, "点赞") : ((err && err.message) || "点赞没成功，再试一次"));
      }
    } finally {
      socialBusy.delete(key);
      markSocialBusy("data-like", fid, false);
    }
  }

  async function onFav(id) {
    if (needAuth()) return;
    const key = "fav:" + String(id);
    if (socialBusy.has(key)) return;
    socialBusy.add(key);
    const nick = myNick();
    const fid = String(id);
    const saved0 = state.favs.some(function (x) { return String(x.footprint_id) === fid && x.nickname === nick; });
    const want = !saved0;
    const prevFavs = state.favs.slice(); /* 回滚快照（老秦 P2-02） */
    try {
      if (want) {
        state.favs.push({ id: "tmp-f-" + Date.now(), footprint_id: fid, nickname: nick, created_at: new Date().toISOString() });
      } else {
        state.favs = state.favs.filter(function (x) { return !(String(x.footprint_id) === fid && x.nickname === nick); });
      }
      render();
      markSocialBusy("data-fav", fid, true);
      try {
        await window.WFStore.setFavorite(id, nick, want);
        if (want) toast("已收进收藏");
      } catch (err) {
        let fresh = null;
        try { fresh = await window.WFStore.allFavorites(); } catch (e) {}
        const stale = window.WFStore.staleInfo && window.WFStore.staleInfo("favs");
        state.favs = (!stale && fresh) ? fresh : prevFavs;
        render();
        markSocialBusy("data-fav", fid, true);
        toast(window.WFNet ? window.WFNet.friendlyError(err, "收藏") : ((err && err.message) || "收藏没成功，再试一次"));
      }
    } finally {
      socialBusy.delete(key);
      markSocialBusy("data-fav", fid, false);
    }
  }

  async function onFollow(nick) {
    if (needAuth()) return;
    const me = myNick();
    if (!me || me === nick) return;
    const key = "follow:" + String(nick);
    if (socialBusy.has(key)) return;
    socialBusy.add(key);
    markSocialBusy("data-follow", nick, true);
    const following0 = state.follows.some(function (f) { return f.follower === me && f.followee === nick; });
    const want = !following0;
    try {
      await window.WFStore.setFollow(me, nick, want);
      if (want) {
        if (!following0) {
          state.follows.push({ id: "tmp-" + Date.now(), follower: me, followee: nick, created_at: new Date().toISOString() });
        }
        toast("已关注 " + nick);
      } else {
        state.follows = state.follows.filter(function (f) { return !(f.follower === me && f.followee === nick); });
        toast("已取消关注 " + nick);
      }
      renderTabs();
      render();
    } catch (err) {
      /* 失败：UI 按当前 state.follows 重绘回原状态（老秦 P1-07），并恢复按钮可点 */
      renderTabs();
      render();
      toast(window.WFNet ? window.WFNet.friendlyError(err, "关注") : ((err && err.message) || "关注没成功，再试一次"));
    } finally {
      socialBusy.delete(key);
      markSocialBusy("data-follow", nick, false);
    }
  }

  async function onDelete(row) {
    if (needAuth()) return;
    const p = placeOf(row);
    const yes = window.confirm("删掉「" + p.name + "」这条足迹？照片、评论、点赞都会一起清掉，删了收不回来。");
    if (!yes) return;

    try {
      await window.WFStore.removeFootprint(row.id, { nickname: myNick(), id: myId(), row: row });
      const fid = String(row.id);
      state.rows = state.rows.filter(function (r) {
        return String(r.id) !== fid;
      });
      state.comments = state.comments.filter(function (c) {
        return String(c.footprint_id) !== fid;
      });
      state.likes = state.likes.filter(function (x) {
        return String(x.footprint_id) !== fid;
      });
      state.favs = state.favs.filter(function (x) {
        return String(x.footprint_id) !== fid;
      });
      state.recRank = null;
      renderFigures();
      renderWorldbook();
      renderTabs();
      render();
      toast("那条足迹已经删掉了");
    } catch (err) {
      toast(window.WFNet ? window.WFNet.friendlyError(err, "删除") : ((err && err.message) || "删除失败"));
    }
  }

  async function onDeleteComment(id) {
    if (!window.confirm("删掉这条评论？")) return;
    try {
      await window.WFStore.removeComment(id, { nickname: myNick() });
      state.comments = state.comments.filter(function (c) {
        return String(c.id) !== String(id);
      });
      renderFigures();
      render();
      toast("评论已删除");
    } catch (err) {
      toast(window.WFNet ? window.WFNet.friendlyError(err, "删除评论") : ((err && err.message) || "删除失败"));
    }
  }

  async function submitComment(form) {
    /* 未登录先拦截：弹登录框，不发起写入（找茬 P1-2 / 老秦 P0-01） */
    if (needAuth()) return;
    const id = form.getAttribute("data-cmt-form");
    const input = form.querySelector("input");
    const btn = form.querySelector("button");
    const content = (input.value || "").trim();

    if (!content) {
      input.focus();
      return;
    }

    btn.disabled = true;
    btn.textContent = "发送中";
    const u = meUser();
    try {
      const row = await window.WFStore.addComment({
        footprint_id: id,
        nickname: (u && u.nickname) ? String(u.nickname).trim() : (myNick() || "匿名旅人"),
        content: content,
        owner_id: u && u.id ? String(u.id) : null,
        client_id: window.WFNet ? window.WFNet.genId() : "c-" + Date.now()
      });
      if (!state.comments.some(function (c) { return String(c.id) === String(row.id); })) state.comments.push(row);
      state.threads.add(String(id));
      input.value = "";
      render();
      renderFigures();
    } catch (err) {
      btn.textContent = "失败了";
      toast(window.WFNet ? window.WFNet.friendlyError(err, "评论") : ((err && err.message) || "评论失败，稍后再试"));
      setTimeout(function () { btn.textContent = "发送"; }, 1400);
    } finally {
      btn.disabled = false;
      if (btn.textContent === "发送中") btn.textContent = "发送";
    }
  }

  /* ================= 大图 ================= */
  function paintLightbox() {
    const row = state.lb[state.lbIndex];
    if (!row) return;
    const p = placeOf(row);
    $("#lbImg").src = safeMedia(row.photo_url);
    $("#lbCap").innerHTML =
      "<b>" + esc(p.name) + "</b>" +
      esc(row.nickname || "匿名旅人") + " · " + esc(formatDate(row.visit_date || row.created_at)) +
      (row.message ? "　" + esc(row.message) : "");
  }

  let lightboxOpener = null; /* 打开大图前的焦点元素，关闭后归还（老秦 P2-12） */

  function openLightbox(i) {
    if (!state.lb.length || i < 0) return;
    state.lbIndex = i;
    paintLightbox();
    const box = $("#lightbox");
    const wasOpen = box.classList.contains("is-open");
    if (!wasOpen && window.WFUI) lightboxOpener = window.WFUI.rememberFocus();
    box.classList.add("is-open");
    box.setAttribute("aria-hidden", "false");
    if (!wasOpen) lockBody();
    /* 焦点圈定在大图弹层内并移到关闭键（老秦 P2-12）；灯箱用 visibility 过渡，补两次延迟重试 */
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

  function stepLightbox(dir) {
    if (!state.lb.length) return;
    state.lbIndex = (state.lbIndex + dir + state.lb.length) % state.lb.length;
    paintLightbox();
  }

  function closeLightbox() {
    const box = $("#lightbox");
    if (!box.classList.contains("is-open")) return;
    box.classList.remove("is-open");
    box.setAttribute("aria-hidden", "true");
    unlockBody();
    if (window.WFUI) window.WFUI.restoreFocus(lightboxOpener);
    lightboxOpener = null;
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
    renderModeBadge(window.WFStore.init());

    try {
      state.rows = await window.WFStore.list();
      const social = await Promise.all([
        window.WFStore.allComments().catch(function () { return []; }),
        window.WFStore.allLikes().catch(function () { return []; }),
        window.WFStore.allFavorites().catch(function () { return []; }),
        window.WFStore.allFollows().catch(function () { return []; })
      ]);
      state.comments = social[0] || [];
      state.likes = social[1] || [];
      state.favs = social[2] || [];
      state.follows = social[3] || [];
      const stale = window.WFStore.staleInfo && window.WFStore.staleInfo();
      if (stale) toast("当前显示的是 " + stale.age + " 分钟前的缓存，网络恢复后会自动刷新");
    } catch (err) {
      state.rows = state.rows || [];
      state.comments = state.comments || [];
      toast(window.WFNet ? window.WFNet.friendlyError(err, "读取足迹墙") : "读取数据失败，稍后再试");
    }

    state.ready = true;
    renderFigures();
    renderWorldbook();
    renderTabs();
    render();
    renderNow();

    /* 登录 / 退出后重新渲染一遍（关注按钮、删除按钮都跟身份有关） */
    if (window.WFAuth && window.WFAuth.onChange) {
      window.WFAuth.onChange(function () {
        if (!state.ready) return;
        renderTabs();
        render();
      });
    }

    /* 从顶栏搜索进来时，带上 ?q= 关键词 */
    const initial = new URLSearchParams(location.search).get("q");
    if (initial) {
      state.keyword = initial;
      const box = $("#feedSearch");
      if (box) box.value = initial;
      const top = $("#topSearchInput");
      if (top) top.value = initial;
      render();
    }

    /* 顶层分区：推荐 / 关注 / 最新 */
    function pickTab(tab) {
      if (!tab) return;
      state.tab = tab.getAttribute("data-tab");
      state.shown = PAGE;
      if (state.tab === "rec") state.recRank = null;
      renderTabs();
      render();
    }
    function pickChip(chip) {
      if (!chip) return;
      state.filter = chip.getAttribute("data-filter");
      state.shown = PAGE;
      $("#feedChips").querySelectorAll(".fchip").forEach(function (b) {
        b.classList.toggle("is-active", b === chip);
      });
      syncTablist($("#feedChips"), ".fchip");
      render();
    }
    function pickRegion(btn) {
      if (!btn) return;
      setRegionState(btn.getAttribute("data-region"));
    }
    function pickTime(btn) {
      if (!btn) return;
      setTimeState(btn.getAttribute("data-time"));
    }
    syncTablist($("#feedChips"), ".fchip");
    bindRovingKeys($("#feedTabs"), ".ftab", pickTab);
    bindRovingKeys($("#feedChips"), ".fchip", pickChip);
    $("#feedTabs").addEventListener("click", function (e) {
      pickTab(e.target.closest("[data-tab]"));
    });

    /* 筛选 */
    $("#feedChips").addEventListener("click", function (e) {
      pickChip(e.target.closest("[data-filter]"));
    });
    $("#feedRegions").addEventListener("click", function (e) {
      pickRegion(e.target.closest("[data-region]"));
    });
    $("#feedTimes").addEventListener("click", function (e) {
      pickTime(e.target.closest("[data-time]"));
    });
    $("#feedClear").addEventListener("click", function () {
      resetFilters();
    });

    /* 排序 */
    $("#feedSort").addEventListener("click", function (e) {
      const btn = e.target.closest("[data-sort]");
      if (!btn) return;
      state.sort = btn.getAttribute("data-sort");
      state.shown = PAGE;
      $("#feedSort").querySelectorAll(".fsort").forEach(function (b) {
        b.classList.toggle("is-active", b === btn);
      });
      render();
    });

    /* 搜索 */
    const search = $("#feedSearch");
    let timer = null;
    search.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        state.keyword = search.value;
        state.shown = PAGE;
        render();
      }, 160);
    });

    /* 分页 */
    $("#feedMore").addEventListener("click", function () {
      state.shown += PAGE;
      render();
    });

    /* 空状态里的「回最新看看 / 清空筛选」 */
    const emptyCta = $("#feedEmptyCta");
    if (emptyCta) {
      emptyCta.addEventListener("click", function (e) {
        if (!emptyCta.getAttribute("data-jump-all")) return;
        e.preventDefault();
        resetFilters();
        state.tab = "all";
        state.shown = PAGE;
        renderTabs();
        render();
      });
    }

    /* 流内交互：赞 / 收藏 / 关注 / 删除 / 评论开关 / 展开 / 看大图 */
    $("#feed").addEventListener("click", function (e) {
      const like = e.target.closest("[data-like]");
      if (like) {
        onLike(like.getAttribute("data-like"));
        return;
      }

      const fav = e.target.closest("[data-fav]");
      if (fav) {
        onFav(fav.getAttribute("data-fav"));
        return;
      }

      const follow = e.target.closest("[data-follow]");
      if (follow) {
        onFollow(follow.getAttribute("data-follow"));
        return;
      }

      const del = e.target.closest("[data-del]");
      if (del) {
        const row = state.rows.find(function (r) {
          return String(r.id) === String(del.getAttribute("data-del"));
        });
        if (row) onDelete(row);
        return;
      }

      const cmtDel = e.target.closest("[data-cmt-del]");
      if (cmtDel) {
        onDeleteComment(cmtDel.getAttribute("data-cmt-del"));
        return;
      }

      const toggle = e.target.closest("[data-toggle]");
      if (toggle) {
        const id = String(toggle.getAttribute("data-toggle"));
        state.threads.has(id) ? state.threads.delete(id) : state.threads.add(id);
        const thread = document.querySelector('[data-thread="' + id + '"]');
        if (thread) thread.hidden = !state.threads.has(id);
        if (state.threads.has(id)) {
          const input = thread.querySelector("input");
          if (input) setTimeout(function () { input.focus(); }, 60);
        }
        return;
      }

      const expand = e.target.closest("[data-expand]");
      if (expand) {
        state.expanded.add(String(expand.getAttribute("data-expand")));
        render();
        return;
      }

      const shot = e.target.closest("[data-shot-index]");
      if (shot) {
        openLightbox(Number(shot.getAttribute("data-shot-index")));
      }
    });

    /* 空状态里的「也许你会想看这几个人」 */
    const suggest = $("#feedSuggest");
    if (suggest) {
      suggest.addEventListener("click", function (e) {
        const btn = e.target.closest("[data-follow]");
        if (!btn) return;
        onFollow(btn.getAttribute("data-follow"));
      });
    }

    $("#feed").addEventListener("submit", function (e) {
      const form = e.target.closest("[data-cmt-form]");
      if (!form) return;
      e.preventDefault();
      submitComment(form);
    });

    /* 首屏「刚刚有人发」 */
    const nowList = $("#wallNowList");
    if (nowList) {
      nowList.addEventListener("click", function (e) {
        const item = e.target.closest("[data-now-index]");
        if (!item) return;
        openLightbox(Number(item.getAttribute("data-now-index")));
      });
    }

    /* 大图交互 */
    const lb = $("#lightbox");
    lb.addEventListener("click", function (e) {
      if (e.target.closest("[data-lb-close]") || e.target === lb) closeLightbox();
      if (e.target.closest("[data-lb-prev]")) stepLightbox(-1);
      if (e.target.closest("[data-lb-next]")) stepLightbox(1);
    });

    document.addEventListener("keydown", function (e) {
      if (!$("#lightbox").classList.contains("is-open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
    });
  });

  window.WFWall = {
    state: state,
    setRegion: setRegionState,
    setTime: setTimeState,
    setFilter: function (v) {
      if (["all", "photo", "commented", "custom", "saved", "mine"].indexOf(v) === -1) return false;
      state.filter = v;
      state.shown = PAGE;
      syncFilterChips();
      render();
      return true;
    },
    setSort: function (v) {
      if (["new", "hot"].indexOf(v) === -1) return false;
      state.sort = v;
      state.shown = PAGE;
      const sortBox = $("#feedSort");
      if (sortBox) sortBox.querySelectorAll(".fsort").forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-sort") === v);
      });
      render();
      return true;
    },
    setNow: function (ms) {
      state.nowOverride = typeof ms === "number" && isFinite(ms) ? ms : null;
      render();
    },
    filtered: filtered,
    filteredIds: function () {
      return filtered().map(function (r) { return String(r.id); });
    },
    resetFilters: resetFilters
  };
})();
