/* ============================================================
   地图模块：WFMap2D
   ------------------------------------------------------------
   · Leaflet 深色世界地图 + 金色地标点 + 青色自定义地点
   · 大洲筛选（统一管理所有图层）
   · 打卡弹窗里的小地图选点器
   ============================================================ */
window.WFMap2D = (function () {
  let map = null;
  let onSelectCb = null;
  let onCustomCb = null;
  let currentContinent = "全部";

  const entries = []; // { layer, continent, kind, id }
  const markers = {}; // landmarkId -> layer

  // Esri 深色底图，无需 API Key；第二层是地名注记
  const TILE_BASE =
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}";
  const TILE_LABEL =
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}";
  const TILE_ATTR =
    'Tiles &copy; <a href="https://www.esri.com/">Esri</a> · OpenStreetMap contributors';

  function makeIcon(lm) {
    return L.divIcon({
      className: "pin-wrap",
      html:
        '<div class="pin" data-id="' + escapeHtml(lm.id) + '">' +
        '<span class="pin-pulse"></span>' +
        '<span class="pin-dot"></span>' +
        '<span class="pin-label">' + escapeHtml(lm.name) + "</span>" +
        "</div>",
      iconSize: [26, 26],
      iconAnchor: [13, 13]
    });
  }

  /* 瓦片加载失败提示（只提示一次，老秦 P2-16） */
  let tileWarned = false;
  function onTileError() {
    if (tileWarned) return;
    tileWarned = true;
    if (window.WFUI && window.WFUI.toast) window.WFUI.toast("地图底图加载失败，请检查网络后重试");
  }

  function makeCustomIcon(group) {
    return L.divIcon({
      className: "pin-wrap",
      html:
        '<div class="pin pin--custom" data-id="' + escapeHtml(group.key) + '">' +
        '<span class="pin-dot"></span>' +
        '<span class="pin-label">' + escapeHtml(group.name) + " · " + group.items.length + " 张</span>" +
        "</div>",
      iconSize: [22, 22],
      iconAnchor: [11, 11]
    });
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function init(onSelect, onCustom) {
    const box = document.getElementById("map");
    if (!box || typeof L === "undefined") return false;

    onSelectCb = onSelect;
    onCustomCb = onCustom;

    map = L.map(box, {
      zoomControl: false,
      minZoom: 2,
      maxZoom: 7,
      worldCopyJump: true,
      scrollWheelZoom: false,
      attributionControl: true
    });

    L.tileLayer(TILE_BASE, { attribution: TILE_ATTR, maxZoom: 16, minZoom: 2 }).on("tileerror", onTileError).addTo(map);
    L.tileLayer(TILE_LABEL, { maxZoom: 16, minZoom: 2, opacity: 0.9 }).on("tileerror", onTileError).addTo(map);

    L.control.zoom({ position: "bottomright" }).addTo(map);

    (window.LANDMARKS || []).forEach(function (lm) {
      const marker = L.marker([lm.lat, lm.lng], {
        icon: makeIcon(lm),
        title: lm.name + " · " + lm.country,
        riseOnHover: true
      }).addTo(map);

      marker.on("click", function () {
        select(lm.id, { fly: true });
      });

      markers[lm.id] = marker;
      entries.push({ layer: marker, continent: lm.continent, kind: "landmark", id: lm.id });
    });

    map.setView([24, 46], 2);

    // 避免地图抢走整页滚动：点击后才允许滚轮缩放
    map.on("click", function () {
      if (map.scrollWheelZoom) map.scrollWheelZoom.enable();
    });
    box.addEventListener("mouseleave", function () {
      if (map.scrollWheelZoom) map.scrollWheelZoom.disable();
    });

    return true;
  }

  /* 选中某个地标：高亮 + 飞过去 + 回调 */
  function select(id, opts) {
    opts = opts || {};
    const lm = (window.LANDMARKS || []).find(function (x) {
      return x.id === id;
    });
    if (!lm || !map) return;

    clearActive();

    const el = markers[id] && markers[id].getElement();
    if (el) {
      const pin = el.querySelector(".pin");
      if (pin) pin.classList.add("is-active");
    }

    if (opts.fly !== false) {
      const targetZoom = Math.max(map.getZoom(), 4);
      map.flyTo([lm.lat, lm.lng], targetZoom, { duration: 1.1, easeLinearity: 0.28 });
    }

    if (typeof onSelectCb === "function" && !opts.silent) onSelectCb(lm);
  }

  function clearActive() {
    document.querySelectorAll(".pin.is-active").forEach(function (pin) {
      pin.classList.remove("is-active");
    });
  }

  /* 自定义地点（按地点聚合后打点） */
  function setCustomPoints(groups, onClickCustom) {
    if (!map) return;

    // 先清掉旧的自定义点
    for (let i = entries.length - 1; i >= 0; i--) {
      if (entries[i].kind === "custom") {
        map.removeLayer(entries[i].layer);
        entries.splice(i, 1);
      }
    }

    (groups || []).forEach(function (group) {
      if (typeof group.lat !== "number" || typeof group.lng !== "number") return;

      const marker = L.marker([group.lat, group.lng], {
        icon: makeCustomIcon(group),
        title: group.name,
        riseOnHover: true
      });

      marker.on("click", function () {
        clearActive();
        const el = marker.getElement();
        if (el) {
          const pin = el.querySelector(".pin");
          if (pin) pin.classList.add("is-active");
        }
        if (typeof onClickCustom === "function") onClickCustom(group);
      });

      marker.addTo(map);
      entries.push({
        layer: marker,
        continent: group.continent || "其他",
        kind: "custom",
        id: group.key
      });
    });

    applyFilter();
    setCounts(lastCounts, groups || []);
  }

  /* 按大洲筛选（地标 + 自定义点统一处理） */
  function filterContinent(continent, opts) {
    if (!map) return;
    opts = opts || {};
    currentContinent = continent;
    applyFilter();

    const visible = entries
      .filter(function (e) {
        return map.hasLayer(e.layer);
      })
      .map(function (e) {
        return e.layer.getLatLng();
      });

    if (continent === "全部") {
      if (opts.instant) map.setView([24, 46], 2, { animate: false });
      else map.flyTo([24, 46], 2, { duration: 0.9 });
    } else if (visible.length) {
      const maxZoom = continent === "亚洲" ? 3 : 4;
      if (opts.instant) {
        map.fitBounds(L.latLngBounds(visible), { padding: [60, 60], maxZoom: maxZoom, animate: false });
      } else {
        map.flyToBounds(L.latLngBounds(visible), {
          padding: [60, 60],
          maxZoom: maxZoom,
          duration: 0.9
        });
      }
    }
  }

  function applyFilter() {
    entries.forEach(function (e) {
      const show = currentContinent === "全部" || e.continent === currentContinent;
      if (show) {
        if (!map.hasLayer(e.layer)) e.layer.addTo(map);
      } else if (map.hasLayer(e.layer)) {
        map.removeLayer(e.layer);
      }
    });
  }

  /* 坐标气泡里显示照片数 */
  let lastCounts = null;
  function setCounts(byLandmark, customGroups) {
    if (byLandmark) lastCounts = byLandmark;

    Object.keys(markers).forEach(function (id) {
      const el = markers[id].getElement();
      if (!el) return;
      const label = el.querySelector(".pin-label");
      if (!label) return;
      const n = (lastCounts && lastCounts[id]) || 0;
      const lm = (window.LANDMARKS || []).find(function (x) {
        return x.id === id;
      });
      label.textContent = lm ? lm.name + " · " + n + " 张" : n + " 张";
    });

    (customGroups || []).forEach(function (group) {
      const marker = entries.find(function (e) {
        return e.kind === "custom" && e.id === group.key;
      });
      if (!marker) return;
      const el = marker.layer.getElement();
      if (!el) return;
      const label = el.querySelector(".pin-label");
      if (label) label.textContent = group.name + " · " + group.items.length + " 张";
    });
  }

  function reset() {
    if (!map) return;
    clearActive();
    filterContinent("全部");
  }

  function getActive() {
    return null;
  }

  function refreshSize() {
    if (map) {
      setTimeout(function () {
        map.invalidateSize();
      }, 220);
    }
  }

  /* ================= 打卡弹窗里的小地图选点 ================= */
  let picker = null;
  let pickMarker = null;
  let picked = null;
  let pickCb = null;

  function initPicker(onPick) {
    const el = document.getElementById("pickerMap");
    if (!el || typeof L === "undefined") return;
    if (picker) {
      refreshPicker();
      return;
    }

    pickCb = onPick;

    picker = L.map(el, {
      zoomControl: true,
      scrollWheelZoom: false,
      minZoom: 2,
      maxZoom: 8,
      worldCopyJump: true,
      attributionControl: false
    }).setView([28, 90], 2);

    L.tileLayer(TILE_BASE, { maxZoom: 16 }).on("tileerror", onTileError).addTo(picker);

    picker.on("click", function (e) {
      picked = {
        lat: Number(e.latlng.lat.toFixed(4)),
        lng: Number(e.latlng.lng.toFixed(4))
      };
      if (pickMarker) {
        pickMarker.setLatLng(e.latlng);
      } else {
        pickMarker = L.marker(e.latlng, {
          icon: L.divIcon({
            className: "pin-wrap",
            html: '<div class="pin pin--pick"><span class="pin-dot"></span><span class="pin-label">就这里</span></div>',
            iconSize: [24, 24],
            iconAnchor: [12, 12]
          })
        }).addTo(picker);
      }
      if (typeof pickCb === "function") pickCb(picked);
    });

    refreshPicker();
  }

  function refreshPicker() {
    if (!picker) return;
    setTimeout(function () {
      picker.invalidateSize();
    }, 240);
  }

  function clearPick() {
    picked = null;
    if (pickMarker) {
      picker.removeLayer(pickMarker);
      pickMarker = null;
    }
  }

  function getPick() {
    return picked;
  }

  return {
    init: init,
    select: select,
    filterContinent: filterContinent,
    setCustomPoints: setCustomPoints,
    setCounts: setCounts,
    reset: reset,
    getActive: getActive,
    refreshSize: refreshSize,
    initPicker: initPicker,
    refreshPicker: refreshPicker,
    clearPick: clearPick,
    getPick: getPick
  };
})();
