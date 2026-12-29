/* ============================================================
   旅人私信页控制器 · js/messages.js
   ------------------------------------------------------------
   契约见 docs/视觉交付说明-青墨.md §五 + docs/世界护照-PRD-v2.md §5
   · 好友 = 互相关注；仅好友可发（取关后若有历史 → 只读）
   · 乐观发送 + 轮询 ACK + 失败重试（client_id 幂等）
   · 未读已读、移动端单栏（#msgApp.is-chat）、?with=<uid> 深链
   ============================================================ */
(function () {
  "use strict";

  const $ = function (sel) { return document.querySelector(sel); };
  const esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  const PAGE_SIZE = 30;
  /* 当前会话短轮询 3s（PRD v2 §5.4 / 找茬 P1-3）；列表/未读红点由 inbox.js 每 15s 轮询 */
  const POLL_MS = 3000;
  const SEND_GAP_MS = 600; /* 同一连接 600ms 内最多发 1 条（PRD v2 D-02） */

  const S = {
    me: null,
    profiles: [],            // [{id, nickname, updated_at}]
    byId: new Map(),
    byNick: new Map(),       // lower nick -> profile
    follows: [],
    friends: new Set(),      // lower nick
    msgs: [],                // 全部相关消息（升序）
    selected: null,          // { uid, nick }
    chatIds: new Set(),      // 服务端已确认的会话消息 id（用于渲染）
    serverChatMsgs: [],      // 当前会话已加载的服务端消息（升序）
    hasMore: true,
    loadingOlder: false,
    loading: false,
    loadTimer: null,
    poller: null,
    profileTick: 0,
    search: "",
    initialized: false,
    modalOpenTick: 0,
    /* v2.4 实时私信（Realtime INSERT，3s 轮询保留作兜底） */
    rtOff: null,
    rtUid: null,
    rtStatus: "IDLE",
    /* v3.25 P2-4 a11y：记录触发会话项 uid 用于返回列表时焦点归还（左栏节点会随渲染重建，按 uid 回查） */
    lastFocusUid: null,
    sidePane: null
  };

  /* ---------------- 小工具 ---------------- */
  function toast(msg) { if (window.WFUI && window.WFUI.toast) window.WFUI.toast(msg); }

  function setModeBadge(mode) {
    var el = $("#modeBadge");
    if (!el) return;
    var m = mode || (window.WFStore && window.WFStore.mode ? window.WFStore.mode() : "local");
    var cloud = m === "cloud";
    el.textContent = cloud ? "云端模式" : "本地演示模式";
    el.classList.toggle("is-cloud", cloud);
  }

  function parseTime(v) {
    var t = new Date(v || "").getTime();
    return isNaN(t) ? 0 : t;
  }

  function pad(n) { return String(n).padStart(2, "0"); }

  function fmtClock(v) {
    var d = new Date(v);
    if (isNaN(d.getTime())) return "";
    return pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function fmtListTime(v) {
    var d = new Date(v);
    if (isNaN(d.getTime())) return "";
    var now = new Date();
    if (sameDay(d, now)) return fmtClock(d);
    var y = new Date(now.getTime() - 86400000);
    if (sameDay(d, y)) return "昨天";
    if (d.getFullYear() === now.getFullYear()) return (d.getMonth() + 1) + "/" + d.getDate();
    return d.getFullYear() + "/" + (d.getMonth() + 1) + "/" + d.getDate();
  }

  function fmtDay(v) {
    var d = new Date(v);
    if (isNaN(d.getTime())) return "";
    var now = new Date();
    if (sameDay(d, now)) return "今天";
    var y = new Date(now.getTime() - 86400000);
    if (sameDay(d, y)) return "昨天";
    if (d.getFullYear() === now.getFullYear()) return (d.getMonth() + 1) + "月" + d.getDate() + "日";
    return d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日";
  }

  function videoURLOf(m) { return m; }

  function setLoading(show) {
    var box = $("#msgLoading");
    if (!box) return;
    if (show) {
      S.loading = true;
      clearTimeout(S.loadTimer);
      S.loadTimer = setTimeout(function () {
        if (S.loading) { box.hidden = false; box.setAttribute("aria-hidden", "false"); }
      }, 200);
    } else {
      S.loading = false;
      clearTimeout(S.loadTimer);
      box.hidden = true;
      box.setAttribute("aria-hidden", "true");
    }
  }

  function views() {
    return {
      gate: $("#msgGate"),
      loading: $("#msgLoading"),
      error: $("#msgErrorWrap"),
      app: $("#msgApp")
    };
  }

  function showGate() {
    var v = views();
    if (v.gate) v.gate.hidden = false;
    if (v.loading) v.loading.hidden = true;
    if (v.error) v.error.hidden = true;
    if (v.app) v.app.hidden = true;
    stopRealtime();
    stopPolling();
  }

  function showError() {
    var v = views();
    setLoading(false);
    if (v.gate) v.gate.hidden = true;
    if (v.error) v.error.hidden = false;
    if (v.app) v.app.hidden = true;
    stopRealtime();
    stopPolling();
  }

  function showApp() {
    var v = views();
    if (v.gate) v.gate.hidden = true;
    if (v.error) v.error.hidden = true;
    if (v.loading) v.loading.hidden = true;
    if (v.app) v.app.hidden = false;
  }

  function showPane(which) {
    var ids = { empty: "msgPaneEmpty", noprof: "msgPaneNoProfile", notfriend: "msgPaneNotFriend", chat: "msgChat" };
    Object.keys(ids).forEach(function (k) {
      var el = document.getElementById(ids[k]);
      if (el) el.hidden = k !== which;
    });
  }

  function cacheBar() {
    var info = window.WFStore.staleInfo();
    var bar = $("#msgCacheBar"), text = $("#msgCacheText"), retry = $("#msgCacheRetry");
    if (!bar) return;
    if (info) {
      if (text) text.textContent = "当前显示的是 " + info.age + " 分钟前的缓存";
      bar.hidden = false;
      if (retry && !retry._b) {
        retry._b = true;
        retry.addEventListener("click", function () {
          retry.disabled = true;
          retry.textContent = "重试中…";
          loadAllData(true).finally(function () { retry.disabled = false; retry.textContent = "重试"; });
        });
      }
    } else {
      bar.hidden = true;
    }
  }

  /* ---------------- 关系计算 ---------------- */
  function rebuildRelations() {
    S.byId = new Map();
    S.byNick = new Map();
    (S.profiles || []).forEach(function (p) {
      S.byId.set(p.id, p);
      if (p.nickname) S.byNick.set(String(p.nickname).trim().toLowerCase(), p);
    });

    var out = new Set();
    var inc = new Set();
    var meNick = S.me ? String(S.me.nickname || "").trim().toLowerCase() : "";
    (S.follows || []).forEach(function (f) {
      var a = String(f.follower || "").trim().toLowerCase();
      var b = String(f.followee || "").trim().toLowerCase();
      if (a === meNick && b) out.add(b);
      if (b === meNick && a) inc.add(a);
    });
    S.friends = new Set();
    out.forEach(function (n) { if (inc.has(n)) S.friends.add(n); });
  }

  function isFriendNick(nick) {
    return S.friends.has(String(nick || "").trim().toLowerCase());
  }

  function profileOfNick(nick) {
    return S.byNick.get(String(nick || "").trim().toLowerCase()) || null;
  }

  function peerOfMsg(m) {
    if (!m || !S.me) return null;
    if (m.sender_id === S.me.id) {
      var rp = S.byId.get(m.receiver_id);
      return { uid: m.receiver_id, nick: (rp && rp.nickname) || m.receiver_nickname || "旅人" };
    }
    var sp = S.byId.get(m.sender_id);
    return { uid: m.sender_id, nick: (sp && sp.nickname) || m.sender_nickname || "旅人" };
  }

  function msgsWith(uid) {
    return S.msgs.filter(function (m) {
      return (m.sender_id === S.me.id && m.receiver_id === uid) || (m.sender_id === uid && m.receiver_id === S.me.id);
    });
  }

  function unreadByPeer() {
    var map = new Map();
    S.msgs.forEach(function (m) {
      if (m.receiver_id === S.me.id && !m.read_at) {
        map.set(m.sender_id, (map.get(m.sender_id) || 0) + 1);
      }
    });
    return map;
  }

  function unreadTotal() {
    var n = 0;
    S.msgs.forEach(function (m) { if (m.receiver_id === S.me.id && !m.read_at) n += 1; });
    return n;
  }

  /* ---------------- 数据加载 ---------------- */
  function setData(profiles, follows, messages) {
    S.profiles = profiles || [];
    S.follows = follows || [];
    rebuildRelations();
    /* 合并消息（升序） */
    var map = new Map();
    S.msgs.forEach(function (m) { if (m.id && !m._status) map.set(m.id, m); });
    (messages || []).forEach(function (m) {
      map.set(m.id, m);
      /* 对上本地乐观消息 */
      for (var i = 0; i < S.msgs.length; i++) {
        var loc = S.msgs[i];
        if (loc._status && loc.client_id && loc.client_id === m.client_id && loc.sender_id === m.sender_id) {
          S.msgs.splice(i, 1);
          break;
        }
      }
    });
    var locals = S.msgs.filter(function (m) { return m._status; });
    var merged = Array.from(map.values()).concat(locals);
    merged.sort(function (a, b) { return window.WFNet.cmpTime(a.created_at, b.created_at, 1) || String(a.id).localeCompare(String(b.id)); });
    S.msgs = merged;
  }

  function resetMemory() {
    S.profiles = [];
    S.follows = [];
    S.byId = new Map();
    S.byNick = new Map();
    S.friends = new Set();
    S.msgs = [];
    S.selected = null;
    S.chatIds = new Set();
    S.serverChatMsgs = [];
    S.hasMore = true;
    S.loadingOlder = false;
    S.initialized = false;
    S.profileTick = 0;
    S.search = "";
    var searchEl = $("#msgSearch");
    if (searchEl) searchEl.value = "";
    var app = $("#msgApp");
    if (app) app.classList.remove("is-chat");
    S.lastFocusUid = null;
    syncPaneA11y();
    var tn = $("#msgLocalTrimNote");
    if (tn) tn.hidden = true;
    setUrlWith(null);
  }

  async function loadAllData(isRetry) {
    if (!S.me) return;
    var meAtStart = S.me.id;
    if (!S.initialized) setLoading(true);
    try {
      var res = await Promise.all([
        window.WFStore.listProfiles(),
        window.WFStore.allFollows(),
        window.WFStore.allMessages(S.me.id)
      ]);
      /* 登出 / 切号竞态（老秦 P1-04）：在途结果回来时若已不是同一登录态 → 丢弃，不再覆盖门页 */
      if (!S.me || S.me.id !== meAtStart) { setLoading(false); return; }
      window.WFStore.clearStale && window.WFStore.clearStale();
      S.profiles = res[0] || [];
      S.follows = res[1] || [];
      rebuildRelations();
      setData(S.profiles, S.follows, res[2] || []);
      S.initialized = true;
      setLoading(false);
      showApp();
      cacheBar();
      renderLists();
      if (S.selected) {
        /* 重新判定当前会话 */
        selectPeer(S.selected.uid, S.selected.nick, { silent: true });
      } else {
        var withUid = new URLSearchParams(location.search).get("with");
        if (withUid) openByUid(withUid);
        else showPane("empty");
      }
      startPolling();
      startRealtime();
      if (isRetry) toast("已刷新");
    } catch (err) {
      /* 登出 / 切号期间失败的请求：静默丢弃 */
      if (!S.me || S.me.id !== meAtStart) { setLoading(false); return; }
      if (!S.initialized) {
        showError();
      } else {
        if (window.WFNet) window.WFNet.noteError();
        throw err;
      }
    }
  }

  /* ---------------- 轮询 ---------------- */
  async function pollTick() {
    if (!S.me) return;
    var fresh = await window.WFStore.allMessages(S.me.id);
    /* 每 4 次轮询顺带刷新一次好友关系与资料 */
    S.profileTick += 1;
    if (S.profileTick % 4 === 0) {
      try {
        var extra = await Promise.all([window.WFStore.listProfiles(), window.WFStore.allFollows()]);
        S.profiles = extra[0] || [];
        S.follows = extra[1] || [];
        rebuildRelations();
      } catch (e) { /* 关系刷新失败沿用旧值 */ }
    }
    applyServerMessages(fresh || []);
  }

  function applyServerMessages(fresh) {
    var sel = S.selected;
    var beforeSelectedCount = sel ? msgsWith(sel.uid).length : 0;
    var beforeLastId = S.msgs.length ? S.msgs[S.msgs.length - 1].id : "";
    setData(S.profiles, S.follows, fresh);
    renderLists();

    if (!sel) return;
    var chat = $("#msgChat");
    var chatVisible = chat && !chat.hidden;
    var list = msgsWith(sel.uid);
    var newIncoming = list.filter(function (m) {
      return m.receiver_id === S.me.id && m._seen !== true;
    });
    var hasNew = list.length > beforeSelectedCount || (S.msgs.length && S.msgs[S.msgs.length - 1].id !== beforeLastId);
    if (chatVisible) {
      var wasNear = isNearBottom();
      S.serverChatMsgs = list;
      renderLog({ keepScroll: true });
      if (wasNear) scrollToBottom();
      else if (hasNew) showNewTip(true);
      if (document.visibilityState === "visible") markRead();
    }
    /* 给新消息打上已见标记（已读逻辑自己处理未读） */
    list.forEach(function (m) { m._seen = true; });
    void newIncoming;
  }

  function startPolling() {
    if (S.poller) return;
    S.poller = window.WFNet.poll(pollTick, { interval: POLL_MS, maxBackoff: 30000 });
    S.poller.start();
  }
  function stopPolling() {
    if (S.poller) { S.poller.stop(); S.poller = null; }
  }

  /* ---------------- v2.4 实时私信（Realtime INSERT；3s 轮询保留兜底） ----------------
     订阅状态异常/断开 → 只记录 S.rtStatus，静默忽略，轮询照常；
     登出 / 切号 / pagehide → stopRealtime() 退订。 */
  function startRealtime() {
    if (!S.me || S.rtOff) return;
    if (!window.WFStore || typeof window.WFStore.subscribeMessages !== "function") return;
    var uid = S.me.id;
    S.rtUid = uid;
    S.rtStatus = "IDLE";
    try {
      S.rtOff = window.WFStore.subscribeMessages({
        uid: uid,
        onInsert: function (row) { try { onRealtimeInsert(row); } catch (e) {} },
        onUpdate: function (row) { try { onRealtimeUpdate(row); } catch (e) {} }, /* v2.5：已读秒回 */
        onStatus: function (st) { if (S.rtUid === uid) S.rtStatus = String(st || ""); }
      }) || null;
    } catch (e) {
      S.rtOff = null;
      S.rtStatus = "DISABLED";
    }
  }

  function stopRealtime() {
    if (S.rtOff) { try { S.rtOff(); } catch (e) {} }
    S.rtOff = null;
    S.rtUid = null;
  }

  /* Realtime payload 不信任：只挑白名单字段做规范化副本（id / 文本全部当纯字符串，渲染时仍走 esc/textContent） */
  function cleanMsg(row) {
    if (!row || typeof row !== "object" || !S.me) return null;
    if (row.id == null || String(row.id).trim() === "") return null;
    var s = String(row.sender_id || "");
    var r = String(row.receiver_id || "");
    if (s !== S.me.id && r !== S.me.id) return null;
    return {
      id: String(row.id),
      client_id: String(row.client_id || ""),
      sender_id: s,
      receiver_id: r,
      sender_nickname: String(row.sender_nickname || ""),
      receiver_nickname: String(row.receiver_nickname || ""),
      content: String(row.content || ""),
      created_at: row.created_at || new Date().toISOString(),
      read_at: row.read_at || null
    };
  }

  /* sr-only 播报（textContent，不打断输入、不拼 HTML） */
  function liveAnnounce(m) {
    var el = $("#msgLive");
    if (!el) return;
    var peer = peerOfMsg(m);
    var nick = (peer && peer.nick) || "旅人";
    var text = String(m.content || "").replace(/\s+/g, " ").trim().slice(0, 40);
    el.textContent = "新私信 · " + nick + " · " + text;
  }

  function onRealtimeInsert(raw) {
    var m = cleanMsg(raw);
    if (!m || !S.me) return;
    /* 去重①：同 id 已在内存（轮询已带回 / 已插入过）→ 忽略 */
    for (var i = 0; i < S.msgs.length; i++) {
      if (String(S.msgs[i].id) === m.id) return;
    }
    /* 去重②：与本地乐观气泡对上（client_id + sender_id）→ 原地替换，不出现两条 */
    var replaced = false;
    if (m.client_id) {
      for (var j = 0; j < S.msgs.length; j++) {
        var loc = S.msgs[j];
        if (loc._status && loc.client_id && loc.client_id === m.client_id && loc.sender_id === m.sender_id) {
          S.msgs[j] = m;
          replaced = true;
          break;
        }
      }
    }
    if (!replaced) S.msgs.push(m);
    S.msgs.sort(function (a, b) {
      return (window.WFNet ? window.WFNet.cmpTime(a.created_at, b.created_at, 1) : 0) || String(a.id).localeCompare(String(b.id));
    });

    var sel = S.selected;
    var isCurrentChat = !!(sel && (
      (m.sender_id === sel.uid && m.receiver_id === S.me.id) ||
      (m.sender_id === S.me.id && m.receiver_id === sel.uid)
    ));

    if (!isCurrentChat) {
      /* 别人发来的（非当前会话）：刷新会话列表 / 未读，并触发一次轮询（单飞，失败由轮询退避兜底） */
      renderLists();
      if (S.poller && typeof S.poller.tickNow === "function") { try { S.poller.tickNow(); } catch (e) {} }
      if (window.WFInbox && typeof window.WFInbox.refresh === "function") { try { window.WFInbox.refresh(); } catch (e) {} }
      return;
    }

    /* 当前会话：立刻上屏；在底部时自动滚到底，否则提示「有新消息 ↓」；随后走现有标已读逻辑 */
    var chat = $("#msgChat");
    var chatVisible = !!(chat && !chat.hidden);
    var wasNear = isNearBottom();
    S.serverChatMsgs = msgsWith(sel.uid);
    if (chatVisible) {
      renderLog({ keepScroll: true });
      if (wasNear || m.sender_id === S.me.id) { scrollToBottom(); showNewTip(false); }
      else showNewTip(true);
    }
    liveAnnounce(m);
    renderLists();
    if (chatVisible && m.receiver_id === S.me.id && document.visibilityState === "visible") markRead();
  }

  /* ---------------- v2.5 已读秒回：Realtime UPDATE（messages.read_at 变更） ----------------
     payload 不信任：只取 id / sender_id / receiver_id / read_at 白名单字段；
     仅当「我发出的（sender_id===me）+ 发给当前会话对象（receiver_id===S.selected.uid）+ read_at 非空」时生效：
     内存里对应消息补上 read_at，并只改那一条气泡的 .msg-state（送达 → 已读），不整段重绘、不动输入框；找不到就忽略。 */
  function onRealtimeUpdate(raw) {
    if (!raw || typeof raw !== "object" || !S.me) return;
    var s = String(raw.sender_id || "");
    var r = String(raw.receiver_id || "");
    if (s !== S.me.id && r !== S.me.id) return;
    var readAt = raw.read_at ? String(raw.read_at) : "";
    if (!readAt) return;
    if (!(s === S.me.id && S.selected && r === String(S.selected.uid))) return;
    if (raw.id == null) return;
    var rid = String(raw.id);
    var target = null;
    for (var i = 0; i < S.msgs.length; i++) {
      if (String(S.msgs[i].id) === rid) { target = S.msgs[i]; break; }
    }
    if (!target) return; /* 找不到就忽略（可能已被轮询/更早的实时消息替代） */
    if (target.read_at === readAt) return;
    target.read_at = readAt;
    /* 原地更新那一条气泡（不走 renderLog，避免整段重绘打断输入；文本用 textContent，payload 不进 HTML） */
    try {
      var log = $("#msgLog");
      if (log) {
        var nodes = log.querySelectorAll(".msg-row");
        for (var j = 0; j < nodes.length; j++) {
          if (nodes[j].getAttribute("data-id") === rid) {
            var stEl = nodes[j].querySelector(".msg-state");
            if (stEl) stEl.textContent = "已读";
            nodes[j].classList.add("is-read");
            break;
          }
        }
      }
    } catch (e) {}
  }

  /* ---------------- 左栏渲染 ---------------- */
  function itemHTML(p) {
    var active = S.selected && S.selected.uid === p.uid;
    var unread = p.unread > 0;
    var label = esc(p.nick) + (unread ? "，" + p.unread + " 条未读" : "，已读");
    return '<button type="button" class="msg-item' + (active ? " is-active" : "") + (unread ? " is-unread" : "") + '"' +
      ' data-uid="' + esc(p.uid) + '" data-nick="' + esc(p.nick) + '"' + (active ? ' aria-current="true"' : "") +
      ' aria-label="' + label + '">' +
      '<span class="msg-avatar" aria-hidden="true">' + esc(Array.from(String(p.nick || "旅"))[0] || "旅") + "</span>" +
      '<span class="msg-item-main">' +
      '<span class="msg-item-top"><b class="msg-nick">' + esc(p.nick) + '</b><time class="msg-time">' + esc(p.time ? fmtListTime(p.time) : "") + "</time></span>" +
      '<span class="msg-preview">' + esc(p.preview || "") + "</span>" +
      "</span>" +
      (unread ? '<span class="msg-unread" aria-label="' + p.unread + ' 条未读">' + (p.unread > 99 ? "99+" : p.unread) + "</span>" : "") +
      "</button>";
  }

  function renderLists() {
    if (!S.me) return;
    var q = S.search.trim().toLowerCase();
    var unreadMap = unreadByPeer();

    /* 最近对话 */
    var convMap = new Map();
    S.msgs.forEach(function (m) {
      var p = peerOfMsg(m);
      if (!p) return;
      convMap.set(p.uid, p); /* 升序遍历，最后写入的是最新 */
    });
    /* 全部有历史消息的对端 uid（搜索过滤前先记下，用于好友区去重） */
    var convAllUids = new Set();
    convMap.forEach(function (p) { convAllUids.add(p.uid); });

    var convs = Array.from(convMap.values()).map(function (p) {
      var list = msgsWith(p.uid);
      var last = list[list.length - 1] || {};
      return {
        uid: p.uid,
        nick: p.nick,
        time: last.created_at,
        preview: last._status === "failed" ? "没发出去" : (last._status === "sending" ? "发送中…" : (last.content || "")),
        unread: unreadMap.get(p.uid) || 0
      };
    }).filter(function (p) {
      return !q || String(p.nick || "").toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) { return window.WFNet.cmpTime(a.time, b.time, -1); });

    var recentBox = $("#msgRecentList"), recentEmpty = $("#msgRecentEmpty");
    if (recentBox) recentBox.innerHTML = convs.map(itemHTML).join("");
    if (recentEmpty) recentEmpty.hidden = convs.length > 0;

    /* 好友（互关）：已经出现在「最近对话」里的好友不在好友区重复（青墨走查） */
    var friendNicks = Array.from(S.friends).map(function (lower) {
      var prof = S.byNick.get(lower);
      return { lower: lower, nick: prof ? prof.nickname : lower, prof: prof || null };
    });
    var friends = friendNicks.map(function (f) {
      var prof = f.prof;
      return {
        uid: prof ? prof.id : "",
        nick: prof ? prof.nickname : f.nick,
        prof: prof,
        time: null,
        preview: prof ? "互相关注 · 可以私信" : "TA 还没有开启私信",
        unread: prof ? (unreadMap.get(prof.id) || 0) : 0
      };
    }).filter(function (f) {
      /* 有 uid 且已有会话记录的好友 → 只留在「最近对话」 */
      if (f.uid && convAllUids.has(f.uid)) return false;
      return !q || f.nick.toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) {
      return String(a.nick).localeCompare(String(b.nick), "zh-CN");
    });

    var friendBox = $("#msgFriendList"), friendEmpty = $("#msgFriendEmpty");
    if (friendBox) {
      friendBox.innerHTML = friends.map(function (f) {
        if (!f.prof) {
          return '<div class="msg-item is-disabled" aria-disabled="true" data-nick="' + esc(f.nick) + '">' +
            '<span class="msg-avatar" aria-hidden="true">' + esc(Array.from(String(f.nick || "旅"))[0] || "旅") + "</span>" +
            '<span class="msg-item-main"><span class="msg-item-top"><b class="msg-nick">' + esc(f.nick) + "</b></span>" +
            '<span class="msg-preview">TA 还没有开启私信</span></span>' +
            '<span class="msg-item-tag">暂未开启私信</span></div>';
        }
        return itemHTML(f);
      }).join("");
    }
    if (friendEmpty) friendEmpty.hidden = friends.length > 0;

    /* 本地演示模式：消息到 500 条上限时给出提示（老秦 P2-21） */
    var trimNote = $("#msgLocalTrimNote");
    if (trimNote) {
      var localMode = !(window.WFStore && window.WFStore.isCloud && window.WFStore.isCloud());
      trimNote.hidden = !(localMode && S.msgs.length >= 500);
    }

    /* 同步未读红点 */
    if (window.WFInbox && window.WFInbox.setCount) window.WFInbox.setCount(unreadTotal());
  }

  function onListClick(e) {
    var item = e.target.closest(".msg-item");
    if (!item || item.classList.contains("is-disabled") || item.disabled) return;
    var uid = item.getAttribute("data-uid");
    var nick = item.getAttribute("data-nick");
    if (!uid) return;
    S.lastFocusUid = uid;
    selectPeer(uid, nick);
  }

  /* ---------------- 选择会话 ---------------- */
  function setUrlWith(uid) {
    try {
      var p = new URLSearchParams(location.search);
      if (uid) p.set("with", uid); else p.delete("with");
      var qs = p.toString();
      history.replaceState(null, "", location.pathname + (qs ? "?" + qs : ""));
    } catch (e) {}
  }

  /* v3.25 P2-4：窄屏会话态返回列表；与 #msgBack 同一逻辑，返回时把焦点归还触发项（缺失则回搜索框）。
     页内视图，不进 WFUI 模态栈、不加 body 锁、不挂 aria-modal。 */
  function backToList() {
    var app = $("#msgApp");
    if (app) app.classList.remove("is-chat");
    setUrlWith(null);
    syncPaneA11y();
    showPane("empty"); /* v3.26 P2-10：复位 pane，#msgChat.hidden 回到 true、空 pane 可见 */
    var uid = S.lastFocusUid;
    S.lastFocusUid = null;
    var target = null;
    if (uid) {
      var nodes = document.querySelectorAll("#msgRecentList .msg-item, #msgFriendList .msg-item");
      for (var i = 0; i < nodes.length; i++) {
        if (nodes[i].getAttribute("data-uid") === uid) { target = nodes[i]; break; }
      }
    }
    if (target) { target.focus(); return; }
    var search = $("#msgSearch");
    if (search) search.focus();
  }

  /* 窄屏判定与 css/messages.css @media (max-width: 768px) 单栏断点一致；宽屏双栏两侧均可见 */
  function isNarrow() {
    return !!(window.matchMedia && window.matchMedia("(max-width: 768px)").matches);
  }

  /* 窄屏单栏 / 宽屏双栏切换时，把不可见栏的 aria-hidden 与可见态同步；不改动 hidden 与布局。
     仅窄屏按会话态翻转 aria-hidden；宽屏两侧共存，均不挂 aria-hidden。 */
  function syncPaneA11y() {
    var app = $("#msgApp");
    if (!app) return;
    var narrow = isNarrow();
    var chatOpen = app.classList.contains("is-chat");
    if (!S.sidePane) S.sidePane = document.querySelector("#msgApp > aside");
    if (S.sidePane) {
      if (narrow) S.sidePane.setAttribute("aria-hidden", chatOpen ? "true" : "false");
      else S.sidePane.removeAttribute("aria-hidden");
    }
    var chat = $("#msgChat");
    if (chat) {
      if (narrow) chat.setAttribute("aria-hidden", chatOpen ? "false" : "true");
      else chat.removeAttribute("aria-hidden");
    }
  }

  function openByUid(uid) {
    if (!uid || uid === S.me.id) return;
    var prof = S.byId.get(uid);
    if (prof) selectPeer(uid, prof.nickname, { fromUrl: true });
    else {
      S.selected = { uid: uid, nick: "旅人" };
      showPane("noprof");
      var app = $("#msgApp");
      if (app) app.classList.add("is-chat");
      syncPaneA11y();
      renderLists();
    }
  }

  function selectPeer(uid, nick, opts) {
    opts = opts || {};
    if (!uid || !S.me) return;
    var prof = S.byId.get(uid);
    var displayNick = (prof && prof.nickname) || nick || "旅人";
    S.selected = { uid: uid, nick: displayNick };
    if (!opts.fromUrl && !opts.silent) setUrlWith(uid);

    var app = $("#msgApp");
    if (app && !opts.silent) app.classList.add("is-chat");
    syncPaneA11y();

    renderLists();
    showNewTip(false);

    if (!prof) {
      showPane("noprof");
      return;
    }

    var list = msgsWith(uid);
    var friend = isFriendNick(prof.nickname);
    if (!friend && list.length === 0) {
      showPane("notfriend");
      var fl = $("#msgFollowLink");
      if (fl) fl.href = "follows.html";
      return;
    }

    showPane("chat");
    var avatar = $("#msgPeerAvatar"); if (avatar) avatar.textContent = Array.from(String(prof.nickname || "旅"))[0] || "旅";
    var name = $("#msgPeerName"); if (name) name.textContent = prof.nickname;
    var status = $("#msgPeerStatus");
    if (status) {
      if (friend) { status.textContent = "互相关注 · 可以私信"; status.hidden = false; }
      else { status.textContent = "已不在互相关注之列 · 仅可查看历史"; status.hidden = false; }
    }
    var link = $("#msgProfileLink");
    if (link) link.href = "me.html?nick=" + encodeURIComponent(prof.nickname);

    var readonly = !friend;
    var ro = $("#msgReadonly");
    if (ro) ro.hidden = !readonly;

    S.serverChatMsgs = list;
    S.hasMore = list.filter(function (m) { return m._status !== "sending" && m._status !== "failed"; }).length >= PAGE_SIZE;
    var more = $("#msgLoadMore"); if (more) more.hidden = !S.hasMore;

    renderLog();
    scrollToBottom();
    updateComposer();
    markRead();
  }

  /* ---------------- 已读 ---------------- */
  async function markRead() {
    if (!S.selected || !S.me) return;
    var uid = S.selected.uid;
    var hasUnread = S.msgs.some(function (m) { return m.receiver_id === S.me.id && m.sender_id === uid && !m.read_at; });
    if (!hasUnread) return;
    var nowIso = new Date().toISOString();
    S.msgs.forEach(function (m) {
      if (m.receiver_id === S.me.id && m.sender_id === uid && !m.read_at) m.read_at = nowIso;
    });
    if (S.selected && S.selected.uid === uid) {
      var chat = $("#msgChat");
      if (chat && !chat.hidden) renderLog({ keepScroll: true });
    }
    renderLists();
    try {
      await window.WFStore.markConversationRead(S.me.id, uid);
    } catch (e) { /* 下次轮询会重试未读状态 */ }
  }

  /* ---------------- 消息渲染 ---------------- */
  function visibleChatMsgs() {
    if (!S.selected) return [];
    return msgsWith(S.selected.uid);
  }

  function rowHTML(m, prev) {
    var mine = m.sender_id === S.me.id;
    var time = parseTime(m.created_at);
    var html = "";
    var d = new Date(m.created_at);
    var pd = prev ? new Date(prev.created_at) : null;
    if (!pd || !sameDay(d, pd)) {
      html += '<div class="msg-day"><span>' + esc(fmtDay(m.created_at)) + "</span></div>";
    }
    var bubble = esc(m.content || "").replace(/\n/g, "<br>");
    var state = "";
    var cls = "msg-row " + (mine ? "is-me" : "is-them");
    if (m._status === "sending") { cls += " is-sending"; state = '<span class="msg-state">发送中…</span>'; }
    else if (m._status === "failed") { cls += " is-failed"; state = '<span class="msg-state">没发出去 · 点击重试</span>'; }
    else if (mine) state = '<span class="msg-state">' + (m.read_at ? "已读" : "送达") + "</span>";
    html += '<div class="' + cls + '" data-id="' + esc(m.id || "") + '" data-client-id="' + esc(m.client_id || "") + '">';
    if (!mine) html += '<span class="msg-avatar" aria-hidden="true">' + esc(Array.from(String(S.selected ? S.selected.nick : "旅"))[0] || "旅") + "</span>";
    html += '<div class="msg-bubble-wrap"><div class="msg-bubble">' + bubble + "</div>" +
      '<div class="msg-meta"><time>' + esc(fmtClock(m.created_at)) + "</time>" + state + "</div></div></div>";
    return html;
  }

  function renderLog(opts) {
    opts = opts || {};
    var log = $("#msgLog"), empty = $("#msgChatEmpty");
    if (!log || !S.selected) return;
    var list = visibleChatMsgs();
    log.innerHTML = list.map(function (m, i) { return rowHTML(m, i > 0 ? list[i - 1] : null); }).join("");
    if (empty) {
      if (list.length === 0) {
        empty.textContent = "和 " + S.selected.nick + " 说第一句话吧";
        empty.hidden = false;
      } else {
        empty.hidden = true;
      }
    }
    /* 已加载的服务端消息可能不足 30 但有更多历史的情况：简单以「本次拉取到满 30 条」判断 */
    var more = $("#msgLoadMore");
    if (more) more.hidden = !S.hasMore;
  }

  function isNearBottom() {
    var box = $("#msgScroll");
    if (!box) return true;
    return box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  }

  function scrollToBottom() {
    var box = $("#msgScroll");
    if (!box) return;
    box.scrollTop = box.scrollHeight;
  }

  function showNewTip(show) {
    var tip = $("#msgNewTip");
    if (tip) tip.hidden = !show;
  }

  /* ---------------- 发送 ---------------- */
  function updateComposer() {
    var input = $("#msgInput"), btn = $("#msgSend"), count = $("#msgCount"), off = $("#msgOfflineNote");
    if (!input || !btn) return;
    var val = input.value || "";
    var len = Array.from(val).length;
    var offline = typeof navigator !== "undefined" && navigator.onLine === false;
    var readonly = isSelectedReadonly();

    if (count) {
      count.textContent = len + " / 500";
      /* PRD：超过 400 字才出现计数（临近上限给提示） */
      count.hidden = len <= 400;
      count.classList.toggle("is-over", len > 500);
    }
    if (off) off.hidden = !offline;
    input.disabled = offline || readonly;
    btn.disabled = offline || readonly || !val.trim() || len > 500 || !S.selected;
    btn.textContent = "发送";

    /* 自适应高度 */
    input.style.height = "auto";
    input.style.height = Math.min(120, Math.max(24, input.scrollHeight)) + "px";
  }

  function isSelectedReadonly() {
    if (!S.selected) return true;
    var prof = S.byId.get(S.selected.uid);
    if (!prof) return true;
    return !isFriendNick(prof.nickname);
  }

  function pushOptimistic(peer, content, clientId) {
    var row = {
      id: "tmp-" + clientId,
      client_id: clientId,
      sender_id: S.me.id,
      receiver_id: peer.uid,
      sender_nickname: S.me.nickname,
      receiver_nickname: peer.nick,
      content: content,
      created_at: new Date().toISOString(),
      read_at: null,
      _status: "sending"
    };
    S.msgs.push(row);
    S.msgs.sort(function (a, b) { return window.WFNet.cmpTime(a.created_at, b.created_at, 1); });
    return row;
  }

  async function deliver(row) {
    try {
      var saved = await window.WFStore.sendMessage({
        clientId: row.client_id,
        senderId: row.sender_id,
        receiverId: row.receiver_id,
        senderNickname: row.sender_nickname,
        receiverNickname: row.receiver_nickname,
        content: row.content
      });
      /* ACK：替换乐观行 */
      for (var i = 0; i < S.msgs.length; i++) {
        var m = S.msgs[i];
        if (m._status && m.client_id === saved.client_id && m.sender_id === saved.sender_id) {
          S.msgs[i] = saved;
          break;
        }
      }
      if (!S.msgs.some(function (x) { return x.id === saved.id; })) S.msgs.push(saved);
      S.msgs.sort(function (a, b) { return window.WFNet.cmpTime(a.created_at, b.created_at, 1); });
      if (S.selected && S.selected.uid === row.receiver_id) {
        var wasNear = isNearBottom();
        renderLog({ keepScroll: true });
        if (wasNear) scrollToBottom();
      }
      renderLists();
      if (window.WFInbox) window.WFInbox.refresh();
    } catch (err) {
      row._status = "failed";
      if (S.selected && S.selected.uid === row.receiver_id) renderLog({ keepScroll: true });
      renderLists();
      toast(window.WFNet ? window.WFNet.friendlyError(err, "发送") : "发送没成功，点击重试");
    }
  }

  async function retryRow(clientId) {
    var row = S.msgs.find(function (m) { return m._status === "failed" && m.client_id === clientId; });
    if (!row) return;
    if (navigator.onLine === false) { toast("现在没网，网络恢复后再试"); return; }
    row._status = "sending";
    renderLog({ keepScroll: true });
    await deliver(row);
  }

  var lastSentAt = 0;
  function onSubmit(e) {
    e.preventDefault();
    if (!S.selected || !S.me) return;
    if (isSelectedReadonly()) { toast("你们已不在互相关注之列，无法继续发送"); return; }
    if (typeof navigator !== "undefined" && navigator.onLine === false) { toast("现在没网，网络恢复后再试"); return; }
    var input = $("#msgInput");
    var text = (input.value || "").trim();
    if (!text) return;
    if (Array.from(text).length > 500) { toast("消息最多 500 字"); return; }
    /* 频繁发送保护：600ms 内最多 1 条（PRD v2 D-02） */
    var now = Date.now();
    if (now - lastSentAt < SEND_GAP_MS) { toast("慢一点点，稍后再发"); return; }
    lastSentAt = now;
    input.value = "";
    updateComposer();
    var clientId = window.WFNet.genId();
    var row = pushOptimistic(S.selected, text, clientId);
    renderLog();
    scrollToBottom();
    showNewTip(false);
    renderLists();
    deliver(row);
  }

  /* ---------------- 加载更早 ---------------- */
  async function loadOlder() {
    if (!S.selected || S.loadingOlder) return 0;
    var server = msgsWith(S.selected.uid).filter(function (m) { return !m._status; });
    if (!server.length) { S.hasMore = false; renderLog(); return 0; }
    var earliest = server[0].created_at;
    S.loadingOlder = true;
    var btn = $("#msgLoadMore");
    if (btn) { btn.disabled = true; btn.textContent = "加载中…"; }
    try {
      var older = await window.WFStore.conversationMessages(S.me.id, S.selected.uid, { before: earliest, limit: PAGE_SIZE });
      var box = $("#msgScroll");
      var prevH = box ? box.scrollHeight : 0;
      if (older && older.length) {
        setData(S.profiles, S.follows, older);
        S.hasMore = older.length >= PAGE_SIZE;
        renderLog({ keepScroll: true });
        if (box) box.scrollTop = box.scrollHeight - prevH;
      } else {
        S.hasMore = false;
        renderLog({ keepScroll: true });
      }
      return older ? older.length : 0;
    } catch (err) {
      toast(window.WFNet ? window.WFNet.friendlyError(err, "加载更早消息") : "加载失败，稍后再试");
      return 0;
    } finally {
      S.loadingOlder = false;
      if (btn) { btn.disabled = false; btn.textContent = "加载更早消息"; btn.hidden = !S.hasMore; }
    }
  }

  /* ---------------- 事件绑定 ---------------- */
  function bindEvents() {
    var gateLogin = $("#msgGateLogin");
    if (gateLogin) gateLogin.addEventListener("click", function () { if (window.WFAuth) window.WFAuth.open("in"); });

    var retry = $("#msgRetry");
    if (retry) retry.addEventListener("click", function () {
      retry.disabled = true;
      loadAllData(true).finally(function () { retry.disabled = false; });
    });

    var recent = $("#msgRecentList"), friends = $("#msgFriendList");
    if (recent) recent.addEventListener("click", onListClick);
    if (friends) friends.addEventListener("click", onListClick);

    var search = $("#msgSearch"), clear = $("#msgSearchClear");
    if (search) {
      var t = null;
      search.addEventListener("input", function () {
        if (clear) clear.hidden = !search.value;
        clearTimeout(t);
        t = setTimeout(function () { S.search = search.value || ""; renderLists(); }, 120);
      });
    }
    if (clear) clear.addEventListener("click", function () {
      if (search) { search.value = ""; search.focus(); }
      clear.hidden = true;
      S.search = "";
      renderLists();
    });

    var back = $("#msgBack");
    if (back) back.addEventListener("click", backToList);

    /* v3.25 P2-4：仅窄屏会话态 Esc 返回列表；宽屏双栏共存不拦截（不清深链、不跳焦点），非会话态同样不拦截 */
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (!isNarrow()) return;
      var app = $("#msgApp");
      if (!app || !app.classList.contains("is-chat")) return;
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      e.preventDefault();
      backToList();
    });
    syncPaneA11y();

    /* v3.26 P2-5：跨 768 断点重算 a11y；监听仅在 bindEvents 注册一次，matchMedia 缺失静默跳过，旧内核回退 addListener */
    if (window.matchMedia) {
      var mq = window.matchMedia("(max-width: 768px)");
      if (mq.addEventListener) mq.addEventListener("change", syncPaneA11y);
      else if (mq.addListener) mq.addListener(syncPaneA11y);
    }

    var form = $("#msgForm"), input = $("#msgInput");
    if (form) form.addEventListener("submit", onSubmit);
    if (input) {
      input.addEventListener("input", updateComposer);
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          if (!$("#msgSend").disabled) onSubmit(e);
        }
      });
    }

    var log = $("#msgLog");
    if (log) log.addEventListener("click", function (e) {
      var row = e.target.closest(".msg-row.is-failed");
      if (!row) return;
      var cid = row.getAttribute("data-client-id");
      if (cid) retryRow(cid);
    });

    var more = $("#msgLoadMore");
    if (more) more.addEventListener("click", loadOlder);

    var tip = $("#msgNewTip");
    if (tip) tip.addEventListener("click", function () { scrollToBottom(); showNewTip(false); });

    var scrollBox = $("#msgScroll");
    if (scrollBox) scrollBox.addEventListener("scroll", function () {
      if (isNearBottom()) showNewTip(false);
    });

    window.addEventListener("offline", function () {
      updateComposer();
    });
    window.addEventListener("online", function () {
      updateComposer();
      if (S.poller) S.poller.tickNow();
    });

    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible" && S.selected) {
        if (S.poller) S.poller.tickNow();
      }
    });

    if (window.WFNet) {
      window.WFNet.onOnline(function () { if (S.poller) S.poller.tickNow(); });
    }

    /* v2.4：切页 / 离开时退订实时私信（轮询随之停止） */
    window.addEventListener("pagehide", function () { stopRealtime(); });
  }

  /* ---------------- 启动 ---------------- */
  async function boot() {
    /* 先确定数据模式（云端 / 本地演示）——与其它 6 页一致，老秦/找茬 P0-1 */
    var mode = "local";
    try {
      if (window.WFStore && typeof window.WFStore.init === "function") mode = window.WFStore.init();
    } catch (e) { mode = "local"; }
    setModeBadge(mode);
    bindEvents();

    var me = null;
    if (window.WFAuth) {
      try {
        me = await Promise.race([
          window.WFAuth.ready.then(function () { return window.WFAuth.user(); }),
          new Promise(function (resolve) { setTimeout(function () { resolve(window.WFAuth.user()); }, 2500); })
        ]);
      } catch (e) { me = window.WFAuth.user(); }
      window.WFAuth.onChange(function (s) {
        var was = S.me ? S.me.id : null;
        var now = s ? s.id : null;
        if (was !== now) {
          stopRealtime(); /* v2.4：登出 / 切号先退订实时私信 */
          stopPolling();
          S.me = s || null;
          resetMemory();
          if (s) { loadAllData(); }
          else { showGate(); }
        }
      });
    }

    if (!me) { showGate(); return; }
    S.me = me;
    await loadAllData();
    updateComposer();
  }

  if (document.readyState !== "complete") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.WFMessages = {
    state: S,
    reload: function () { return loadAllData(true); },
    pollNow: function () { if (S.poller) S.poller.tickNow(); },
    /* v2.4 测试钩子：绕过网络直接走一遍「收到 Realtime INSERT」的处理路径（本地 E2E 用） */
    simulateInsert: function (row) { try { onRealtimeInsert(row); return true; } catch (e) { return false; } },
    /* v2.5 测试钩子：走一遍「收到 Realtime UPDATE（已读回执）」的处理路径 */
    simulateUpdate: function (row) { try { onRealtimeUpdate(row); return true; } catch (e) { return false; } },
    realtimeStatus: function () { return S.rtStatus; }
  };
})();