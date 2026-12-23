/* ============================================================
   D2 · 「此刻世界」实时足迹滚动条（js/ticker.js）
   ------------------------------------------------------------
   数据：WFStore.list()（复用现有接口，不新增表）
   刷新：WFNet.poll 30s（页签隐藏自动暂停，失败退避）—— 兜底
         v2.3：云端模式再叠一层 Supabase Realtime（WFStore.subscribeFootprints，
         postgres_changes INSERT / DELETE），新留影秒级出现在最前面并带「新」高亮，
         断开/超时/本地演示一律静默降级，只回落 30s 轮询，不弹窗不打扰
   交互：hover / focus 暂停（CSS）；点击条目打开详情（WFApp.openDetail）
   降级：无数据整条隐藏；reduced-motion 静态两行（CSS 处理）
   无障碍：新条目通过 #tickerLive（aria-live="polite"）播报一条简短文案
   安全：Realtime payload 的每个字段一律 esc() 后才拼进 HTML，不信任任何 HTML
   ============================================================ */
window.WFTicker = (function () {
  "use strict";

  var POLL_MS = 30000;
  var MAX = 10;
  var FRESH_MS = 5000; /* 「新」高亮持续时长：JS 到点撤掉 class，CSS 动画同长 */
  var LIVE_TTL = 120000; /* 实时插入的条目在内存里保留多久（等轮询结果对齐后交给 rows） */
  var strip = null;
  var track = null;
  var liveEl = null;
  var rows = [];
  var liveRows = new Map(); /* id -> { row, at }：Realtime 先到、轮询还没带回来的行 */
  var freshIds = new Map(); /* id -> timer：正在高亮的条目 */
  var timer = null;
  var poller = null;
  var started = false;
  var onFp = null;
  var rtOff = null;
  var rtStatus = "IDLE";
  /* v2.5 此刻在线（Presence）：本地演示 / DISABLED → 保持 hidden */
  var presenceOff = null;
  var presenceStatus = "IDLE";
  var presenceUid = null; /* 上次订阅 presence 时用的 uid（""=未登录 → tab id）；uid 变了才重订 */
  var authHooked = false;

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function timeAgo(value) {
    var t = new Date(value).getTime();
    if (isNaN(t)) return "";
    var diff = Date.now() - t;
    if (diff < 0) diff = 0;
    var min = Math.floor(diff / 60000);
    if (min < 1) return "刚刚";
    if (min < 60) return min + " 分钟前";
    var hr = Math.floor(min / 60);
    if (hr < 24) return hr + " 小时前";
    var d = new Date(t);
    return String(d.getMonth() + 1).padStart(2, "0") + "." + String(d.getDate()).padStart(2, "0");
  }

  function findLandmark(id) {
    var list = window.LANDMARKS || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function placeOf(row) {
    if (row.kind === "custom" || row.landmark_id === "custom") {
      return { name: row.place_name || "自由地点", stamp: "" };
    }
    var lm = findLandmark(row.landmark_id);
    return { name: lm ? lm.name : "未知地点", stamp: lm ? (Array.from(String(lm.stamp || lm.name || ""))[0] || "") : "" };
  }

  function itemHTML(row, fresh) {
    var p = placeOf(row);
    var nick = String(row.nickname || "匿名旅人").trim() || "匿名旅人";
    var when = fresh ? "刚刚" : timeAgo(row.created_at || row.visit_date);
    var verb = p.stamp ? ("在" + p.name + "盖下「" + p.stamp + "」") : ("在" + p.name + "钉下一张留影");
    if (p.stamp && row.kind === "landmark") verb = "在" + p.name + "盖下「" + p.stamp + "」";
    return (
      '<button type="button" class="now-item' + (fresh ? " is-new" : "") + '" data-id="' + esc(row.id) + '">' +
        (fresh ? '<span class="now-new" aria-hidden="true">新</span>' : "") +
        '<span class="now-time">' + esc(when) + "</span>" +
        '<span class="now-dot" aria-hidden="true">' + (p.stamp ? esc(p.stamp) : "✦") + "</span>" +
        '<span class="now-text"><b>' + esc(nick) + "</b> " + esc(verb) + "</span>" +
      "</button>"
    );
  }

  /* 合并「轮询列表」+「Realtime 先到还没被轮询带回来的行」，按 id 去重（服务端版本优先） */
  function mergedRows() {
    var now = Date.now();
    var byId = new Map();
    liveRows.forEach(function (v, id) {
      if (!v || !v.row || now - v.at > LIVE_TTL) { liveRows.delete(id); return; }
      byId.set(String(id), v.row);
    });
    (rows || []).forEach(function (r) {
      if (!r || r.id == null) return;
      var id = String(r.id);
      byId.set(id, r);
      if (liveRows.has(id)) liveRows.delete(id); /* 轮询已带回，交由 rows 管理 */
    });
    return Array.from(byId.values());
  }

  function render() {
    if (!strip || !track) return;
    var list = mergedRows()
      .sort(function (a, b) {
        return window.WFNet.cmpTime(a.created_at || a.visit_date || 0, b.created_at || b.visit_date || 0, -1);
      })
      .slice(0, MAX);

    if (!list.length) {
      strip.hidden = true;
      track.innerHTML = "";
      return;
    }

    var html = list.map(function (r) { return itemHTML(r, freshIds.has(String(r.id))); }).join("");
    /* 跑马灯：两份内容首尾相接，translateX(-50%) 无缝循环；第二份 aria-hidden 避免读屏重复 */
    track.innerHTML =
      '<div class="ticker-move" style="--ticker-dur:' + Math.max(18, list.length * 4.2).toFixed(1) + 's">' +
        '<div class="ticker-group">' + html + "</div>" +
        '<div class="ticker-group" aria-hidden="true">' + html + "</div>" +
      "</div>";
    strip.hidden = false;
  }

  /* 无障碍播报一条简短文案（走 textContent，不拼 HTML） */
  function announce(row) {
    if (!liveEl) return;
    var p = placeOf(row);
    var nick = String(row.nickname || "匿名旅人").trim() || "匿名旅人";
    liveEl.textContent = "新留影 · " + nick + " · " + p.name;
  }

  /* ---------- Realtime：INSERT → 去重插入 + 高亮；DELETE → 移除 ---------- */
  function ingest(raw) {
    if (!raw || typeof raw !== "object") return false;
    if (raw.id == null || String(raw.id).trim() === "") return false;
    var id = String(raw.id);
    /* 去重：轮询里已有 / 已由 Realtime 插入过 → 忽略，不重复高亮 */
    if (liveRows.has(id)) return false;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i] && String(rows[i].id) === id) return false;
    }
    var row = {
      id: raw.id,
      nickname: raw.nickname,
      kind: raw.kind,
      landmark_id: raw.landmark_id,
      place_name: raw.place_name,
      photo_url: raw.photo_url,
      visit_date: raw.visit_date,
      created_at: raw.created_at || raw.visit_date || new Date().toISOString()
    };
    liveRows.set(id, { row: row, at: Date.now() });
    /* 高亮窗口：几秒后自动撤掉 is-new / 「新」角标 */
    var oldTimer = freshIds.get(id);
    if (oldTimer) clearTimeout(oldTimer);
    freshIds.set(id, setTimeout(function () {
      freshIds.delete(id);
      if (started) render();
    }, FRESH_MS));
    announce(row);
    render();
    return true;
  }

  function removeRow(id) {
    if (id == null) return false;
    var key = String(id);
    var hit = false;
    if (liveRows.has(key)) { liveRows.delete(key); hit = true; }
    var nextRows = rows.filter(function (r) { return !r || String(r.id) !== key; });
    if (nextRows.length !== rows.length) { rows = nextRows; hit = true; }
    var t = freshIds.get(key);
    if (t) { clearTimeout(t); freshIds.delete(key); }
    if (hit) render();
    return hit;
  }

  /* v2.5 修复（真机探针）：ticker.js 的 DOMContentLoaded 回调早于 app.js 执行，那时 WFStore.init() 还没被调用，
     state.mode 还是默认值 → subscribeFootprints / subscribePresence 会误判「非云端」直接 onStatus("DISABLED") 且不再重试。
     WFStore.init() 只是重新读一次 window.WFSB，幂等无副作用，这里在订阅前先确保它跑过。 */
  function ensureStoreInit() {
    try {
      if (window.WFStore && typeof window.WFStore.init === "function") window.WFStore.init();
    } catch (e) {}
  }

  /* 本地演示模式 / 无实时能力：no-op，静默降级只靠轮询（不报错、不弹窗） */
  function subscribeRealtime() {
    if (rtOff) return;
    ensureStoreInit();
    if (!window.WFStore || typeof window.WFStore.subscribeFootprints !== "function") {
      rtStatus = "DISABLED";
      return;
    }
    try {
      rtOff = window.WFStore.subscribeFootprints({
        onInsert: function (row) { ingest(row); },
        onDelete: function (oldRow) { if (oldRow && oldRow.id != null) removeRow(oldRow.id); },
        onStatus: function (st) { rtStatus = String(st || ""); }
      }) || null;
    } catch (e) {
      rtStatus = "DISABLED";
      rtOff = null;
    }
  }

  function load(silent) {
    if (!window.WFStore || !window.WFStore.list) return Promise.resolve();
    return window.WFStore.list()
      .then(function (list) {
        rows = list || [];
        render();
      })
      .catch(function () {
        /* 网络失败：保留上次渲染；若从未有数据则隐藏 */
        if (!rows.length && !liveRows.size && strip) strip.hidden = true;
        if (!silent && window.WFNet && window.WFNet.friendlyError) {
          /* 不弹 toast，避免与首屏主请求重复打扰 */
        }
      });
  }

  function bind() {
    if (!track || track.dataset.bound) return;
    track.dataset.bound = "1";
    track.addEventListener("click", function (e) {
      var btn = e.target.closest(".now-item");
      if (!btn) return;
      var id = btn.getAttribute("data-id");
      if (!id) return;
      if (window.WFApp && typeof window.WFApp.openDetail === "function") {
        window.WFApp.openDetail(id);
      } else {
        var url = new URL(location.href);
        url.hash = "";
        url.searchParams.set("fp", id);
        location.href = url.toString();
      }
    });
  }

  /* ---------- v2.5 此刻在线：Presence 人数显示（onSync(count)） ---------- */
  function paintOnline(count) {
    var box = document.getElementById("nowOnline");
    var num = document.getElementById("nowOnlineNum");
    if (!box || !num) return;
    var n = Math.max(0, count | 0);
    if (n > 0) {
      num.textContent = String(n);
      box.hidden = false;
      box.setAttribute("aria-label", n + " 位旅人在线");
    } else {
      box.hidden = true;
      box.removeAttribute("aria-label");
    }
  }

  /* 当前登录 uid（未登录 / 本地模式无会话 → ""） */
  function currentUid() {
    try {
      if (window.WFAuth && typeof window.WFAuth.user === "function") {
        var u = window.WFAuth.user();
        return u && u.id ? String(u.id) : "";
      }
    } catch (e) {}
    return "";
  }

  function stopPresence() {
    try { if (typeof presenceOff === "function") presenceOff(); } catch (e) {}
    presenceOff = null;
  }

  /* 云端 getSession 是异步的：首轮订阅时可能还没恢复会话（key 退成 tab id）。登录 / 登出 / 会话恢复导致 uid 变化时，
     退订旧频道并按新 key 重订一次，保证 key = uid 更准确 */
  function resubscribePresenceIfNeeded() {
    if (!started) return;
    if (currentUid() === presenceUid) return;
    stopPresence();
    subscribePresence();
  }

  function hookAuth() {
    if (authHooked) return;
    if (!window.WFAuth || typeof window.WFAuth.onChange !== "function") return;
    authHooked = true;
    try {
      window.WFAuth.onChange(function () {
        try { resubscribePresenceIfNeeded(); } catch (e) {}
      });
    } catch (e) {}
    try {
      if (window.WFAuth.ready && typeof window.WFAuth.ready.then === "function") {
        window.WFAuth.ready.then(function () {
          try { resubscribePresenceIfNeeded(); } catch (e) {}
        }).catch(function () {});
      }
    } catch (e) {}
  }

  /* 云端模式订阅频道 wf:online；count>0 显示人数、count 0 隐藏；本地演示 / DISABLED / 异常 → 保持 hidden，轮询照常 */
  function subscribePresence() {
    if (presenceOff) return;
    ensureStoreInit();
    presenceUid = currentUid();
    if (!window.WFStore || typeof window.WFStore.subscribePresence !== "function") {
      presenceStatus = "DISABLED";
      paintOnline(0);
      return;
    }
    presenceStatus = "IDLE";
    try {
      presenceOff = window.WFStore.subscribePresence({
        onSync: function (count) { try { paintOnline(count); } catch (e) {} },
        onStatus: function (st) {
          presenceStatus = String(st || "");
          if (presenceStatus === "DISABLED" || presenceStatus === "CHANNEL_ERROR" || presenceStatus === "TIMED_OUT" || presenceStatus === "CLOSED") paintOnline(0);
        }
      }) || null;
    } catch (e) {
      presenceStatus = "DISABLED";
      presenceOff = null;
      paintOnline(0);
    }
  }

  function start() {
    if (started) return;
    strip = document.getElementById("nowStrip");
    track = document.getElementById("tickerTrack");
    if (!strip || !track) return;
    started = true;
    liveEl = document.getElementById("tickerLive");
    bind();
    if (window.WFNet && typeof window.WFNet.poll === "function") {
      /* poll.start() 会立刻执行首轮 tick，后续每 30s 一次；页签隐藏暂停、失败退避 */
      poller = window.WFNet.poll(function () { return load(true); }, { interval: POLL_MS, maxBackoff: 120000 });
      poller.start();
    } else {
      load(true);
      timer = setInterval(function () { load(true); }, POLL_MS);
    }
    /* 发布新足迹后 app.js 会派发 wf:footprint 事件，这里即时刷新 */
    onFp = function () { load(true); };
    window.addEventListener("wf:footprint", onFp);
    /* v2.3：云端模式叠一层 Realtime；本地演示 / 断线只回落轮询 */
    subscribeRealtime();
    /* v2.5：此刻在线人数（Presence）；本地演示 / DISABLED 保持 hidden */
    subscribePresence();
    /* v2.5 修复：登录 / 登出 / 云端会话恢复后按新 uid 重订一次 Presence */
    hookAuth();
  }

  /* 停止轮询/实时订阅并解绑监听（页面卸载 / 热重载时可调用，老秦 P2-31） */
  function destroy() {
    try { if (poller && typeof poller.stop === "function") poller.stop(); } catch (e) {}
    poller = null;
    if (timer) { clearInterval(timer); timer = null; }
    if (onFp) { window.removeEventListener("wf:footprint", onFp); onFp = null; }
    try { if (typeof rtOff === "function") rtOff(); } catch (e) {}
    rtOff = null;
    stopPresence();
    presenceUid = null;
    freshIds.forEach(function (t) { clearTimeout(t); });
    freshIds.clear();
    started = false;
  }
  window.addEventListener("pagehide", destroy);

  if (document.readyState !== "complete") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }

  return {
    refresh: function () { return load(false); },
    render: render,
    timeAgo: timeAgo,
    ingest: ingest,
    remove: removeRow,
    realtimeStatus: function () { return rtStatus; },
    presenceStatus: function () { return presenceStatus; },
    FRESH_MS: FRESH_MS,
    destroy: destroy
  };
})();