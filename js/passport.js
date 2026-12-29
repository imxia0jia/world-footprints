/* ============================================================
   世界护照页控制器 · js/passport.js
   ------------------------------------------------------------
   契约见 docs/视觉交付说明-青墨.md §四 + docs/世界护照-PRD.md §2–§5
   URL：passport.html?nick=<昵称>[&stamp=<landmark_id>]
   ============================================================ */
(function () {
  "use strict";

  var $ = function (sel) { return document.querySelector(sel); };
  var esc = window.WFStamp.esc;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var state = {
    rows: [],
    nick: "",
    requestedNick: "",
    me: null,
    profiles: [],
    follows: [],
    isMutual: false, /* 登录者与持照人是否互相关注（P1-08 / 找茬 P1-5） */
    pp: null,
    stampParam: "",
    freshHandled: false,
    freshId: "", /* 正在播放 is-fresh 高亮的地标 id（跨重绘恢复高亮，找茬 P2-9） */
    freshUntil: 0,
    freshTimer: null,
    loadingTimer: null,
    ribbonTimer: null,
    modalOpener: null,
    finishOpener: null,
    wantParallel: false,
    parallelOpened: false
  };

  function lockBody() {
    if (window.WFUI && window.WFUI.lockBody) { try { window.WFUI.lockBody(); } catch (e) {} }
    else document.body.classList.add("is-locked");
  }

  function unlockBody() {
    if (window.WFUI && window.WFUI.unlockBody) { try { window.WFUI.unlockBody(); } catch (e) {} }
    else document.body.classList.remove("is-locked");
  }

  function params() {
    return new URLSearchParams(location.search);
  }

  function setUrlNick(nick, keepStamp) {
    var p = params();
    p.set("nick", nick);
    if (!keepStamp) p.delete("stamp");
    var qs = p.toString();
    try {
      history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
    } catch (e) {}
  }

  function toast(msg) {
    if (window.WFUI && window.WFUI.toast) window.WFUI.toast(msg);
  }

  function setModeBadge(mode) {
    var el = $("#modeBadge");
    if (!el) return;
    var m = mode || (window.WFStore && window.WFStore.mode ? window.WFStore.mode() : "local");
    var cloud = m === "cloud";
    el.textContent = cloud ? "云端模式" : "本地演示模式";
    el.classList.toggle("is-cloud", cloud);
  }

  function setLoading(show) {
    if (show) {
      clearTimeout(state.loadingTimer);
      state.loadingTimer = setTimeout(function () {
        if (state._stillLoading) {
          var l = $("#ppLoading"); if (l) { l.hidden = false; l.setAttribute("aria-hidden", "false"); }
        }
      }, 200);
      state._stillLoading = true;
    } else {
      state._stillLoading = false;
      clearTimeout(state.loadingTimer);
      var l = $("#ppLoading"); if (l) { l.hidden = true; l.setAttribute("aria-hidden", "true"); }
    }
  }

  function showGate(anonHint) {
    var gate = $("#ppGate"), view = $("#ppView"), err = $("#ppErrorWrap");
    if (gate) gate.hidden = false;
    if (view) view.hidden = true;
    if (err) err.hidden = true;
    var anon = $("#ppGateAnon");
    if (anon) anon.hidden = !anonHint;
    renderQuick();
  }

  function showError() {
    var gate = $("#ppGate"), view = $("#ppView"), err = $("#ppErrorWrap");
    if (gate) gate.hidden = true;
    if (view) view.hidden = true;
    if (err) err.hidden = false;
  }

  /* ---------- 门页快捷昵称 ---------- */
  function renderQuick() {
    var box = $("#ppGateQuick"), list = $("#ppGateQuickList"), label = $("#ppGateQuickLabel");
    if (!box || !list) return;
    if (!state.rows.length) { box.hidden = true; return; }
    var map = new Map();
    state.rows.forEach(function (r) {
      var n = String(r.nickname || "").trim();
      if (!n || n === "匿名旅人") return;
      if (!window.WFStamp.isCollectible(r)) return;
      map.set(n, (map.get(n) || 0) + 1);
    });
    var chips = Array.from(map.entries()).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 5);
    if (!chips.length) { box.hidden = true; return; }
    if (label) label.textContent = "大家在看的护照";
    list.innerHTML = chips.map(function (c) {
      return '<button type="button" class="pp-chip" data-nick="' + esc(c[0]) + '"><b>' + esc(c[0]) + "</b><i>" + c[1] + "/" + (window.LANDMARKS || []).length + "</i></button>";
    }).join("");
    list.querySelectorAll("[data-nick]").forEach(function (btn) {
      btn.addEventListener("click", function () { goNick(btn.getAttribute("data-nick")); });
    });
    box.hidden = false;
  }

  function goNick(nick) {
    var n = String(nick || "").trim();
    if (!n) return;
    if (n === "匿名旅人") { showGate(true); toast("「匿名旅人」是共用署名，不单独成册"); return; }
    /* 换人看护照：立刻作废还没播完的「新章入册」高亮，避免补到别人护照上 */
    state.freshId = "";
    state.freshUntil = 0;
    clearTimeout(state.freshTimer);
    document.querySelectorAll(".pp-stamp.is-fresh").forEach(function (el) { el.classList.remove("is-fresh"); });
    state.nick = n;
    state.requestedNick = n;
    setUrlNick(n, false);
    loadAndRender();
  }

  /* ---------- 读数据 + 渲染 ---------- */
  async function loadAndRender(opts) {
    opts = opts || {};
    setLoading(true);
    var ok = true;
    try {
      var rows = await window.WFStore.list();
      state.rows = rows;
      window.WFStore.clearStale && window.WFStore.clearStale();
    } catch (err) {
      ok = false;
      setLoading(false);
      showError();
      return;
    }
    setLoading(false);
    if (!ok) return;

    showCacheBar();
    await resolveProfiles();
    renderView();
    if (opts.afterRender) opts.afterRender();
  }

  function showCacheBar() {
    var info = window.WFStore.staleInfo();
    var bar = $("#ppCacheBar"), text = $("#ppCacheText"), retry = $("#ppCacheRetry");
    if (!bar) return;
    if (info) {
      if (text) text.textContent = "当前显示的是 " + info.age + " 分钟前的缓存";
      bar.hidden = false;
      if (retry && !retry._bound) {
        retry._bound = true;
        retry.addEventListener("click", function () {
          retry.disabled = true;
          retry.textContent = "重试中…";
          loadAndRender().finally(function () {
            retry.disabled = false;
            retry.textContent = "重试";
          });
        });
      }
    } else {
      bar.hidden = true;
    }
  }

  async function resolveProfiles() {
    /* 本地演示模式也能从 wf_users_v1 拿到 uid ↔ 昵称映射（老秦 P2-26） */
    try {
      var pair = await Promise.race([
        Promise.all([
          window.WFStore.listProfiles().catch(function () { return []; }),
          window.WFStore.allFollows().catch(function () { return []; })
        ]),
        new Promise(function (resolve) { setTimeout(function () { resolve([[], []]); }, 5000); })
      ]);
      state.profiles = pair[0] || [];
      state.follows = pair[1] || [];
    } catch (e) {
      state.profiles = [];
      state.follows = [];
    }
    computeMutual();
  }

  /* 登录者 ↔ 持照人是否互相关注（关注 + 被关注同时成立） */
  function computeMutual() {
    state.isMutual = false;
    if (!state.me || !state.nick) return;
    var meN = String(state.me.nickname || "").trim().toLowerCase();
    var peerN = String(state.nick || "").trim().toLowerCase();
    if (!meN || !peerN || meN === peerN) return;
    var out = false, inn = false;
    (state.follows || []).forEach(function (f) {
      var a = String(f.follower || "").trim().toLowerCase();
      var b = String(f.followee || "").trim().toLowerCase();
      if (a === meN && b === peerN) out = true;
      if (a === peerN && b === meN) inn = true;
    });
    state.isMutual = out && inn;
  }

  function uidOfNick(nick) {
    var k = String(nick || "").trim().toLowerCase();
    var hit = (state.profiles || []).find(function (p) { return String(p.nickname || "").trim().toLowerCase() === k; });
    return hit ? hit.id : "";
  }

  function isSelf() {
    return !!(state.me && state.nick && state.nick.toLowerCase() === String(state.me.nickname || "").trim().toLowerCase());
  }

  function openParallel(trigger) {
    if (!window.WFParallel || !state.me || isSelf() || !state.nick) return false;
    var meNick = String(state.me.nickname || "").trim();
    var myRows = (state.rows || []).filter(function (r) { return String(r.nickname || "").trim() === meNick; });
    var theirRows = (state.rows || []).filter(function (r) { return String(r.nickname || "").trim() === state.nick; });
    return window.WFParallel.open({
      meNick: meNick,
      themNick: state.nick,
      myRows: myRows,
      theirRows: theirRows,
      opener: trigger || $("#ppParallelBtn")
    });
  }

  function renderAchievements(pp, count) {
    var box = $("#ppAchList"), countEl = $("#ppAchCount");
    var btn = $("#ppAchShareBtn"), tip = $("#ppAchShareTip");
    if (!box || !window.WFPoster || !window.WFPoster.achievements) return;
    var list = window.WFPoster.achievements(pp);
    var gotN = list.filter(function (a) { return a.got; }).length;
    if (countEl) countEl.textContent = "已解锁 " + gotN + " / " + list.length + " 项成就";
    box.innerHTML = list.map(function (a) {
      var glyph = Array.from(a.name)[0] || "章";
      return '<div class="pp-ach' + (a.got ? " is-on" : " is-off") + '" data-ach-id="' + esc(a.id) + '" data-got="' + (a.got ? "1" : "0") + '">' +
        '<span class="pp-ach-seal" aria-hidden="true"><b>' + esc(glyph) + "</b></span>" +
        '<span class="pp-ach-main"><b class="pp-ach-name">' + esc(a.name) + "</b><i class=\"pp-ach-desc\">" + esc(a.desc) + "</i></span>" +
        "</div>";
    }).join("");
    if (btn) btn.disabled = !(count > 0);
    if (tip) tip.hidden = count > 0;
  }

  function renderView() {
    var gate = $("#ppGate"), view = $("#ppView"), err = $("#ppErrorWrap");
    if (gate) gate.hidden = true;
    if (err) err.hidden = true;
    if (view) view.hidden = false;

    var pp = window.WFStamp.collect(state.rows, state.nick);
    state.pp = pp;
    var self = isSelf();

    /* 页头 */
    var heroTitle = $("#ppHeroTitle");
    if (heroTitle) heroTitle.textContent = self ? "你的世界护照" : state.nick + "的世界护照";
    var coverNick = $("#ppCoverNick");
    if (coverNick) coverNick.textContent = state.nick;

    /* 持照人条 */
    var holder = $("#ppHolder");
    if (holder) holder.classList.toggle("is-other", !self);
    var avatar = $("#ppAvatar");
    if (avatar) avatar.textContent = Array.from(String(state.nick || ""))[0] || "旅";
    var nn = $("#ppNickname");
    if (nn) nn.textContent = state.nick;
    var journey = $("#ppJourney");
    if (journey) journey.textContent = pp.journeyDate ? window.WFStamp.fmtDate(pp.journeyDate) : "尚未启程";
    var pno = $("#ppPassportNo");
    if (pno) pno.textContent = window.WFStamp.passportNo(state.nick);

    /* 称号徽章（D4，可选） */
    var badge = $("#ppTitleBadge");
    if (badge) {
      var title = window.WFPoster && window.WFPoster.titleFor ? window.WFPoster.titleFor(pp) : "";
      if (title) { badge.textContent = title; badge.hidden = false; }
      else { badge.hidden = true; }
    }

    /* v2.3 同路人：足迹重合度（仅「已登录 + 看别人的护照 + 重合度 > 0」时显示一行）
       口径见 js/match.js：按 landmark_id 去重后的 Jaccard 相似度；自己 / 未登录 / pct=0 一律隐藏 */
    var matchEl = $("#ppMatch");
    if (matchEl) {
      if (state.me && !self && window.WFMatch) {
        var meNick = String(state.me.nickname || "").trim();
        var myRows = (state.rows || []).filter(function (r) { return String(r.nickname || "").trim() === meNick; });
        var theirRows = (state.rows || []).filter(function (r) { return String(r.nickname || "").trim() === state.nick; });
        var mm = window.WFMatch.match(myRows, theirRows);
        if (mm.pct > 0) {
          var nm = window.WFMatch.commonNames(mm.common, 3);
          matchEl.innerHTML = "足迹重合度 <b>" + mm.pct + "%</b> · 你们都去过 " +
            esc(nm.names.join("、")) + (nm.more > 0 ? " 等 " + nm.total + " 个" : "");
          matchEl.hidden = false;
        } else {
          matchEl.hidden = true;
          matchEl.textContent = "";
        }
      } else {
        matchEl.hidden = true;
        matchEl.textContent = "";
      }
    }

    /* 操作按钮 */
    var switchBtn = $("#ppSwitchBtn"), backMine = $("#ppBackMine"), msgBtn = $("#ppMsgBtn");
    if (switchBtn) {
      switchBtn.hidden = self;
      switchBtn.href = "passport.html";
    }
    if (backMine) {
      backMine.hidden = !(state.me && !self);
      backMine.href = state.me ? "passport.html?nick=" + encodeURIComponent(state.me.nickname) : "passport.html";
    }
    /* v2.7 年鉴入口：自己的护照 → report.html；看别人 → report.html?nick=<昵称> */
    var reportBtn = $("#ppReportBtn");
    if (reportBtn) {
      reportBtn.hidden = false;
      reportBtn.href = self ? "report.html" : "report.html?nick=" + encodeURIComponent(state.nick);
      reportBtn.textContent = (self ? "我的" : "TA 的") + " 2026 年鉴 →";
    }
    if (msgBtn) {
      var uid = uidOfNick(state.nick);
      /* 仅「已登录 + 不是自己 + 互关好友」才露出私信入口（PRD v2 §4.2.4 / 找茬 P1-5 / 老秦 P1-08） */
      if (state.me && !self && uid && state.isMutual) {
        msgBtn.hidden = false;
        msgBtn.href = "messages.html?with=" + encodeURIComponent(uid);
      } else {
        msgBtn.hidden = true;
        msgBtn.setAttribute("href", "messages.html");
      }
    }
    /* v3.10 同路人双色平行地图：仅「已登录 + 看别人的护照」露出 */
    var parallelBtn = $("#ppParallelBtn");
    if (parallelBtn) {
      var canParallel = !!(state.me && !self && window.WFParallel);
      parallelBtn.hidden = !canParallel;
      parallelBtn.disabled = !canParallel;
    }
    if (state.wantParallel && !state.parallelOpened && state.me && !self && window.WFParallel) {
      state.parallelOpened = true;
      setTimeout(function () {
        if (state.me && !isSelf() && state.nick && window.WFParallel) openParallel($("#ppParallelBtn"));
      }, 120);
    }

    /* 进度卡 */
    var count = pp.count, total = pp.total || (window.LANDMARKS ? window.LANDMARKS.length : 36) || 36;
    var countEl = $("#ppCount"), pctEl = $("#ppPercent"), bar = $("#ppBar"), fill = $("#ppBarFill"), remain = $("#ppRemain");
    if (countEl) countEl.textContent = String(count);
    /* v2.6：静态文案里写的是 36，这里再按实际总数同步一遍（地标数变化时无需改 HTML） */
    var totalEl = document.querySelector(".pp-progress-total");
    if (totalEl) totalEl.textContent = " / " + total + " 枚印章";
    var completeTextEl = $("#ppCompleteText");
    if (completeTextEl) completeTextEl.textContent = total + " 枚已全部集齐 · 环球集章完成";
    if (pctEl) pctEl.textContent = pp.percent + "%";
    if (bar) {
      bar.setAttribute("aria-valuemax", String(total));
      bar.setAttribute("aria-valuenow", String(count));
    }
    if (fill) {
      var targetW = (total ? (count / total) * 100 : 0) + "%";
      if (reduceMotion) {
        fill.style.width = targetW;
      } else {
        fill.style.width = "0%";
        requestAnimationFrame(function () {
          requestAnimationFrame(function () { fill.style.width = targetW; });
        });
      }
    }
    if (remain) {
      if (count >= total) remain.textContent = total + " 枚已全部集齐";
      else remain.textContent = "还差 " + (total - count) + " 枚集满";
    }

    /* 六大洲 chips */
    var contBox = $("#ppContinents");
    if (contBox) {
      var order = ["亚洲", "欧洲", "非洲", "北美洲", "南美洲", "大洋洲"];
      var keys = order.slice();
      Object.keys(pp.continents).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
      contBox.innerHTML = keys.map(function (name) {
        var c = pp.continents[name] || { got: 0, total: 0 };
        if (!c.total) return "";
        var done = c.got >= c.total;
        return '<span class="pp-cont' + (done ? " is-done" : "") + '" data-continent="' + esc(name) + '">' + esc(name) + " <b>" + c.got + "/" + c.total + "</b></span>";
      }).join("");
    }

    /* 下一枚 / 完成态 */
    var nextBox = $("#ppNext"), completeNote = $("#ppCompleteNote");
    var nextName = $("#ppNextName"), nextLink = $("#ppNextLink");
    if (pp.next) {
      if (nextBox) nextBox.hidden = false;
      if (completeNote) completeNote.hidden = true;
      if (nextName) nextName.textContent = pp.next.name + "「" + pp.next.stamp + "」";
      if (nextLink) nextLink.href = "index.html?lm=" + encodeURIComponent(pp.next.id) + "#checkin";
    } else {
      if (nextBox) nextBox.hidden = true;
      if (completeNote) completeNote.hidden = false;
    }

    /* 集章海报（D4） */
    var posterBtn = $("#ppPosterBtn"), posterTip = $("#ppPosterTip");
    if (window.WFPoster) {
      if (posterBtn) posterBtn.hidden = !(count > 0);
      if (posterTip) posterTip.hidden = !(count === 0);
    } else {
      if (posterBtn) posterBtn.hidden = true;
      if (posterTip) posterTip.hidden = true;
    }

    renderAchievements(pp, count);

    /* 0 章引导 */
    var guide = $("#ppGuide");
    if (guide) {
      if (count === 0) {
        guide.textContent = pp.customCount > 0
          ? "你已经有 " + pp.customCount + " 张自由地点留影，第一枚地标印章还在等你。"
          : "护照还是空白的——去任意一处地标打个卡，第一枚汉字印章就落在这里。";
        guide.hidden = false;
      } else {
        guide.hidden = true;
      }
    }

    /* 纸面 36 格（v3.15 起 LANDMARKS 36 枚，网格随 pp.ordered 动态渲染） */
    var grid = $("#ppGrid"), paper = $("#ppPaper");
    if (grid) {
      grid.innerHTML = pp.ordered.map(function (it, idx) {
        var lm = it.lm;
        var on = it.on;
        var ch = esc(lm.stamp || Array.from(lm.name || "")[0] || "");
        if (on) {
          var first = window.WFStamp.fmtDate(it.rec.firstDate);
          var times = it.rec.count;
          var label = lm.name + "，已收集，" + first + " 首次盖章，共打卡 " + times + " 次";
          var meta = (lm.country || "") + " · 首次盖章 " + first;
          return '<button type="button" class="pp-stamp" data-stamp="' + esc(lm.id) + '" data-state="on" aria-label="' + esc(label) + '">' +
            '<span class="pp-stamp-top"><span class="pp-no">' + window.WFStamp.noOf(lm) + '</span><span class="pp-times"' + (times > 1 ? "" : " hidden") + ">×" + times + "</span></span>" +
            '<span class="pp-seal" aria-hidden="true"><i class="pp-seal-ring"></i><b>' + ch + "</b></span>" +
            '<span class="pp-stamp-name">' + esc(lm.name) + "</span>" +
            '<span class="pp-stamp-meta">' + esc(meta) + "</span>" +
            "</button>";
        }
        return '<button type="button" class="pp-stamp" data-stamp="' + esc(lm.id) + '" data-state="off" aria-label="' + esc(lm.name) + '，未收集，去盖章">' +
          '<span class="pp-stamp-top"><span class="pp-no">' + window.WFStamp.noOf(lm) + '</span><span class="pp-times" hidden></span></span>' +
          '<span class="pp-seal" aria-hidden="true"><i class="pp-seal-ring"></i><b>' + ch + "</b></span>" +
          '<span class="pp-stamp-name">' + esc(lm.name) + "</span>" +
          '<span class="pp-stamp-meta">未盖章 · 去盖章 →</span>' +
          "</button>";
      }).join("");
    }
    if (paper) paper.classList.toggle("is-complete", count >= total && total > 0);

    /* 自由地点脚注 */
    var foot = $("#ppFootnote"), footCount = $("#ppFootnoteCount"), footLink = $("#ppFootnoteLink");
    if (foot) {
      if (pp.customCount > 0) {
        foot.hidden = false;
        if (footCount) footCount.textContent = String(pp.customCount);
        if (footLink) {
          footLink.href = "me.html?nick=" + encodeURIComponent(state.nick);
          footLink.textContent = self ? "看我的足迹 →" : "看 TA 的足迹 →";
        }
      } else {
        foot.hidden = true;
      }
    }

    /* v3.5 我的邮票：护照页底部横架（只读派生，不改 36 格） */
    var stampsBox = $("#ppStamps");
    if (stampsBox) {
      if (window.WFStamps && window.WFStamps.mount) {
        var okStamps = window.WFStamps.mount(stampsBox, state.rows, { nick: state.nick, limit: 12, source: "passport" });
        stampsBox.hidden = !okStamps;
      } else {
        stampsBox.hidden = true;
      }
    }

    /* 完成纪念链接 */
    var meLink = $("#ppFinishMeLink");
    if (meLink) meLink.href = "me.html?nick=" + encodeURIComponent(state.nick);

    /* 若「新章入册」高亮窗口还没结束，在新渲染出来的节点上补回 is-fresh（找茬 P2-9） */
    paintFresh();
  }

  /* 按 data-stamp 精确找印章格（不用拼选择器，避免 id 里的特殊字符破坏选择器，老秦 P2-30） */
  function findStampCell(id) {
    var cells = document.querySelectorAll(".pp-stamp[data-stamp]");
    for (var ci = 0; ci < cells.length; ci++) {
      if (cells[ci].getAttribute("data-stamp") === String(id)) return cells[ci];
    }
    return null;
  }

  /* 高亮窗口内（freshUntil 之前）把 is-fresh 补回当前 DOM 里对应的印章格 */
  function paintFresh() {
    if (!state.freshId) return;
    if (Date.now() >= state.freshUntil) return;
    var c = findStampCell(state.freshId);
    if (c && !c.classList.contains("is-fresh")) c.classList.add("is-fresh");
  }

  /* ---------- 网格点击 ---------- */
  function bindGrid() {
    var grid = $("#ppGrid");
    if (!grid) return;
    grid.addEventListener("click", function (e) {
      var btn = e.target.closest(".pp-stamp");
      if (!btn) return;
      var id = btn.getAttribute("data-stamp");
      if (btn.getAttribute("data-state") === "on") openDetail(id);
      else location.href = "index.html?lm=" + encodeURIComponent(id) + "#checkin";
    });
  }

  /* ---------- 印章详情弹层 ---------- */
  function openDetail(lmId) {
    var lm = (window.LANDMARKS || []).find(function (x) { return x.id === lmId; });
    if (!lm) return;
    var pp = state.pp || window.WFStamp.collect(state.rows, state.nick);
    var it = pp.ordered.find(function (o) { return o.lm.id === lmId; });
    var rec = it && it.rec;
    var body = $("#ppModalBody");
    if (!body) return;
    var html = '<div class="pp-detail">';
    if (lm.cover) html += '<div class="pp-detail-cover"><img src="' + esc((window.WFNet && window.WFNet.safeMediaUrl ? window.WFNet.safeMediaUrl(lm.cover) : lm.cover)) + '" alt="' + esc(lm.name) + '" /></div>';
    html += '<div class="pp-detail-head">' + window.WFStamp.sealHTML(lm, { on: !!rec, size: "sm" }) + "<div>";
    html += '<h2 class="pp-detail-title" id="ppModalTitle">' + esc(lm.name) + "</h2>";
    html += '<p class="pp-detail-en">' + esc(lm.en || "") + "</p>";
    html += '<p class="pp-detail-loc">' + esc([lm.country, lm.continent, lm.spot].filter(Boolean).join(" · ")) + "</p>";
    if (rec) {
      var first = window.WFStamp.fmtDate(rec.firstDate);
      var last = window.WFStamp.fmtDate(rec.lastDate);
      html += '<span class="pp-detail-status">首次盖章 ' + esc(first) + " · 最近一次 " + esc(last || first) + " · 共打卡 " + rec.count + " 次</span>";
    } else {
      html += '<span class="pp-detail-status">未盖章 · 还没在 ' + esc(state.nick) + " 的护照里</span>";
    }
    html += "</div></div>";
    html += '<p class="pp-detail-desc">' + esc(lm.desc || "") + "</p>";

    if (rec && rec.rows.length) {
      var shots = rec.rows.slice(0, 3);
      html += '<div class="pp-detail-shots">' + shots.map(function (r) {
        var rawSrc = r.photo_url || "";
        /* 图片地址协议白名单（老秦 P2-20） */
        var src = (window.WFNet && window.WFNet.safeMediaUrl) ? window.WFNet.safeMediaUrl(rawSrc) : rawSrc;
        var cap = esc(r.nickname || state.nick) + " · " + esc(window.WFStamp.fmtDate(r.visit_date || r.created_at));
        if (r.mood) cap += " · " + esc(r.mood);
        return '<figure class="pp-shot">' +
          (src ? '<img src="' + esc(src) + '" alt="' + esc(lm.name + " 留影") + '" loading="lazy" />' : '<div class="pp-detail-empty">这条没有照片</div>') +
          "<figcaption class=\"pp-shot-meta\">" + cap + (r.message ? "<br>" + esc(r.message) : "") + "</figcaption></figure>";
      }).join("") + "</div>";
      if (rec.rows.length > 3) {
        html += '<p class="pp-detail-empty">还有 ' + (rec.rows.length - 3) + ' 张 → <a href="me.html?nick=' + encodeURIComponent(state.nick) + '">我的足迹</a></p>';
      }
    } else if (rec) {
      html += '<p class="pp-detail-empty">这处地标你还没有留影，去了记得带一张回来。</p>';
    }

    html += '<p><a class="pp-detail-more" href="wall.html?lm=' + encodeURIComponent(lm.id) + '">看这处地标的全部留影 →</a></p>';
    html += '<div class="pp-detail-actions">';
    if (rec) {
      html += '<a class="btn btn-primary btn-sm" href="index.html?lm=' + encodeURIComponent(lm.id) + '#checkin">再留一张</a>';
      html += '<a class="btn btn-ghost btn-sm" href="landmarks.html?lm=' + encodeURIComponent(lm.id) + '">去图鉴</a>';
    } else {
      html += '<a class="btn btn-primary btn-sm" href="index.html?lm=' + encodeURIComponent(lm.id) + '#checkin">去盖这枚章 →</a>';
    }
    html += '<button class="btn btn-ghost btn-sm" type="button" data-close-pp>关闭</button>';
    html += "</div></div>";
    body.innerHTML = html;

    var modal = $("#ppModal");
    if (!modal) return;
    const wasOpen = modal.classList.contains("is-open");
    state.modalOpener = window.WFUI ? window.WFUI.rememberFocus() : document.activeElement;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    if (!wasOpen) lockBody();
    if (window.WFUI && window.WFUI.trapFocus) window.WFUI.trapFocus(modal);
    var focusEl = body.querySelector(".pp-detail-actions .btn, [data-close-pp]");
    setTimeout(function () { if (focusEl) { try { focusEl.focus(); } catch (e) {} } }, 60);
  }

  function closeDetail() {
    var modal = $("#ppModal");
    if (!modal || !modal.classList.contains("is-open")) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    unlockBody();
    if (window.WFUI) window.WFUI.restoreFocus(state.modalOpener);
  }

  /* ---------- 集满证书 ---------- */
  function openFinish() {
    var modal = $("#ppFinish");
    if (!modal) return;
    const wasOpen = modal.classList.contains("is-open");
    var pp = state.pp || window.WFStamp.collect(state.rows, state.nick);
    var stampsBox = $("#ppFinishStamps");
    if (stampsBox) {
      stampsBox.innerHTML = pp.ordered.map(function (it) {
        return window.WFStamp.sealHTML(it.lm, { on: true, size: "mini" });
      }).join("");
    }
    var n = $("#ppFinishNick"); if (n) n.textContent = state.nick;
    var d = $("#ppFinishDate"); if (d) d.textContent = "· " + window.WFStamp.fmtDate(new Date());
    var me = $("#ppFinishMeLink"); if (me) me.href = "me.html?nick=" + encodeURIComponent(state.nick);
    state.finishOpener = window.WFUI ? window.WFUI.rememberFocus() : document.activeElement;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    if (!wasOpen) lockBody();
    if (window.WFUI && window.WFUI.trapFocus) window.WFUI.trapFocus(modal);
    var closeBtn = $("#ppFinishClose");
    setTimeout(function () { if (closeBtn) { try { closeBtn.focus(); } catch (e) {} } }, 60);
  }

  function closeFinish() {
    var modal = $("#ppFinish");
    if (!modal || !modal.classList.contains("is-open")) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    unlockBody();
    if (window.WFUI) window.WFUI.restoreFocus(state.finishOpener);
  }

  /* ---------- ?stamp= 落章 ---------- */
  function handleFresh() {
    var id = state.stampParam;
    if (!id || state.freshHandled) return;
    state.freshHandled = true;

    /* 无论是否有效，先把 stamp 参数从 URL 去掉，刷新不重播 */
    var p = params();
    if (p.has("stamp")) {
      p.delete("stamp");
      var qs = p.toString();
      try { history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash); } catch (e) {}
    }

    var lm = (window.LANDMARKS || []).find(function (x) { return x.id === id; });
    if (!lm || !state.pp || !state.pp.stamps.has(id)) {
      /* 无效 id 或该昵称没有这枚章：正常渲染，不动画、不报错 */
      return;
    }

    /* 约定：高亮窗口从 start() 播放起持续 2600ms；期间任何重绘（onChange 的二次 renderView / loadAndRender）
       都会由 renderView 末尾的 paintFresh() 在新节点上补回 is-fresh，避免高亮被迟到重绘抹掉（找茬 P2-9）。 */
    state.freshId = String(id);
    state.freshUntil = 0;

    var scrollToCell = function () {
      var cur = findStampCell(state.freshId);
      if (cur && !reduceMotion) {
        try { cur.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) { cur.scrollIntoView(); }
      }
    };
    var ribbon = $("#ppRibbon"), ribbonText = $("#ppRibbonText");
    if (!reduceMotion) scrollToCell();

    var start = function () {
      if (!state.freshId) return; /* 已被重置/离开 */
      state.freshUntil = Date.now() + 2600;
      paintFresh();
      if (ribbon && ribbonText) {
        ribbonText.textContent = "新章入册 · " + lm.name + "「" + lm.stamp + "」";
        ribbon.hidden = false;
        clearTimeout(state.ribbonTimer);
        state.ribbonTimer = setTimeout(function () { ribbon.hidden = true; }, 2600);
      }
      clearTimeout(state.freshTimer);
      state.freshTimer = setTimeout(function () {
        state.freshUntil = 0;
        state.freshId = "";
        document.querySelectorAll(".pp-stamp.is-fresh").forEach(function (el) { el.classList.remove("is-fresh"); });
      }, 2600);
      if (state.pp.count >= state.pp.total && state.pp.total > 0) {
        setTimeout(openFinish, reduceMotion ? 300 : 1500);
      }
    };
    if (reduceMotion) start();
    else setTimeout(start, 350);
  }

  /* ---------- 事件绑定 ---------- */
  function bindEvents() {
    var gateForm = $("#ppGateForm");
    if (gateForm) {
      gateForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var input = $("#ppGateInput");
        var v = (input && input.value || "").trim();
        if (!v) {
          if (input) { input.setCustomValidity("先输入一个昵称"); input.reportValidity(); setTimeout(function () { input.setCustomValidity(""); }, 1500); }
          toast("先输入一个昵称");
          return;
        }
        if (v === "匿名旅人") { showGate(true); toast("「匿名旅人」是共用署名，不单独成册，署上你的名字吧"); return; }
        goNick(Array.from(v).slice(0, 16).join(""));
      });
      var input = $("#ppGateInput");
      if (input) {
        input.addEventListener("input", function () {
          var anon = $("#ppGateAnon");
          if (anon) anon.hidden = input.value.trim() !== "匿名旅人";
        });
      }
    }
    var gateLogin = $("#ppGateLogin");
    if (gateLogin) gateLogin.addEventListener("click", function () { if (window.WFAuth) window.WFAuth.open("in"); });

    var retry = $("#ppRetry");
    if (retry) retry.addEventListener("click", function () { loadAndRender(); });

    var modal = $("#ppModal");
    if (modal) {
      modal.addEventListener("click", function (e) {
        if (e.target === modal || e.target.closest("[data-close-pp]")) closeDetail();
      });
    }
    var finish = $("#ppFinish");
    if (finish) {
      finish.addEventListener("click", function (e) {
        if (e.target === finish || e.target.closest("[data-close-finish]") || e.target.id === "ppFinishClose") closeFinish();
      });
    }
    var finishOpen = $("#ppFinishOpen");
    if (finishOpen) finishOpen.addEventListener("click", openFinish);

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (modal && modal.classList.contains("is-open")) { closeDetail(); return; }
      if (finish && finish.classList.contains("is-open")) { closeFinish(); return; }
      var mask = $("#authMask");
      if (mask && !mask.hidden && window.WFAuth) window.WFAuth.close();
    });

    var posterBtn = $("#ppPosterBtn");
    if (posterBtn) {
      posterBtn.addEventListener("click", function () {
        if (window.WFPoster && window.WFPoster.download) {
          window.WFPoster.download({ nick: state.nick, pp: state.pp });
        }
      });
    }

    var achBtn = $("#ppAchShareBtn");
    if (achBtn) {
      achBtn.addEventListener("click", function () {
        if (window.WFPoster && window.WFPoster.shareAchievement) {
          window.WFPoster.shareAchievement({ nick: state.nick, pp: state.pp });
        }
      });
    }

    var parallelBtn = $("#ppParallelBtn");
    if (parallelBtn) {
      parallelBtn.addEventListener("click", function () { openParallel(parallelBtn); });
    }
  }

  /* ---------- 启动 ---------- */
  async function boot() {
    /* v3.2 印章工坊深链：passport.html?seal=山海 → seal.html?seal=山海 */
    var q0 = params();
    if (q0.has("seal")) {
      var sv = q0.get("seal") || "";
      location.replace("seal.html" + (sv ? "?seal=" + encodeURIComponent(sv) : ""));
      return;
    }
    /* 先确定数据模式（云端 / 本地演示）——与其它 6 页一致，老秦/找茬 P0-1 */
    var mode = "local";
    try {
      if (window.WFStore && typeof window.WFStore.init === "function") mode = window.WFStore.init();
    } catch (e) { mode = "local"; }
    setModeBadge(mode);
    bindEvents();
    bindGrid();

    var p = params();
    state.requestedNick = (p.get("nick") || "").trim();
    state.stampParam = (p.get("stamp") || "").trim();
    state.wantParallel = p.get("parallel") === "1";

    /* 先等登录态就绪（最多 2.5s） */
    var me = null;
    if (window.WFAuth) {
      try {
        me = await Promise.race([
          window.WFAuth.ready.then(function () { return window.WFAuth.user(); }),
          new Promise(function (resolve) { setTimeout(function () { resolve(window.WFAuth.user()); }, 2500); })
        ]);
      } catch (e) { me = window.WFAuth.user(); }
      window.WFAuth.onChange(function (s) {
        state.me = s;
        if (s && (!state.requestedNick || state.requestedNick === s.nickname)) {
          if (!state.requestedNick) {
            state.nick = s.nickname;
            state.requestedNick = s.nickname;
            setUrlNick(s.nickname, true);
          }
          if (!state.rows.length) loadAndRender({ afterRender: handleFresh });
          else { state.me = s; computeMutual(); renderView(); resolveProfiles().then(function () { if (state.me === s) renderView(); }); }
        } else if (s && state.rows.length) {
          /* 登录后查看的是别人的护照：重新算互关关系并重绘 */
          computeMutual();
          renderView();
          resolveProfiles().then(function () { if (state.me === s) renderView(); });
        } else if (!s && state.nick && state.rows.length) {
          /* 退出登录：立刻收起「发消息」等登录态按钮 */
          state.isMutual = false;
          renderView();
        }
      });
    }
    state.me = me;

    /* 预读一次数据（门页快捷昵称 + 缓存） */
    try {
      state.rows = await window.WFStore.list();
    } catch (err) {
      state.rows = [];
      if (state.requestedNick && state.requestedNick !== "匿名旅人") { showError(); return; }
    }

    var want = state.requestedNick;
    if (!want && state.me) {
      want = state.me.nickname;
      state.nick = want;
      setUrlNick(want, true);
      state.requestedNick = want;
    }

    if (!want) {
      showGate(false);
      showCacheBar();
      return;
    }
    if (want === "匿名旅人") {
      showGate(true);
      return;
    }

    state.nick = want;
    state.requestedNick = want;
    /* 请求成功但没有缓存标记时清一次 stale */
    if (state.stampParam) {
      /* 落章：先解析 profiles + 关注关系（决定「发消息」按钮），再渲染并播放 */
      showCacheBar();
      await resolveProfiles();
      renderView();
      handleFresh();
    } else {
      await loadAndRender();
    }
  }

  if (document.readyState !== "complete") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.WFPassport = { state: state, reload: loadAndRender };
})();