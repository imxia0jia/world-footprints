/* ============================================================
   未读红点 · js/inbox.js（window.WFInbox）
   ------------------------------------------------------------
   · 登录后每 15s 轮询未读数（WFNet.poll：单飞/退避/隐藏暂停）
   · 更新页面上所有 [data-unread-badge]（rail「消息」与用户菜单）
   · 离线/失败时展示上次缓存的数字（wf_unread_v1）
   ============================================================ */
window.WFInbox = (function () {
  "use strict";

  const CACHE_KEY = "wf_unread_v1";
  let currentUser = null;
  let poller = null;
  let count = 0;
  let lastOkAt = 0;
  let authListenerBound = false;
  /* v2.4 实时私信未读：Realtime messages INSERT（登录后退订/重订；本地演示静默降级） */
  let rtOff = null;
  let rtUid = null;

  function applyBadges(n) {
    count = Math.max(0, n | 0);
    document.querySelectorAll("[data-unread-badge]").forEach(function (badge) {
      badge.textContent = count > 99 ? "99+" : String(count);
      badge.hidden = count <= 0;
      var a = badge.closest("a");
      if (a) a.setAttribute("aria-label", count > 0 ? "消息，" + count + " 条未读" : "消息");
    });
    try {
      if (currentUser) {
        if (count > 0) localStorage.setItem(CACHE_KEY, JSON.stringify({ uid: currentUser.id, n: count, at: Date.now() }));
        else localStorage.removeItem(CACHE_KEY);
      }
    } catch (e) {}
  }

  function cachedCount(uid) {
    try {
      const box = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      if (box && box.uid === uid && box.n > 0) return box.n;
    } catch (e) {}
    return 0;
  }

  async function tick() {
    if (!currentUser) return;
    if (!window.WFStore || !window.WFStore.unreadCount) return;
    try {
      const n = await window.WFStore.unreadCount(currentUser.id);
      lastOkAt = Date.now();
      applyBadges(n);
    } catch (err) {
      /* 登录失效：停止轮询并清掉 */
      if (err && (err.code === "PGRST301" || /JWT|not authenticated/i.test(err.message || ""))) {
        stop();
        applyBadges(0);
        return;
      }
      if (window.WFNet) window.WFNet.noteError();
      throw err; /* 交给 poller 退避 */
    }
  }

  function start(user) {
    stop();
    currentUser = user || null;
    if (!currentUser) return;
    const cached = cachedCount(currentUser.id);
    if (cached) applyBadges(cached);
    poller = window.WFNet.poll(tick, { interval: 15000, maxBackoff: 30000 });
    poller.start();
    startRealtime(currentUser);
  }

  function stop() {
    stopRealtime();
    if (poller) { poller.stop(); poller = null; }
  }

  /* v2.4：登录后订阅 messages 的 INSERT，发给自己的新私信一到就刷新未读数字（15s 轮询保留兜底）；
     本地演示 / 无实时能力 → subscribeMessages 回调 onStatus("DISABLED") 并返回 no-op；任何异常静默降级，不打扰。 */
  function startRealtime(user) {
    if (!user || !user.id || rtOff) return;
    if (!window.WFStore || typeof window.WFStore.subscribeMessages !== "function") return;
    const uid = String(user.id);
    rtUid = uid;
    try {
      rtOff = window.WFStore.subscribeMessages({
        uid: uid,
        onInsert: function (row) {
          if (!currentUser || String(currentUser.id) !== uid) return;
          if (!row || String(row.receiver_id || "") !== uid) return;
          if (poller) refresh();
          else tick().catch(function () {});
        },
        onStatus: function () { /* CONNECTED / TIMED_OUT / CHANNEL_ERROR / DISABLED 一律静默，轮询照常 */ }
      }) || null;
    } catch (e) { rtOff = null; }
  }

  function stopRealtime() {
    if (rtOff) { try { rtOff(); } catch (e) {} }
    rtOff = null;
    rtUid = null;
  }

  function refresh() {
    if (poller) poller.tickNow();
  }

  function setCount(n) {
    applyBadges(n);
  }

  function signoutClean() {
    stop();
    currentUser = null;
    applyBadges(0);
    /* 登出时把未读缓存也清掉（老秦 P1-10），避免同一 uid 重登先把旧红点回填 */
    try { localStorage.removeItem(CACHE_KEY); } catch (e) {}
  }

  function onAuth(user) {
    if (!user) {
      signoutClean();
      return;
    }
    if (!currentUser || currentUser.id !== user.id) start(user);
    else refresh();
  }

  /* 网络恢复时立刻刷新一次 */
  if (window.WFNet) {
    window.WFNet.onOnline(function () { refresh(); });
  }
  /* 切页 / 离开时退订实时私信 */
  window.addEventListener("pagehide", function () { stopRealtime(); });

  /* 重新渲染出新的 [data-unread-badge]（如登录后用户菜单重建）时回填 */
  function reapply() {
    if (document.querySelectorAll("[data-unread-badge]").length) applyBadges(count);
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (authListenerBound) return;
    authListenerBound = true;
    /* 等登录态就绪后启动 */
    var boot = function () {
      var u = window.WFAuth && window.WFAuth.user ? window.WFAuth.user() : null;
      if (u) start(u);
      if (window.WFAuth && window.WFAuth.onChange) {
        window.WFAuth.onChange(function (s) {
          if (s) onAuth(s);
          else signoutClean();
          setTimeout(reapply, 0);
        });
      }
    };
    if (window.WFAuth && window.WFAuth.ready) {
      window.WFAuth.ready.then(boot).catch(boot);
    } else {
      boot();
    }
    /* 顶栏菜单重建后回填徽标（MutationObserver 轻量监听） */
    const chip = document.getElementById("userChip");
    if (chip && window.MutationObserver) {
      new MutationObserver(function () {
        setTimeout(reapply, 0);
      }).observe(chip, { childList: true });
    }
  });

  return {
    start: start,
    stop: stop,
    refresh: refresh,
    setCount: setCount,
    onAuth: onAuth,
    count: function () { return count; },
    lastOkAt: function () { return lastOkAt; }
  };
})();