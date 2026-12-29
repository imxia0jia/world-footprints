/* ============================================================
   世界足迹 · 站长后台（v2.9，js/admin.js）
   window.WFAdmin = { state, refresh, loadOverview, loadFootprints, loadComments,
                      loadUsers, askDeleteFootprint, askDeleteComment, closeConfirm,
                      destroy, init, setTab, doConfirm, boot }
   ------------------------------------------------------------
   · 不是「免登录管理员」：权限绑定站长账号，真正防线是云端 RLS + RPC（is_admin()）
   · 三态：gate（未登录 / 非云端模式）· denied（已登录但非管理员）· admin（rpc is_admin=true）
   · 不写死任何站长邮箱 / uid / token；昵称一律取当前会话
   · 所有 RPC / 查询都包 try/catch：失败只给行内提示与 toast，绝不 console.error / 抛全局错误
   · 删除走显式二次确认（默认焦点在「取消」，Esc / 遮罩 = 取消，焦点归还触发按钮）
   ============================================================ */
(function () {
  "use strict";

  var BUCKET_DEFAULT = "footprints";

  var state = {
    mode: "",              /* "" 未判定 | gate | denied | admin | error */
    booted: false,
    me: null,              /* WFAuth.user() */
    isAdmin: null,         /* true / false / null */
    tab: "footprints",     /* footprints | comments | users */
    overview: null,        /* { users, footprints, comments, likes, follows, messages } */
    overviewLoading: false,
    ovError: "",
    footprints: [],
    comments: [],
    users: [],
    fpLoaded: false,
    cmLoaded: false,
    usLoaded: false,
    fpLoading: false,
    cmLoading: false,
    usLoading: false,
    fpError: "",
    cmError: "",
    usError: "",
    busy: false,
    confirm: null,         /* { type, id, row, quoteHTML } */
    confirmOpener: null,
    confirmBusy: false,
    confirmErr: ""
  };
  var confirmCtrl = null;

  /* ============================================================
     一、小工具
     ============================================================ */
  function byId(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  /* 时间格式：YYYY-MM-DD HH:mm（本地时区） */
  function fmtTime(v) {
    if (v == null || v === "") return "";
    var d = v instanceof Date ? v : new Date(v);
    if (isNaN(d.getTime())) return String(v);
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  function errMsg(err) {
    var m = String((err && (err.message || err.error_description || err.error || err)) || "");
    if (/forbidden/i.test(m)) return "forbidden";
    if (/Failed to fetch|NetworkError|timeout|timed out|Load failed|请求超时/i.test(m) || (err && err.isTimeout)) return "网络开小差了，稍后再试";
    if (/JWT|not authenticated|permission denied|42501|PGRST301/i.test(m)) return "没有权限执行这个操作";
    return m || "出了点问题";
  }

  function announce(msg) {
    var live = byId("adLive");
    if (live) live.textContent = msg || "";
  }

  function toast(msg) {
    if (window.WFUI && typeof window.WFUI.toast === "function") window.WFUI.toast(msg);
    announce(msg);
  }

  function tryFocus(el) {
    if (!el || typeof el.focus !== "function") return;
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }
  }

  function getSb() { return window.WFSB || null; }

  function withTimeout(p, ms, label) {
    var pr = Promise.resolve(p);
    try {
      if (window.WFNet && typeof window.WFNet.timeout === "function") return window.WFNet.timeout(pr, ms, label);
    } catch (e) {}
    return Promise.race([
      pr,
      new Promise(function (_, rej) {
        setTimeout(function () {
          var e = new Error("请求超时" + (label ? "：" + label : ""));
          e.isTimeout = true;
          rej(e);
        }, ms || 8000);
      })
    ]);
  }

  function safeUrl(u) {
    var s = String(u == null ? "" : u).trim();
    if (!s) return "";
    if (/^https?:\/\//i.test(s)) return s;
    if (/^(\.\/|\/|assets\/)/.test(s)) return s;
    return "";
  }

  function lmName(id) {
    try {
      var list = window.LANDMARKS || [];
      for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i].name || "";
    } catch (e) {}
    return "";
  }

  function placeOf(row) {
    if (!row) return "—";
    if (row.place_name) return String(row.place_name);
    var n = lmName(row.landmark_id);
    if (n) return n;
    if (row.landmark_id === "custom") return "自由地点";
    return row.landmark_id ? String(row.landmark_id) : "—";
  }

  /* 与 store.js urlsToPaths 相同的解析：public URL → bucket 内路径 */
  function urlsToPaths(row) {
    var out = [];
    [row && row.photo_url, row && row.video_url].forEach(function (u) {
      var m = String(u || "").match(/\/object\/public\/[^/]+\/(.+)$/);
      if (m) {
        var path = m[1].split("?")[0];
        try { path = decodeURIComponent(path); } catch (e) {}
        if (path && out.indexOf(path) < 0) out.push(path);
      }
    });
    return out;
  }

  /* ============================================================
     二、三态切换（gate / denied / admin / error）
     ============================================================ */
  function setModeBadge(cloud) {
    var el = byId("modeBadge");
    if (!el) return;
    el.textContent = cloud ? "云端模式" : "本地演示模式";
    el.classList.toggle("is-cloud", !!cloud);
  }

  function clearListDom() {
    ["adFpList", "adCmList", "adUsList"].forEach(function (id) {
      var el = byId(id);
      if (el) el.innerHTML = "";
    });
    ["adFpEmpty", "adCmEmpty", "adUsEmpty", "adFpErr", "adCmErr", "adUsErr", "adFpLoading", "adCmLoading", "adUsLoading"].forEach(function (id) {
      var el = byId(id);
      if (el) el.hidden = true;
    });
    ["adTabNFp", "adTabNCm", "adTabNUs"].forEach(function (id) {
      var el = byId(id);
      if (el) el.textContent = "";
    });
  }

  function clearData() {
    /* v2.9 找茬：登出 / 换号 / 权限失效时，若确认弹层还开着必须一起关掉，否则弹层会悬在门页上、body 锁死 */
    var cm = byId("adConfirmModal");
    if (state.confirm || (cm && cm.classList.contains("is-open"))) closeConfirm(true);
    state.overview = null;
    state.overviewLoading = false;
    state.ovError = "";
    state.footprints = [];
    state.comments = [];
    state.users = [];
    state.fpLoaded = state.cmLoaded = state.usLoaded = false;
    state.fpLoading = state.cmLoading = state.usLoading = false;
    state.fpError = state.cmError = state.usError = "";
    state.confirm = null;
    state.confirmErr = "";
    var map = { adOvUsers: 1, adOvFootprints: 1, adOvComments: 1, adOvLikes: 1, adOvFollows: 1, adOvMessages: 1 };
    Object.keys(map).forEach(function (id) { var el = byId(id); if (el) el.textContent = "—"; });
    var al = byId("adAlert");
    if (al) { al.hidden = true; al.textContent = ""; }
    var up = byId("adUpdated");
    if (up) up.textContent = "";
    clearListDom();
  }

  function showGate(note, isErr, checking) {
    state.mode = "gate";
    var g = byId("adGate"), d = byId("adDenied"), v = byId("adView");
    if (d) d.hidden = true;
    if (v) v.hidden = true;
    var noteEl = byId("adGateNote");
    if (noteEl) {
      noteEl.textContent = note || "";
      noteEl.hidden = !note;
      noteEl.className = "ad-gate-note" + (isErr ? " is-err" : "");
    }
    var btn = byId("adGateLogin");
    if (btn) {
      btn.hidden = !!checking;
      /* 线上冒烟补丁：已登录但权限核对超时/失败时，按钮是「重试」（重新判定），不是「登录」 */
      btn.textContent = (isErr && state.me) ? "重试" : "登录";
    }
    if (g) g.hidden = false;
  }

  function showDenied() {
    state.mode = "denied";
    var g = byId("adGate"), d = byId("adDenied"), v = byId("adView");
    if (g) g.hidden = true;
    if (v) v.hidden = true;
    if (d) d.hidden = false;
  }

  function showView() {
    state.mode = "admin";
    var g = byId("adGate"), d = byId("adDenied"), v = byId("adView");
    if (g) g.hidden = true;
    if (d) d.hidden = true;
    if (v) v.hidden = false;
    var hello = byId("adHello");
    if (hello) {
      var nick = (state.me && state.me.nickname) ? String(state.me.nickname) : "站长";
      hello.textContent = nick + "，今天想整理哪一块？";
    }
  }

  var evalSeq = 0;

  /* 判定当前会话：门页 / 无权限 / 管理员 */
  async function evaluate() {
    var seq = ++evalSeq;
    var auth = window.WFAuth;
    var sb = getSb();
    state.me = auth && typeof auth.user === "function" ? auth.user() : null;
    var isCloud = !!(auth && typeof auth.mode === "function" && auth.mode() === "cloud" && sb);

    if (!state.me || !isCloud) {
      if (seq !== evalSeq) return state.mode;
      clearData();
      showGate(state.me ? "当前是本地演示模式（数据只存在这台电脑的浏览器里），站长后台只在云端模式可用。" : "");
      return state.mode;
    }

    state.mode = "checking";
    /* v2.9 找茬：核对期间先清空并收起旧视图，避免换号后 is_admin 还在路上时把上一位管理员的列表留在页面上 */
    clearData();
    showGate("正在核对站长权限…", false, true);
    state.mode = "checking";
    try {
      var res = await withTimeout(sb.rpc("is_admin"), 20000, "核对站长权限");
      if (seq !== evalSeq) return state.mode;
      if (res && res.error) throw res.error;
      state.isAdmin = !!(res && res.data === true);
    } catch (err) {
      if (seq !== evalSeq) return state.mode;
      state.isAdmin = null;
      clearData();
      showGate("没能确认站长权限：" + errMsg(err) + "。稍后刷新页面试试。", true);
      state.mode = "error";
      return state.mode;
    }

    if (!state.isAdmin) {
      clearData();
      showDenied();
      return state.mode;
    }

    clearData();
    showView();
    refresh().catch(function () {});
    return state.mode;
  }

  /* ============================================================
     三、数据加载
     ============================================================ */
  function num(v) {
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }

  async function loadOverview() {
    if (!state.isAdmin) return null;
    state.overviewLoading = true;
    renderOverview();
    try {
      var sb = getSb();
      if (!sb) throw new Error("云端未连接");
      var res = await withTimeout(sb.rpc("admin_overview"), 25000, "加载概览");
      if (state.mode !== "admin" || !state.isAdmin) { state.overviewLoading = false; return null; }
      if (res && res.error) throw res.error;
      var d = (res && res.data) || {};
      state.overview = {
        users: num(d.users), footprints: num(d.footprints), comments: num(d.comments),
        likes: num(d.likes), follows: num(d.follows), messages: num(d.messages)
      };
      state.ovError = "";
    } catch (err) {
      if (state.mode !== "admin" || !state.isAdmin) { state.overviewLoading = false; return null; }
      state.ovError = errMsg(err);
      if (state.ovError === "forbidden") {
        state.overviewLoading = false;
        state.isAdmin = false;
        var ml = byId("userMenuAdmin");
        if (ml) ml.hidden = true;
        clearData();
        showDenied();
        return null;
      }
    }
    state.overviewLoading = false;
    renderOverview();
    return state.overview;
  }

  async function loadFootprints() {
    if (!state.isAdmin) return [];
    state.fpLoading = true;
    state.fpError = "";
    renderFootprints();
    try {
      var sb = getSb();
      if (!sb) throw new Error("云端未连接");
      var res = await withTimeout(sb.from("footprints").select("*").order("created_at", { ascending: false }).limit(100), 25000, "加载足迹");
      if (state.mode !== "admin" || !state.isAdmin) { state.fpLoading = false; return []; }
      if (res && res.error) throw res.error;
      state.footprints = Array.isArray(res && res.data) ? res.data : [];
      state.fpLoaded = true;
    } catch (err) {
      if (state.mode !== "admin" || !state.isAdmin) { state.fpLoading = false; return []; }
      state.fpError = errMsg(err);
    }
    state.fpLoading = false;
    renderFootprints();
    return state.footprints;
  }

  async function loadComments() {
    if (!state.isAdmin) return [];
    state.cmLoading = true;
    state.cmError = "";
    renderComments();
    try {
      var sb = getSb();
      if (!sb) throw new Error("云端未连接");
      var res = await withTimeout(sb.from("comments").select("*").order("created_at", { ascending: false }).limit(100), 25000, "加载评论");
      if (state.mode !== "admin" || !state.isAdmin) { state.cmLoading = false; return []; }
      if (res && res.error) throw res.error;
      state.comments = Array.isArray(res && res.data) ? res.data : [];
      state.cmLoaded = true;
    } catch (err) {
      if (state.mode !== "admin" || !state.isAdmin) { state.cmLoading = false; return []; }
      state.cmError = errMsg(err);
    }
    state.cmLoading = false;
    renderComments();
    return state.comments;
  }

  async function loadUsers() {
    if (!state.isAdmin) return [];
    state.usLoading = true;
    state.usError = "";
    renderUsers();
    try {
      var sb = getSb();
      if (!sb) throw new Error("云端未连接");
      var res = await withTimeout(sb.rpc("admin_list_users"), 25000, "加载用户");
      if (state.mode !== "admin" || !state.isAdmin) { state.usLoading = false; return []; }
      if (res && res.error) throw res.error;
      state.users = Array.isArray(res && res.data) ? res.data : [];
      state.usLoaded = true;
    } catch (err) {
      if (state.mode !== "admin" || !state.isAdmin) { state.usLoading = false; return []; }
      state.usError = errMsg(err);
    }
    state.usLoading = false;
    renderUsers();
    return state.users;
  }

  /* ============================================================
     四、渲染
     ============================================================ */
  function renderOverview() {
    var ov = state.overview;
    var map = { users: "adOvUsers", footprints: "adOvFootprints", comments: "adOvComments", likes: "adOvLikes", follows: "adOvFollows", messages: "adOvMessages" };
    Object.keys(map).forEach(function (k) {
      var el = byId(map[k]);
      if (el) el.textContent = (ov && ov[k] != null) ? String(ov[k]) : "—";
    });
    var tb = byId("adOverview");
    if (tb) tb.classList.toggle("is-loading", !!state.overviewLoading);
    var al = byId("adAlert");
    if (al) {
      if (state.ovError && state.isAdmin) {
        al.textContent = "概览加载失败：" + state.ovError + "，可以点右上角「刷新」重试。";
        al.hidden = false;
      } else {
        al.textContent = "";
        al.hidden = true;
      }
    }
  }

  function fpRowHTML(row) {
    var id = esc(row && row.id != null ? row.id : "");
    var pu = safeUrl(row && row.photo_url), vu = safeUrl(row && row.video_url);
    var thumb;
    if (pu) thumb = '<img src="' + esc(pu) + '" alt="" loading="lazy" />';
    else if (vu) thumb = '<span class="ad-thumb-ico" aria-hidden="true">▶</span><span class="ad-thumb-cap">视频</span>';
    else thumb = '<span class="ad-thumb-ico" aria-hidden="true">足迹</span>';
    return '<li class="ad-row ad-fp" data-id="' + id + '">' +
      '<div class="ad-thumb' + (pu ? " has-img" : "") + '">' + thumb + "</div>" +
      '<div class="ad-row-main">' +
        '<p class="ad-row-top">' +
          '<b class="ad-nick">' + esc((row && row.nickname) || "匿名旅人") + "</b>" +
          '<span class="ad-place">' + esc(placeOf(row)) + "</span>" +
          '<time class="ad-time">' + esc(fmtTime(row && row.created_at)) + "</time>" +
        "</p>" +
        '<p class="ad-msg">' + esc((row && row.message) || "（这条足迹没有留下文字）") + "</p>" +
      "</div>" +
      '<button class="btn btn-ghost btn-sm ad-del" type="button" data-ad-del="footprint" data-id="' + id + '" aria-label="删除这条足迹">删除</button>' +
    "</li>";
  }

  function renderFootprints() {
    var list = byId("adFpList");
    if (list) list.innerHTML = state.footprints.map(fpRowHTML).join("");
    var n = byId("adTabNFp");
    if (n) n.textContent = state.fpLoaded ? String(state.footprints.length) : "";
    var ld = byId("adFpLoading");
    if (ld) ld.hidden = !(state.fpLoading && state.footprints.length === 0);
    var em = byId("adFpEmpty");
    if (em) em.hidden = !(state.fpLoaded && !state.fpLoading && !state.fpError && state.footprints.length === 0);
    var er = byId("adFpErr");
    if (er) { er.textContent = state.fpError ? "足迹加载失败：" + state.fpError + "，可以点右上角「刷新」重试。" : ""; er.hidden = !state.fpError; }
  }

  function cmRowHTML(row) {
    var id = esc(row && row.id != null ? row.id : "");
    var ref = String((row && row.footprint_id) || "").slice(0, 8);
    return '<li class="ad-row ad-cm" data-id="' + id + '">' +
      '<div class="ad-row-main">' +
        '<p class="ad-row-top">' +
          '<b class="ad-nick">' + esc((row && row.nickname) || "匿名旅人") + "</b>" +
          '<span class="ad-fp-ref" title="所属足迹">#' + esc(ref || "—") + "</span>" +
          '<time class="ad-time">' + esc(fmtTime(row && row.created_at)) + "</time>" +
        "</p>" +
        '<p class="ad-msg">' + esc((row && row.content) || "（空评论）") + "</p>" +
      "</div>" +
      '<button class="btn btn-ghost btn-sm ad-del" type="button" data-ad-del="comment" data-id="' + id + '" aria-label="删除这条评论">删除</button>' +
    "</li>";
  }

  function renderComments() {
    var list = byId("adCmList");
    if (list) list.innerHTML = state.comments.map(cmRowHTML).join("");
    var n = byId("adTabNCm");
    if (n) n.textContent = state.cmLoaded ? String(state.comments.length) : "";
    var ld = byId("adCmLoading");
    if (ld) ld.hidden = !(state.cmLoading && state.comments.length === 0);
    var em = byId("adCmEmpty");
    if (em) em.hidden = !(state.cmLoaded && !state.cmLoading && !state.cmError && state.comments.length === 0);
    var er = byId("adCmErr");
    if (er) { er.textContent = state.cmError ? "评论加载失败：" + state.cmError + "，可以点右上角「刷新」重试。" : ""; er.hidden = !state.cmError; }
  }

  function usRowHTML(u) {
    var created = fmtTime(u && u.created_at);
    var last = u && u.last_sign_in_at ? fmtTime(u.last_sign_in_at) : "从未";
    return '<tr data-id="' + esc((u && u.id) || "") + '">' +
      '<td class="ad-u-nick">' + esc((u && u.nickname) || "—") + "</td>" +
      '<td class="ad-u-mail">' + esc((u && u.email) || "—") + "</td>" +
      "<td>" + esc(created || "—") + "</td>" +
      "<td>" + esc(last || "从未") + "</td>" +
      '<td class="ad-num">' + esc(String(u && u.footprint_count != null ? u.footprint_count : 0)) + "</td>" +
    "</tr>";
  }

  function renderUsers() {
    var list = byId("adUsList");
    if (list) list.innerHTML = state.users.map(usRowHTML).join("");
    var n = byId("adTabNUs");
    if (n) n.textContent = state.usLoaded ? String(state.users.length) : "";
    var ld = byId("adUsLoading");
    if (ld) ld.hidden = !(state.usLoading && state.users.length === 0);
    var wrap = byId("adUsWrap");
    if (wrap) wrap.hidden = !(state.users.length > 0);
    var em = byId("adUsEmpty");
    if (em) em.hidden = !(state.usLoaded && !state.usLoading && !state.usError && state.users.length === 0);
    var er = byId("adUsErr");
    if (er) { er.textContent = state.usError ? "用户加载失败：" + state.usError + "，可以点右上角「刷新」重试。" : ""; er.hidden = !state.usError; }
  }

  /* ============================================================
     五、Tab 切换与刷新
     ============================================================ */
  async function setTab(tab) {
    if (tab !== "footprints" && tab !== "comments" && tab !== "users") return false;
    state.tab = tab;
    var tabs = document.querySelectorAll("#adTabs .ad-tab");
    Array.prototype.forEach.call(tabs, function (b) {
      var on = b.getAttribute("data-tab") === tab;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.setAttribute("tabindex", on ? "0" : "-1");
    });
    var panels = { footprints: "adPanelFootprints", comments: "adPanelComments", users: "adPanelUsers" };
    Object.keys(panels).forEach(function (k) {
      var p = byId(panels[k]);
      if (p) p.hidden = k !== tab;
    });
    if (!state.isAdmin) return true;
    try {
      if (tab === "footprints" && !state.fpLoaded) await loadFootprints();
      else if (tab === "comments" && !state.cmLoaded) await loadComments();
      else if (tab === "users" && !state.usLoaded) await loadUsers();
    } catch (e) {}
    return true;
  }

  async function refresh() {
    if (!state.isAdmin) return false;
    if (state.busy) return false;
    state.busy = true;
    var btn = byId("adRefresh");
    if (btn) { btn.disabled = true; btn.textContent = "刷新中…"; }
    try {
      var jobs = [loadOverview()];
      if (state.tab === "comments") jobs.push(loadComments());
      else if (state.tab === "users") jobs.push(loadUsers());
      else jobs.push(loadFootprints());
      await Promise.all(jobs);
    } catch (e) {}
    state.busy = false;
    if (state.isAdmin) {
      if (btn) { btn.disabled = false; btn.textContent = "刷新"; }
      var up = byId("adUpdated");
      if (up) up.textContent = "更新于 " + fmtTime(new Date());
    }
    return true;
  }

  /* ============================================================
     六、删除：确认弹层 + 二次确认
     ============================================================ */
  function confirmFocusables() {
    var panel = byId("adConfirmPanel");
    if (!panel) return [];
    var list = panel.querySelectorAll('a[href],button:not([disabled]):not([hidden]),[tabindex]:not([tabindex="-1"])');
    return Array.prototype.slice.call(list).filter(function (el) { return el.offsetParent !== null || el === document.activeElement; });
  }

  function openConfirm(spec) {
    try {
      var modal = byId("adConfirmModal");
      if (!modal) return false;
      var wasOpen = modal.classList.contains("is-open");
      state.confirm = spec;
      state.confirmErr = "";
      state.confirmBusy = false;
      state.confirmOpener = (window.WFUI && typeof window.WFUI.rememberFocus === "function")
        ? window.WFUI.rememberFocus()
        : document.activeElement;

      var isFp = spec.type === "footprint";
      var kind = byId("adConfirmKind"), title = byId("adConfirmTitle"), quote = byId("adConfirmQuote"), warn = byId("adConfirmWarn");
      var errEl = byId("adConfirmErr"), ok = byId("adConfirmOk"), cancel = byId("adConfirmCancel");
      if (kind) kind.textContent = isFp ? "DELETE · FOOTPRINT" : "DELETE · COMMENT";
      if (title) title.textContent = isFp ? "删除这条足迹？" : "删除这条评论？";
      if (quote) quote.innerHTML = spec.quoteHTML || "";
      if (warn) warn.textContent = isFp
        ? "将同时删除其评论、点赞、收藏与照片/视频文件，且不可恢复。"
        : "这条评论会从所有旅人的视线里消失，且不可恢复。";
      if (errEl) { errEl.hidden = true; errEl.textContent = ""; }
      if (ok) { ok.disabled = false; ok.textContent = isFp ? "确认删除足迹" : "确认删除评论"; }
      if (cancel) cancel.disabled = false;

      if (confirmCtrl) { confirmCtrl.open(state.confirmOpener); }
      else {
        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
        if (!wasOpen) {
          if (window.WFUI && window.WFUI.lockBody) { try { window.WFUI.lockBody(); } catch (e) {} } else { document.body.classList.add("is-locked"); }
        }
        tryFocus(cancel);
        setTimeout(function () {
          if (!modal.classList.contains("is-open")) return;
          var a = document.activeElement;
          if (!a || !a.closest || !a.closest("#adConfirmPanel")) tryFocus(cancel);
        }, 40);
      }
      return true;
    } catch (e) { return false; }
  }

  function closeConfirm(force) {
    var modal = byId("adConfirmModal");
    if (!modal || !modal.classList.contains("is-open")) return false;
    if (state.confirmBusy && !force) return false;
    if (confirmCtrl) { confirmCtrl.close(); return true; }
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    if (window.WFUI && window.WFUI.unlockBody) { try { window.WFUI.unlockBody(); } catch (e) {} } else { document.body.classList.remove("is-locked"); }
    state.confirm = null;
    state.confirmBusy = false;
    state.confirmErr = "";
    var back = state.confirmOpener;
    state.confirmOpener = null;
    if (!back || !document.contains(back)) back = byId("adRefresh");
    tryFocus(back);
    return true;
  }

  function askDeleteFootprint(id) {
    var fid = String(id == null ? "" : id);
    var row = null;
    for (var i = 0; i < state.footprints.length; i++) if (String(state.footprints[i].id) === fid) { row = state.footprints[i]; break; }
    if (!row) return false;
    var quoteHTML =
      '<p class="ad-q-top"><b>' + esc(row.nickname || "匿名旅人") + "</b><span>" + esc(placeOf(row)) + "</span>" +
      '<time>' + esc(fmtTime(row.created_at)) + "</time></p>" +
      '<p class="ad-q-body">' + esc(row.message || "（这条足迹没有留下文字）") + "</p>";
    return openConfirm({ type: "footprint", id: fid, row: row, quoteHTML: quoteHTML });
  }

  function askDeleteComment(id) {
    var cid = String(id == null ? "" : id);
    var row = null;
    for (var i = 0; i < state.comments.length; i++) if (String(state.comments[i].id) === cid) { row = state.comments[i]; break; }
    if (!row) return false;
    var quoteHTML =
      '<p class="ad-q-top"><b>' + esc(row.nickname || "匿名旅人") + "</b>" +
      '<span>#' + esc(String(row.footprint_id || "").slice(0, 8)) + "</span>" +
      "<time>" + esc(fmtTime(row.created_at)) + "</time></p>" +
      '<p class="ad-q-body">' + esc(row.content || "（空评论）") + "</p>";
    return openConfirm({ type: "comment", id: cid, row: row, quoteHTML: quoteHTML });
  }

  async function removeStoragePaths(paths) {
    var sb = getSb();
    if (!sb || !sb.storage || !paths || !paths.length) return false;
    try {
      var bucket = (window.APP_CONFIG && window.APP_CONFIG.bucket) || BUCKET_DEFAULT;
      var res = await withTimeout(sb.storage.from(bucket).remove(paths), 20000, "清理照片/视频文件");
      if (res && res.error) throw res.error;
      return true;
    } catch (e) {
      return false;
    }
  }

  async function doConfirm() {
    var spec = state.confirm;
    if (!spec || state.confirmBusy) return false;
    state.confirmBusy = true;
    var ok = byId("adConfirmOk"), cancel = byId("adConfirmCancel"), errEl = byId("adConfirmErr");
    if (ok) { ok.disabled = true; ok.textContent = "删除中…"; }
    if (cancel) cancel.disabled = true;
    if (errEl) { errEl.hidden = true; errEl.textContent = ""; }

    try {
      var sb = getSb();
      if (!sb) throw new Error("云端未连接");

      if (spec.type === "footprint") {
        var res = await withTimeout(sb.rpc("admin_delete_footprint", { p_id: spec.id }), 25000, "删除足迹");
        if (res && res.error) throw res.error;
        state.footprints = state.footprints.filter(function (x) { return String(x.id) !== String(spec.id); });
        state.fpLoaded = true;
        var paths = urlsToPaths(spec.row || {});
        var cleaned = true;
        if (paths.length) cleaned = await removeStoragePaths(paths);
        state.confirmBusy = false;
        closeConfirm(true);
        renderFootprints();
        toast(cleaned ? "足迹已删除" : "记录已删，文件清理失败");
        loadOverview().catch(function () {});
        return true;
      }

      if (spec.type === "comment") {
        var r2 = await withTimeout(sb.from("comments").delete().eq("id", spec.id), 25000, "删除评论");
        if (r2 && r2.error) throw r2.error;
        state.comments = state.comments.filter(function (x) { return String(x.id) !== String(spec.id); });
        state.cmLoaded = true;
        state.confirmBusy = false;
        closeConfirm(true);
        renderComments();
        toast("评论已删除");
        loadOverview().catch(function () {});
        return true;
      }

      throw new Error("未知操作");
    } catch (err) {
      state.confirmBusy = false;
      state.confirmErr = errMsg(err);
      if (ok) { ok.disabled = false; ok.textContent = spec.type === "footprint" ? "确认删除足迹" : "确认删除评论"; }
      if (cancel) cancel.disabled = false;
      if (errEl) { errEl.textContent = "删除没成功：" + state.confirmErr; errEl.hidden = false; }
      announce("删除没成功：" + state.confirmErr);
      return false;
    }
  }

  /* ============================================================
     七、事件绑定与启动
     ============================================================ */
  function onKeydown(e) {
    var m = byId("adConfirmModal");
    if (!m || !m.classList.contains("is-open")) return;
    if (e.key === "Escape") {
      e.preventDefault();
      if (!state.confirmBusy) closeConfirm();
      return;
    }
    if (e.key === "Tab") {
      var list = confirmFocusables();
      if (!list.length) return;
      var first = list[0], last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); tryFocus(last); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); tryFocus(first); }
    }
  }

  function onViewClick(e) {
    if (!e.target || !e.target.closest) return;
    var tabBtn = e.target.closest(".ad-tab[data-tab]");
    if (tabBtn) {
      var tab = tabBtn.getAttribute("data-tab");
      setTab(tab).catch(function () {});
      return;
    }
    var del = e.target.closest("[data-ad-del]");
    if (del) {
      var type = del.getAttribute("data-ad-del");
      var id = del.getAttribute("data-id");
      if (type === "footprint") askDeleteFootprint(id);
      else if (type === "comment") askDeleteComment(id);
    }
  }

  function onModalClick(e) {
    var modal = byId("adConfirmModal");
    if (!modal) return;
    if (e.target === modal || (e.target.closest && e.target.closest("[data-ad-close]"))) {
      if (!state.confirmBusy) closeConfirm();
    }
  }

  /* v3.26 P2-6：click 处理提为具名函数，便于 destroy() 对称移除，避免 boot→destroy→boot 重复绑定 */
  function onCancelClick() { if (!state.confirmBusy) closeConfirm(); }
  function onOkClick() { doConfirm().catch(function () {}); }
  function onRefreshClick() { refresh().catch(function () {}); }
  function onGateLoginClick() {
    /* 线上冒烟补丁：已登录 + 核对失败（error 态）→ 点「重试」重新核对，不再弹登录框 */
    if (state.mode === "error" && state.me) { evaluate().catch(function () {}); return; }
    try { if (window.WFAuth && typeof window.WFAuth.open === "function") window.WFAuth.open("in"); } catch (e) {}
  }

  var bound = false;
  function bindEvents() {
    if (bound) return;
    bound = true;
    document.addEventListener("keydown", onKeydown);
    var view = byId("adView");
    if (view) view.addEventListener("click", onViewClick);
    var modal = byId("adConfirmModal");
    if (modal) modal.addEventListener("click", onModalClick);
    if (modal && window.WFUI && window.WFUI.bindModal) {
      confirmCtrl = window.WFUI.bindModal(modal, {
        aria: true,
        mode: "class",
        panel: "#adConfirmPanel",
        closeSelector: "[data-ad-close]",
        focusFirst: "#adConfirmCancel",
        stack: false,
        backdrop: false,
        trap: false,
        restore: false,
        onClose: function () {
          state.confirm = null;
          state.confirmBusy = false;
          state.confirmErr = "";
          var back = state.confirmOpener;
          state.confirmOpener = null;
          if (!back || !document.contains(back)) back = byId("adRefresh");
          tryFocus(back);
        }
      });
    }
    var cancel = byId("adConfirmCancel");
    if (cancel) cancel.addEventListener("click", onCancelClick);
    var ok = byId("adConfirmOk");
    if (ok) ok.addEventListener("click", onOkClick);
    var refreshBtn = byId("adRefresh");
    if (refreshBtn) refreshBtn.addEventListener("click", onRefreshClick);
    var gateLogin = byId("adGateLogin");
    if (gateLogin) gateLogin.addEventListener("click", onGateLoginClick);
  }

  function waitAuth() {
    if (!window.WFAuth) return Promise.resolve(null);
    try {
      return Promise.race([
        window.WFAuth.ready.then(function () { return window.WFAuth.user(); }),
        new Promise(function (resolve) { setTimeout(function () { resolve(window.WFAuth.user()); }, 2500); })
      ]).catch(function () { return window.WFAuth.user(); });
    } catch (e) { return Promise.resolve(window.WFAuth.user()); }
  }

  function handleAuthChange() {
    if (!state.booted) return;
    /* v2.9 找茬：同一账号只是 token 刷新时不要重走判定（避免把正在看的列表/确认弹层重置）；换人 / 登出才重新判定 */
    var me = window.WFAuth && typeof window.WFAuth.user === "function" ? window.WFAuth.user() : null;
    if (state.mode === "admin" && state.isAdmin === true && me && state.me && me.id === state.me.id) return;
    evaluate().catch(function () {});
  }

  async function boot() {
    try {
      var cloud = false;
      try { cloud = !!(window.WFSB && window.WFAuth && typeof window.WFAuth.mode === "function" && window.WFAuth.mode() === "cloud"); } catch (e0) { cloud = false; }
      setModeBadge(cloud);
      bindEvents();
      await waitAuth();
      state.booted = true;
      if (window.WFAuth && typeof window.WFAuth.onChange === "function") window.WFAuth.onChange(handleAuthChange);
      await evaluate();
    } catch (err) {
      clearData();
      showGate("页面初始化出了点问题，请刷新重试。", true);
      state.mode = "error";
    }
  }

  function destroy() {
    document.removeEventListener("keydown", onKeydown);
    /* v3.26 P2-6：与 bindEvents 对称移除全部 click 监听，避免 boot→destroy→boot 重复绑定 */
    var viewEl = byId("adView");
    if (viewEl) viewEl.removeEventListener("click", onViewClick);
    var modalEl = byId("adConfirmModal");
    if (modalEl) modalEl.removeEventListener("click", onModalClick);
    var cancelEl = byId("adConfirmCancel");
    if (cancelEl) cancelEl.removeEventListener("click", onCancelClick);
    var okEl = byId("adConfirmOk");
    if (okEl) okEl.removeEventListener("click", onOkClick);
    var refreshEl = byId("adRefresh");
    if (refreshEl) refreshEl.removeEventListener("click", onRefreshClick);
    var gateLoginEl = byId("adGateLogin");
    if (gateLoginEl) gateLoginEl.removeEventListener("click", onGateLoginClick);
    /* v3.25 P2-2：打开态优先走 confirmCtrl.close()（清 opened 标志 / body 锁 / 焦点归还 / onClose 复位）；
       ctrl 不可用时才走 wasOpen 手动剥离兜底。随后释放 ctrl 引用，避免重新 boot 后 open() 被 opened 早退挡住。 */
    var ctrlOpen = !!(confirmCtrl && typeof confirmCtrl.isOpen === "function" && confirmCtrl.isOpen());
    if (ctrlOpen) {
      try { confirmCtrl.close(); } catch (e) {}
    } else {
      var modal = byId("adConfirmModal");
      var wasOpen = !!(modal && modal.classList.contains("is-open"));
      if (modal) {
        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");
      }
      if (wasOpen) {
        if (window.WFUI && window.WFUI.unlockBody) { try { window.WFUI.unlockBody(); } catch (e) {} }
        else document.body.classList.remove("is-locked");
      }
    }
    confirmCtrl = null;
    state.confirm = null;
    state.confirmOpener = null;
    state.confirmBusy = false;
    state.confirmErr = "";
    state.booted = false;
    state.mode = "";
    bound = false; /* v3.25 P2-1：复位监听守卫，使 boot→destroy→boot 路径闭合 */
    clearData();
  }

  window.WFAdmin = {
    state: state,
    refresh: refresh,
    loadOverview: loadOverview,
    loadFootprints: loadFootprints,
    loadComments: loadComments,
    loadUsers: loadUsers,
    askDeleteFootprint: askDeleteFootprint,
    askDeleteComment: askDeleteComment,
    closeConfirm: closeConfirm,
    doConfirm: doConfirm,
    setTab: setTab,
    evaluate: evaluate,
    init: boot,
    boot: boot,
    destroy: destroy
  };

  if (document.readyState !== "complete") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();