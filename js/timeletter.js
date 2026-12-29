/* ============================================================
   v3.6 · 「那年今日 · 给一年后的自己」（js/timeletter.js）
   首页窄卡 + me.html「我与过去的自己」+ 本地时间信笺
   ============================================================ */
(function () {
  "use strict";

  var STORAGE_KEY = "wf_time_letters_v1";
  var MAX_LEN = 80;
  var UNLOCK_DAYS = 365;
  var CANVAS_W = 900;
  var CANVAS_H = 1200;
  var SERIF = '"Noto Serif SC", "Songti SC", "SimSun", serif';
  var SANS = '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif';
  var KAI = '"Kaiti SC", "STKaiti", "KaiTi", "楷体", "FangSong", "STFangsong", serif';

  var nowOverride = null;
  var hosts = [];
  var modalStack = [];
  var openers = {};
  var composeNick = "";
  var letterToken = 0;
  var letterLastUrl = "";
  var keyBound = false;

  /* ---------- 基础工具 ---------- */
  function byId(id) {
    return document.getElementById(id);
  }

  function clean(v) {
    return String(v == null ? "" : v).replace(/\s+/g, " ").trim();
  }

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function firstChar(v, fallback) {
    var arr = Array.from(clean(v) || fallback || "·");
    return arr[0] || fallback || "·";
  }

  function toast(msg) {
    if (window.WFUI && window.WFUI.toast) window.WFUI.toast(msg);
  }

  function rememberFocus() {
    if (window.WFUI && window.WFUI.rememberFocus) return window.WFUI.rememberFocus();
    return document.activeElement || null;
  }

  function restoreFocus(el) {
    if (window.WFUI && window.WFUI.restoreFocus) {
      window.WFUI.restoreFocus(el);
      return;
    }
    if (el && el.focus) {
      try {
        el.focus();
      } catch (e) {}
    }
  }

  function trapFocus(el) {
    if (window.WFUI && window.WFUI.trapFocus) window.WFUI.trapFocus(el);
  }

  function lockBody() {
    if (window.WFUI && window.WFUI.lockBody) { try { window.WFUI.lockBody(); } catch (e) {} }
    else document.body.classList.add("is-locked");
  }

  function unlockBody() {
    if (window.WFUI && window.WFUI.unlockBody) { try { window.WFUI.unlockBody(); } catch (e) {} }
    else document.body.classList.remove("is-locked");
  }

  function mediaUrl(raw) {
    var src = String(raw || "").trim();
    if (!src) return "";
    try {
      if (window.WFNet && window.WFNet.safeMediaUrl) return window.WFNet.safeMediaUrl(src) || "";
    } catch (e) {}
    return src;
  }

  /* ---------- 日期（全部按本地日历日比较） ---------- */
  function now() {
    return nowOverride ? new Date(nowOverride.getTime()) : new Date();
  }

  function setNow(value) {
    if (value == null || value === "") {
      nowOverride = null;
      return now();
    }
    if (value instanceof Date) {
      nowOverride = new Date(value.getTime());
      return now();
    }
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(value).trim());
    if (m) {
      nowOverride = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
    } else {
      var d = new Date(value);
      if (!isNaN(d.getTime())) nowOverride = d;
    }
    return now();
  }

  function todayParts() {
    var d = now();
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() };
  }

  function keyOf(p) {
    return p.y + "-" + pad2(p.m) + "-" + pad2(p.d);
  }

  function todayKey() {
    return keyOf(todayParts());
  }

  function partsFromKey(key) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(key || ""));
    if (!m) return null;
    var p = { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
    var probe = new Date(p.y, p.m - 1, p.d, 12, 0, 0);
    if (probe.getFullYear() !== p.y || probe.getMonth() + 1 !== p.m || probe.getDate() !== p.d) return null;
    return p;
  }

  function dateFromParts(p) {
    return new Date(p.y, p.m - 1, p.d, 12, 0, 0);
  }

  function addDaysKey(key, days) {
    var p = partsFromKey(key) || todayParts();
    var d = new Date(p.y, p.m - 1, p.d + Number(days || 0), 12, 0, 0);
    return keyOf({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() });
  }

  function diffDays(fromKey, toKey) {
    var a = partsFromKey(fromKey);
    var b = partsFromKey(toKey);
    if (!a || !b) return 0;
    var t1 = Date.UTC(a.y, a.m - 1, a.d);
    var t2 = Date.UTC(b.y, b.m - 1, b.d);
    return Math.round((t2 - t1) / 86400000);
  }

  function formatKey(key) {
    return String(key || "").replace(/-/g, ".");
  }

  function formatParts(p) {
    return p ? p.y + "." + pad2(p.m) + "." + pad2(p.d) : "";
  }

  function rowDateParts(row) {
    var raw = row && (row.visit_date || row.created_at);
    if (!raw) return null;
    var s = String(raw);
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
    if (m) {
      var p = { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
      var probe = new Date(p.y, p.m - 1, p.d, 12, 0, 0);
      if (probe.getFullYear() === p.y && probe.getMonth() + 1 === p.m && probe.getDate() === p.d) return p;
      return null;
    }
    var d = new Date(raw);
    if (isNaN(d.getTime())) return null;
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() };
  }

  /* ---------- 地点与作者 ---------- */
  function placeOf(row) {
    row = row || {};
    var custom = row.kind === "custom" || row.landmark_id === "custom";
    var arr = window.LANDMARKS || [];
    var lm = null;
    if (!custom && row.landmark_id) {
      for (var i = 0; i < arr.length; i++) {
        if (arr[i] && arr[i].id === row.landmark_id) {
          lm = arr[i];
          break;
        }
      }
    }
    if (lm) {
      return {
        id: lm.id,
        name: clean(lm.name) || "未知地标",
        country: clean(lm.country),
        continent: clean(lm.continent),
        cover: lm.cover || "",
        custom: false
      };
    }
    return {
      id: custom ? "custom" : clean(row.landmark_id) || "unknown",
      name: clean(row.place_name) || (custom ? "自由地点" : "未知地点"),
      country: custom ? clean(row.continent) || "世界" : clean(row.country) || "",
      continent: "",
      cover: "",
      custom: true
    };
  }

  function authorOf(row) {
    return clean(row && (row.nickname || row.nick)) || "匿名旅人";
  }

  function currentNick() {
    try {
      var u = window.WFAuth && window.WFAuth.user ? window.WFAuth.user() : null;
      if (u && u.nickname) return clean(u.nickname);
    } catch (e) {}
    try {
      return clean(localStorage.getItem("wf_nickname"));
    } catch (e) {
      return "";
    }
  }

  /* ---------- 那年今日匹配 ---------- */
  function memoriesOf(rows, today) {
    today = today || todayParts();
    var out = [];
    (rows || []).forEach(function (row, idx) {
      if (!row) return;
      var msg = clean(row.message);
      if (!msg) return;
      var p = rowDateParts(row);
      if (!p) return;
      if (p.m !== today.m || p.d !== today.d || p.y >= today.y) return;
      out.push({
        row: row,
        parts: p,
        place: placeOf(row),
        yearsAgo: today.y - p.y,
        message: msg,
        by: authorOf(row),
        ts: Date.parse(row.created_at || "") || 0,
        order: idx
      });
    });
    out.sort(function (a, b) {
      if (b.parts.y !== a.parts.y) return b.parts.y - a.parts.y;
      if (b.ts !== a.ts) return b.ts - a.ts;
      return a.order - b.order;
    });
    return out;
  }

  function memoriesForNick(rows, nick, today) {
    var want = clean(nick).toLowerCase();
    var list = memoriesOf(rows, today);
    if (!want) return list;
    return list.filter(function (m) {
      return clean(m.by).toLowerCase() === want;
    });
  }

  /* ---------- 本地信件存取 ---------- */
  function newId() {
    return "tl_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function normalizeLetter(raw) {
    if (!raw || typeof raw !== "object") return null;
    var text = String(raw.text == null ? "" : raw.text).trim();
    if (!text) return null;
    var createdDate = /^\d{4}-\d{2}-\d{2}$/.test(String(raw.createdDate || "")) ? String(raw.createdDate) : todayKey();
    var unlockDate = /^\d{4}-\d{2}-\d{2}$/.test(String(raw.unlockDate || "")) ? String(raw.unlockDate) : addDaysKey(createdDate, UNLOCK_DAYS);
    return {
      id: clean(raw.id) || newId(),
      text: text,
      createdAt: Number(raw.createdAt) || Date.now(),
      createdDate: createdDate,
      unlockDate: unlockDate,
      nick: clean(raw.nick)
    };
  }

  function readRaw() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.map(normalizeLetter).filter(Boolean);
    } catch (e) {
      return [];
    }
  }

  function writeRaw(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      return false;
    }
  }

  function getLetters() {
    return readRaw();
  }

  function addLetter(text, opts) {
    opts = opts || {};
    var body = String(text == null ? "" : text).replace(/\r\n/g, "\n").trim();
    var chars = Array.from(body);
    if (!chars.length) {
      toast("先写一句想对一年后的自己说的话。");
      return null;
    }
    if (chars.length > MAX_LEN) {
      toast("最多 80 字，现在是 " + chars.length + " 字，删掉一点再封存。");
      return null;
    }
    var createdDate = todayKey();
    var letter = normalizeLetter({
      id: newId(),
      text: body,
      createdAt: Date.now(),
      createdDate: createdDate,
      unlockDate: addDaysKey(createdDate, UNLOCK_DAYS),
      nick: clean(opts.nick)
    });
    var list = readRaw();
    list.push(letter);
    if (!writeRaw(list)) {
      toast("当前浏览器无法保存本地信件（可能开了无痕模式），请换普通窗口再试。");
      return null;
    }
    return letter;
  }

  function stateOf(letter, baseKey) {
    var l = normalizeLetter(letter);
    if (!l) return { unlocked: false, daysLeft: UNLOCK_DAYS, sealedDays: 0, totalDays: UNLOCK_DAYS };
    var today = baseKey || todayKey();
    var daysLeft = diffDays(today, l.unlockDate);
    if (daysLeft < 0) daysLeft = 0;
    var sealedDays = diffDays(l.createdDate, today);
    if (sealedDays < 0) sealedDays = 0;
    return {
      unlocked: daysLeft === 0,
      daysLeft: daysLeft,
      sealedDays: sealedDays,
      totalDays: Math.max(UNLOCK_DAYS, diffDays(l.createdDate, l.unlockDate))
    };
  }

  function sortedLetters(baseKey) {
    var today = baseKey || todayKey();
    var list = readRaw().map(function (l, i) {
      return { l: l, st: stateOf(l, today), i: i };
    });
    list.sort(function (a, b) {
      if (a.st.unlocked !== b.st.unlocked) return a.st.unlocked ? -1 : 1;
      if (a.st.unlocked) {
        if (a.l.unlockDate !== b.l.unlockDate) return a.l.unlockDate < b.l.unlockDate ? 1 : -1;
      } else if (a.st.daysLeft !== b.st.daysLeft) {
        return a.st.daysLeft - b.st.daysLeft;
      }
      if (b.l.createdAt !== a.l.createdAt) return b.l.createdAt - a.l.createdAt;
      return a.i - b.i;
    });
    return list.map(function (x) {
      return x.l;
    });
  }

  function findLetter(id) {
    var list = readRaw();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function letterFileName(letter) {
    var l = normalizeLetter(letter);
    if (!l) return "wf-timeletter.png";
    return "wf-timeletter-" + l.createdDate + ".png";
  }

  /* ---------- 卡片 HTML ---------- */
  function emptyLettersHTML() {
    return (
      '<div class="tml-empty-note">' +
      "<p><b>还没有寄出的信。</b></p>" +
      "<p>写给一年后的自己，365 天后回到这里，就会收到今天的你。</p>" +
      '<p class="tml-warn">只保存在这台设备的浏览器里，清空缓存会丢失。</p>' +
      "</div>"
    );
  }

  function letterCardHTML(letter, baseKey) {
    var l = normalizeLetter(letter);
    if (!l) return "";
    var st = stateOf(l, baseKey || todayKey());
    var nick = l.nick || "匿名旅人";
    if (st.unlocked) {
      return (
        '<article class="tml-letter is-unlocked" data-tml-letter-id="' + esc(l.id) + '" data-tml-state="unlocked">' +
        '<div class="tml-letter-head">' +
        '<span class="tml-letter-status"><i aria-hidden="true"></i>已解锁 · 时间邮戳</span>' +
        '<span class="tml-postmark-mini" aria-hidden="true"><span><b>365</b><i>DAYS</i></span></span>' +
        "</div>" +
        '<p class="tml-letter-text">“' + esc(l.text) + "”</p>" +
        '<p class="tml-letter-meta">写于 ' + esc(formatKey(l.createdDate)) + " · 拆于 " + esc(formatKey(l.unlockDate)) + " · " + esc(nick) + "</p>" +
        '<div class="tml-letter-foot">' +
        '<span class="tml-letter-sign">—— ' + esc(nick) + "</span>" +
        '<button class="tml-mini-btn" type="button" data-tml-open-letter="' + esc(l.id) + '">拆开读信 →</button>' +
        "</div>" +
        "</article>"
      );
    }
    var unlockYear = (partsFromKey(l.unlockDate) || { y: "" }).y;
    return (
      '<article class="tml-letter is-sealed" data-tml-letter-id="' + esc(l.id) + '" data-tml-state="sealed" data-tml-days-left="' + st.daysLeft + '">' +
      '<div class="tml-letter-head">' +
      '<span class="tml-letter-status is-sealed"><i aria-hidden="true"></i>已封存 · 还有 ' + st.daysLeft + " 天</span>" +
      '<span class="tml-envelope" aria-hidden="true"></span>' +
      "</div>" +
      '<p class="tml-letter-sealedcopy">写给 ' + esc(unlockYear) + " 年的自己</p>" +
      '<p class="tml-letter-meta">写于 ' + esc(formatKey(l.createdDate)) + " · " + esc(formatKey(l.unlockDate)) + " 解锁 · 到期前不显示正文</p>" +
      "</article>"
    );
  }

  function lettersListHTML(letters, opts) {
    opts = opts || {};
    var baseKey = opts.today || todayKey();
    var list = (letters || []).slice();
    if (opts.limit && list.length > opts.limit) list = list.slice(0, opts.limit);
    if (!list.length) return emptyLettersHTML();
    return (
      '<div class="tml-letter-list">' +
      list
        .map(function (l) {
          return letterCardHTML(l, baseKey);
        })
        .join("") +
      "</div>"
    );
  }

  /* v3.23：me 页按 已到期 / 30 天内到期 / 仍封存 分组 */
  function splitLetters(letters, tKey) {
    var due = [], near = [], sealed = [];
    (letters || []).forEach(function (l) {
      var st = stateOf(l, tKey);
      if (st.unlocked) due.push(l);
      else if (st.daysLeft > 0 && st.daysLeft <= 30) near.push(l);
      else sealed.push(l);
    });
    return { due: due, near: near, sealed: sealed };
  }

  function groupLetterHTML(key, title, list, tKey) {
    var cards = list.map(function (l) { return letterCardHTML(l, tKey); }).join("");
    var body = cards || '<p class="tml-group-empty">这一组暂时没有信</p>';
    return (
      '<div class="tml-letter-group" data-tml-group="' + key + '" data-tml-group-count="' + list.length + '">' +
      '<h4 class="tml-group-title">' + title + ' <b class="tml-group-num">' + list.length + "</b></h4>" +
      body +
      "</div>"
    );
  }

  function groupedLettersHTML(letters, tKey) {
    if (!letters || !letters.length) return emptyLettersHTML();
    var g = splitLetters(letters, tKey);
    return (
      '<div class="tml-letter-list">' +
      groupLetterHTML("due", "已到期 · 可以拆了", g.due, tKey) +
      groupLetterHTML("near", "30 天内到期", g.near, tKey) +
      groupLetterHTML("sealed", "仍封存", g.sealed, tKey) +
      "</div>"
    );
  }

  function remindBarHTML(letters, tKey) {
    if (!letters || !letters.length) return "";
    var g = splitLetters(letters, tKey);
    var text, btn = "";
    if (g.due.length > 0) {
      text = "已到期 " + g.due.length + " 封 · 30 天内到期 " + g.near.length + " 封";
      var firstDue = g.due[0];
      if (firstDue) btn = '<button class="tml-remind-btn" type="button" data-tml-remind-open="' + esc(firstDue.id) + '">拆开最近的一封 →</button>';
    } else if (g.near.length > 0) {
      text = "30 天内有 " + g.near.length + " 封信要到期";
      btn = '<button class="tml-remind-btn" type="button" data-tml-remind-go="near">看看哪几封要到期 →</button>';
    } else {
      text = "暂时没有临近到期的信";
    }
    return (
      '<div class="tml-remind" data-tml-remind="bar" data-tml-due="' + g.due.length + '" data-tml-near="' + g.near.length + '" role="status" aria-live="polite" aria-label="时间信到期提醒">' +
      '<p class="tml-remind-text">' + esc(text) + "</p>" + btn +
      "</div>"
    );
  }

  function memoryBlockHTML(m, compact) {
    var place = m.place;
    var title =
      (m.yearsAgo === 1 ? "一年前的今天" : m.yearsAgo + " 年前的今天") +
      "，你在<span class=\"tml-place\">「" +
      esc(place.name) +
      "」</span>写下：";
    var region = [place.country, place.continent].filter(Boolean).join(" · ");
    var by = "—— " + esc(m.by) + " · " + esc(formatParts(m.parts)) + (region ? " · " + esc(region) : "");
    var cover = mediaUrl((m.row && m.row.photo_url) || place.cover || "");
    var thumb = !compact && cover ? '<div class="tml-thumb"><img src="' + esc(cover) + '" alt="' + esc(place.name) + '" loading="lazy"></div>' : "";
    return {
      title: title,
      thumb: thumb,
      main:
        '<h2 class="tml-title">' + title + "</h2>" +
        '<blockquote class="tml-quote">“' + esc(m.message) + "”</blockquote>" +
        '<p class="tml-by">' + by + "</p>"
    };
  }

  /* ---------- 渲染：首页 ---------- */
  function renderHome(el) {
    var host = findHost(el);
    if (!host) return;
    var today = todayParts();
    var tKey = todayKey();
    var matches = memoriesOf(host.rows, today);
    var idx = 0;
    if (matches.length) {
      idx = ((Number(el._tmlIdx) || 0) % matches.length + matches.length) % matches.length;
      el._tmlIdx = idx;
    } else {
      el._tmlIdx = 0;
    }
    host.matches = matches;
    var letters = sortedLetters(tKey);
    var unlocked = letters.filter(function (l) {
      return stateOf(l, tKey).unlocked;
    });
    var html = "";
    var nextYear = today.y + 1;
    var dateBlock =
      '<div class="tml-cal" aria-hidden="true">' +
      '<span class="tml-cal-label">TODAY</span>' +
      '<span class="tml-cal-md">' + pad2(today.m) + "." + pad2(today.d) + "</span>" +
      '<span class="tml-cal-year">' + today.y + " · 那年今日</span>" +
      "</div>";
    var body = "";
    if (matches.length) {
      var m = matches[idx];
      var mb = memoryBlockHTML(m, false);
      body += '<p class="tml-eyebrow"><span class="tml-eyebrow-dot" aria-hidden="true"></span>THAT DAY · 那年今日</p>';
      body += mb.main;
      if (unlocked.length) body += unlockedBarHTML(unlocked);
      body +=
        '<div class="tml-actions">' +
        (matches.length > 1
          ? '<button class="btn btn-ghost tml-btn" type="button" data-tml-next>换一封回忆 <span class="tml-btn-count">' + (idx + 1) + " / " + matches.length + "</span></button>"
          : "") +
        '<button class="btn btn-primary tml-btn" type="button" data-tml-compose>给一年后的自己写一句 →</button>' +
        '<button class="tml-link" type="button" data-tml-list>我寄出的信 <b>' + letters.length + "</b> →</button>" +
        "</div>";
      html =
        '<article class="tml-card tml-home" data-tml-card="home" data-tml-state="memory" data-tml-index="' + idx + '" data-tml-total="' + matches.length + '" data-tml-today="' + tKey + '">' +
        dateBlock +
        '<div class="tml-main">' + body + "</div>" +
        mb.thumb +
        "</article>";
    } else {
      body += '<p class="tml-eyebrow"><span class="tml-eyebrow-dot" aria-hidden="true"></span>THAT DAY · 那年今日</p>';
      body += '<h2 class="tml-title">今天还没有人留言；把今天留给 <span class="tml-place">' + nextYear + " 年的自己</span>。</h2>";
      body += '<p class="tml-subcopy">写一句，365 天后自动解锁，并盖上一枚时间邮戳。</p>';
      if (unlocked.length) body += unlockedBarHTML(unlocked);
      body +=
        '<div class="tml-actions">' +
        '<button class="btn btn-primary tml-btn" type="button" data-tml-compose>写给一年后的自己 →</button>' +
        '<button class="tml-link" type="button" data-tml-list>我寄出的信 <b>' + letters.length + "</b> →</button>" +
        "</div>";
      html =
        '<article class="tml-card tml-home" data-tml-card="home" data-tml-state="empty" data-tml-index="0" data-tml-total="0" data-tml-today="' + tKey + '">' +
        dateBlock +
        '<div class="tml-main">' + body + "</div>" +
        "</article>";
    }
    el.innerHTML = html;
    bindImgFallback(el);
  }

  function unlockedBarHTML(unlocked) {
    var first = unlocked[0];
    var label = unlocked.length === 1 ? "一封寄给今天的信已解锁" : unlocked.length + " 封寄给今天的信已解锁";
    return (
      '<button class="tml-unlocked-bar" type="button" data-tml-read="' + esc(first.id) + '" data-tml-unlocked-count="' + unlocked.length + '">' +
      '<span class="tml-unlocked-ico" aria-hidden="true">✉</span>' +
      "<span><b>" + label + '</b><em>点开，拆开来自过去的你 →</em></span>' +
      "</button>"
    );
  }

  function bindImgFallback(root) {
    if (!root || !root.querySelectorAll) return;
    var imgs = root.querySelectorAll(".tml-thumb img");
    for (var i = 0; i < imgs.length; i++) {
      imgs[i].addEventListener("error", function () {
        var box = this.closest ? this.closest(".tml-thumb") : null;
        if (box) box.hidden = true;
      });
    }
  }

  /* ---------- 渲染：me.html ---------- */
  function renderMe(el) {
    var host = findHost(el);
    if (!host) return;
    var tKey = todayKey();
    var today = todayParts();
    var nick = clean(host.opts && host.opts.nick);
    var matches = memoriesForNick(host.rows, nick, today);
    var idx = 0;
    if (matches.length) {
      idx = ((Number(el._tmlIdx) || 0) % matches.length + matches.length) % matches.length;
      el._tmlIdx = idx;
    } else {
      el._tmlIdx = 0;
    }
    host.matches = matches;
    var letters = sortedLetters(tKey);
    var pastInner = "";
    var pastState = matches.length ? "memory" : "empty";
    if (matches.length) {
      var m = matches[idx];
      var place = m.place;
      var region = [place.country, place.continent].filter(Boolean).join(" · ");
      var title =
        (m.yearsAgo === 1 ? "一年前的今天" : m.yearsAgo + " 年前的今天") +
        "，你在<span class=\"tml-place\">「" +
        esc(place.name) +
        "」</span>写下：";
      pastInner +=
        '<h3 class="tml-me-title">' + title + "</h3>" +
        '<blockquote class="tml-quote">“' + esc(m.message) + "”</blockquote>" +
        '<p class="tml-by">—— ' +
        esc(m.by) +
        " · " +
        esc(formatParts(m.parts)) +
        (region ? " · " + esc(region) : "") +
        "</p>" +
        '<div class="tml-actions">' +
        (matches.length > 1
          ? '<button class="btn btn-ghost tml-btn" type="button" data-tml-next>换一封回忆 <span class="tml-btn-count">' + (idx + 1) + " / " + matches.length + "</span></button>"
          : "") +
        '<button class="btn btn-ghost tml-btn" type="button" data-tml-compose>给一年后的自己写一句 →</button>' +
        "</div>";
    } else {
      pastInner +=
        '<h3 class="tml-me-title">今天，还没有属于' + (nick ? "「" + esc(nick) + "」" : "你") + "的旧留言。</h3>" +
        '<p class="tml-subcopy">把今天写下来，明年的今天，它会回到这里与你重逢。</p>' +
        '<div class="tml-actions">' +
        '<button class="btn btn-primary tml-btn" type="button" data-tml-compose>给一年后的自己写一句 →</button>' +
        "</div>";
    }
    var listHTML = groupedLettersHTML(letters, tKey);
    var remindHTML = remindBarHTML(letters, tKey);
    var meHTML =
      '<div class="tml-me-card" data-tml-card="me">' +
      '<div class="tml-me-head">' +
      '<p class="tml-eyebrow"><span class="tml-eyebrow-dot" aria-hidden="true"></span>ME &amp; MY PAST SELVES · 我与过去的自己</p>' +
      "<h2>和过去的自己，<span>在同一页相遇</span></h2>" +
      "</div>" +
      remindHTML +
      '<div class="tml-me-grid">' +
      '<article class="tml-me-past" data-tml-card="me-past" data-tml-state="' + pastState + '" data-tml-index="' + idx + '" data-tml-total="' + matches.length + '" data-tml-today="' + tKey + '">' +
      '<div class="tml-subhead"><span class="tml-kicker">THAT DAY · 那年今日</span><span class="tml-pill">' + (nick ? esc(nick) : "我的足迹") + "</span></div>" +
      pastInner +
      "</article>" +
      '<article class="tml-me-letters" data-tml-card="me-letters" data-tml-count="' + letters.length + '">' +
      '<div class="tml-subhead"><span class="tml-kicker">LETTERS · 我寄出的信</span><span class="tml-pill">本机 · ' + letters.length + " 封</span></div>" +
      listHTML +
      '<p class="tml-cache-note">只保存在这台设备的浏览器里，清空缓存会丢失；满 365 天自动解锁并盖时间邮戳。</p>' +
      '<div class="tml-actions">' +
      (letters.length ? '<button class="btn btn-primary tml-btn" type="button" data-tml-compose>再写一封 →</button>' : "") +
      (letters.length > 3 ? '<button class="tml-link" type="button" data-tml-list>查看全部 ' + letters.length + " 封 →</button>" : "") +
      "</div>" +
      "</article>" +
      "</div>" +
      "</div>";
    el.innerHTML = meHTML;
    bindImgFallback(el);
  }

  function renderHost(host) {
    if (!host || !host.el) return;
    if (host.mode === "home") {
      renderHome(host.el);
      var wrap = host.el.closest ? host.el.closest(".timeletter-strip") : null;
      if (wrap) wrap.hidden = false;
      host.el.hidden = false;
    } else if (host.mode === "me") {
      renderMe(host.el);
      host.el.hidden = false;
    }
  }

  function renderHosts() {
    for (var i = 0; i < hosts.length; i++) renderHost(hosts[i]);
  }

  function findHost(el) {
    for (var i = 0; i < hosts.length; i++) {
      if (hosts[i].el === el) return hosts[i];
    }
    return null;
  }

  function registerHost(el, mode, rows, opts) {
    var existing = findHost(el);
    if (existing) {
      existing.mode = mode;
      existing.rows = (rows || []).slice();
      existing.opts = opts || {};
      return existing;
    }
    var host = { el: el, mode: mode, rows: (rows || []).slice(), opts: opts || {}, matches: [] };
    hosts.push(host);
    bindHostEvents(el);
    return host;
  }

  function bindHostEvents(el) {
    if (!el || el._tmlBound) return;
    el._tmlBound = true;
    el.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var next = t.closest("[data-tml-next]");
      if (next) {
        el._tmlIdx = (Number(el._tmlIdx) || 0) + 1;
        var host = findHost(el);
        if (host) renderHost(host);
        return;
      }
      var compose = t.closest("[data-tml-compose]");
      if (compose) {
        var h = findHost(el);
        openCompose(compose, { nick: h && h.opts ? h.opts.nick || "" : "" });
        return;
      }
      var list = t.closest("[data-tml-list]");
      if (list) {
        openList(list);
        return;
      }
      var read = t.closest("[data-tml-read]");
      if (read) {
        openRead(read.getAttribute("data-tml-read") || (read.getAttribute("data-tml-unlocked-id") || ""), read);
        return;
      }
      var openLetter = t.closest("[data-tml-open-letter]");
      if (openLetter) {
        openRead(openLetter.getAttribute("data-tml-open-letter") || "", openLetter);
        return;
      }
      var remindOpen = t.closest("[data-tml-remind-open]");
      if (remindOpen) {
        openRead(remindOpen.getAttribute("data-tml-remind-open") || "", remindOpen);
        return;
      }
      var remindGo = t.closest("[data-tml-remind-go]");
      if (remindGo) {
        var nearGroup = el.querySelector('[data-tml-group="near"]');
        if (nearGroup) nearGroup.scrollIntoView({ block: "nearest" });
      }
    });
  }

  function mountHome(el, rows, opts) {
    if (!el) return false;
    registerHost(el, "home", rows, opts || {});
    renderHost(findHost(el));
    return true;
  }

  function mountMe(el, rows, opts) {
    if (!el) return false;
    registerHost(el, "me", rows, opts || {});
    renderHost(findHost(el));
    return true;
  }

  function update(rows) {
    var list = (rows || []).slice();
    for (var i = 0; i < hosts.length; i++) {
      if (hosts[i].mode === "home") {
        hosts[i].rows = list;
        renderHost(hosts[i]);
      }
    }
  }

  /* ---------- 弹层通用 ---------- */
  function bindGlobalKeys() {
    if (keyBound) return;
    keyBound = true;
    document.addEventListener(
      "keydown",
      function (e) {
        if (e.key === "Escape" && modalStack.length) {
          e.preventDefault();
          e.stopImmediatePropagation();
          closeModal(modalStack[modalStack.length - 1]);
        }
      },
      true
    );
  }

  function focusInto(modal, selector) {
    if (!modal) return;
    var target = (selector && modal.querySelector(selector)) || modal.querySelector(".modal-close") || modal.querySelector(".tml-card");
    if (!target) return;
    var run = function (force) {
      if (!modal.classList.contains("is-open")) return;
      var active = document.activeElement;
      if (!force && active && modal.contains(active)) return;
      try {
        target.focus({ preventScroll: true });
      } catch (e) {
        try {
          target.focus();
        } catch (e2) {}
      }
    };
    run(true);
    setTimeout(function () { run(true); }, 80);
    setTimeout(function () { run(false); }, 360);
  }

  function openModal(id, opener, focusSelector) {
    bindGlobalKeys();
    var modal = byId(id);
    if (!modal) return false;
    var wasOpen = modal.classList.contains("is-open");
    openers[id] = opener || rememberFocus();
    if (modalStack.indexOf(id) === -1) modalStack.push(id);
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    if (!wasOpen) lockBody();
    trapFocus(modal.querySelector(".tml-card"));
    focusInto(modal, focusSelector);
    return true;
  }

  function closeModal(id) {
    var modal = byId(id);
    if (!modal) return;
    var wasOpen = modal.classList.contains("is-open");
    if (!wasOpen) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    modalStack = modalStack.filter(function (x) {
      return x !== id;
    });
    if (id === "tmlReadModal") {
      if (letterLastUrl) {
        try {
          URL.revokeObjectURL(letterLastUrl);
        } catch (e) {}
        letterLastUrl = "";
      }
      letterToken += 1;
    }
    if (id === "tmlComposeModal") {
      composeNick = "";
      var ta = byId("tmlText");
      if (ta) ta.value = "";
    }
    unlockBody();
    var op = openers[id];
    openers[id] = null;
    if (op && op.isConnected !== false) restoreFocus(op);
  }

  function close() {
    if (!modalStack.length) return;
    closeModal(modalStack[modalStack.length - 1]);
  }

  /* ---------- 写信弹层 ---------- */
  function ensureComposeModal() {
    if (byId("tmlComposeModal")) return;
    var wrap = document.createElement("div");
    wrap.innerHTML =
      '<div class="modal tml-modal tml-compose-modal" id="tmlComposeModal" aria-hidden="true">' +
      '<div class="modal-backdrop" data-tml-close></div>' +
      '<div class="tml-card tml-compose-card" role="dialog" aria-modal="true" aria-labelledby="tmlComposeTitle">' +
      '<button class="modal-close" type="button" data-tml-close aria-label="关闭">×</button>' +
      '<p class="tml-eyebrow">WRITE TO THE FUTURE · 写给一年后的自己</p>' +
      '<h2 id="tmlComposeTitle">把今天，寄给一年后的自己</h2>' +
      '<p class="tml-compose-meta"><span>TO · <b id="tmlToYear"></b> 年的自己</span><span>封存 <b>365</b> 天</span><span>上限 <b>80</b> 字</span></p>' +
      '<div class="tml-paper">' +
      '<textarea id="tmlText" class="tml-textarea" maxlength="80" rows="4" placeholder="今天想对一年后的自己说什么？（最多 80 字）" aria-label="写给一年后的自己"></textarea>' +
      '<div class="tml-paper-foot"><span id="tmlDateHint"></span><span id="tmlCount">0 / 80</span></div>' +
      "</div>" +
      '<p class="tml-err" id="tmlComposeErr" hidden></p>' +
      '<p class="tml-cache-note">只保存在这台设备的浏览器里，不会上传云端；清空浏览器缓存会丢失。满 365 天后自动解锁，并盖上一枚时间邮戳。</p>' +
      '<div class="tml-actions">' +
      '<button class="btn btn-primary" type="button" id="tmlSeal">封存这封信</button>' +
      '<button class="btn btn-ghost" type="button" data-tml-close>再想想</button>' +
      "</div>" +
      "</div>" +
      "</div>";
    var modal = wrap.firstChild;
    document.body.appendChild(modal);
    modal.addEventListener("click", function (e) {
      if (e.target.closest("[data-tml-close]")) {
        closeModal("tmlComposeModal");
        return;
      }
      if (e.target.closest("#tmlSeal")) submitCompose();
    });
    var ta = byId("tmlText");
    if (ta) {
      ta.addEventListener("input", function () {
        var chars = Array.from(ta.value);
        if (chars.length > MAX_LEN) {
          ta.value = chars.slice(0, MAX_LEN).join("");
          chars = Array.from(ta.value);
        }
        var count = byId("tmlCount");
        if (count) count.textContent = chars.length + " / " + MAX_LEN;
        var err = byId("tmlComposeErr");
        if (err) err.hidden = true;
      });
    }
    modal.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        submitCompose();
      }
    });
  }

  function showComposeErr(msg) {
    var err = byId("tmlComposeErr");
    if (!err) return;
    err.textContent = msg || "";
    err.hidden = !msg;
  }

  function openCompose(opener, opts) {
    ensureComposeModal();
    opts = opts || {};
    composeNick = clean(opts.nick || "");
    var created = todayKey();
    var unlock = addDaysKey(created, UNLOCK_DAYS);
    var p = partsFromKey(unlock) || { y: todayParts().y + 1 };
    var toYear = byId("tmlToYear");
    if (toYear) toYear.textContent = p.y;
    var hint = byId("tmlDateHint");
    if (hint) hint.textContent = formatKey(created) + " 封存 → " + formatKey(unlock) + " 解锁";
    var ta = byId("tmlText");
    if (ta) ta.value = "";
    var count = byId("tmlCount");
    if (count) count.textContent = "0 / " + MAX_LEN;
    showComposeErr("");
    return openModal("tmlComposeModal", opener, "#tmlText");
  }

  function submitCompose() {
    var ta = byId("tmlText");
    if (!ta) return;
    var body = String(ta.value || "").replace(/\r\n/g, "\n").trim();
    var chars = Array.from(body);
    if (!chars.length) {
      showComposeErr("先写一句想对一年后的自己说的话。");
      try {
        ta.focus();
      } catch (e) {}
      return;
    }
    if (chars.length > MAX_LEN) {
      showComposeErr("最多 " + MAX_LEN + " 字，现在写了 " + chars.length + " 字，删掉一点再封存。");
      return;
    }
    var nick = composeNick || currentNick();
    var letter = addLetter(body, { nick: nick });
    if (!letter) return;
    closeModal("tmlComposeModal");
    renderHosts();
    if (byId("tmlListModal") && byId("tmlListModal").classList.contains("is-open")) renderListModal();
    toast("已封存，将在 " + formatKey(letter.unlockDate) + " 自动解锁。");
  }

  /* ---------- 我寄出的信弹层 ---------- */
  function ensureListModal() {
    if (byId("tmlListModal")) return;
    var wrap = document.createElement("div");
    wrap.innerHTML =
      '<div class="modal tml-modal tml-list-modal" id="tmlListModal" aria-hidden="true">' +
      '<div class="modal-backdrop" data-tml-close></div>' +
      '<div class="tml-card tml-list-card" role="dialog" aria-modal="true" aria-labelledby="tmlListTitle">' +
      '<button class="modal-close" type="button" data-tml-close aria-label="关闭">×</button>' +
      '<p class="tml-eyebrow">LETTERS · 我寄出的信</p>' +
      '<h2 id="tmlListTitle">寄给未来的你</h2>' +
      '<p class="tml-list-sub" id="tmlListCount"></p>' +
      '<div class="tml-list-body" id="tmlListBody"></div>' +
      '<p class="tml-cache-note">只保存在这台设备的浏览器里，清空缓存会丢失；到期前正文不会显示，满 365 天自动解锁。</p>' +
      '<div class="tml-actions tml-list-foot">' +
      '<button class="btn btn-primary" type="button" data-tml-compose>再写一封 →</button>' +
      '<button class="btn btn-ghost" type="button" data-tml-close>收好</button>' +
      "</div>" +
      "</div>" +
      "</div>";
    var modal = wrap.firstChild;
    document.body.appendChild(modal);
    modal.addEventListener("click", function (e) {
      if (e.target.closest("[data-tml-close]")) {
        closeModal("tmlListModal");
        return;
      }
      var open = e.target.closest("[data-tml-open-letter]");
      if (open) {
        openRead(open.getAttribute("data-tml-open-letter") || "", open);
        return;
      }
      var comp = e.target.closest("[data-tml-compose]");
      if (comp) {
        openCompose(comp, { nick: composeNick || "" });
      }
    });
  }

  function renderListModal() {
    var body = byId("tmlListBody");
    if (!body) return;
    var letters = sortedLetters(todayKey());
    var count = byId("tmlListCount");
    if (count) count.textContent = "本机共 " + letters.length + " 封 · 仅这台设备可见";
    body.innerHTML = lettersListHTML(letters, { today: todayKey() });
  }

  function openList(opener) {
    ensureListModal();
    renderListModal();
    return openModal("tmlListModal", opener);
  }

  /* ---------- 读信弹层 ---------- */
  function ensureReadModal() {
    if (byId("tmlReadModal")) return;
    var wrap = document.createElement("div");
    wrap.innerHTML =
      '<div class="modal tml-modal tml-read-modal" id="tmlReadModal" aria-hidden="true">' +
      '<div class="modal-backdrop" data-tml-close></div>' +
      '<div class="tml-card tml-read-card" role="dialog" aria-modal="true" aria-labelledby="tmlReadTitle">' +
      '<button class="modal-close" type="button" data-tml-close aria-label="关闭">×</button>' +
      '<div class="tml-read-stage">' +
      '<canvas id="tmlLetterCanvas" width="900" height="1200" aria-label="时间信笺预览"></canvas>' +
      '<p class="tml-read-tip">900 × 1200 · 时间信笺 PNG</p>' +
      "</div>" +
      '<div class="tml-read-info">' +
      '<p class="tml-eyebrow">TIME LETTER · 时间信笺</p>' +
      '<h2 id="tmlReadTitle">写给一年后的自己</h2>' +
      '<p class="tml-read-sub" id="tmlReadSub"></p>' +
      '<blockquote class="tml-quote" id="tmlReadQuote"></blockquote>' +
      '<p class="tml-read-meta" id="tmlReadMeta"></p>' +
      '<div class="tml-stamp-row">' +
      '<div class="tml-postmark" aria-hidden="true"><b>365</b><i>DAYS</i><span>TIME POSTMARK</span></div>' +
      '<div class="tml-stamp-copy"><b>时间邮戳 · 已生效</b><span id="tmlStampCopy">封存 365 天，今天准时拆开</span><span>—— 写给一年后的自己</span></div>' +
      "</div>" +
      '<div class="tml-actions">' +
      '<a class="btn btn-primary" id="tmlLetterDownload" href="#" download aria-disabled="true">下载信笺图 PNG</a>' +
      '<button class="btn btn-ghost" type="button" data-tml-close>收好</button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</div>";
    var modal = wrap.firstChild;
    document.body.appendChild(modal);
    modal.addEventListener("click", function (e) {
      if (e.target.closest("[data-tml-close]")) {
        closeModal("tmlReadModal");
        return;
      }
      var dl = e.target.closest("#tmlLetterDownload");
      if (dl && dl.getAttribute("aria-disabled") === "true") {
        e.preventDefault();
        toast("正在生成信笺图，请稍等…");
      }
    });
  }

  function openRead(id, opener) {
    var letter = findLetter(id);
    if (!letter) {
      toast("没有找到这封信，可能已被清理。");
      return false;
    }
    var st = stateOf(letter, todayKey());
    if (!st.unlocked) {
      toast("这封信还没到解锁时间 · 还有 " + st.daysLeft + " 天");
      return false;
    }
    ensureReadModal();
    var modal = byId("tmlReadModal");
    if (!modal) return false;
    var token = ++letterToken;
    if (letterLastUrl) {
      try {
        URL.revokeObjectURL(letterLastUrl);
      } catch (e) {}
      letterLastUrl = "";
    }
    var sub = byId("tmlReadSub");
    if (sub) {
      var today = todayKey();
      var justToday = diffDays(letter.unlockDate, today) === 0;
      sub.textContent =
        "写于 " + formatKey(letter.createdDate) + " · " + (justToday ? "今天准时解锁" : "已于 " + formatKey(letter.unlockDate) + " 解锁") + " · 封存 365 天";
    }
    var quote = byId("tmlReadQuote");
    if (quote) quote.textContent = "“" + letter.text + "”";
    var meta = byId("tmlReadMeta");
    if (meta) meta.textContent = "—— " + (letter.nick || "匿名旅人") + " · 拆于 " + formatKey(todayKey());
    var stampCopy = byId("tmlStampCopy");
    if (stampCopy) stampCopy.textContent = "封存 365 天，今天准时拆开";
    var cv = byId("tmlLetterCanvas");
    var dl = byId("tmlLetterDownload");
    if (dl) {
      dl.setAttribute("href", "#");
      dl.setAttribute("download", letterFileName(letter));
      dl.setAttribute("aria-disabled", "true");
    }
    if (cv) {
      cv.width = CANVAS_W;
      cv.height = CANVAS_H;
      paintLetter(cv, letter, { reveal: true });
      cv.setAttribute("data-tml-ready", "1");
      var dataUrl = "";
      try {
        dataUrl = cv.toDataURL("image/png");
      } catch (e) {}
      if (dataUrl && dl && token === letterToken) {
        dl.setAttribute("href", dataUrl);
        dl.removeAttribute("aria-disabled");
      }
      if (cv.toBlob) {
        cv.toBlob(function (blob) {
          if (!blob || token !== letterToken) return;
          if (letterLastUrl) {
            try {
              URL.revokeObjectURL(letterLastUrl);
            } catch (e) {}
          }
          letterLastUrl = URL.createObjectURL(blob);
          var link = byId("tmlLetterDownload");
          if (link && token === letterToken) {
            link.setAttribute("href", letterLastUrl);
            link.removeAttribute("aria-disabled");
          }
        }, "image/png");
      }
    }
    return openModal("tmlReadModal", opener);
  }

  /* ---------- 时间信笺 Canvas（纯本地绘制） ---------- */
  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function trackedText(ctx, text, x, y, spacing, align) {
    var chars = Array.from(String(text || ""));
    if (!chars.length) return;
    var widths = chars.map(function (ch) {
      return ctx.measureText(ch).width;
    });
    var total = widths.reduce(function (a, b) {
      return a + b;
    }, 0);
    total += spacing * (chars.length - 1);
    var cx = x;
    if (align === "center") cx = x - total / 2;
    else if (align === "right") cx = x - total;
    ctx.textAlign = "left";
    for (var i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], cx, y);
      cx += widths[i] + spacing;
    }
  }

  function arcText(ctx, text, cx, cy, radius, centerAngle, totalAngle, font, color, bottom) {
    var chars = Array.from(String(text || ""));
    if (!chars.length) return;
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var step = totalAngle / chars.length;
    for (var i = 0; i < chars.length; i++) {
      var a;
      if (bottom) a = centerAngle + totalAngle / 2 - step * (i + 0.5);
      else a = centerAngle - totalAngle / 2 + step * (i + 0.5);
      ctx.save();
      ctx.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      ctx.rotate(bottom ? a - Math.PI / 2 : a + Math.PI / 2);
      ctx.fillText(chars[i], 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  function wrapCanvasText(ctx, text, maxWidth) {
    var out = [];
    var paragraphs = String(text || "").replace(/\r\n/g, "\n").split("\n");
    for (var p = 0; p < paragraphs.length; p++) {
      var chars = Array.from(paragraphs[p]);
      var line = "";
      for (var i = 0; i < chars.length; i++) {
        var probe = line + chars[i];
        if (line && ctx.measureText(probe).width > maxWidth) {
          out.push(line);
          line = chars[i];
        } else {
          line = probe;
        }
      }
      out.push(line);
    }
    return out.length ? out : [""];
  }

  function drawCanvasPostmark(ctx, cx, cy, r, l) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.16);
    var ink = "rgba(164, 68, 48, 0.8)";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r - 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, r - 27, 0, Math.PI * 2);
    ctx.stroke();
    arcText(ctx, "TIME POSTMARK", 0, 0, r - 18.5, -Math.PI / 2, 2.2, "700 11px " + SANS, ink, false);
    arcText(ctx, "那年今日 · 世界足迹", 0, 0, r - 18.5, Math.PI / 2, 2.25, "600 10.5px " + SANS, ink, true);
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 25px " + SERIF;
    ctx.fillText(String(UNLOCK_DAYS), 0, -3);
    ctx.font = "700 9.5px " + SANS;
    trackedText(ctx, "DAYS", 0, 18, 2, "center");
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = "rgba(164, 68, 48, 0.34)";
    ctx.lineWidth = 1.3;
    for (var i = 0; i < 3; i++) {
      ctx.beginPath();
      var y0 = cy - 16 + i * 16;
      for (var x = cx - 145; x <= cx - 72; x += 6) {
        var yy = y0 + Math.sin((x + i * 20) / 11) * 3;
        if (x === cx - 145) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function paintLetter(canvas, rawLetter, opts) {
    if (!canvas) return null;
    opts = opts || {};
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    var ctx = canvas.getContext("2d");
    if (!ctx) return canvas;
    var l = normalizeLetter(rawLetter);
    if (!l) l = { text: "", nick: "", createdDate: todayKey(), unlockDate: addDaysKey(todayKey(), UNLOCK_DAYS), createdAt: Date.now(), id: "" };
    var st = stateOf(l, todayKey());
    var W = CANVAS_W;
    var H = CANVAS_H;

    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#0c1829");
    bg.addColorStop(0.55, "#08111d");
    bg.addColorStop(1, "#0f1c2e");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var glow = ctx.createRadialGradient(150, 110, 20, 150, 110, 430);
    glow.addColorStop(0, "rgba(227, 181, 106, 0.2)");
    glow.addColorStop(1, "rgba(227, 181, 106, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    var glow2 = ctx.createRadialGradient(780, 1110, 20, 780, 1110, 390);
    glow2.addColorStop(0, "rgba(103, 148, 189, 0.18)");
    glow2.addColorStop(1, "rgba(103, 148, 189, 0)");
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(227, 181, 106, 0.55)";
    ctx.lineWidth = 2;
    ctx.strokeRect(26, 26, W - 52, H - 52);
    ctx.strokeStyle = "rgba(227, 181, 106, 0.2)";
    ctx.lineWidth = 1;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
    ctx.shadowBlur = 36;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = "#efe3cb";
    roundRectPath(ctx, 64, 64, W - 128, H - 128, 10);
    ctx.fill();
    ctx.restore();

    var paper = ctx.createLinearGradient(64, 64, W - 64, H - 64);
    paper.addColorStop(0, "#fbf5e7");
    paper.addColorStop(0.5, "#f5ecd8");
    paper.addColorStop(1, "#eee1c8");
    ctx.fillStyle = paper;
    roundRectPath(ctx, 64, 64, W - 128, H - 128, 10);
    ctx.fill();

    ctx.strokeStyle = "rgba(156, 114, 54, 0.42)";
    ctx.lineWidth = 1.4;
    roundRectPath(ctx, 84, 84, W - 168, H - 168, 4);
    ctx.stroke();
    ctx.strokeStyle = "rgba(156, 114, 54, 0.2)";
    ctx.lineWidth = 1;
    roundRectPath(ctx, 94, 94, W - 188, H - 188, 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(132, 108, 72, 0.17)";
    ctx.lineWidth = 1;
    for (var ly = 512; ly <= 885; ly += 68) {
      ctx.beginPath();
      ctx.moveTo(144, ly);
      ctx.lineTo(W - 144, ly);
      ctx.stroke();
    }

    ctx.fillStyle = "#96662c";
    ctx.font = "600 18px " + SANS;
    ctx.textBaseline = "middle";
    trackedText(ctx, "WORLD FOOTPRINTS · 时间信笺", W / 2, 152, 4.5, "center");

    ctx.strokeStyle = "rgba(156, 114, 54, 0.5)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(354, 182);
    ctx.lineTo(438, 182);
    ctx.moveTo(462, 182);
    ctx.lineTo(546, 182);
    ctx.stroke();
    ctx.fillStyle = "rgba(156, 114, 54, 0.72)";
    ctx.save();
    ctx.translate(450, 182);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();

    ctx.fillStyle = "#1b2a3d";
    ctx.font = "700 45px " + SERIF;
    ctx.textAlign = "center";
    ctx.fillText("写给一年后的自己", W / 2, 252);

    var sealedDays = Math.max(UNLOCK_DAYS, diffDays(l.createdDate, l.unlockDate));
    ctx.fillStyle = "#7d684c";
    ctx.font = "400 18px " + SANS;
    ctx.fillText("封存于 " + formatKey(l.createdDate) + "  ·  拆开于 " + formatKey(l.unlockDate) + "  ·  " + sealedDays + " 天", W / 2, 298);

    drawCanvasPostmark(ctx, 726, 226, 56, l);

    ctx.fillStyle = "rgba(154, 106, 47, 0.3)";
    ctx.font = "700 126px " + SERIF;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("“", 122, 476);

    var reveal = opts.reveal === true || st.unlocked;
    var bodyText = reveal ? "　　" + l.text : "（未到解锁日期，信仍封存）";
    var fontSize = 36;
    var lineHeight = 66;
    var bodyFont = fontSize + "px " + KAI;
    ctx.font = bodyFont;
    var lines = wrapCanvasText(ctx, bodyText, 592);
    var maxLines = 5;
    while (lines.length > maxLines && fontSize > 26) {
      fontSize -= 2;
      lineHeight = Math.round(fontSize * 1.82);
      ctx.font = fontSize + "px " + KAI;
      lines = wrapCanvasText(ctx, bodyText, 592);
    }
    if (lines.length > maxLines && reveal) {
      ctx.font = fontSize + "px " + KAI;
      var kept = [l.text];
      lines = wrapCanvasText(ctx, "　　" + kept[0], 592).slice(0, 5);
      lines[4] = lines[4].replace(/.{2}$/, "…");
    }
    ctx.fillStyle = reveal ? "#22324a" : "#7d684c";
    ctx.font = fontSize + "px " + KAI;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    var blockH = (lines.length - 1) * lineHeight;
    var startY = 394 + Math.max(0, (472 - blockH) / 2 - fontSize * 0.3);
    for (var bi = 0; bi < lines.length; bi++) {
      ctx.fillText(lines[bi], 158, startY + bi * lineHeight);
    }

    ctx.strokeStyle = "rgba(156, 114, 54, 0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(146, 928);
    ctx.lineTo(754, 928);
    ctx.stroke();

    ctx.fillStyle = "#1f3045";
    ctx.font = "500 31px " + KAI;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("—— " + (l.nick || "匿名旅人"), 158, 986);
    ctx.fillStyle = "#7d684c";
    ctx.font = "400 17px " + SANS;
    ctx.textBaseline = "middle";
    ctx.fillText("写于 " + formatKey(l.createdDate), 158, 1024);

    ctx.save();
    ctx.translate(706, 986);
    ctx.rotate(-0.07);
    ctx.fillStyle = "#a84832";
    roundRectPath(ctx, -34, -34, 68, 68, 7);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 244, 226, 0.72)";
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, -27, -27, 54, 54, 4);
    ctx.stroke();
    ctx.fillStyle = "#fff5e6";
    ctx.font = "700 34px " + SERIF;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("时", 0, 2);
    ctx.restore();
    ctx.fillStyle = "#7d684c";
    ctx.font = "500 12px " + SANS;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    trackedText(ctx, "世界足迹", 706, 1036, 3, "center");

    ctx.strokeStyle = "rgba(156, 114, 54, 0.32)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(146, 1062);
    ctx.lineTo(754, 1062);
    ctx.stroke();

    ctx.fillStyle = "#7d684c";
    ctx.font = "400 17px " + SANS;
    ctx.textAlign = "center";
    ctx.fillText("给一年后的自己  ·  满 365 天自动解锁  ·  时间邮戳生效", W / 2, 1094);
    ctx.fillStyle = "rgba(125, 104, 76, 0.72)";
    ctx.font = "600 11px " + SANS;
    ctx.textBaseline = "middle";
    trackedText(ctx, "WORLD FOOTPRINTS · THAT DAY", W / 2, 1126, 3.2, "center");
    return canvas;
  }

  function buildCanvas(letter, opts) {
    var c = document.createElement("canvas");
    paintLetter(c, letter, opts || {});
    return c;
  }

  window.WFTimeLetter = {
    STORAGE_KEY: STORAGE_KEY,
    MAX_LEN: MAX_LEN,
    UNLOCK_DAYS: UNLOCK_DAYS,
    W: CANVAS_W,
    H: CANVAS_H,
    setNow: setNow,
    now: now,
    todayKey: todayKey,
    addDaysKey: addDaysKey,
    diffDays: diffDays,
    formatKey: formatKey,
    rowDateParts: rowDateParts,
    placeOf: placeOf,
    memoriesOf: memoriesOf,
    memoriesForNick: memoriesForNick,
    getLetters: getLetters,
    addLetter: addLetter,
    stateOf: stateOf,
    sortedLetters: sortedLetters,
    letterFileName: letterFileName,
    mountHome: mountHome,
    mountMe: mountMe,
    update: update,
    openCompose: openCompose,
    openList: openList,
    openRead: openRead,
    close: close,
    closeModal: closeModal,
    paintLetter: paintLetter,
    buildCanvas: buildCanvas,
    hosts: hosts,
    modalStack: function () {
      return modalStack.slice();
    }
  };
})();