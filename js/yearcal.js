(function () {
  "use strict";

  var WD_LABEL = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
  var WD_SHORT = ["一", "二", "三", "四", "五", "六", "日"];

  var state = { nick: "", rows: null, landmarks: null, year: 0, selected: "", snap: null };

  function clean(v) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim(); }

  function daysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }

  function parseDate(row) {
    var s = String((row && (row.visit_date || row.created_at)) || "");
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (y <= 0 || mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return null;
    return { y: y, mo: mo, d: d, date: m[1] + "-" + m[2] + "-" + m[3] };
  }

  function landmarkMap(landmarks) {
    var map = {};
    (Array.isArray(landmarks) ? landmarks : []).forEach(function (lm) {
      if (lm && lm.id) map[lm.id] = lm;
    });
    return map;
  }

  function placeName(row, lmMap) {
    var lid = clean(row.landmark_id);
    var isCustom = row.kind === "custom" || lid === "custom";
    if (isCustom) return clean(row.place_name) || "我的地点";
    var lm = lmMap[lid];
    if (lm && clean(lm.name)) return clean(lm.name);
    return clean(row.place_name) || "未知地点";
  }

  function emptySnap() {
    return {
      empty: true,
      nick: "",
      year: 0,
      years: [],
      total: 0,
      activeDays: 0,
      placeCount: 0,
      latestDate: "",
      days: [],
      months: [],
      selected: { date: "", count: 0, names: [] }
    };
  }

  function derive(rows, opts) {
    opts = opts || {};
    var nick = clean(opts.nick) || "旅人";
    var landmarks = opts.landmarks;
    if (landmarks == null && typeof window !== "undefined" && Array.isArray(window.LANDMARKS)) landmarks = window.LANDMARKS;
    if (!Array.isArray(rows)) return emptySnap();

    var lmMap = landmarkMap(landmarks);
    var entries = [];
    rows.forEach(function (row) {
      if (!row) return;
      var dt = parseDate(row);
      if (!dt) return;
      entries.push({ y: dt.y, mo: dt.mo, d: dt.d, date: dt.date, name: placeName(row, lmMap) });
    });
    if (!entries.length) return emptySnap();

    var yearSet = {};
    var byDate = {};
    entries.forEach(function (e) {
      yearSet[e.y] = true;
      if (!byDate[e.date]) byDate[e.date] = { date: e.date, names: [] };
      byDate[e.date].names.push(e.name);
    });

    var years = Object.keys(yearSet).map(Number).sort(function (a, b) { return b - a; });
    var selYear = Number(opts.year);
    if (years.indexOf(selYear) < 0) selYear = years[0];

    var yearEntries = entries.filter(function (e) { return e.y === selYear; });
    var yearDates = Object.keys(byDate).filter(function (d) { return +d.slice(0, 4) === selYear; }).sort();
    var nameSet = {};
    yearEntries.forEach(function (e) { nameSet[e.name] = true; });

    var latestDate = yearDates[yearDates.length - 1] || "";
    var latest = byDate[latestDate] || { date: "", count: 0, names: [] };

    var months = [];
    for (var m = 1; m <= 12; m += 1) {
      var monthEntries = yearEntries.filter(function (e) { return e.mo === m; });
      var firstDow = (new Date(Date.UTC(selYear, m - 1, 1)).getUTCDay() + 6) % 7;
      var monthDays = [];
      var dim = daysInMonth(selYear, m);
      for (var d = 1; d <= dim; d += 1) {
        var dateKey = selYear + "-" + String(m).padStart(2, "0") + "-" + String(d).padStart(2, "0");
        var bucket = byDate[dateKey];
        monthDays.push({ day: d, date: dateKey, count: bucket ? bucket.names.length : 0 });
      }
      months.push({ month: m, label: m + " 月", count: monthEntries.length, firstWeekday: firstDow, days: monthDays });
    }

    return {
      empty: false,
      nick: nick,
      year: selYear,
      years: years,
      total: yearEntries.length,
      activeDays: yearDates.length,
      placeCount: Object.keys(nameSet).length,
      latestDate: latestDate,
      days: yearDates.map(function (d) { return { date: d, count: byDate[d].names.length, names: byDate[d].names.slice() }; }),
      months: months,
      selected: { date: latest.date, count: latest.names.length, names: latest.names.slice() }
    };
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function detailPlaces(names) {
    var head = names.slice(0, 4).join("、");
    if (names.length > 4) head += "等 " + (names.length - 4) + " 处";
    return head;
  }

  function renderDetail(box, selected) {
    var detail = box.querySelector("#meCalendarDetail");
    if (!detail) return;
    var dateEl = detail.querySelector(".me-cal-detail-date");
    var placeEl = detail.querySelector(".me-cal-detail-places");
    if (!selected.date) {
      if (dateEl) dateEl.textContent = "";
      if (placeEl) placeEl.textContent = "";
      return;
    }
    var parts = selected.date.split("-");
    if (dateEl) dateEl.textContent = +parts[1] + " 月 " + +parts[2] + " 日 · " + selected.count + " 条足迹";
    if (placeEl) placeEl.textContent = detailPlaces(selected.names);
  }

  function render(box, snap) {
    box.appendChild(el("span", "me-cal-watermark", String(snap.year)));
    box.lastChild.setAttribute("aria-hidden", "true");

    box.appendChild(el("div", "me-cal-eyebrow", "CALENDAR · 足迹年历"));
    box.appendChild(el("h2", "me-cal-title", "把 " + snap.year + " 走成一张日历"));
    box.appendChild(el("p", "me-cal-sub", "有足迹的日子会被点亮，点一天看看那天去了哪里。"));

    var top = el("div", "me-cal-top");
    var summary = el("p", "me-cal-summary", "这一年，你在 " + snap.activeDays + " 天留下了足迹，走过 " + snap.placeCount + " 个地方。");
    summary.id = "meCalendarSummary";
    top.appendChild(summary);

    var yearWrap = el("div", "me-cal-year");
    if (snap.years.length > 1) {
      var sel = el("select", "me-cal-select");
      sel.id = "meCalendarYear";
      sel.setAttribute("aria-label", "选择年份");
      snap.years.forEach(function (y) {
        var opt = el("option", null, String(y));
        opt.value = String(y);
        if (y === snap.year) opt.selected = true;
        sel.appendChild(opt);
      });
      yearWrap.appendChild(sel);
    } else {
      var fixed = el("span", "me-cal-year-fixed", String(snap.year));
      fixed.setAttribute("aria-hidden", "true");
      yearWrap.appendChild(fixed);
    }
    top.appendChild(yearWrap);
    box.appendChild(top);

    var grid = el("div", "me-cal-grid");
    grid.id = "meCalendarGrid";

    var dayButtons = [];
    snap.months.forEach(function (mo) {
      var monthBox = el("div", "me-cal-month");
      monthBox.setAttribute("data-month", String(mo.month));

      var head = el("div", "me-cal-month-head");
      head.appendChild(el("span", "me-cal-month-name", mo.label));
      head.appendChild(el("span", "me-cal-month-count", mo.count + " 次"));
      monthBox.appendChild(head);

      var week = el("div", "me-cal-week");
      week.setAttribute("aria-hidden", "true");
      WD_SHORT.forEach(function (w, i) {
        var wd = el("span", "me-cal-wd", w);
        wd.setAttribute("aria-label", WD_LABEL[i]);
        week.appendChild(wd);
      });
      monthBox.appendChild(week);

      var daysBox = el("div", "me-cal-days");
      for (var b = 0; b < mo.firstWeekday; b += 1) {
        var blank = el("span", "me-cal-day me-cal-day--blank");
        blank.setAttribute("aria-hidden", "true");
        daysBox.appendChild(blank);
      }
      mo.days.forEach(function (d) {
        if (d.count === 0) {
          var plain = el("span", "me-cal-day", String(d.day));
          plain.setAttribute("aria-hidden", "true");
          daysBox.appendChild(plain);
          return;
        }
        var cls = d.count === 1 ? "me-cal-day is-one" : "me-cal-day is-many";
        var btn = el("button", cls, String(d.day));
        btn.type = "button";
        btn.setAttribute("data-date", d.date);
        btn.setAttribute("data-count", String(d.count));
        btn.setAttribute("aria-label", mo.month + " 月 " + d.day + " 日，" + d.count + " 条足迹");
        var on = d.date === snap.selected.date;
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        if (on) btn.classList.add("is-selected");
        if (d.count === 1) {
          var dot = el("span", "me-cal-dot");
          dot.setAttribute("aria-hidden", "true");
          btn.appendChild(dot);
        } else {
          var badge = el("span", "me-cal-badge", String(d.count));
          badge.setAttribute("aria-hidden", "true");
          btn.appendChild(badge);
        }
        daysBox.appendChild(btn);
        dayButtons.push(btn);
      });
      monthBox.appendChild(daysBox);
      grid.appendChild(monthBox);
    });
    box.appendChild(grid);

    var detail = el("div", "me-cal-detail");
    detail.id = "meCalendarDetail";
    detail.setAttribute("role", "status");
    detail.setAttribute("aria-live", "polite");
    detail.setAttribute("aria-label", "那天的去处");
    detail.appendChild(el("span", "me-cal-detail-label", "那天的去处"));
    detail.appendChild(el("strong", "me-cal-detail-date"));
    detail.appendChild(el("span", "me-cal-detail-places"));
    box.appendChild(detail);
    renderDetail(box, snap.selected);

    box.appendChild(el("p", "me-cal-note", "按公开足迹的到访日期统计；同一天多次到访计多条；非法日期不计入年历，仍保留在时间线。"));

    var bucketMap = {};
    snap.days.forEach(function (d) { bucketMap[d.date] = d; });

    dayButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var date = btn.getAttribute("data-date");
        var bucket = bucketMap[date];
        if (!bucket) return;
        state.selected = date;
        renderDetail(box, bucket);
        dayButtons.forEach(function (x) {
          var on = x === btn;
          x.classList.toggle("is-selected", on);
          x.setAttribute("aria-pressed", on ? "true" : "false");
        });
        btn.focus();
      });
    });

    var selEl = box.querySelector("#meCalendarYear");
    if (selEl) {
      selEl.addEventListener("change", function () {
        var y = +selEl.value;
        var s2 = derive(state.rows, { nick: state.nick, year: y, landmarks: state.landmarks });
        if (s2.empty) {
          while (box.firstChild) box.removeChild(box.firstChild);
          state.year = 0;
          state.selected = "";
          state.snap = null;
          box.hidden = true;
          return;
        }
        state.year = s2.year;
        state.selected = s2.selected.date;
        state.snap = s2;
        while (box.firstChild) box.removeChild(box.firstChild);
        render(box, s2);
        var ns = box.querySelector("#meCalendarYear");
        if (ns) ns.focus();
      });
    }
  }

  function mount(box, rows, opts) {
    try {
      if (!box) return false;
      opts = opts || {};
      var snap = derive(rows, opts);
      state.nick = snap.nick;
      state.rows = rows;
      state.landmarks = opts.landmarks == null && typeof window !== "undefined" && Array.isArray(window.LANDMARKS) ? window.LANDMARKS : opts.landmarks;
      state.snap = snap;
      while (box.firstChild) box.removeChild(box.firstChild);
      if (snap.empty) {
        state.year = 0;
        state.selected = "";
        box.hidden = true;
        return false;
      }
      state.year = snap.year;
      state.selected = snap.selected.date;
      render(box, snap);
      box.hidden = false;
      return true;
    } catch (e) {
      if (box) {
        while (box.firstChild) box.removeChild(box.firstChild);
        box.hidden = true;
      }
      state.year = 0;
      state.selected = "";
      state.snap = null;
      return false;
    }
  }

  window.WFCalendar = { derive: derive, mount: mount, state: state };
})();
