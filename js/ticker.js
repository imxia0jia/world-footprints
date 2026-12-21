/* ============================================================
   D2 · 「此刻世界」实时足迹滚动条（js/ticker.js）
   ------------------------------------------------------------
   数据：WFStore.list()（复用现有接口，不新增表）
   刷新：WFNet.poll 30s（页签隐藏自动暂停，失败退避）
   交互：hover / focus 暂停（CSS）；点击条目打开详情（WFApp.openDetail）
   降级：无数据整条隐藏；reduced-motion 静态两行（CSS 处理）
   ============================================================ */
window.WFTicker = (function () {
  "use strict";

  var POLL_MS = 30000;
  var MAX = 10;
  var strip = null;
  var track = null;
  var rows = [];
  var timer = null;
  var poller = null;
  var started = false;
  var onFp = null;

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

  function itemHTML(row) {
    var p = placeOf(row);
    var nick = String(row.nickname || "匿名旅人").trim() || "匿名旅人";
    var when = timeAgo(row.created_at || row.visit_date);
    var verb = p.stamp ? ("在" + p.name + "盖下「" + p.stamp + "」") : ("在" + p.name + "钉下一张留影");
    if (p.stamp && row.kind === "landmark") verb = "在" + p.name + "盖下「" + p.stamp + "」";
    return (
      '<button type="button" class="now-item" data-id="' + esc(row.id) + '">' +
        '<span class="now-time">' + esc(when) + "</span>" +
        '<span class="now-dot" aria-hidden="true">' + (p.stamp ? esc(p.stamp) : "✦") + "</span>" +
        '<span class="now-text"><b>' + esc(nick) + "</b> " + esc(verb) + "</span>" +
      "</button>"
    );
  }

  function render() {
    if (!strip || !track) return;
    var list = (rows || [])
      .slice()
      .sort(function (a, b) {
        return window.WFNet.cmpTime(a.created_at || a.visit_date || 0, b.created_at || b.visit_date || 0, -1);
      })
      .slice(0, MAX);

    if (!list.length) {
      strip.hidden = true;
      track.innerHTML = "";
      return;
    }

    var html = list.map(itemHTML).join("");
    /* 跑马灯：两份内容首尾相接，translateX(-50%) 无缝循环；第二份 aria-hidden 避免读屏重复 */
    track.innerHTML =
      '<div class="ticker-move" style="--ticker-dur:' + Math.max(18, list.length * 4.2).toFixed(1) + 's">' +
        '<div class="ticker-group">' + html + "</div>" +
        '<div class="ticker-group" aria-hidden="true">' + html + "</div>" +
      "</div>";
    strip.hidden = false;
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
        if (!rows.length && strip) strip.hidden = true;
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

  function start() {
    if (started) return;
    strip = document.getElementById("nowStrip");
    track = document.getElementById("tickerTrack");
    if (!strip || !track) return;
    started = true;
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
  }

  /* 停止轮询并解绑监听（页面卸载 / 热重载时可调用，老秦 P2-31） */
  function destroy() {
    try { if (poller && typeof poller.stop === "function") poller.stop(); } catch (e) {}
    poller = null;
    if (timer) { clearInterval(timer); timer = null; }
    if (onFp) { window.removeEventListener("wf:footprint", onFp); onFp = null; }
    started = false;
  }
  window.addEventListener("pagehide", destroy);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }

  return {
    refresh: function () { return load(false); },
    render: render,
    timeAgo: timeAgo,
    destroy: destroy
  };
})();