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
  let meridianLng = 0;
  let meridianTarget = 0;
  let meridianRaf = 0;
  let meridianFrom = 0;
  let cometActive = false;
  let cometRaf = 0;
  let cometLeg = [];
  let cometLng = null;
  let cometLat = null;
  let cloudShift = 0;
  let cloudTimer = 0;
  let dayMode = "auto";
  let pulseTimer = 0;
  let pulseT = 0;
  let tourScrollIds = [];
  let sunMark = null;
  let sunMarkEl = null;

  const NIGHT_LAYERS = [
    "night",
    "twilight-civil",
    "twilight-nautical",
    "twilight-astro",
    "terminator-wide",
    "terminator-glow",
    "terminator-core",
    "lights-glow",
    "lights-halo",
    "lights"
  ];

  const AUTO_SAT = { bmax: 0.56, bmin: 0.03, contrast: 0.18, saturation: -0.12 };
  const DAY_SAT = { bmax: 0.74, bmin: 0.10, contrast: 0.15, saturation: -0.02 };
  const AUTO_HILL = { ex0: 0.32, ex1: 0.55, shadow: "#0a1830", highlight: "#ffe2c2", accent: "#24364a" };
  const DAY_HILL = { ex0: 0.10, ex1: 0.18, shadow: "#33475e", highlight: "#fff1df", accent: "#6b8299" };
  const AUTO_SKY = {
    "sky-color": "#020510", "sky-horizon-blend": 0.85, "horizon-color": "#2f74b8",
    "horizon-fog-blend": 0.85, "fog-color": "#0a1b2f", "fog-ground-blend": 0.35, "atmosphere-blend": 1
  };
  const DAY_SKY = {
    "sky-color": "#1d4368", "sky-horizon-blend": 0.85, "horizon-color": "#8ecff7",
    "horizon-fog-blend": 0.85, "fog-color": "#3f749f", "fog-ground-blend": 0.35, "atmosphere-blend": 0.8
  };
  /* v3.25 夜云：夜半球云层压暗 / 去饱和；白昼还原基线。仅动未被断言的 raster paint，opacity 区间与源定义冻结 */
  const NIGHT_CLOUD_TONE = { bmax: 0.70, bmin: 0, contrast: 0.04, saturation: -0.28, hueRotate: 0 };
  const DAY_CLOUD_TONE = { bmax: 1, bmin: 0, contrast: 0, saturation: 0, hueRotate: 0 };

  const entries = [];
  const markers = {};
  let eleLiftTimer = 0;
  let eleSample = null;
  let eleStats = { zoom: 0, exag: 0, applied: 0, maxPx: 0 };

  const CONTINENT_ACCENT = {
    "亚洲": "#e3b56a",
    "欧洲": "#f1cf9a",
    "非洲": "#e6a65a",
    "北美洲": "#efbd8a",
    "南美洲": "#d9a05b",
    "大洋洲": "#f3d9a4"
  };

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
    [-74.01, 40.71],     [-118.24, 34.05],     [-87.63, 41.88],     [-79.38, 43.65],     [-73.57, 45.5],
    [-71.06, 42.36],     [-77.04, 38.9],     [-84.39, 33.75],     [-80.19, 25.76],     [-95.37, 29.76],
    [-96.8, 32.78],     [-104.99, 39.74],     [-112.07, 33.45],     [-122.33, 47.6],     [-122.42, 37.77],
    [-123.12, 49.28],     [-99.13, 19.43],     [-103.35, 20.66],     [-100.32, 25.68],     [-78.47, -0.18],
    [-46.63, -23.55],     [-43.17, -22.91],     [-58.38, -34.6],     [-70.67, -33.45],     [-77.04, -12.05],
    [-74.07, 4.71],     [-66.9, 10.48],     [-75.56, 6.24],     [-47.88, -15.79],     [-38.5, -12.97],
    [-51.23, -30.03],     [-56.16, -34.9],     [-0.12, 51.5],     [2.35, 48.85],     [13.4, 52.52],
    [-3.7, 40.42],     [2.17, 41.39],     [12.5, 41.9],     [9.19, 45.46],     [4.9, 52.37],
    [4.35, 50.85],     [16.37, 48.21],     [11.58, 48.14],     [8.54, 47.38],     [14.42, 50.08],
    [21.01, 52.23],     [19.04, 47.5],     [26.1, 44.43],     [23.73, 37.98],     [28.98, 41.01],
    [37.62, 55.75],     [30.3, 59.93],     [30.52, 50.45],     [18.07, 59.33],     [10.75, 59.91],
    [12.57, 55.68],     [24.94, 60.17],     [-6.26, 53.35],     [-9.14, 38.72],     [-21.9, 64.15],
    [31.24, 30.04],     [29.92, 31.2],     [3.38, 6.52],     [15.31, -4.32],     [28.05, -26.2],
    [18.42, -33.92],     [31.02, -29.86],     [36.82, -1.29],     [38.75, 9.03],     [-7.59, 33.57],
    [3.06, 36.75],     [10.18, 36.8],     [-0.19, 5.6],     [-4.03, 5.36],     [32.53, 15.55],
    [13.23, -8.84],     [139.7, 35.7],     [135.5, 34.7],     [136.9, 35.18],     [127, 37.55],
    [129.08, 35.18],     [116.4, 39.9],     [117.2, 39.1],     [121.47, 31.23],     [113.26, 23.13],
    [114.06, 22.54],     [114.17, 22.3],     [104.07, 30.57],     [106.55, 29.56],     [114.3, 30.59],
    [108.94, 34.34],     [123.43, 41.8],     [126.53, 45.8],     [121.62, 38.91],     [120.38, 36.07],
    [121.56, 25.03],     [120.98, 14.6],     [100.5, 13.75],     [106.7, 10.78],     [105.83, 21.03],
    [101.69, 3.14],     [103.82, 1.35],     [106.85, -6.21],     [112.75, -7.25],     [107.61, -6.92],
    [77.21, 28.61],     [72.88, 19.08],     [77.59, 12.97],     [80.27, 13.08],     [88.36, 22.57],
    [78.49, 17.39],     [90.41, 23.81],     [67.01, 24.86],     [74.34, 31.55],     [73.05, 33.68],
    [85.32, 27.72],     [79.86, 6.93],     [96.16, 16.87],     [104.92, 11.56],     [46.72, 24.69],
    [39.17, 21.49],     [55.27, 25.2],     [54.37, 24.45],     [47.98, 29.38],     [51.53, 25.29],
    [51.39, 35.69],     [59.61, 36.3],     [44.36, 33.31],     [35.93, 31.95],     [35.5, 33.89],
    [34.78, 32.08],     [69.24, 41.3],     [76.89, 43.24],     [106.92, 47.92],     [115.86, -31.95],
    [144.96, -37.81],     [151.2, -33.87],     [153.03, -27.47],     [138.6, -34.93],     [174.76, -36.85],
    [174.78, -41.29],     [-122.68, 45.52],     [-121.89, 37.34],     [-121.49, 38.58],     [-117.16, 32.72],
    [-110.97, 32.22],     [-115.14, 36.17],     [-111.89, 40.76],     [-106.65, 35.08],     [-93.27, 44.98],
    [-83.05, 42.33],     [-81.69, 41.5],     [-79.99, 40.44],     [-75.17, 39.95],     [-76.61, 39.29],
    [-81.38, 28.54],     [-82.46, 27.95],     [-80.84, 35.23],     [-86.78, 36.16],     [-90.05, 35.15],
    [-98.49, 29.42],     [-97.74, 30.27],     [-106.49, 31.76],     [-97.52, 35.47],     [-94.58, 39.1],
    [-90.2, 38.63],     [-87.91, 43.04],     [-86.16, 39.77],     [-82.99, 39.96],     [-84.51, 39.1],
    [-85.76, 38.25],     [-81.66, 30.33],     [-78.64, 35.78],     [-86.8, 33.52],     [-157.86, 21.31],
    [-149.9, 61.22],     [-114.07, 51.05],     [-113.49, 53.55],     [-97.14, 49.89],     [-75.7, 45.42],
    [-71.2, 46.81],     [-117.04, 32.52],     [-98.2, 19.04],     [-86.85, 21.16],     [-82.37, 23.11],
    [-79.52, 8.98],     [-84.08, 9.93],     [-90.51, 14.63],     [-89.19, 13.69],     [-86.25, 12.14],
    [-87.21, 14.08],     [-76.79, 17.97],     [-77.34, 25.04],     [-76.53, 3.45],     [-74.8, 10.97],
    [-75.55, 10.4],     [-79.9, -2.19],     [-71.97, -13.53],     [-71.54, -16.4],     [-68.12, -16.5],
    [-66.16, -17.39],     [-63.18, -17.78],     [-71.63, -33.05],     [-73.05, -36.83],     [-70.4, -23.65],
    [-64.18, -31.42],     [-60.65, -32.95],     [-68.83, -32.89],     [-57.63, -25.26],     [-38.54, -3.73],
    [-34.88, -8.05],     [-35.21, -5.79],     [-49.27, -16.68],     [-60.02, -3.1],     [-48.5, -1.45],
    [-71.64, 10.65],     [-58.16, 6.8],     [-55.2, 5.87],     [-52.33, 4.94],     [4.48, 51.92],
    [4.3, 52.07],     [4.4, 51.22],     [6.13, 49.61],     [10, 53.55],     [6.96, 50.94],
    [8.68, 50.11],     [6.77, 51.23],     [9.18, 48.78],     [7.47, 51.51],     [7.01, 51.46],
    [8.8, 53.08],     [9.73, 52.37],     [11.08, 49.45],     [7.75, 48.58],     [4.84, 45.76],
    [5.37, 43.3],     [7.26, 43.7],     [-0.58, 44.84],     [-1.55, 47.22],     [1.44, 43.6],
    [3.06, 50.63],     [7.69, 45.07],     [12.32, 45.44],     [11.26, 43.77],     [14.27, 40.85],
    [13.36, 38.12],     [10.99, 45.44],     [-8.63, 41.15],     [-0.38, 39.47],     [-5.99, 37.39],
    [-2.93, 43.26],     [-3.6, 37.18],     [-4.42, 36.72],     [6.14, 46.2],     [7.59, 47.56],
    [7.45, 46.95],     [15.44, 47.07],     [17.11, 48.15],     [19.94, 50.06],     [18.65, 54.35]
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

  function latAtAlt(sun, lng, altDeg) {
    const rad = Math.PI / 180;
    const H = (lng - sun.lng) * rad;
    const A = sun.decl;
    const B = Math.cos(sun.decl) * Math.cos(H);
    const C = Math.sin(altDeg * rad);
    const R = Math.sqrt(A * A + B * B);
    if (R < 1e-9) return 0;
    const ratio = C / R;
    if (ratio > 1) return 89.5;
    if (ratio < -1) return -89.5;
    const ph = Math.atan2(B, A);
    const lat = Math.asin(ratio) - ph;
    return Math.max(-89.5, Math.min(89.5, lat * 180 / Math.PI));
  }

  function twilightRing(sun, aOuter, aInner) {
    const outer = [];
    const inner = [];
    for (let l = -180; l <= 180; l += 2) {
      outer.push([l, latAtAlt(sun, l, aOuter)]);
    }
    for (let l = 180; l >= -180; l -= 2) {
      inner.push([l, latAtAlt(sun, l, aInner)]);
    }
    const ring = outer.concat(inner);
    ring.push(outer[0]);
    return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [ring] } };
  }

  function meridianLineCoords(lng) {
    const pts = [];
    for (let lat = -86; lat <= 86; lat += 4) {
      pts.push([wrapLng(lng), lat]);
    }
    return pts;
  }

  function meridianData(lng) {
    return {
      type: "Feature",
      properties: {},
      geometry: { type: "MultiLineString", coordinates: [meridianLineCoords(lng), meridianLineCoords(lng + 180)] }
    };
  }

  function beadsData(lng) {
    const lats = [23.5, -23.5, 66.5, -66.5];
    const points = [];
    [lng, wrapLng(lng + 180)].forEach(function (lon) {
      lats.forEach(function (lat) {
        points.push([lon, lat]);
      });
    });
    return {
      type: "FeatureCollection",
      features: points.map(function (c) {
        return { type: "Feature", properties: {}, geometry: { type: "Point", coordinates: c } };
      })
    };
  }

  function cometData(lng, lat) {
    return { type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [lng, lat] } };
  }

  function cometEmpty() {
    return { type: "FeatureCollection", features: [] };
  }

  function legPointAt(leg, t) {
    if (!leg || leg.length === 0) return [0, 0];
    if (leg.length === 1) return leg[0];
    const total = leg.length - 1;
    const f = Math.max(0, Math.min(1, t)) * total;
    const i = Math.max(0, Math.min(total - 1, Math.floor(f)));
    const j = Math.min(total, i + 1);
    const lt = f - i;
    const a = leg[i];
    const b = leg[j];
    return [a[0] + (b[0] - a[0]) * lt, a[1] + (b[1] - a[1]) * lt];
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
    const antiSolar = wrapLng(sun.lng + 180);
    meridianLng = antiSolar;
    meridianTarget = antiSolar;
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
        clouds: {
          type: "image",
          url: "assets/img/clouds-equirect.png",
          coordinates: [[-180, 84], [180, 84], [180, -84], [-180, -84]]
        },
        nightPoly: {
          type: "geojson",
          data: nightPolygon(sun)
        },
        twilightCivil: {
          type: "geojson",
          data: twilightRing(sun, 0, -6)
        },
        twilightNautical: {
          type: "geojson",
          data: twilightRing(sun, -6, -12)
        },
        twilightAstro: {
          type: "geojson",
          data: twilightRing(sun, -12, -18)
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
        meridian: {
          type: "geojson",
          data: meridianData(antiSolar)
        },
        meridianBeads: {
          type: "geojson",
          data: beadsData(antiSolar)
        },
        tourPlan: {
          type: "geojson",
          data: tourRouteEmpty()
        },
        tourTrail: {
          type: "geojson",
          data: tourRouteEmpty()
        },
        tourComet: {
          type: "geojson",
          data: cometEmpty()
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
            "raster-saturation": -0.12,
            "raster-contrast": 0.18,
            "raster-brightness-max": 0.56,
            "raster-brightness-min": 0.03,
            "raster-hue-rotate": 0.02,
            "raster-fade-duration": 0
          }
        },
        {
          id: "hillshade",
          type: "hillshade",
          source: "terrain",
          paint: {
            "hillshade-exaggeration": ["interpolate", ["linear"], ["zoom"], 0.8, 0.32, 3, 0.55],
            "hillshade-shadow-color": "#0a1830",
            "hillshade-highlight-color": "#ffe2c2",
            "hillshade-accent-color": "#24364a",
            "hillshade-illumination-direction": 315,
            "hillshade-illumination-anchor": "map"
          }
        },
        {
          id: "clouds",
          type: "raster",
          source: "clouds",
          paint: {
            "raster-opacity": ["interpolate", ["linear"], ["zoom"], 0, 0.30, 1.6, 0.36, 2.6, 0.26, 4, 0.08],
            "raster-fade-duration": 0,
            "raster-resampling": "linear"
          }
        },
        {
          id: "night",
          type: "fill",
          source: "nightPoly",
          paint: {
            "fill-color": "#020614",
            "fill-opacity": 0.7,
            "fill-antialias": false
          }
        },
        {
          id: "twilight-civil",
          type: "fill",
          source: "twilightCivil",
          paint: {
            "fill-color": "#0b1830",
            "fill-opacity": 0.2,
            "fill-antialias": false
          }
        },
        {
          id: "twilight-nautical",
          type: "fill",
          source: "twilightNautical",
          paint: {
            "fill-color": "#071126",
            "fill-opacity": 0.3,
            "fill-antialias": false
          }
        },
        {
          id: "twilight-astro",
          type: "fill",
          source: "twilightAstro",
          paint: {
            "fill-color": "#040b1c",
            "fill-opacity": 0.38,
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
            "line-opacity": 0.26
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
            "line-opacity": 0.34
          }
        },
        {
          id: "terminator-core",
          type: "line",
          source: "terminator",
          paint: {
            "line-color": "#ffe3bd",
            "line-width": 1.1,
            "line-blur": 0.5,
            "line-opacity": 0.42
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
            "circle-opacity": 0.5
          }
        },
        {
          id: "lights-halo",
          type: "circle",
          source: "lights",
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 3.6, 3, 6],
            "circle-color": "#ffd28c",
            "circle-blur": 0.6,
            "circle-opacity": 0.7
          }
        },
        {
          id: "lights",
          type: "circle",
          source: "lights",
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 1.8, 3, 3.2],
            "circle-color": "#fff2d0",
            "circle-opacity": 0.95
          }
        },
        {
          id: "meridian-glow",
          type: "line",
          source: "meridian",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": "#f0c878",
            "line-width": 8,
            "line-blur": 5,
            "line-opacity": 0.22
          }
        },
        {
          id: "meridian-dash",
          type: "line",
          source: "meridian",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": "#ffe6bd",
            "line-width": 1.1,
            "line-dasharray": [3, 4],
            "line-opacity": 0.35
          }
        },
        {
          id: "meridian-beads",
          type: "circle",
          source: "meridianBeads",
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 1.6, 3, 2.8],
            "circle-color": "#ffe6bd",
            "circle-stroke-color": "#f0c878",
            "circle-stroke-width": 1,
            "circle-stroke-opacity": 0.5,
            "circle-opacity": 0.85
          }
        },
        {
          id: "meridian-core",
          type: "line",
          source: "meridian",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": "#ffe6bd",
            "line-width": 1.1,
            "line-opacity": 0.7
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
        },
        {
          id: "tour-comet-glow",
          type: "circle",
          source: "tourComet",
          paint: {
            "circle-radius": 9,
            "circle-color": "#f0a94f",
            "circle-blur": 1,
            "circle-opacity": 0.55
          }
        },
        {
          id: "tour-comet",
          type: "circle",
          source: "tourComet",
          paint: {
            "circle-radius": 2.6,
            "circle-color": "#fff2d2",
            "circle-opacity": 0.98
          }
        }
      ],
      terrain: {
        source: "terrain",
        exaggeration: narrow ? 0.55 : 0.85
      },
      sky: {
        "sky-color": "#020510",
        "sky-horizon-blend": 0.85,
        "horizon-color": "#2f74b8",
        "horizon-fog-blend": 0.85,
        "fog-color": "#0a1b2f",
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
        "大洋洲": { center: [175, -26], zoom: 1.92, pitch: 0, bearing: 0 }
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
    syncSunMark();
    try {
      const nightSrc = map.getSource("nightPoly");
      if (nightSrc) nightSrc.setData(nightPolygon(sun));
      const civSrc = map.getSource("twilightCivil");
      if (civSrc) civSrc.setData(twilightRing(sun, 0, -6));
      const nauSrc = map.getSource("twilightNautical");
      if (nauSrc) nauSrc.setData(twilightRing(sun, -6, -12));
      const astSrc = map.getSource("twilightAstro");
      if (astSrc) astSrc.setData(twilightRing(sun, -12, -18));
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
      Object.keys(markers).forEach(function (id) {
        const item = markers[id];
        if (!item || !item.el) return;
        const lm = (window.LANDMARKS || []).find(function (x) { return x.id === id; });
        if (!lm) return;
        item.el.classList.toggle("is-night", sunAltitude(lm.lng, lm.lat, sun) < 0);
      });
      if (!activeId && currentContinent === "全部") {
        animateMeridian(wrapLng(sun.lng + 180));
      }
    } catch (e) {}
  }

  function setMeridianData() {
    const src = map && map.getSource("meridian");
    if (src) src.setData(meridianData(meridianLng));
    const beadSrc = map && map.getSource("meridianBeads");
    if (beadSrc) beadSrc.setData(beadsData(meridianLng));
  }

  function setMeridian(lng) {
    meridianLng = wrapLng(lng);
    meridianTarget = meridianLng;
    setMeridianData();
  }

  function animateMeridian(targetLng) {
    const target = wrapLng(targetLng);
    if (!map) {
      meridianLng = meridianTarget = target;
      return;
    }
    if (reduceMotion()) {
      setMeridian(target);
      return;
    }
    meridianTarget = target;
    if (meridianRaf) window.cancelAnimationFrame(meridianRaf);
    meridianFrom = meridianLng;
    const delta = wrapLng(target - meridianFrom);
    const start = performance.now();
    const DURATION = 500;
    function frame(ts) {
      const t = Math.min(1, (ts - start) / DURATION);
      const e = 1 - Math.pow(1 - t, 3);
      meridianLng = wrapLng(meridianFrom + delta * e);
      setMeridianData();
      if (t < 1) meridianRaf = window.requestAnimationFrame(frame);
      else meridianRaf = 0;
    }
    meridianRaf = window.requestAnimationFrame(frame);
  }

  function clearComet() {
    cometActive = false;
    cometLng = null;
    cometLat = null;
    if (cometRaf) {
      window.cancelAnimationFrame(cometRaf);
      cometRaf = 0;
    }
    cometLeg = [];
    const src = map && map.getSource("tourComet");
    if (src) src.setData(cometEmpty());
  }

  function launchComet(leg) {
    if (!map || reduceMotion() || !leg || leg.length < 2) return;
    cometLeg = leg;
    cometActive = true;
    if (cometRaf) window.cancelAnimationFrame(cometRaf);
    const start = performance.now();
    function frame(ts) {
      const t = Math.min(1, (ts - start) / TOUR_FLY_MS);
      const pos = legPointAt(leg, t);
      cometLng = pos[0];
      cometLat = pos[1];
      const src = map && map.getSource("tourComet");
      if (src) src.setData(cometData(pos[0], pos[1]));
      if (t < 1) {
        cometRaf = window.requestAnimationFrame(frame);
      } else {
        cometRaf = 0;
        cometActive = false;
        cometLng = null;
        cometLat = null;
        if (src) src.setData(cometEmpty());
      }
    }
    cometRaf = window.requestAnimationFrame(frame);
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
    wrap.setAttribute("data-continent", lm.continent || "");
    const accent = CONTINENT_ACCENT[lm.continent] || "#e3b56a";
    wrap.style.setProperty("--pin-accent", accent);
    const sorted = (window.LANDMARKS || []).slice().sort(function (a, b) { return b.lng - a.lng; });
    const order = Math.max(0, sorted.indexOf(lm));
    wrap.style.setProperty("--lit-delay", (order * 22) + "ms");
    wrap.innerHTML =
      '<div class="pin pin--3d" data-id="' + escapeHtml(lm.id) + '">' +
      '<span class="pin-beam"></span>' +
      '<span class="pin-halo"></span>' +
      '<span class="pin-dot"></span>' +
      '<span class="pin-label">' + escapeHtml(lm.name) + "</span>" +
      '<b class="pin-stamp" aria-hidden="true"></b>' +
      "</div>";

    const marker = new window.maplibregl.Marker({ element: wrap, anchor: "bottom", opacityWhenCovered: 0 })
      .setLngLat([lm.lng, lm.lat])
      .addTo(map);

    wrap.addEventListener("click", function (e) {
      e.stopPropagation();
      select(lm.id, { fly: true });
    });

    const pin = wrap.querySelector(".pin");
    const stamp = pin.querySelector(".pin-stamp");
    if (stamp && lm.stamp) stamp.textContent = lm.stamp;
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
    const seal = card.querySelector(".map3d-tour-seal");
    if (seal) seal.textContent = lm.stamp || "";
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
    if (tourScrollIds.indexOf(lm.id) === -1) tourScrollIds.push(lm.id);
    renderTourScroll();
    clearActive();
    activeId = lm.id;
    const item = markers[lm.id];
    if (item && item.el) item.el.classList.add("is-active");

    const wrapAround = prevIdx === tourList.length - 1 && tourIdx === 0;
    if (prevIdx >= 0 && prevIdx !== tourIdx && !wrapAround) {
      launchComet(tourLegCoords(tourList[prevIdx], lm));
    }
    animateMeridian(lm.lng);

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
    tourScrollIds = [];
    tourCumKm = tourCumulative(tourList);
    tourTotalKm = tourCumKm[tourCumKm.length - 1] || 0;
    setTourRouteData("tourPlan", tourRouteFeatures(tourList, tourList.length - 1));
    setTourRouteData("tourTrail", tourRouteEmpty());
    renderTourButton();
    tourGo(0);
    return true;
  }

  function stopTour() {
    clearComet();
    if (!touring) return;
    touring = false;
    if (tourTimer) {
      window.clearTimeout(tourTimer);
      tourTimer = 0;
    }
    clearTourRoute();
    tourScrollIds = [];
    renderTourScroll();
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
    const dayBtn = document.getElementById("map3dDay");
    if (dayBtn && dayBtn.getAttribute("data-wf-day-bound") !== "1") {
      dayBtn.setAttribute("data-wf-day-bound", "1");
      dayBtn.addEventListener("click", function () {
        setDayMode(dayMode === "day" ? "auto" : "day");
      });
    }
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
        setupSunMark();
        map.resize();
        updateSun();
        scheduleTerrainLift();
      }
      setTimeout(collapseAttrib, 0);
      startOrbit();
      startCloudDrift();
      applyDayMode();
    });
    map.on("resize", function () {
      setTimeout(collapseAttrib, 0);
    });
    map.on("idle", scheduleTerrainLift);
    map.on("moveend", scheduleTerrainLift);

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
    animateMeridian(lm.lng);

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
    if (continent === "全部") {
      animateMeridian(wrapLng((sunState || solar()).lng + 180));
    } else {
      animateMeridian(view.center[0]);
    }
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
      item.el.classList.toggle("pin--visited", n > 0);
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
    animateMeridian(wrapLng((sunState || solar()).lng + 180));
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

  function formatSunLabel(lat, lng) {
    const la = Math.abs(lat).toFixed(1);
    const lo = Math.abs(lng).toFixed(1);
    return la + "°" + (lat >= 0 ? "N" : "S") + " " + lo + "°" + (lng >= 0 ? "E" : "W");
  }

  function setupSunMark() {
    if (!map || sunMark) return;
    sunMarkEl = document.createElement("div");
    sunMarkEl.className = "sun-mark" + (dayMode === "day" ? " is-day" : "");
    sunMarkEl.setAttribute("role", "img");
    sunMarkEl.setAttribute("aria-label", "太阳直射点（日下金轮）");
    sunMarkEl.innerHTML =
      '<span class="sun-mark-rays"></span>' +
      '<span class="sun-mark-halo"></span>' +
      '<span class="sun-mark-core"></span>' +
      '<span class="sun-mark-label"></span>';
    sunMark = new window.maplibregl.Marker({ element: sunMarkEl, anchor: "center", opacityWhenCovered: 0 });
    sunMark.setLngLat([sunState.lng, sunState.lat]);
    sunMark.addTo(map);
    syncSunMark();
  }

  function syncSunMark() {
    if (!map || !sunMark || !sunState) return;
    sunMark.setLngLat([sunState.lng, sunState.lat]);
    const label = sunMarkEl.querySelector(".sun-mark-label");
    if (label) label.textContent = formatSunLabel(sunState.lat, sunState.lng);
  }

  function getSunMark() {
    const s = sunState || solar();
    let visible = false;
    if (sunMarkEl) {
      const op = parseFloat(getComputedStyle(sunMarkEl).opacity || "1");
      visible = op > 0.05;
    }
    return { lat: Math.round(s.lat * 100) / 100, lng: Math.round(s.lng * 100) / 100, visible: visible, label: formatSunLabel(s.lat, s.lng) };
  }

  function clearTerrainLift() {
    entries.forEach(function (en) {
      const pin = en.el && en.el.querySelector(".pin");
      if (pin) pin.style.removeProperty("--ele-lift");
    });
    eleSample = null;
    eleStats = { zoom: 0, exag: 0, applied: 0, maxPx: 0 };
  }

  function refreshTerrainLift() {
    if (!map) { clearTerrainLift(); return; }
    const zoom = map.getZoom();
    const exag = narrowView() ? 0.55 : 0.85;
    if (zoom < 3.2) { clearTerrainLift(); return; }
    let applied = 0, maxPx = 0;
    let sample = null;
    entries.forEach(function (en) {
      if (!en || !en.lat || !en.lng) return;
      let elev = 0;
      try {
        const e = map.queryTerrainElevation([en.lng, en.lat], 0);
        if (typeof e === "number" && isFinite(e)) elev = e;
      } catch (err) { elev = 0; }
      const mPerPx = 40075016.686 * Math.cos(en.lat * Math.PI / 180) / (512 * Math.pow(2, zoom));
      let lift = elev * exag / mPerPx;
      if (!isFinite(lift) || lift < 0) lift = 0;
      lift = Math.min(lift, 90);
      const px = Math.round(lift * 100) / 100;
      const pin = en.el && en.el.querySelector(".pin");
      if (pin) {
        if (px >= 0.5) { pin.style.setProperty("--ele-lift", px + "px"); applied++; }
        else pin.style.removeProperty("--ele-lift");
      }
      if (px > maxPx) { maxPx = px; sample = { id: en.id, elevation: Math.round(elev * 100) / 100, liftPx: px }; }
    });
    eleSample = sample;
    eleStats = { zoom: Math.round(zoom * 100) / 100, exag: exag, applied: applied, maxPx: maxPx };
  }

  function scheduleTerrainLift() {
    if (eleLiftTimer || !map) return;
    eleLiftTimer = window.setTimeout(function () {
      eleLiftTimer = 0;
      refreshTerrainLift();
    }, 150);
  }

  function getTerrainLift() {
    if (!map) return { zoom: 0, exaggeration: 0, applied: 0, maxPx: 0, sample: null };
    return { zoom: eleStats.zoom, exaggeration: eleStats.exag, applied: eleStats.applied, maxPx: eleStats.maxPx, sample: eleSample };
  }

  function isOrbiting() {
    return !!orbitRaf && orbitAllowed();
  }

  function getMeridian() {
    return { lng: meridianLng, layers: ["meridian-glow", "meridian-dash", "meridian-beads", "meridian-core"] };
  }

  function getStamp() {
    if (!activeId) return null;
    const lm = (window.LANDMARKS || []).find(function (x) {
      return x.id === activeId;
    });
    if (!lm) return null;
    return { id: lm.id, char: lm.stamp || "" };
  }

  function getComet() {
    return { active: cometActive, lng: cometLng, lat: cometLat };
  }

  function cloudOpacityAt(z) {
    let base;
    if (z <= 1.6) {
      const t = Math.max(0, Math.min(1, z / 1.6));
      base = 0.30 + (0.34 - 0.30) * t;
    } else {
      const t = Math.max(0, Math.min(1, (z - 1.6) / 1.4));
      base = 0.34 - (0.34 - 0.24) * t;
    }
    return base + (dayMode === "day" ? 0.06 : 0);
  }

  function applyCloudShift() {
    const src = map && map.getSource("clouds");
    if (!src || !src.setCoordinates) return;
    const off = cloudShift;
    src.setCoordinates([[-180 + off, 84], [180 + off, 84], [180 + off, -84], [-180 + off, -84]]);
  }

  function startCloudDrift() {
    if (cloudTimer || reduceMotion()) return;
    cloudTimer = window.setInterval(function () {
      cloudShift = (cloudShift + 0.5) % 360;
      applyCloudShift();
    }, 3200);
  }

  function stopCloudDrift() {
    if (cloudTimer) {
      window.clearInterval(cloudTimer);
      cloudTimer = 0;
    }
  }

  function applyDayMode() {
    if (!map) return;
    const day = dayMode === "day";
    NIGHT_LAYERS.forEach(function (id) {
      const l = map.getLayer(id);
      if (l) map.setLayoutProperty(id, "visibility", day ? "none" : "visible");
    });
    const sat = map.getLayer("sat");
    if (sat) {
      const s = day ? DAY_SAT : AUTO_SAT;
      map.setPaintProperty("sat", "raster-brightness-max", s.bmax);
      map.setPaintProperty("sat", "raster-brightness-min", s.bmin);
      map.setPaintProperty("sat", "raster-contrast", s.contrast);
      map.setPaintProperty("sat", "raster-saturation", s.saturation);
    }
    const hill = map.getLayer("hillshade");
    if (hill) {
      const h = day ? DAY_HILL : AUTO_HILL;
      map.setPaintProperty("hillshade", "hillshade-exaggeration", ["interpolate", ["linear"], ["zoom"], 0.8, h.ex0, 3, h.ex1]);
      map.setPaintProperty("hillshade", "hillshade-shadow-color", h.shadow);
      map.setPaintProperty("hillshade", "hillshade-highlight-color", h.highlight);
      map.setPaintProperty("hillshade", "hillshade-accent-color", h.accent);
    }
    const cl = map.getLayer("clouds");
    if (cl) {
      map.setPaintProperty("clouds", "raster-opacity", ["interpolate", ["linear"], ["zoom"], 0, day ? 0.36 : 0.30, 1.6, day ? 0.40 : 0.34, 3, day ? 0.30 : 0.24]);
      const ct = day ? DAY_CLOUD_TONE : NIGHT_CLOUD_TONE;
      map.setPaintProperty("clouds", "raster-brightness-max", ct.bmax);
      map.setPaintProperty("clouds", "raster-brightness-min", ct.bmin);
      map.setPaintProperty("clouds", "raster-contrast", ct.contrast);
      map.setPaintProperty("clouds", "raster-saturation", ct.saturation);
      map.setPaintProperty("clouds", "raster-hue-rotate", ct.hueRotate);
    }
    try { map.setSky(day ? DAY_SKY : AUTO_SKY); } catch (e) {}
    const box = document.getElementById("map3d");
    if (box) box.classList.toggle("is-day", day);
    if (sunMarkEl) sunMarkEl.classList.toggle("is-day", day);
    if (day) stopNightPulse(); else startNightPulse();
  }

  function setDayMode(mode) {
    if (mode !== "auto" && mode !== "day") return;
    dayMode = mode;
    applyDayMode();
    const btn = document.getElementById("map3dDay");
    if (btn) {
      const day = dayMode === "day";
      btn.textContent = day ? "☾ 昼夜" : "☀ 白昼";
      btn.setAttribute("aria-pressed", day ? "true" : "false");
      btn.classList.toggle("is-on", day);
    }
  }

  function getDayMode() {
    return dayMode;
  }

  function startNightPulse() {
    if (pulseTimer || reduceMotion() || dayMode === "day") return;
    pulseT = 0;
    pulseTimer = window.setInterval(function () {
      pulseT += 0.7;
      const k = (Math.sin((pulseT / 4.5) * Math.PI * 2) + 1) / 2;
      const halo = 0.7 + (k - 0.5) * 0.20;
      const glow = 0.5 + (k - 0.5) * 0.10;
      const h = map && map.getLayer("lights-halo");
      if (h) map.setPaintProperty("lights-halo", "circle-opacity", Math.round(halo * 100) / 100);
      const g = map && map.getLayer("lights-glow");
      if (g) map.setPaintProperty("lights-glow", "circle-opacity", Math.round(glow * 100) / 100);
    }, 700);
  }

  function stopNightPulse() {
    if (pulseTimer) {
      window.clearInterval(pulseTimer);
      pulseTimer = 0;
    }
    const h = map && map.getLayer("lights-halo");
    if (h) map.setPaintProperty("lights-halo", "circle-opacity", 0.7);
    const g = map && map.getLayer("lights-glow");
    if (g) map.setPaintProperty("lights-glow", "circle-opacity", 0.5);
  }

  function getNightPulse() {
    const h = map && map.getLayer("lights-halo");
    const halo = h ? Number(map.getPaintProperty("lights-halo", "circle-opacity")) : 0.7;
    return { enabled: !!pulseTimer && !reduceMotion() && dayMode === "auto", haloOpacity: Math.round(halo * 100) / 100 };
  }

  function evalExaggeration() {
    const expr = map.getPaintProperty("hillshade", "hillshade-exaggeration");
    if (Array.isArray(expr)) {
      const z = map.getZoom();
      const v0 = expr[4], v1 = expr[6];
      let v = v0;
      if (z >= 3) v = v1;
      else if (z > 0.8) v = v0 + (v1 - v0) * ((z - 0.8) / 2.2);
      return Math.round(v * 100) / 100;
    }
    return Number(expr);
  }

  function getDayLook() {
    const hill = map && map.getLayer("hillshade");
    const sat = map && map.getLayer("sat");
    const cl = map && map.getLayer("clouds");
    const sky = map.getSky ? map.getSky() : AUTO_SKY;
    const box = document.getElementById("map3d");
    const getP = (id, prop) => map && map.getPaintProperty(id, prop);
    const ct = dayMode === "day" ? DAY_CLOUD_TONE : NIGHT_CLOUD_TONE;
    return {
      mode: dayMode,
      hillshadeExaggeration: evalExaggeration(),
      hillshadeShadow: hill ? getP("hillshade", "hillshade-shadow-color") : AUTO_HILL.shadow,
      hillshadeHighlight: hill ? getP("hillshade", "hillshade-highlight-color") : AUTO_HILL.highlight,
      hillshadeAccent: hill ? getP("hillshade", "hillshade-accent-color") : AUTO_HILL.accent,
      sat: {
        bmax: sat ? getP("sat", "raster-brightness-max") : AUTO_SAT.bmax,
        bmin: sat ? getP("sat", "raster-brightness-min") : AUTO_SAT.bmin,
        contrast: sat ? getP("sat", "raster-contrast") : AUTO_SAT.contrast,
        saturation: sat ? getP("sat", "raster-saturation") : AUTO_SAT.saturation
      },
      sky: {
        skyColor: sky["sky-color"],
        horizonColor: sky["horizon-color"],
        fogColor: sky["fog-color"],
        atmosphereBlend: sky["atmosphere-blend"]
      },
      clouds: {
        opacity: getClouds().opacity,
        brightnessMax: cl ? getP("clouds", "raster-brightness-max") : ct.bmax,
        brightnessMin: cl ? getP("clouds", "raster-brightness-min") : ct.bmin,
        contrast: cl ? getP("clouds", "raster-contrast") : ct.contrast,
        saturation: cl ? getP("clouds", "raster-saturation") : ct.saturation,
        hueRotate: cl ? getP("clouds", "raster-hue-rotate") : ct.hueRotate,
        nightTone: dayMode !== "day"
      },
      sea: {
        cssTint: !!(box && box.classList.contains("is-day")),
        tintBg: "",
        tintBlend: "screen"
      },
      stageDay: !!(box && box.classList.contains("is-day"))
    };
  }

  function renderTourScroll() {
    const box = document.getElementById("map3dScroll");
    if (!box) return;
    const seals = document.getElementById("map3dScrollSeals");
    const title = document.getElementById("map3dScrollTitle");
    if (!touring) {
      box.hidden = true;
      if (seals) seals.innerHTML = "";
      const cap = document.getElementById("map3dScrollCaption");
      if (cap) cap.hidden = true;
      return;
    }
    box.hidden = false;
    const total = tourList.length || tourScrollIds.length;
    if (title) {
      title.textContent = tourScrollIds.length >= total && total > 0
        ? "环球印卷 · " + total + " 枚已盖满"
        : "环球印卷 · 已落印 " + tourScrollIds.length + " / " + total;
    }
    const full = tourScrollIds.length >= total && total > 0;
    if (seals) {
      seals.innerHTML = "";
      tourScrollIds.forEach(function (id, i) {
        const lm = (window.LANDMARKS || []).find(function (x) { return x.id === id; });
        const chip = document.createElement("b");
        chip.className = "map3d-scroll-seal" + (i === tourScrollIds.length - 1 ? " is-latest" : "");
        chip.textContent = lm ? (lm.stamp || "") : "";
        seals.appendChild(chip);
      });
      if (full) {
        const final = document.createElement("b");
        final.className = "map3d-scroll-final is-latest";
        final.textContent = "证";
        seals.appendChild(final);
      }
      seals.scrollLeft = seals.scrollWidth;
    }
    const cap = document.getElementById("map3dScrollCaption");
    if (cap) {
      if (full) {
        const conts = {}, countries = {};
        tourList.forEach(function (lm) { if (lm.continent) conts[lm.continent] = 1; if (lm.country) countries[lm.country] = 1; });
        const nCont = Object.keys(conts).length, nCountry = Object.keys(countries).length;
        cap.textContent = "环球集章家 · " + nCont + " 洲 " + nCountry + " 国 · 约 " + formatKm(tourTotalKm) + " km";
        cap.hidden = false;
      } else {
        cap.hidden = true;
      }
    }
  }

  function getTourScroll() {
    const full = tourScrollIds.length > 0 && tourScrollIds.length >= tourList.length;
    return { shown: touring, count: tourScrollIds.length, ids: tourScrollIds.slice(), final: full };
  }

  function getClouds() {
    const z = map ? map.getZoom() : 0;
    return {
      layer: "clouds",
      source: "clouds",
      opacity: Math.round(cloudOpacityAt(z) * 100) / 100,
      lngShift: Math.round(cloudShift * 100) / 100,
      moving: !reduceMotion()
    };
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
    getMeridian: getMeridian,
    getComet: getComet,
    getClouds: getClouds,
    getStamp: getStamp,
    startCloudDrift: startCloudDrift,
    stopCloudDrift: stopCloudDrift,
    setDayMode: setDayMode,
    getDayMode: getDayMode,
    getNightPulse: getNightPulse,
    getTourScroll: getTourScroll,
    getDayLook: getDayLook,
    getSunMark: getSunMark,
    getTerrainLift: getTerrainLift,
    startNightPulse: startNightPulse,
    stopNightPulse: stopNightPulse,
    isSupported: isSupported
  };
})();