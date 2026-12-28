window.WFMap = (function () {
  const MODE_KEY = "wf_map_mode_v1";
  const engineReady = { "2d": false, "3d": false };

  let inited = false;
  let mode = "2d";
  let supported3D = false;
  let onSelectCb = null;
  let onCustomCb = null;
  let activeId = null;
  let currentContinent = "全部";
  let lastCounts = null;
  let lastGroups = null;
  let lastCustomCb = null;

  function currentEngine() {
    return mode === "3d" ? window.WFMap3D : window.WFMap2D;
  }

  function readStoredMode() {
    try {
      return localStorage.getItem(MODE_KEY);
    } catch (e) {
      return null;
    }
  }

  function storeMode(value) {
    try {
      localStorage.setItem(MODE_KEY, value);
    } catch (e) {}
  }

  function prefersReduced() {
    try {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (e) {
      return false;
    }
  }

  function toast(msg) {
    if (window.WFUI && typeof window.WFUI.toast === "function") window.WFUI.toast(msg);
  }

  function handleSelect(lm) {
    activeId = lm.id;
    if (typeof onSelectCb === "function") onSelectCb(lm);
  }

  function handleCustom(group) {
    activeId = null;
    if (typeof onCustomCb === "function") onCustomCb(group);
  }

  function engineCustomCb(group) {
    activeId = null;
    if (typeof lastCustomCb === "function") lastCustomCb(group);
    else if (typeof onCustomCb === "function") onCustomCb(group);
  }

  function replay(engineName) {
    const eng = engineName === "3d" ? window.WFMap3D : window.WFMap2D;
    if (!eng) return;
    if (lastGroups) eng.setCustomPoints(lastGroups, engineCustomCb);
    if (lastCounts || lastGroups) eng.setCounts(lastCounts, lastGroups || []);
    eng.filterContinent(currentContinent, { instant: true });
    if (activeId) eng.select(activeId, { fly: false, silent: true });
  }

  function activate2D() {
    const box2 = document.getElementById("map");
    const box3 = document.getElementById("map3d");
    if (!box2 || !window.WFMap2D) return false;
    box2.hidden = false;
    if (box3) box3.hidden = true;
    if (!engineReady["2d"]) {
      let ok = false;
      try {
        ok = window.WFMap2D.init(handleSelect, handleCustom);
      } catch (e) {
        ok = false;
      }
      engineReady["2d"] = !!ok;
      if (!ok) return false;
    }
    mode = "2d";
    if (window.WFMap3D && window.WFMap3D.stopCloudDrift) window.WFMap3D.stopCloudDrift();
    if (window.WFMap3D && window.WFMap3D.stopNightPulse) window.WFMap3D.stopNightPulse();
    window.WFMap2D.refreshSize();
    replay("2d");
    return true;
  }

  function on3DFail() {
    supported3D = false;
    engineReady["3d"] = false;
    if (window.WFMap3D && window.WFMap3D.stopTour) window.WFMap3D.stopTour();
    if (mode === "3d") {
      const ok = activate2D();
      updateUI();
      if (ok) toast("3D 地球暂不可用，已切回平面地图");
    } else {
      updateUI();
    }
  }

  function activate3D() {
    if (!supported3D || !window.WFMap3D) return false;
    const box2 = document.getElementById("map");
    const box3 = document.getElementById("map3d");
    if (!box3) return false;
    if (box2) box2.hidden = true;
    box3.hidden = false;
    if (!engineReady["3d"]) {
      let ok = false;
      try {
        ok = window.WFMap3D.init(handleSelect, handleCustom, on3DFail);
      } catch (e) {
        ok = false;
      }
      engineReady["3d"] = !!ok;
      if (!ok) {
        box3.hidden = true;
        if (box2) box2.hidden = false;
        return false;
      }
    }
    mode = "3d";
    window.WFMap3D.refreshSize();
    replay("3d");
    if (window.WFMap3D.startCloudDrift) window.WFMap3D.startCloudDrift();
    if (window.WFMap3D.startNightPulse) window.WFMap3D.startNightPulse();
    return true;
  }

  function setMode(next) {
    if (!inited || next === mode) return;
    if (next === "3d") {
      if (!supported3D) {
        toast("当前浏览器不支持 3D 地球，可继续使用平面地图");
        return;
      }
      if (!activate3D()) {
        supported3D = false;
        mode = "2d";
        updateUI();
        toast("3D 地球加载失败，已保留平面地图");
        return;
      }
    } else {
      if (window.WFMap3D && window.WFMap3D.stopTour) window.WFMap3D.stopTour();
      if (!activate2D()) return;
    }
    storeMode(mode);
    updateUI();
  }

  function bindModeButton() {
    const btn = document.getElementById("mapModeToggle");
    if (!btn || btn.getAttribute("data-wf-bound") === "1") return;
    btn.setAttribute("data-wf-bound", "1");
    btn.addEventListener("click", function () {
      setMode(mode === "3d" ? "2d" : "3d");
    });
  }

  function updateUI() {
    const btn = document.getElementById("mapModeToggle");
    const hint = document.getElementById("map3dHint");
    const wrap = document.querySelector(".map-wrap");
    const box2 = document.getElementById("map");
    const box3 = document.getElementById("map3d");
    const tourBtn = document.getElementById("mapTourBtn");
    const tourCard = document.getElementById("map3dTour");
    const showTour = supported3D && mode === "3d";

    if (box2 && box3) {
      box2.hidden = mode === "3d";
      box3.hidden = mode !== "3d";
    }
    if (wrap) wrap.classList.toggle("is-3d", mode === "3d");
    if (hint) hint.hidden = mode !== "3d";
    const dayBtn = document.getElementById("map3dDay");
    if (dayBtn) dayBtn.hidden = !showTour;
    if (tourBtn) tourBtn.hidden = !showTour;
    if (!showTour) {
      if (window.WFMap3D && window.WFMap3D.isTouring && window.WFMap3D.isTouring()) window.WFMap3D.stopTour();
      if (tourCard) tourCard.hidden = true;
    }
    if (btn) {
      btn.hidden = !supported3D;
      if (supported3D) {
        btn.textContent = mode === "3d" ? "切到平面 2D" : "体验立体 3D";
        btn.setAttribute("aria-label", mode === "3d" ? "切换到平面地图" : "切换到 3D 地球地图");
        btn.setAttribute("aria-pressed", mode === "3d" ? "true" : "false");
        btn.classList.toggle("is-on", mode === "3d");
      }
    }
  }

  function init(onSelect, onCustom) {
    if (inited) return true;
    onSelectCb = onSelect;
    onCustomCb = onCustom;
    supported3D = !!(window.WFMap3D && typeof window.WFMap3D.isSupported === "function" && window.WFMap3D.isSupported());

    const stored = readStoredMode();
    let next = "2d";
    if (stored === "2d") next = "2d";
    else if (stored === "3d" && supported3D) next = "3d";
    else if (!stored && supported3D && !prefersReduced()) next = "3d";

    bindModeButton();

    if (next === "3d") {
      if (!activate3D()) {
        supported3D = false;
        next = "2d";
      }
    }
    if (next === "2d" && !activate2D()) return false;

    inited = true;
    updateUI();
    return true;
  }

  function select(id, opts) {
    opts = opts || {};
    activeId = id;
    const eng = currentEngine();
    if (eng) eng.select(id, opts);
  }

  function filterContinent(continent, opts) {
    currentContinent = continent;
    if (activeId && continent !== "全部") {
      const lm = (window.LANDMARKS || []).find(function (x) {
        return x.id === activeId;
      });
      if (!lm || lm.continent !== continent) activeId = null;
    }
    const eng = currentEngine();
    if (eng) eng.filterContinent(continent, opts || {});
  }

  function setCustomPoints(groups, onClickCustom) {
    lastGroups = groups || [];
    if (typeof onClickCustom === "function") lastCustomCb = onClickCustom;
    const eng = currentEngine();
    if (eng) eng.setCustomPoints(lastGroups, engineCustomCb);
  }

  function setCounts(byLandmark, groups) {
    if (byLandmark) lastCounts = byLandmark;
    if (groups) lastGroups = groups;
    const eng = currentEngine();
    if (eng) eng.setCounts(lastCounts, lastGroups || []);
  }

  function reset() {
    activeId = null;
    currentContinent = "全部";
    const eng = currentEngine();
    if (eng) eng.reset();
  }

  function refreshSize() {
    const eng = currentEngine();
    if (eng) eng.refreshSize();
  }

  function getActive() {
    return activeId;
  }

  function getMode() {
    return mode;
  }

  function is3DSupported() {
    return supported3D;
  }

  function startTour() {
    if (!inited || mode !== "3d" || !supported3D || !window.WFMap3D) return false;
    return window.WFMap3D.startTour();
  }

  function stopTour() {
    if (window.WFMap3D && window.WFMap3D.stopTour) window.WFMap3D.stopTour();
  }

  function nextTour() {
    if (mode !== "3d" || !window.WFMap3D || !window.WFMap3D.nextTour) return false;
    return window.WFMap3D.nextTour();
  }

  function isTouring() {
    return !!(mode === "3d" && window.WFMap3D && window.WFMap3D.isTouring && window.WFMap3D.isTouring());
  }

  function isOrbiting() {
    return !!(mode === "3d" && window.WFMap3D && window.WFMap3D.isOrbiting && window.WFMap3D.isOrbiting());
  }

  function getTour() {
    return window.WFMap3D && window.WFMap3D.getTour ? window.WFMap3D.getTour() : { active: false, index: 0, total: 0, id: null, name: "", km: 0, totalKm: 0, trailLegs: 0 };
  }

  function getTourRoute() {
    return window.WFMap3D && window.WFMap3D.getTourRoute ? window.WFMap3D.getTourRoute() : { planLegs: 0, trailLegs: 0, km: 0, totalKm: 0 };
  }

  function getMeridian() {
    if (window.WFMap3D && window.WFMap3D.getMeridian) return window.WFMap3D.getMeridian();
    return { lng: null, layers: [] };
  }

  function getComet() {
    if (window.WFMap3D && window.WFMap3D.getComet) return window.WFMap3D.getComet();
    return { active: false, lng: null, lat: null };
  }

  function getClouds() {
    if (window.WFMap3D && window.WFMap3D.getClouds) return window.WFMap3D.getClouds();
    return { layer: "clouds", source: "clouds", opacity: 0, lngShift: 0, moving: false };
  }

  function getStamp() {
    if (window.WFMap3D && window.WFMap3D.getStamp) return window.WFMap3D.getStamp();
    return null;
  }

  function setDayMode(mode) {
    if (window.WFMap3D && window.WFMap3D.setDayMode) window.WFMap3D.setDayMode(mode);
  }

  function getDayMode() {
    return window.WFMap3D && window.WFMap3D.getDayMode ? window.WFMap3D.getDayMode() : "auto";
  }

  function getNightPulse() {
    if (window.WFMap3D && window.WFMap3D.getNightPulse) return window.WFMap3D.getNightPulse();
    return { enabled: false, haloOpacity: 0.7 };
  }

  function getTourScroll() {
    if (window.WFMap3D && window.WFMap3D.getTourScroll) return window.WFMap3D.getTourScroll();
    return { shown: false, count: 0, ids: [], final: false };
  }

  function getDayLook() {
    if (window.WFMap3D && window.WFMap3D.getDayLook) return window.WFMap3D.getDayLook();
    return null;
  }

  function getSunMark() {
    if (mode !== "3d" || !(window.WFMap3D && window.WFMap3D.getSunMark)) return { lat: 0, lng: 0, visible: false, label: "" };
    return window.WFMap3D.getSunMark();
  }

  function getTerrainLift() {
    if (mode !== "3d" || !(window.WFMap3D && window.WFMap3D.getTerrainLift)) return { zoom: 0, exaggeration: 0, applied: 0, maxPx: 0, sample: null };
    return window.WFMap3D.getTerrainLift();
  }

  function initPicker(onPick) {
    if (window.WFMap2D) return window.WFMap2D.initPicker(onPick);
  }

  function refreshPicker() {
    if (window.WFMap2D) window.WFMap2D.refreshPicker();
  }

  function clearPick() {
    if (window.WFMap2D) window.WFMap2D.clearPick();
  }

  function getPick() {
    return window.WFMap2D ? window.WFMap2D.getPick() : null;
  }

  return {
    init: init,
    select: select,
    filterContinent: filterContinent,
    setCustomPoints: setCustomPoints,
    setCounts: setCounts,
    reset: reset,
    refreshSize: refreshSize,
    getActive: getActive,
    getMode: getMode,
    is3DSupported: is3DSupported,
    setMode: setMode,
    startTour: startTour,
    stopTour: stopTour,
    nextTour: nextTour,
    isTouring: isTouring,
    isOrbiting: isOrbiting,
    getTour: getTour,
    getTourRoute: getTourRoute,
    getMeridian: getMeridian,
    getComet: getComet,
    getClouds: getClouds,
    getStamp: getStamp,
    setDayMode: setDayMode,
    getDayMode: getDayMode,
    getNightPulse: getNightPulse,
    getTourScroll: getTourScroll,
    getDayLook: getDayLook,
    getSunMark: getSunMark,
    getTerrainLift: getTerrainLift,
    initPicker: initPicker,
    refreshPicker: refreshPicker,
    clearPick: clearPick,
    getPick: getPick
  };
})();