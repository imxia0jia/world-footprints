window.WFMap3D = (function () {
  let map = null;
  let inited = false;
  let onSelectCb = null;
  let onFailCb = null;
  let currentContinent = "全部";
  let activeId = null;
  let customClickCb = null;
  let lastCounts = null;
  let lastGroups = null;
  let tileWarned = false;

  const entries = [];
  const markers = {};

  const TILE_BASE =
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}";
  const TILE_LABEL =
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}";
  const TERRAIN_TILES =
    "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
  const TILE_ATTR = "Tiles &copy; Esri &middot; OpenStreetMap contributors";
  const TERRAIN_ATTR = "Terrain &copy; AWS Open Data &middot; Mapzen Terrarium";

  function narrowView() {
    return window.innerWidth <= 640;
  }

  function reduceMotion() {
    try {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (e) {
      return false;
    }
  }

  function isSupported() {
    if (typeof window.maplibregl === "undefined") return false;
    const box = document.getElementById("map3d");
    if (!box) return false;
    try {
      const canvas = document.createElement("canvas");
      return !!canvas.getContext("webgl2");
    } catch (e) {
      return false;
    }
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function buildStyle() {
    return {
      version: 8,
      name: "World Footprints 3D",
      sources: {
        base: {
          type: "raster",
          tiles: [TILE_BASE],
          tileSize: 256,
          minzoom: 0,
          maxzoom: 16,
          attribution: TILE_ATTR
        },
        labels: {
          type: "raster",
          tiles: [TILE_LABEL],
          tileSize: 256,
          minzoom: 0,
          maxzoom: 16,
          attribution: TILE_ATTR
        },
        terrain: {
          type: "raster-dem",
          tiles: [TERRAIN_TILES],
          tileSize: 256,
          encoding: "terrarium",
          minzoom: 0,
          maxzoom: 13,
          attribution: TERRAIN_ATTR
        }
      },
      layers: [
        {
          id: "bg",
          type: "background",
          paint: { "background-color": "#070c14" }
        },
        {
          id: "base",
          type: "raster",
          source: "base",
          paint: {
            "raster-opacity": 1,
            "raster-resampling": "linear",
            "raster-saturation": -0.15,
            "raster-contrast": 0.08,
            "raster-brightness-max": 0.94,
            "raster-fade-duration": 0
          }
        },
        {
          id: "hillshade",
          type: "hillshade",
          source: "terrain",
          paint: {
            "hillshade-exaggeration": 0.55,
            "hillshade-shadow-color": "#02050a",
            "hillshade-highlight-color": "#7d93ad",
            "hillshade-accent-color": "#0b1726"
          }
        },
        {
          id: "labels",
          type: "raster",
          source: "labels",
          paint: {
            "raster-opacity": 0.78,
            "raster-fade-duration": 0
          }
        }
      ],
      terrain: {
        source: "terrain",
        exaggeration: narrowView() ? 1.2 : 1.5
      },
      sky: {
        "sky-color": "#070d18",
        "sky-horizon-blend": 0.55,
        "horizon-color": "#1a2b44",
        "horizon-fog-blend": 0.5,
        "fog-color": "#070d18",
        "fog-ground-blend": 0.62,
        "atmosphere-blend": 0.7
      }
    };
  }

  function homeView() {
    if (narrowView()) {
      return { center: [20, 18], zoom: -0.35, pitch: 22, bearing: -6 };
    }
    return { center: [20, 14], zoom: 0.95, pitch: 42, bearing: -8 };
  }

  function collapseAttrib() {
    const box = document.getElementById("map3d");
    if (!box) return;
    const el = box.querySelector(".maplibregl-ctrl-attrib");
    if (!el) return;
    el.classList.remove("maplibregl-compact-show");
    el.removeAttribute("open");
  }

  function addLandmark(lm) {
    if (!map) return;
    const wrap = document.createElement("div");
    wrap.className = "pin-wrap pin-wrap--3d";
    wrap.title = lm.name + " · " + lm.country;
    wrap.innerHTML =
      '<div class="pin pin--3d" data-id="' + escapeHtml(lm.id) + '">' +
      '<span class="pin-beam"></span>' +
      '<span class="pin-halo"></span>' +
      '<span class="pin-dot"></span>' +
      '<span class="pin-label">' + escapeHtml(lm.name) + "</span>" +
      "</div>";

    const marker = new window.maplibregl.Marker({ element: wrap, anchor: "bottom" })
      .setLngLat([lm.lng, lm.lat])
      .addTo(map);

    wrap.addEventListener("click", function (e) {
      e.stopPropagation();
      select(lm.id, { fly: true });
    });

    const pin = wrap.querySelector(".pin");
    markers[lm.id] = { marker: marker, el: pin };
    entries.push({
      marker: marker,
      el: wrap,
      continent: lm.continent,
      kind: "landmark",
      id: lm.id,
      lat: lm.lat,
      lng: lm.lng,
      shown: true
    });
  }

  function addCustomMarker(group) {
    const wrap = document.createElement("div");
    wrap.className = "pin-wrap pin-wrap--3d pin-wrap--custom3d";
    wrap.title = group.name;
    wrap.innerHTML =
      '<div class="pin pin--3d pin--custom" data-id="' + escapeHtml(group.key) + '">' +
      '<span class="pin-beam"></span>' +
      '<span class="pin-halo"></span>' +
      '<span class="pin-dot"></span>' +
      '<span class="pin-label">' + escapeHtml(group.name) + " · " + group.items.length + " 张</span>" +
      "</div>";

    const marker = new window.maplibregl.Marker({ element: wrap, anchor: "bottom" })
      .setLngLat([group.lng, group.lat])
      .addTo(map);

    wrap.addEventListener("click", function (e) {
      e.stopPropagation();
      clearActive();
      activeId = null;
      const pin = wrap.querySelector(".pin");
      if (pin) pin.classList.add("is-active");
      if (typeof customClickCb === "function") customClickCb(group);
    });

    return { marker: marker, el: wrap };
  }

  function init(onSelect, onCustom, onFail) {
    const box = document.getElementById("map3d");
    if (inited) return true;
    if (!box || !isSupported()) return false;

    onSelectCb = onSelect;
    onFailCb = onFail;

    const view = homeView();
    try {
      map = new window.maplibregl.Map({
        container: box,
        style: buildStyle(),
        center: view.center,
        zoom: view.zoom,
        pitch: view.pitch,
        bearing: view.bearing,
        minZoom: -0.8,
        maxZoom: 7,
        maxPitch: 68,
        scrollZoom: false,
        attributionControl: false,
        dragRotate: true,
        pitchWithRotate: true,
        touchPitch: true,
        fadeDuration: 0,
        refreshExpiredTiles: false,
        antialias: true
      });
    } catch (err) {
      map = null;
      return false;
    }

    if (window.maplibregl.NavigationControl) {
      map.addControl(
        new window.maplibregl.NavigationControl({
          visualizePitch: true,
          showCompass: true,
          showZoom: true
        }),
        "bottom-right"
      );
    }
    if (window.maplibregl.AttributionControl) {
      map.addControl(new window.maplibregl.AttributionControl({ compact: true }), "bottom-left");
    }

    map.on("error", function (e) {
      if (tileWarned) return;
      const msg = e && e.error && e.error.message ? String(e.error.message) : "";
      if (!msg) return;
      tileWarned = true;
      if (window.WFUI && window.WFUI.toast) {
        window.WFUI.toast("部分立体地形加载较慢，可切回平面地图");
      }
    });

    (window.LANDMARKS || []).forEach(addLandmark);

    map.on("click", function () {
      if (map && map.scrollZoom && !map.scrollZoom.isEnabled()) map.scrollZoom.enable();
    });
    box.addEventListener("mouseleave", function () {
      if (map && map.scrollZoom && map.scrollZoom.isEnabled()) map.scrollZoom.disable();
    });
    box.addEventListener("webglcontextlost", function (e) {
      e.preventDefault();
      if (typeof onFailCb === "function") onFailCb(new Error("webglcontextlost"));
    });

    map.once("load", function () {
      if (map) map.resize();
      setTimeout(collapseAttrib, 0);
    });
    map.on("resize", function () {
      setTimeout(collapseAttrib, 0);
    });

    inited = true;

    if (lastGroups) setCustomPoints(lastGroups, customClickCb);
    if (lastCounts || lastGroups) setCounts(lastCounts, lastGroups || []);
    applyFilter();
    if (activeId) select(activeId, { fly: false, silent: true });

    return true;
  }

  function clearActive() {
    const box = document.getElementById("map3d");
    if (!box) return;
    box.querySelectorAll(".pin.is-active").forEach(function (pin) {
      pin.classList.remove("is-active");
    });
  }

  function select(id, opts) {
    opts = opts || {};
    const lm = (window.LANDMARKS || []).find(function (x) {
      return x.id === id;
    });
    if (!lm || !map) return;

    clearActive();
    activeId = id;

    const item = markers[id];
    if (item && item.el) item.el.classList.add("is-active");

    if (opts.fly !== false) {
      const targetZoom = Math.max(map.getZoom(), 3.3);
      map.flyTo({
        center: [lm.lng, lm.lat],
        zoom: targetZoom,
        pitch: Math.max(map.getPitch(), 42),
        bearing: map.getBearing(),
        duration: reduceMotion() ? 0 : 1100,
        essential: true
      });
    }

    if (!opts.silent && typeof onSelectCb === "function") onSelectCb(lm);
  }

  function applyFilter() {
    if (!map) return;
    entries.forEach(function (e) {
      const show = currentContinent === "全部" || e.continent === currentContinent;
      if (show && !e.shown) {
        e.marker.addTo(map);
        e.shown = true;
      } else if (!show && e.shown) {
        e.marker.remove();
        e.shown = false;
      }
    });
  }

  function filterContinent(continent, opts) {
    if (!map) return;
    opts = opts || {};
    currentContinent = continent;
    applyFilter();

    const visible = entries.filter(function (e) {
      return e.shown;
    });
    const duration = opts.instant || reduceMotion() ? 0 : 900;

    if (continent === "全部") {
      const view = homeView();
      map.flyTo({
        center: view.center,
        zoom: view.zoom,
        pitch: view.pitch,
        bearing: view.bearing,
        duration: duration,
        essential: true
      });
    } else if (visible.length) {
      const bounds = new window.maplibregl.LngLatBounds();
      visible.forEach(function (e) {
        bounds.extend([e.lng, e.lat]);
      });
      const narrow = narrowView();
      map.fitBounds(bounds, {
        padding: narrow ? { top: 64, bottom: 64, left: 30, right: 30 } : { top: 76, bottom: 76, left: 56, right: 56 },
        maxZoom: continent === "亚洲" ? 2.8 : 3.3,
        pitch: narrow ? 28 : 40,
        bearing: -10,
        duration: duration,
        essential: true
      });
    }
  }

  function setCustomPoints(groups, onClickCustom) {
    if (!map) return;
    if (onClickCustom) customClickCb = onClickCustom;
    lastGroups = groups || [];

    for (let i = entries.length - 1; i >= 0; i--) {
      if (entries[i].kind === "custom") {
        if (entries[i].shown) entries[i].marker.remove();
        entries.splice(i, 1);
      }
    }

    lastGroups.forEach(function (group) {
      if (typeof group.lat !== "number" || typeof group.lng !== "number") return;
      const made = addCustomMarker(group);
      entries.push({
        marker: made.marker,
        el: made.el,
        continent: group.continent || "其他",
        kind: "custom",
        id: group.key,
        lat: group.lat,
        lng: group.lng,
        shown: true
      });
    });

    applyFilter();
    setCounts(lastCounts, lastGroups);
  }

  function setCounts(byLandmark, groups) {
    if (byLandmark) lastCounts = byLandmark;
    if (groups) lastGroups = groups;

    Object.keys(markers).forEach(function (id) {
      const item = markers[id];
      if (!item || !item.el) return;
      const label = item.el.querySelector(".pin-label");
      const n = (lastCounts && lastCounts[id]) || 0;
      const lm = (window.LANDMARKS || []).find(function (x) {
        return x.id === id;
      });
      if (label) label.textContent = lm ? lm.name + " · " + n + " 张" : n + " 张";
      const h = 20 + Math.min(n, 10) * 3.2;
      item.el.style.setProperty("--beam-h", h.toFixed(1) + "px");
      item.el.classList.toggle("has-posts", n > 0);
    });

    (groups || lastGroups || []).forEach(function (group) {
      const entry = entries.find(function (e) {
        return e.kind === "custom" && e.id === group.key;
      });
      if (!entry) return;
      const label = entry.el.querySelector(".pin-label");
      if (label) label.textContent = group.name + " · " + group.items.length + " 张";
    });
  }

  function reset() {
    if (!map) return;
    clearActive();
    activeId = null;
    currentContinent = "全部";
    applyFilter();
    const view = homeView();
    map.flyTo({
      center: view.center,
      zoom: view.zoom,
      pitch: view.pitch,
      bearing: view.bearing,
      duration: reduceMotion() ? 0 : 900,
      essential: true
    });
  }

  function refreshSize() {
    if (!map) return;
    map.resize();
    setTimeout(function () {
      if (map) map.resize();
    }, 220);
  }

  function getActive() {
    return activeId;
  }

  function getMap() {
    return map;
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
    getMap: getMap,
    isSupported: isSupported
  };
})();