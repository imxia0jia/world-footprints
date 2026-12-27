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
  let sunState = null;
  let sunTimer = 0;
  let orbitRaf = 0;
  let orbitLastTs = 0;
  let orbitLastStep = 0;
  let lastInteract = 0;
  let touring = false;
  let tourList = [];
  let tourIdx = 0;
  let tourTimer = 0;
  let tourCumKm = [];
  let tourTotalKm = 0;
  let tourCompleted = false;

  const entries = [];
  const markers = {};

  const ORBIT_SPEED = 2.2;
  const ORBIT_MAX_ZOOM = 2.35;
  const ORBIT_RESUME_MS = 5000;
  const TOUR_FLY_MS = 1500;
  const TOUR_DWELL_MS = 2300;
  const TOUR_R_KM = 6371;
  const CONTINENT_ORDER = ["亚洲", "欧洲", "非洲", "北美洲", "南美洲", "大洋洲"];

  const SAT_TILES =
    "https://wprd01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}";
  const LABEL_TILES =
    "https://wprd01.is.autonavi.com/appmaptile?style=8&x={x}&y={y}&z={z}";
  const TERRAIN_TILES =
    "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
  const SAT_ATTR = "Satellite &copy; AutoNavi";
  const LABEL_ATTR = "Labels &copy; AutoNavi";
  const TERRAIN_ATTR = "Terrain &copy; AWS Open Data &middot; Mapzen Terrarium";

  const CITIES = [
    [-74.01, 40.71], [-118.24, 34.05], [-87.63, 41.88], [-79.38, 43.65], [-73.57, 45.5],
    [-71.06, 42.36], [-77.04, 38.9], [-84.39, 33.75], [-80.19, 25.76], [-95.37, 29.76],
    [-96.8, 32.78], [-104.99, 39.74], [-112.07, 33.45], [-122.33, 47.6], [-122.42, 37.77],
    [-123.12, 49.28], [-99.13, 19.43], [-103.35, 20.66], [-100.32, 25.68], [-78.47, -0.18],
    [-46.63, -23.55], [-43.17, -22.91], [-58.38, -34.6], [-70.67, -33.45], [-77.04, -12.05],
    [-74.07, 4.71], [-66.9, 10.48], [-75.56, 6.24], [-47.88, -15.79], [-38.5, -12.97],
    [-51.23, -30.03], [-56.16, -34.9], [-0.12, 51.5], [2.35, 48.85], [13.4, 52.52],
    [-3.7, 40.42], [2.17, 41.39], [12.5, 41.9], [9.19, 45.46], [4.9, 52.37],
    [4.35, 50.85], [16.37, 48.21], [11.58, 48.14], [8.54, 47.38], [14.42, 50.08],
    [21.01, 52.23], [19.04, 47.5], [26.1, 44.43], [23.73, 37.98], [28.98, 41.01],
    [37.62, 55.75], [30.3, 59.93], [30.52, 50.45], [18.07, 59.33], [10.75, 59.91],
    [12.57, 55.68], [24.94, 60.17], [-6.26, 53.35], [-9.14, 38.72], [-21.9, 64.15],
    [31.24, 30.04], [29.92, 31.2], [3.38, 6.52], [15.31, -4.32], [28.05, -26.2],
    [18.42, -33.92], [31.02, -29.86], [36.82, -1.29], [38.75, 9.03], [-7.59, 33.57],
    [3.06, 36.75], [10.18, 36.8], [-0.19, 5.6], [-4.03, 5.36], [32.53, 15.55],
    [13.23, -8.84], [139.7, 35.7], [135.5, 34.7], [136.9, 35.18], [127.0, 37.55],
    [129.08, 35.18], [116.4, 39.9], [117.2, 39.1], [121.47, 31.23], [113.26, 23.13],
    [114.06, 22.54], [114.17, 22.3], [104.07, 30.57], [106.55, 29.56], [114.3, 30.59],
    [108.94, 34.34], [123.43, 41.8], [126.53, 45.8], [121.62, 38.91], [120.38, 36.07],
    [121.56, 25.03], [120.98, 14.6], [100.5, 13.75], [106.7, 10.78], [105.83, 21.03],
    [101.69, 3.14], [103.82, 1.35], [106.85, -6.21], [112.75, -7.25], [107.61, -6.92],
    [77.21, 28.61], [72.88, 19.08], [77.59, 12.97], [80.27, 13.08], [88.36, 22.57],
    [78.49, 17.39], [90.41, 23.81], [67.01, 24.86], [74.34, 31.55], [73.05, 33.68],
    [85.32, 27.72], [79.86, 6.93], [96.16, 16.87], [104.92, 11.56], [46.72, 24.69],
    [39.17, 21.49], [55.27, 25.2], [54.37, 24.45], [47.98, 29.38], [51.53, 25.29],
    [51.39, 35.69], [59.61, 36.3], [44.36, 33.31], [35.93, 31.95], [35.5, 33.89],
    [34.78, 32.08], [69.24, 41.3], [76.89, 43.24], [106.92, 47.92], [115.86, -31.95],
    [144.96, -37.81], [151.2, -33.87], [153.03, -27.47], [138.6, -34.93], [174.76, -36.85],
    [174.78, -41.29]
  ];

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

  function wrapLng(lng) {
    return ((((lng + 180) % 360) + 360) % 360) - 180;
  }

  function solar() {
    const now = new Date();
    const start = Date.UTC(now.getUTCFullYear(), 0, 0);
    const doy = (Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - start) / 86400000;
    const hour = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
    const g = (2 * Math.PI / 365) * (doy - 1 + (hour - 12) / 24);
    const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    let decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    if (Math.abs(decl) < 0.0008) decl = decl >= 0 ? 0.0008 : -0.0008;
    let lng = -15 * (hour + eq / 60 - 12);
    lng = ((lng + 540) % 360) - 180;
    return { lat: decl * 180 / Math.PI, lng: lng, decl: decl };
  }

  function terminatorLat(sun, lng) {
    const dec = sun.decl;
    const h = (lng - sun.lng) * Math.PI / 180;
    const lat = Math.atan(-Math.cos(h) / Math.tan(dec)) * 180 / Math.PI;
    return Math.max(-89, Math.min(89, lat));
  }

  function terminatorCoords(sun) {
    const pts = [];
    for (let l = -180; l <= 180; l += 2) {
      pts.push([l, terminatorLat(sun, l)]);
    }
    return pts;
  }

  function nightPolygon(sun) {
    const pts = terminatorCoords(sun);
    const closeLat = sun.decl > 0 ? -89.5 : 89.5;
    pts.push([180, closeLat]);
    pts.push([-180, closeLat]);
    pts.push([pts[0][0], pts[0][1]]);
    return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [pts] } };
  }

  function sunAltitude(lng, lat, sun) {
    const rad = Math.PI / 180;
    const h = (lng - sun.lng) * rad;
    const la = lat * rad;
    return Math.asin(Math.sin(la) * Math.sin(sun.decl) + Math.cos(la) * Math.cos(sun.decl) * Math.cos(h)) * 180 / Math.PI;
  }

  function cityLights(sun) {
    const features = [];
    CITIES.forEach(function (c) {
      if (sunAltitude(c[0], c[1], sun) < -4) {
        features.push({ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [c[0], c[1]] } });
      }
    });
    return { type: "FeatureCollection", features: features };
  }

  function tourRouteEmpty() {
    return { type: "FeatureCollection", features: [] };
  }

  function haversineKm(a, b) {
    const rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad;
    const dLng = (b.lng - a.lng) * rad;
    const s = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return TOUR_R_KM * 2 * Math.asin(Math.min(1, Math.sqrt(s)));
  }

  function tourLegCoords(a, b) {
    const rad = Math.PI / 180;
    const p1 = a.lat * rad;
    const l1 = a.lng * rad;
    const p2 = b.lat * rad;
    const l2 = b.lng * rad;
    const cosD = Math.sin(p1) * Math.sin(p2) + Math.cos(p1) * Math.cos(p2) * Math.cos(l2 - l1);
    const d = Math.acos(Math.max(-1, Math.min(1, cosD)));
    if (d < 1e-7) return [[a.lng, a.lat], [b.lng, b.lat]];
    const n = Math.max(10, Math.min(40, Math.round(haversineKm(a, b) / 500)));
    const sinD = Math.sin(d);
    const out = [[a.lng, a.lat]];
    let prevLng = a.lng;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const A = Math.sin((1 - t) * d) / sinD;
      const B = Math.sin(t * d) / sinD;
      const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2);
      const y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2);
      const z = A * Math.sin(p1) + B * Math.sin(p2);
      let lng = Math.atan2(y, x) / rad;
      const lat = Math.atan2(z, Math.sqrt(x * x + y * y)) / rad;
      while (lng - prevLng > 180) lng -= 360;
      while (lng - prevLng < -180) lng += 360;
      out.push([lng, lat]);
      prevLng = lng;
    }
    return out;
  }

  function tourRouteFeatures(list, legs) {
    const features = [];
    const count = Math.max(0, Math.min(list.length - 1, legs || 0));
    for (let i = 0; i < count; i++) {
      features.push({
        type: "Feature",
        properties: { leg: i },
        geometry: { type: "LineString", coordinates: tourLegCoords(list[i], list[i + 1]) }
      });
    }
    return { type: "FeatureCollection", features: features };
  }

  function tourCumulative(list) {
    const cum = [0];
    for (let i = 1; i < list.length; i++) {
      cum.push(cum[i - 1] + haversineKm(list[i - 1], list[i]));
    }
    return cum;
  }

  function formatKm(n) {
    return Math.round(Number(n) || 0).toLocaleString("en-US");
  }

  function setTourRouteData(id, data) {
    if (!map) return;
    try {
      const src = map.getSource(id);
      if (src && src.setData) src.setData(data);
    } catch (e) {}
  }

  function clearTourRoute() {
    setTourRouteData("tourPlan", tourRouteEmpty());
    setTourRouteData("tourTrail", tourRouteEmpty());
  }

  function buildStyle() {
    const sun = solar();
    sunState = sun;
    const narrow = narrowView();
    const minZoom = 0.8;
    return {
      version: 8,
      name: "World Footprints Globe",
      projection: { type: "globe" },
      sources: {
        sat: {
          type: "raster",
          tiles: [SAT_TILES],
          tileSize: 256,
          minzoom: minZoom,
          maxzoom: 17,
          attribution: SAT_ATTR
        },
        labels: {
          type: "raster",
          tiles: [LABEL_TILES],
          tileSize: 256,
          minzoom: minZoom,
          maxzoom: 16,
          attribution: LABEL_ATTR
        },
        terrain: {
          type: "raster-dem",
          tiles: [TERRAIN_TILES],
          tileSize: 256,
          encoding: "terrarium",
          minzoom: minZoom,
          maxzoom: 13,
          attribution: TERRAIN_ATTR
        },
        nightPoly: {
          type: "geojson",
          data: nightPolygon(sun)
        },
        terminator: {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: { type: "LineString", coordinates: terminatorCoords(sun) }
          }
        },
        lights: {
          type: "geojson",
          data: cityLights(sun)
        },
        tourPlan: {
          type: "geojson",
          data: tourRouteEmpty()
        },
        tourTrail: {
          type: "geojson",
          data: tourRouteEmpty()
        }
      },
      layers: [
        {
          id: "sat",
          type: "raster",
          source: "sat",
          paint: {
            "raster-opacity": 1,
            "raster-resampling": "linear",
            "raster-saturation": -0.24,
            "raster-contrast": 0.16,
            "raster-brightness-max": 0.5,
            "raster-brightness-min": 0.02,
            "raster-fade-duration": 0
          }
        },
        {
          id: "hillshade",
          type: "hillshade",
          source: "terrain",
          paint: {
            "hillshade-exaggeration": 0.3,
            "hillshade-shadow-color": "#06101c",
            "hillshade-highlight-color": "#ffe9cf",
            "hillshade-accent-color": "#24364a",
            "hillshade-illumination-anchor": "map"
          }
        },
        {
          id: "night",
          type: "fill",
          source: "nightPoly",
          paint: {
            "fill-color": "#020614",
            "fill-opacity": 0.66,
            "fill-antialias": false
          }
        },
        {
          id: "terminator-wide",
          type: "line",
          source: "terminator",
          paint: {
            "line-color": "#ff9a50",
            "line-width": 20,
            "line-blur": 10,
            "line-opacity": 0.3
          }
        },
        {
          id: "terminator-glow",
          type: "line",
          source: "terminator",
          paint: {
            "line-color": "#ffbe7a",
            "line-width": 6,
            "line-blur": 4,
            "line-opacity": 0.38
          }
        },
        {
          id: "terminator-core",
          type: "line",
          source: "terminator",
          paint: {
            "line-color": "#ffe3bd",
            "line-width": 1.2,
            "line-blur": 0.5,
            "line-opacity": 0.4
          }
        },
        {
          id: "labels",
          type: "raster",
          source: "labels",
          paint: {
            "raster-opacity": ["interpolate", ["linear"], ["zoom"], 3.0, 0, 4.0, 0.55],
            "raster-fade-duration": 0
          }
        },
        {
          id: "lights-glow",
          type: "circle",
          source: "lights",
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 6, 3, 10],
            "circle-color": "#ffb45c",
            "circle-blur": 1,
            "circle-opacity": 0.55
          }
        },
        {
          id: "lights",
          type: "circle",
          source: "lights",
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 2.2, 3, 3.6],
            "circle-color": "#ffe2ac",
            "circle-opacity": 0.95
          }
        },
        {
          id: "tour-plan-line",
          type: "line",
          source: "tourPlan",
          layout: {
            "line-cap": "round",
            "line-join": "round"
          },
          paint: {
            "line-color": "#e3b56a",
            "line-width": 1.1,
            "line-opacity": 0.3,
            "line-dasharray": [1.2, 2.2]
          }
        },
        {
          id: "tour-trail-glow",
          type: "line",
          source: "tourTrail",
          layout: {
            "line-cap": "round",
            "line-join": "round"
          },
          paint: {
            "line-color": "#f0a94f",
            "line-width": 10,
            "line-blur": 8,
            "line-opacity": 0.45
          }
        },
        {
          id: "tour-trail-core",
          type: "line",
          source: "tourTrail",
          layout: {
            "line-cap": "round",
            "line-join": "round"
          },
          paint: {
            "line-color": "#ffe1a6",
            "line-width": 2.2,
            "line-opacity": 0.95
          }
        }
      ],
      terrain: {
        source: "terrain",
        exaggeration: narrow ? 0.55 : 0.85
      },
      sky: {
        "sky-color": "#030814",
        "sky-horizon-blend": 0.85,
        "horizon-color": "#2b6fb2",
        "horizon-fog-blend": 0.85,
        "fog-color": "#071426",
        "fog-ground-blend": 0.35,
        "atmosphere-blend": 1
      }
    };
  }

  function homeView() {
    if (narrowView()) {
      return { center: [20, 20], zoom: 1.30, pitch: 0, bearing: 0 };
    }
    return { center: [20, 26], zoom: 1.93, pitch: 0, bearing: 0 };
  }

  function continentViews() {
    if (narrowView()) {
      return {
        "全部": homeView(),
        "亚洲": { center: [98, 28], zoom: 1.56, pitch: 0, bearing: 0 },
        "欧洲": { center: [12, 56], zoom: 1.95, pitch: 0, bearing: 0 },
        "非洲": { center: [20, 10], zoom: 2.10, pitch: 0, bearing: 0 },
        "北美洲": { center: [-100, 38], zoom: 2.15, pitch: 0, bearing: 0 },
        "南美洲": { center: [-62, -16], zoom: 2.20, pitch: 0, bearing: 0 },
        "大洋洲": { center: [145, -25], zoom: 2.20, pitch: 0, bearing: 0 }
      };
    }
    return {
      "全部": homeView(),
      "亚洲": { center: [100, 32], zoom: 2.52, pitch: 0, bearing: 0 },
      "欧洲": { center: [6, 53], zoom: 2.55, pitch: 0, bearing: 0 },
      "非洲": { center: [20, 4], zoom: 2.60, pitch: 0, bearing: 0 },
      "北美洲": { center: [-100, 36], zoom: 2.60, pitch: 0, bearing: 0 },
      "南美洲": { center: [-62, -16], zoom: 2.60, pitch: 0, bearing: 0 },
      "大洋洲": { center: [145, -25], zoom: 2.55, pitch: 0, bearing: 0 }
    };
  }

  function updateSun() {
    if (!map) return;
    const sun = solar();
    sunState = sun;
    try {
      const nightSrc = map.getSource("nightPoly");
      if (nightSrc) nightSrc.setData(nightPolygon(sun));
      const termSrc = map.getSource("terminator");
      if (termSrc) {
        termSrc.setData({
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: terminatorCoords(sun) }
        });
      }
      const lightSrc = map.getSource("lights");
      if (lightSrc) lightSrc.setData(cityLights(sun));
    } catch (e) {}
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

    const marker = new window.maplibregl.Marker({ element: wrap, anchor: "bottom", opacityWhenCovered: 0 })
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

    const marker = new window.maplibregl.Marker({ element: wrap, anchor: "bottom", opacityWhenCovered: 0 })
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

  function mapVisible() {
    const box = document.getElementById("map3d");
    return !!(box && box.offsetParent !== null && !box.hidden);
  }

  function orbitAllowed() {
    if (!map || reduceMotion() || !mapVisible() || touring) return false;
    if (activeId || currentContinent !== "全部") return false;
    if (map.getZoom() > ORBIT_MAX_ZOOM) return false;
    if (map.isMoving() || map.isZooming() || map.isRotating()) return false;
    if (lastInteract && Date.now() - lastInteract < ORBIT_RESUME_MS) return false;
    return true;
  }

  function orbitTick(ts) {
    orbitRaf = window.requestAnimationFrame(orbitTick);
    if (!orbitAllowed()) {
      orbitLastTs = ts;
      return;
    }
    if (ts - orbitLastStep < 45) return;
    const dt = orbitLastTs ? Math.min(0.12, (ts - orbitLastTs) / 1000) : 0.045;
    orbitLastTs = ts;
    orbitLastStep = ts;
    const c = map.getCenter();
    map.setCenter([wrapLng(c.lng + ORBIT_SPEED * dt), c.lat]);
  }

  function startOrbit() {
    if (orbitRaf) return;
    orbitLastTs = 0;
    orbitLastStep = 0;
    orbitRaf = window.requestAnimationFrame(orbitTick);
  }

  function markInteract() {
    lastInteract = Date.now();
  }

  function tourCandidates() {
    const all = window.LANDMARKS || [];
    if (currentContinent !== "全部") {
      return all.filter(function (lm) {
        return lm.continent === currentContinent;
      });
    }
    const sorted = [];
    CONTINENT_ORDER.forEach(function (continent) {
      all.forEach(function (lm) {
        if (lm.continent === continent) sorted.push(lm);
      });
    });
    all.forEach(function (lm) {
      if (CONTINENT_ORDER.indexOf(lm.continent) < 0) sorted.push(lm);
    });
    return sorted;
  }

  function localTourMeta(lm) {
    const sun = sunState || solar();
    const offset = Math.round(lm.lng / 15);
    const local = new Date(Date.now() + offset * 3600000);
    const hh = String(local.getUTCHours()).padStart(2, "0");
    const mm = String(local.getUTCMinutes()).padStart(2, "0");
    const alt = sunAltitude(lm.lng, lm.lat, sun);
    const phase = alt > 0 ? "白昼" : alt > -6 ? "暮色" : "夜幕";
    return lm.country + " · " + lm.continent + " · 当地约 " + hh + ":" + mm + " · " + phase;
  }

  function renderTourButton() {
    const btn = document.getElementById("mapTourBtn");
    if (!btn) return;
    btn.textContent = touring ? "停止巡游" : "开始巡游";
    btn.setAttribute("aria-pressed", touring ? "true" : "false");
    btn.classList.toggle("is-on", touring);
  }

  function updateTourCard(lm) {
    const card = document.getElementById("map3dTour");
    if (!card) return;
    const idx = document.getElementById("map3dTourIdx");
    const place = document.getElementById("map3dTourPlace");
    const meta = document.getElementById("map3dTourMeta");
    const dist = document.getElementById("map3dTourDist");
    const bar = document.getElementById("map3dTourBar");
    const n = String(tourIdx + 1).padStart(2, "0");
    const total = String(tourList.length).padStart(2, "0");
    if (idx) idx.textContent = n + " / " + total;
    if (place) place.textContent = lm.name;
    if (meta) meta.textContent = localTourMeta(lm);
    if (dist) dist.textContent = "已飞约 " + formatKm(tourCumKm[tourIdx] || 0) + " km · 全程约 " + formatKm(tourTotalKm) + " km";
    if (bar) bar.style.width = Math.round(((tourIdx + 1) / tourList.length) * 100) + "%";
    card.hidden = false;
  }

  function tourGo(i) {
    if (!touring || !map || !tourList.length) return;
    if (tourTimer) {
      window.clearTimeout(tourTimer);
      tourTimer = 0;
    }
    const prevIdx = tourIdx;
    tourIdx = ((i % tourList.length) + tourList.length) % tourList.length;
    if (tourList.length > 1 && prevIdx === tourList.length - 1 && tourIdx === 0 && !tourCompleted) {
      tourCompleted = true;
      if (window.WFUI && window.WFUI.toast) {
        const title = currentContinent === "全部" ? "环球巡游完成" : currentContinent + "巡游完成";
        window.WFUI.toast(title + " · 全程约 " + formatKm(tourTotalKm) + " km");
      }
    }
    const lm = tourList[tourIdx];
    clearActive();
    activeId = lm.id;
    const item = markers[lm.id];
    if (item && item.el) item.el.classList.add("is-active");

    setTourRouteData("tourTrail", tourRouteFeatures(tourList, tourIdx));

    const narrow = narrowView();
    map.flyTo({
      center: [lm.lng, lm.lat],
      zoom: narrow ? 2.45 : 3.25,
      pitch: narrow ? 6 : 24,
      bearing: 0,
      duration: reduceMotion() ? 0 : TOUR_FLY_MS,
      essential: true
    });

    updateTourCard(lm);
    if (typeof onSelectCb === "function") onSelectCb(lm);
    tourTimer = window.setTimeout(function () {
      if (touring) tourGo(tourIdx + 1);
    }, TOUR_FLY_MS + TOUR_DWELL_MS);
  }

  function startTour() {
    if (!map || !inited || reduceMotion()) return false;
    if (touring) return true;
    tourList = tourCandidates();
    if (!tourList.length) return false;
    touring = true;
    tourCompleted = false;
    tourCumKm = tourCumulative(tourList);
    tourTotalKm = tourCumKm[tourCumKm.length - 1] || 0;
    setTourRouteData("tourPlan", tourRouteFeatures(tourList, tourList.length - 1));
    setTourRouteData("tourTrail", tourRouteEmpty());
    renderTourButton();
    tourGo(0);
    return true;
  }

  function stopTour() {
    if (!touring) return;
    touring = false;
    if (tourTimer) {
      window.clearTimeout(tourTimer);
      tourTimer = 0;
    }
    clearTourRoute();
    const card = document.getElementById("map3dTour");
    if (card) card.hidden = true;
    renderTourButton();
  }

  function nextTour() {
    if (!touring) return false;
    tourGo(tourIdx + 1);
    return true;
  }

  function isTouring() {
    return touring;
  }

  function getTour() {
    const lm = tourList[tourIdx] || null;
    return {
      active: touring,
      index: tourIdx,
      total: tourList.length,
      id: lm ? lm.id : null,
      name: lm ? lm.name : "",
      km: Math.round(tourCumKm[tourIdx] || 0),
      totalKm: Math.round(tourTotalKm || 0),
      trailLegs: touring && tourList.length > 1 ? Math.min(tourIdx, tourList.length - 1) : 0
    };
  }

  function getTourRoute() {
    const total = tourList.length;
    return {
      planLegs: touring && total > 1 ? total - 1 : 0,
      trailLegs: touring && total > 1 ? Math.min(tourIdx, total - 1) : 0,
      km: Math.round(tourCumKm[tourIdx] || 0),
      totalKm: Math.round(tourTotalKm || 0)
    };
  }

  function bindTourUi() {
    const btn = document.getElementById("mapTourBtn");
    if (btn && btn.getAttribute("data-wf-tour-bound") !== "1") {
      btn.setAttribute("data-wf-tour-bound", "1");
      btn.addEventListener("click", function () {
        if (touring) {
          stopTour();
          return;
        }
        if (!startTour()) {
          if (reduceMotion() && window.WFUI && window.WFUI.toast) {
            window.WFUI.toast("已开启减少动态效果，可继续自由探索地球");
          }
        }
      });
    }
    const next = document.getElementById("map3dTourNext");
    if (next && next.getAttribute("data-wf-tour-bound") !== "1") {
      next.setAttribute("data-wf-tour-bound", "1");
      next.addEventListener("click", function () {
        nextTour();
      });
    }
    const close = document.getElementById("map3dTourClose");
    if (close && close.getAttribute("data-wf-tour-bound") !== "1") {
      close.setAttribute("data-wf-tour-bound", "1");
      close.addEventListener("click", function () {
        stopTour();
      });
    }
  }

  function init(onSelect, onCustom, onFail) {
    const box = document.getElementById("map3d");
    if (inited) return true;
    if (!box || !isSupported()) return false;

    onSelectCb = onSelect;
    onFailCb = onFail;
    bindTourUi();
    renderTourButton();

    const view = homeView();
    try {
      map = new window.maplibregl.Map({
        container: box,
        style: buildStyle(),
        center: view.center,
        zoom: view.zoom,
        pitch: view.pitch,
        bearing: view.bearing,
        minZoom: 0.8,
        maxZoom: 11,
        maxPitch: 60,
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
        window.WFUI.toast("地球影像加载较慢，可切回平面地图");
      }
    });

    map.on("webglcontextlost", function (e) {
      if (e && e.preventDefault) e.preventDefault();
      if (typeof onFailCb === "function") onFailCb(new Error("webglcontextlost"));
    });

    (window.LANDMARKS || []).forEach(addLandmark);

    map.on("click", function () {
      if (map && map.scrollZoom && !map.scrollZoom.isEnabled()) map.scrollZoom.enable();
    });
    box.addEventListener("mouseleave", function () {
      if (map && map.scrollZoom && map.scrollZoom.isEnabled()) map.scrollZoom.disable();
    });
    box.addEventListener("pointerdown", function () {
      markInteract();
      if (touring) stopTour();
    }, { passive: true });
    box.addEventListener("wheel", function () {
      markInteract();
      if (touring) stopTour();
    }, { passive: true });
    box.addEventListener("touchstart", function () {
      markInteract();
      if (touring) stopTour();
    }, { passive: true });
    box.addEventListener("webglcontextlost", function (e) {
      e.preventDefault();
      if (typeof onFailCb === "function") onFailCb(new Error("webglcontextlost"));
    });

    map.once("style.load", function () {
      updateSun();
    });
    map.once("load", function () {
      if (map) {
        map.resize();
        updateSun();
      }
      setTimeout(collapseAttrib, 0);
      startOrbit();
    });
    map.on("resize", function () {
      setTimeout(collapseAttrib, 0);
    });

    sunTimer = window.setInterval(function () {
      updateSun();
    }, 60000);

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
    if (touring) stopTour();

    clearActive();
    activeId = id;

    const item = markers[id];
    if (item && item.el) item.el.classList.add("is-active");

    if (opts.fly !== false) {
      const narrow = narrowView();
      const targetZoom = Math.max(map.getZoom(), narrow ? 3.45 : 4.0);
      map.flyTo({
        center: [lm.lng, lm.lat],
        zoom: targetZoom,
        pitch: narrow ? 12 : 26,
        bearing: 0,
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
    if (touring) stopTour();
    opts = opts || {};
    currentContinent = continent;

    if (activeId && continent !== "全部") {
      const activeLm = (window.LANDMARKS || []).find(function (x) {
        return x.id === activeId;
      });
      if (!activeLm || activeLm.continent !== continent) {
        clearActive();
        activeId = null;
      }
    }

    applyFilter();

    const views = continentViews();
    const view = views[continent] || views["全部"];
    const duration = opts.instant || reduceMotion() ? 0 : 950;
    const cur = map.getCenter();
    const same =
      Math.abs(wrapLng(cur.lng - view.center[0])) < 0.01 &&
      Math.abs(cur.lat - view.center[1]) < 0.01 &&
      Math.abs(map.getZoom() - view.zoom) < 0.01 &&
      Math.abs(map.getPitch() - view.pitch) < 0.5 &&
      Math.abs(map.getBearing() - view.bearing) < 0.5;
    if (same) return;
    if (duration === 0 && map.jumpTo) {
      map.jumpTo({ center: view.center, zoom: view.zoom, pitch: view.pitch, bearing: view.bearing });
    } else {
      map.flyTo({
        center: view.center,
        zoom: view.zoom,
        pitch: view.pitch,
        bearing: view.bearing,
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
    if (touring) stopTour();
    clearActive();
    activeId = null;
    currentContinent = "全部";
    applyFilter();
    lastInteract = 0;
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

  function getSun() {
    const s = sunState || solar();
    return { lat: s.lat, lng: s.lng, decl: s.decl };
  }

  function isOrbiting() {
    return !!orbitRaf && orbitAllowed();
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
    getSun: getSun,
    isOrbiting: isOrbiting,
    startTour: startTour,
    stopTour: stopTour,
    nextTour: nextTour,
    isTouring: isTouring,
    getTour: getTour,
    getTourRoute: getTourRoute,
    isSupported: isSupported
  };
})();