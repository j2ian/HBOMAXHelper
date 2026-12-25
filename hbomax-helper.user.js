// ==UserScript==
// @name         HBO MAX Helper
// @namespace    http://tampermonkey.net/
// @version      1.5.1
// @description  螢幕不變暗 + 音量增益 + 下一集 + 雙語字幕 + 設定面板
// @author       im102
// @match        *://*.max.com/*
// @match        *://*.hbomax.com/*
// @match        https://play.hbomax.com/*
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @connect      cf.asia.prd.media.max.com
// @connect      gcp.asia.prd.media.max.com
// @connect      akm.asia.prd.media.max.com
// @connect      max.com
// @run-at       document-start
// @license MIT
// ==/UserScript==

(function () {
  "use strict";

  // ══════════════════════════════════════════════════════════
  // A. 設定儲存
  // ══════════════════════════════════════════════════════════
  const DEFAULTS = {
    boost: 1.0,
    zhSize: 28,
    enSize: 22,
    zhColor: "#ffffff",
    enColor: "#eeeeee",
    zhBg: "#000000",
    enBg: "#000000",
    zhBgAlpha: 0,
    enBgAlpha: 0,
    subBottom: 5,
    primaryLang: "",
    secondaryLang: "",
  };

  const cfg = {
    boost: load("boost", DEFAULTS.boost),
    zhSize: load("zhSize", DEFAULTS.zhSize),
    enSize: load("enSize", DEFAULTS.enSize),
    zhColor: load("zhColor", DEFAULTS.zhColor),
    enColor: load("enColor", DEFAULTS.enColor),
    zhBg: load("zhBg", DEFAULTS.zhBg),
    enBg: load("enBg", DEFAULTS.enBg),
    zhBgAlpha: load("zhBgAlpha", DEFAULTS.zhBgAlpha),
    enBgAlpha: load("enBgAlpha", DEFAULTS.enBgAlpha),
    subBottom: load("subBottom", DEFAULTS.subBottom),
    primaryLang: load("primaryLang", DEFAULTS.primaryLang),
    secondaryLang: load("secondaryLang", DEFAULTS.secondaryLang),
  };

  function hexAlphaToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function save(key, val) {
    cfg[key] = val;
    localStorage.setItem("hbo_helper_" + key, JSON.stringify(val));
  }

  function load(key, def) {
    try {
      const v = localStorage.getItem("hbo_helper_" + key);
      return v !== null ? JSON.parse(v) : def;
    } catch {
      return def;
    }
  }

  // 暴露給 Console 使用：輸入 window.hboResetSettings() 清除所有設定
  // 腳本在油猴沙箱內執行，要掛在 unsafeWindow 上 Console 才叫得到
  unsafeWindow.hboResetSettings = () => {
    Object.keys(DEFAULTS).forEach((k) =>
      localStorage.removeItem("hbo_helper_" + k),
    );
    console.log("[HBO Helper] 設定已清除，請重新整頁");
  };

  // ══════════════════════════════════════════════════════════
  // B. 螢幕不變暗修正
  // ══════════════════════════════════════════════════════════
  const style = document.createElement("style");
  style.innerHTML = `
    div[class*="Gradient"],
    div[class*="Overlay"],
    div[data-testid*="gradient"],
    div[data-testid*="overlay"],
    div[class*="StyledProtection"] {
      background: none !important;
      background-color: transparent !important;
      box-shadow: none !important;
      filter: none !important;
      backdrop-filter: none !important;
      opacity: 1 !important;
    }
    div[class*="StyledProtection"]::before,
    div[class*="StyledProtection"]::after { display: none !important; }
    :root {
      --interactivity-gradient: none !important;
      --player-overlay-background: transparent !important;
    }
    [class*="RowContainer-Fuse-Web-Play"],
    [class*="CaptionWindow-Fuse-Web-Play"] { display: none !important; }

    /* 設定面板樣式 */
    #hbo-settings-panel {
      position: absolute;
      bottom: 56px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(18, 18, 18, 0.97);
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 8px;
      padding: 16px;
      width: 240px;
      color: #fff;
      font-size: 13px;
      font-family: sans-serif;
      z-index: 99998;
      box-shadow: 0 4px 24px rgba(0,0,0,0.6);
      pointer-events: all !important;
    }
    #hbo-settings-panel.hidden { display: none !important; }
    .hbo-cfg-section {
      border-bottom: 1px solid rgba(255,255,255,0.08);
      padding-bottom: 12px;
      margin-bottom: 12px;
    }
    .hbo-cfg-section:last-child { border-bottom: none; margin-bottom: 0; padding-bottom: 0; }
    .hbo-cfg-label {
      color: rgba(255,255,255,0.5);
      font-size: 10px;
      letter-spacing: 1px;
      text-transform: uppercase;
      margin-bottom: 8px;
    }
    .hbo-cfg-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 6px;
      gap: 8px;
    }
    .hbo-cfg-row:last-child { margin-bottom: 0; }
    .hbo-cfg-row span { font-size: 12px; color: rgba(255,255,255,0.8); flex-shrink: 0; }
    .hbo-cfg-row input[type=range] {
      flex: 1;
      accent-color: #a9dc76;
      cursor: pointer;
      height: 3px;
    }
    .hbo-cfg-row input[type=color] {
      width: 28px;
      height: 22px;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      padding: 0;
      background: none;
    }
    .hbo-cfg-val {
      min-width: 32px;
      text-align: right;
      font-size: 12px;
      color: #a9dc76;
      font-weight: 600;
    }
    .hbo-cfg-row select {
      min-width: 0; /* 允許縮得比最長的語言名稱窄，避免撐出面板 */
      text-overflow: ellipsis;
    }
    .hbo-cfg-row select option {
      background: #222;
      color: #fff;
    }
  `;
  (document.head || document.documentElement).appendChild(style);

  // ══════════════════════════════════════════════════════════
  // C. 播放器工具列 UI
  // ══════════════════════════════════════════════════════════
  let audioContext, gainNode;
  let currentVideoEl = null;
  const HELPER_GROUP_ID = "hbo-helper-group";

  const ICON_NEXT = `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>`;
  const ICON_SETTINGS = `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M19.14,12.94c0.04-0.3,0.06-0.61,0.06-0.94c0-0.32-0.02-0.64-0.07-0.94l2.03-1.58c0.18-0.14,0.23-0.41,0.12-0.61 l-1.92-3.32c-0.12-0.22-0.37-0.29-0.59-0.22l-2.39,0.96c-0.5-0.38-1.03-0.7-1.62-0.94L14.4,2.81c-0.04-0.24-0.24-0.41-0.48-0.41 h-3.84c-0.24,0-0.43,0.17-0.47,0.41L9.25,5.35C8.66,5.59,8.12,5.92,7.63,6.29L5.24,5.33c-0.22-0.08-0.47,0-0.59,0.22L2.74,8.87 C2.62,9.08,2.66,9.34,2.86,9.48l2.03,1.58C4.84,11.36,4.8,11.69,4.8,12s0.02,0.64,0.07,0.94l-2.03,1.58 c-0.18,0.14-0.23,0.41-0.12,0.61l1.92,3.32c0.12,0.22,0.37,0.29,0.59,0.22l2.39-0.96c0.5,0.38,1.03,0.7,1.62,0.94l0.36,2.54 c0.05,0.24,0.24,0.41,0.48,0.41h3.84c0.24,0,0.44-0.17,0.47-0.41l0.36-2.54c0.59-0.24,1.13-0.56,1.62-0.94l2.39,0.96 c0.22,0.08,0.47,0,0.59-0.22l1.92-3.32c0.12-0.22,0.07-0.47-0.12-0.61L19.14,12.94z M12,15.6c-1.98,0-3.6-1.62-3.6-3.6 s1.62-3.6,3.6-3.6s3.6,1.62,3.6,3.6S13.98,15.6,12,15.6z"/></svg>`;

  function createSettingsPanel() {
    const panel = document.createElement("div");
    panel.id = "hbo-settings-panel";
    panel.classList.add("hidden");

    panel.innerHTML = `
      <div class="hbo-cfg-section">
        <div class="hbo-cfg-label">字幕語言</div>
        <div class="hbo-cfg-row">
          <span>主字幕</span>
          <select id="hbo-primary-lang" style="flex:1;background:#222;color:#fff;border:1px solid rgba(255,255,255,0.15);border-radius:4px;padding:2px 4px;font-size:12px;cursor:pointer;">
            <option value="">-- 建立中 --</option>
          </select>
        </div>
        <div class="hbo-cfg-row">
          <span>副字幕</span>
          <select id="hbo-secondary-lang" style="flex:1;background:#222;color:#fff;border:1px solid rgba(255,255,255,0.15);border-radius:4px;padding:2px 4px;font-size:12px;cursor:pointer;">
            <option value="">-- 建立中 --</option>
          </select>
        </div>
      </div>
      <div class="hbo-cfg-section">
        <div class="hbo-cfg-label">音量增益</div>
        <div class="hbo-cfg-row">
          <span>增益</span>
          <input type="range" id="hbo-boost-slider" min="1" max="5" step="0.1" value="${cfg.boost}">
          <span class="hbo-cfg-val" id="hbo-boost-val">${cfg.boost.toFixed(1)}x</span>
        </div>
      </div>
      <div class="hbo-cfg-section">
        <div class="hbo-cfg-label">中文字幕</div>
        <div class="hbo-cfg-row">
          <span>大小</span>
          <input type="range" id="hbo-zh-size" min="14" max="48" step="1" value="${cfg.zhSize}">
          <span class="hbo-cfg-val" id="hbo-zh-size-val">${cfg.zhSize}px</span>
        </div>
        <div class="hbo-cfg-row">
          <span>顏色</span>
          <input type="color" id="hbo-zh-color" value="${cfg.zhColor}">
        </div>
        <div class="hbo-cfg-row">
          <span>底色</span>
          <input type="color" id="hbo-zh-bg" value="${cfg.zhBg}">
          <input type="range" id="hbo-zh-bg-alpha" min="0" max="1" step="0.05" value="${cfg.zhBgAlpha}" style="flex:1;">
          <span class="hbo-cfg-val" id="hbo-zh-bg-alpha-val">${Math.round(cfg.zhBgAlpha * 100)}%</span>
        </div>
      </div>
      <div class="hbo-cfg-section">
        <div class="hbo-cfg-label">英文字幕</div>
        <div class="hbo-cfg-row">
          <span>大小</span>
          <input type="range" id="hbo-en-size" min="14" max="48" step="1" value="${cfg.enSize}">
          <span class="hbo-cfg-val" id="hbo-en-size-val">${cfg.enSize}px</span>
        </div>
        <div class="hbo-cfg-row">
          <span>顏色</span>
          <input type="color" id="hbo-en-color" value="${cfg.enColor}">
        </div>
        <div class="hbo-cfg-row">
          <span>底色</span>
          <input type="color" id="hbo-en-bg" value="${cfg.enBg}">
          <input type="range" id="hbo-en-bg-alpha" min="0" max="1" step="0.05" value="${cfg.enBgAlpha}" style="flex:1;">
          <span class="hbo-cfg-val" id="hbo-en-bg-alpha-val">${Math.round(cfg.enBgAlpha * 100)}%</span>
        </div>
      </div>
      <div class="hbo-cfg-section">
        <div class="hbo-cfg-label">字幕位置</div>
        <div class="hbo-cfg-row">
          <span>高度</span>
          <input type="range" id="hbo-sub-bottom" min="2" max="30" step="1" value="${cfg.subBottom}">
          <span class="hbo-cfg-val" id="hbo-sub-bottom-val">${cfg.subBottom}%</span>
        </div>
      </div>
    `;

    // 事件綁定（在 panel 加入 DOM 後執行）
    setTimeout(() => {
      updateLangSelects(); // 工具列重建時，把語言清單填回去
      const boostSlider = document.getElementById("hbo-boost-slider");
      const boostVal = document.getElementById("hbo-boost-val");
      const zhSize = document.getElementById("hbo-zh-size");
      const zhSizeVal = document.getElementById("hbo-zh-size-val");
      const zhColor = document.getElementById("hbo-zh-color");
      const enSize = document.getElementById("hbo-en-size");
      const enSizeVal = document.getElementById("hbo-en-size-val");
      const enColor = document.getElementById("hbo-en-color");
      const subBottom = document.getElementById("hbo-sub-bottom");
      const subBottomVal = document.getElementById("hbo-sub-bottom-val");

      const primarySel = document.getElementById("hbo-primary-lang");
      const secondarySel = document.getElementById("hbo-secondary-lang");

      primarySel?.addEventListener("change", (e) => {
        save("primaryLang", e.target.value);
        if (activeManifest) loadDualSub();
      });

      secondarySel?.addEventListener("change", (e) => {
        save("secondaryLang", e.target.value);
        if (activeManifest) loadDualSub();
      });

      boostSlider?.addEventListener("input", (e) => {
        const v = parseFloat(e.target.value);
        save("boost", v);
        boostVal.textContent = v.toFixed(1) + "x";
        const vid = document.querySelector("video");
        if (vid && !audioContext) initAudio(vid);
        if (gainNode) gainNode.gain.value = v;
      });

      zhSize?.addEventListener("input", (e) => {
        const v = parseInt(e.target.value);
        save("zhSize", v);
        zhSizeVal.textContent = v + "px";
        applySubStyle();
      });

      zhColor?.addEventListener("input", (e) => {
        save("zhColor", e.target.value);
        applySubStyle();
      });

      enSize?.addEventListener("input", (e) => {
        const v = parseInt(e.target.value);
        save("enSize", v);
        enSizeVal.textContent = v + "px";
        applySubStyle();
      });

      enColor?.addEventListener("input", (e) => {
        save("enColor", e.target.value);
        applySubStyle();
      });

      const zhBg = document.getElementById("hbo-zh-bg");
      const enBg = document.getElementById("hbo-en-bg");
      const zhBgAlpha = document.getElementById("hbo-zh-bg-alpha");
      const enBgAlpha = document.getElementById("hbo-en-bg-alpha");
      const zhBgAlphaVal = document.getElementById("hbo-zh-bg-alpha-val");
      const enBgAlphaVal = document.getElementById("hbo-en-bg-alpha-val");

      zhBg?.addEventListener("input", (e) => {
        save("zhBg", e.target.value);
        applySubStyle();
      });

      enBg?.addEventListener("input", (e) => {
        save("enBg", e.target.value);
        applySubStyle();
      });

      zhBgAlpha?.addEventListener("input", (e) => {
        const v = parseFloat(e.target.value);
        save("zhBgAlpha", v);
        zhBgAlphaVal.textContent = Math.round(v * 100) + "%";
        applySubStyle();
      });

      enBgAlpha?.addEventListener("input", (e) => {
        const v = parseFloat(e.target.value);
        save("enBgAlpha", v);
        enBgAlphaVal.textContent = Math.round(v * 100) + "%";
        applySubStyle();
      });

      subBottom?.addEventListener("input", (e) => {
        const v = parseInt(e.target.value);
        save("subBottom", v);
        subBottomVal.textContent = v + "%";
        _lastControlsVisible = true; // 控制列可見時也不讓 rAF 覆蓋
        const el = document.getElementById("dual-sub-overlay");
        if (el) el.style.bottom = v + "%";
      });
    }, 0);

    return panel;
  }

  function createGroupUI() {
    const group = document.createElement("div");
    group.id = HELPER_GROUP_ID;
    group.style.cssText = `
      display: inline-flex !important;
      align-items: center !important;
      height: 48px !important;
      vertical-align: middle !important;
      flex-shrink: 0 !important;
      position: relative !important;
    `;

    const btnStyle = `all: unset !important; display: flex !important; align-items: center !important; justify-content: center !important; cursor: pointer !important; height: 24px !important; padding: 12px !important; opacity: 0.7 !important; transition: opacity 167ms, scale 167ms; color: #fff !important;`;

    // 下一集按鈕
    const nextBtn = document.createElement("div");
    nextBtn.style.cssText = btnStyle;
    nextBtn.innerHTML = ICON_NEXT;
    nextBtn.title = "下一集";
    nextBtn.onclick = (e) => {
      e.stopPropagation();
      const v = document.querySelector("video");
      if (v) v.currentTime = v.duration - 1.5;
    };
    nextBtn.onmouseenter = () => {
      nextBtn.style.opacity = "1";
      nextBtn.style.scale = "1.1";
    };
    nextBtn.onmouseleave = () => {
      nextBtn.style.opacity = "0.7";
      nextBtn.style.scale = "1";
    };

    // 設定按鈕
    const settingsBtn = document.createElement("div");
    settingsBtn.style.cssText = btnStyle;
    settingsBtn.innerHTML = ICON_SETTINGS;
    settingsBtn.title = "字幕與音量設定";
    settingsBtn.onmouseenter = () => {
      settingsBtn.style.opacity = "1";
      settingsBtn.style.scale = "1.1";
    };
    settingsBtn.onmouseleave = () => {
      settingsBtn.style.opacity = "0.7";
      settingsBtn.style.scale = "1";
    };

    // 設定面板
    const panel = createSettingsPanel();
    group.appendChild(panel);

    let panelOpen = false;
    settingsBtn.onclick = (e) => {
      e.stopPropagation();
      panelOpen = !panelOpen;
      if (panelOpen) updateLangSelects();
      panel.classList.toggle("hidden", !panelOpen);
      settingsBtn.style.opacity = panelOpen ? "1" : "0.7";
    };

    // 點擊外部關閉
    document.addEventListener(
      "click",
      (e) => {
        if (panelOpen && !group.contains(e.target)) {
          panelOpen = false;
          panel.classList.add("hidden");
          settingsBtn.style.opacity = "0.7";
        }
      },
      true,
    );

    group.appendChild(nextBtn);
    group.appendChild(settingsBtn);
    return group;
  }

  function initAudio(video) {
    if (!video) return;
    // video 換了就重新初始化
    if (audioContext && video === currentVideoEl) return;
    try {
      // 關閉舊的
      if (audioContext) audioContext.close().catch(() => {});
      audioContext = null;
      gainNode = null;
      currentVideoEl = video;
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      gainNode = audioContext.createGain();
      const source = audioContext.createMediaElementSource(video);
      source.connect(gainNode);
      gainNode.connect(audioContext.destination);
      gainNode.gain.value = cfg.boost;
    } catch (e) {
      console.error(e);
    }
  }

  // 第一次互動時初始化 audio（瀏覽器限制需要互動才能建立 AudioContext）
  // 只要 video 出現就嘗試初始化 audio，不等 mousedown
  function tryInitAudio() {
    const vid = document.querySelector("video");
    if (vid && !audioContext) {
      initAudio(vid);
      return true;
    }
    return false;
  }

  // 每秒嘗試，直到成功
  const audioInitTimer = setInterval(() => {
    if (tryInitAudio()) clearInterval(audioInitTimer);
  }, 1000);

  window.addEventListener(
    "mousedown",
    () => {
      tryInitAudio();
      if (audioContext && audioContext.state === "suspended") {
        audioContext.resume().then(() => {
          if (gainNode) gainNode.gain.value = cfg.boost;
        });
      }
    },
    { once: false },
  );

  function syncToolbar() {
    const vol = document.querySelector('[data-testid="volume-container"]');
    if (!vol?.parentElement) return;
    const parent = vol.parentElement;
    const existing = document.getElementById(HELPER_GROUP_ID);
    if (!existing || existing.nextSibling !== vol) {
      if (existing) existing.remove();
      parent.insertBefore(createGroupUI(), vol);
    }
  }

  // ══════════════════════════════════════════════════════════
  // D. 雙語字幕
  // ══════════════════════════════════════════════════════════
  // ── 字幕狀態 ─────────────────────────────────────────────
  let primaryCues = [];
  let secondaryCues = [];
  let subOverlay = null;
  let currentPath = location.pathname;

  // 目前影片的字幕資料：{ duration, tracks: Map<key, { lang, cc, segments: [url] }> }
  // key 跟播放器選單的 testid 一致，例如 'zh-Hant-TW-subtitles'、'en-US-closedcaptions'
  let activeManifest = null;
  let loadToken = 0;
  const seenMpdUrls = []; // 依出現順序，最新的在最後
  const manifestCache = new Map(); // url -> manifest
  const manifestFails = new Map(); // url -> 失敗次數
  const hookedVideos = new WeakSet();

  function findCue(cues, t) {
    let lo = 0,
      hi = cues.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const c = cues[mid];
      if (t < c.start) hi = mid - 1;
      else if (t > c.end) lo = mid + 1;
      else return c;
    }
    return null;
  }

  function applySubStyle() {
    const zhEl = document.getElementById("ds-zh");
    const enEl = document.getElementById("ds-en");
    if (zhEl) {
      zhEl.style.fontSize = cfg.zhSize + "px";
      zhEl.style.color = cfg.zhColor;
      zhEl.style.backgroundColor = hexAlphaToRgba(cfg.zhBg, cfg.zhBgAlpha);
    }
    if (enEl) {
      enEl.style.fontSize = cfg.enSize + "px";
      enEl.style.color = cfg.enColor;
      enEl.style.backgroundColor = hexAlphaToRgba(cfg.enBg, cfg.enBgAlpha);
    }
  }

  function resetSubtitleState() {
    loadToken++; // 讓還在下載的舊字幕作廢
    activeManifest = null;
    primaryCues = [];
    secondaryCues = [];
    subOverlay = null;
    document.getElementById("dual-sub-overlay")?.remove();
    updateLangSelects();
  }

  // ── 收集播放清單 (.mpd) 網址 ─────────────────────────────
  // 用 PerformanceObserver 旁聽，不攔截 XHR/fetch，也不受網址參數影響
  function watchManifests() {
    new PerformanceObserver((list) => {
      for (const { name } of list.getEntries()) {
        if (!name.split("?")[0].endsWith(".mpd")) continue;
        const i = seenMpdUrls.indexOf(name);
        if (i !== -1) seenMpdUrls.splice(i, 1);
        seenMpdUrls.push(name);
      }
    }).observe({ type: "resource", buffered: true });
  }

  // 'PT1H2M3.5S' -> 秒
  function parseDuration(s) {
    const m = /^PT(?:([\d.]+)H)?(?:([\d.]+)M)?(?:([\d.]+)S)?$/.exec(s || "");
    return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
  }

  function parseManifest(xml, mpdUrl) {
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    const kids = (el, tag) =>
      Array.from(el?.children || []).filter((c) => c.localName === tag);
    const withBase = (el, base) => {
      const b = kids(el, "BaseURL")[0]?.textContent.trim();
      return b ? new URL(b, base).href : base;
    };
    const mpd = doc.documentElement;
    const mpdBase = withBase(mpd, mpdUrl);
    const tracks = new Map();
    let total = 0;

    for (const period of kids(mpd, "Period")) {
      const periodDur = parseDuration(period.getAttribute("duration"));
      const periodBase = withBase(period, mpdBase);
      total += periodDur;

      for (const set of kids(period, "AdaptationSet")) {
        const rep = kids(set, "Representation")[0];
        const mime =
          set.getAttribute("mimeType") || rep?.getAttribute("mimeType");
        if (!rep || mime !== "text/vtt") continue;
        const role = kids(set, "Role")[0]?.getAttribute("value") || "subtitle";
        if (role.startsWith("forced")) continue; // 只含外語片段的強制字幕，不列入

        const tpl =
          kids(rep, "SegmentTemplate")[0] || kids(set, "SegmentTemplate")[0];
        const media = tpl?.getAttribute("media");
        if (!media) continue;

        const timeline = kids(tpl, "SegmentTimeline")[0];
        const segDur =
          +tpl.getAttribute("duration") / (+tpl.getAttribute("timescale") || 1);
        let count = 1;
        if (timeline) {
          count = kids(timeline, "S").reduce(
            (n, s) => n + 1 + Math.max(0, +s.getAttribute("r") || 0),
            0,
          );
        } else if (segDur) {
          count = Math.ceil(periodDur / segDur);
        }

        const lang = set.getAttribute("lang") || "und";
        const cc = role === "caption";
        const key = `${lang}-${cc ? "closedcaptions" : "subtitles"}`;
        if (!tracks.has(key)) tracks.set(key, { lang, cc, segments: [] });
        const segments = tracks.get(key).segments;
        const base = withBase(rep, withBase(set, periodBase));
        const first = +(tpl.getAttribute("startNumber") || 1);
        for (let n = first; n < first + count; n++) {
          const path = media
            .replaceAll("$RepresentationID$", rep.getAttribute("id"))
            .replace(/\$Number(?:%0(\d+)d)?\$/g, (_, w) =>
              String(n).padStart(+w || 0, "0"),
            );
          const url = new URL(path, base).href;
          if (!segments.includes(url)) segments.push(url);
        }
      }
    }
    const duration =
      parseDuration(mpd.getAttribute("mediaPresentationDuration")) || total;
    return { duration, tracks };
  }

  async function getManifest(url) {
    if (manifestCache.has(url)) return manifestCache.get(url);
    if ((manifestFails.get(url) || 0) >= 3) return null;
    try {
      const m = parseManifest(await fetchText(url), url);
      manifestCache.set(url, m);
      return m;
    } catch (e) {
      manifestFails.set(url, (manifestFails.get(url) || 0) + 1);
      console.warn("[DualSub] 播放清單讀取失敗:", e);
      return null;
    }
  }

  // ── 每秒檢查：替目前影片找到對應的播放清單 ───────────────
  // 用影片長度比對，避免拿到預告片或上一集的字幕
  let syncing = false;
  async function syncSubtitles() {
    if (syncing) return;
    if (location.pathname !== currentPath) {
      currentPath = location.pathname;
      resetSubtitleState();
    }
    if (!location.pathname.includes("/video/watch/")) return;
    const video = document.querySelector("video");
    if (!video || !Number.isFinite(video.duration)) return;

    createSubOverlay();
    hookVideo(video);

    const matches = (m) =>
      m && m.tracks.size > 0 && Math.abs(m.duration - video.duration) < 2;
    if (matches(activeManifest)) return;

    syncing = true;
    try {
      const path = currentPath;
      for (const url of [...seenMpdUrls].reverse()) {
        const m = await getManifest(url);
        if (location.pathname !== path) return;
        if (!matches(m)) continue;
        activeManifest = m;
        console.log(`[DualSub] 找到 ${m.tracks.size} 種字幕`);
        updateLangSelects();
        loadDualSub();
        return;
      }
    } finally {
      syncing = false;
    }
  }

  // ── 下載字幕 ─────────────────────────────────────────────
  async function fetchText(url) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error("HTTP " + r.status);
      return await r.text();
    } catch {
      // 網頁直接抓不到時，改走油猴
      return new Promise((resolve, reject) => {
        GM_xmlhttpRequest({
          method: "GET",
          url,
          onload: (r) =>
            r.status === 200
              ? resolve(r.responseText)
              : reject(new Error("HTTP " + r.status)),
          onerror: () => reject(new Error("連線失敗")),
        });
      });
    }
  }

  async function loadCues(key) {
    const track = activeManifest?.tracks.get(key);
    if (!track) return [];
    const parts = await Promise.all(
      track.segments.map((u) =>
        fetchText(u)
          .then(parseVtt)
          .catch((e) => {
            console.warn("[DualSub] 字幕分段下載失敗:", key, e);
            return [];
          }),
      ),
    );
    return parts.flat().sort((a, b) => a.start - b.start);
  }

  async function loadDualSub() {
    const token = ++loadToken;
    primaryCues = [];
    secondaryCues = [];
    renderSubs();
    const [p, s] = await Promise.all([
      loadCues(cfg.primaryLang),
      loadCues(cfg.secondaryLang),
    ]);
    if (token !== loadToken) return; // 期間又換了語言或影片
    primaryCues = p;
    secondaryCues = s;
    console.log(`[DualSub] 已載入 — 主:${p.length} 句 副:${s.length} 句`);
    renderSubs();
  }

  function parseVtt(text) {
    const cues = [];
    const blocks = text.replace(/\r\n?/g, "\n").split("\n\n");
    for (const block of blocks) {
      const lines = block.trim().split("\n");
      const timeLine = lines.find((l) => l.includes("-->"));
      if (!timeLine) continue;
      const [start, end] = timeLine
        .split("-->")
        .map((t) => toSeconds(t.trim().split(" ")[0]));
      const cueText = lines
        .slice(lines.indexOf(timeLine) + 1)
        .join(" ")
        .replace(/<[^>]+>/g, "");
      if (cueText && !isNaN(start) && !isNaN(end))
        cues.push({ start, end, text: cueText });
    }
    return cues;
  }

  function toSeconds(ts) {
    const parts = ts.split(":").map(parseFloat);
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return parts[0] * 60 + parts[1];
  }

  function getOverlayContainer() {
    return (
      document.querySelector('[class*="StyledPlayerContainer"]') ||
      document.body
    );
  }

  function createSubOverlay() {
    if (document.getElementById("dual-sub-overlay")) return;
    _lastControlsVisible = null;
    subOverlay = document.createElement("div");
    subOverlay.id = "dual-sub-overlay";
    Object.assign(subOverlay.style, {
      position: "fixed",
      bottom: cfg.subBottom + "%",
      left: "50%",
      transform: "translateX(-50%)",
      textAlign: "center",
      zIndex: "99999",
      pointerEvents: "none",
      width: "85%",
      transition: "bottom 0.2s ease",
    });
    subOverlay.innerHTML = `
      <div style="min-height: 1.4em; margin-bottom: 2px;">
        <span id="ds-zh" style="
          color: ${cfg.zhColor};
          font-size: ${cfg.zhSize}px;
          font-weight: bold;
          text-shadow: 0 0 5px #000, 0 0 5px #000, 0 0 5px #000;
          line-height: 1.4;
          background-color: ${hexAlphaToRgba(cfg.zhBg, cfg.zhBgAlpha)};
          border-radius: 3px;
          padding: 0 6px;
          display: inline;
        "></span>
      </div>
      <div style="min-height: 1.4em;">
        <span id="ds-en" style="
          color: ${cfg.enColor};
          font-size: ${cfg.enSize}px;
          text-shadow: 0 0 4px #000, 0 0 4px #000;
          line-height: 1.4;
          background-color: ${hexAlphaToRgba(cfg.enBg, cfg.enBgAlpha)};
          border-radius: 3px;
          padding: 0 6px;
          display: inline;
        "></span>
      </div>
    `;
    getOverlayContainer().appendChild(subOverlay);
  }

  // 全螢幕切換時重新掛載
  document.addEventListener("fullscreenchange", () => {
    const el = document.getElementById("dual-sub-overlay");
    if (el) getOverlayContainer().appendChild(el);
  });

  let _lastControlsVisible = null;

  function syncSubPosition() {
    const el = document.getElementById("dual-sub-overlay");
    if (!el) return;
    const vol = document.querySelector('[data-testid="volume-container"]');
    if (!vol) return;
    const rect = vol.getBoundingClientRect();
    const controlsVisible = rect.top > 0 && rect.top < window.innerHeight;
    if (controlsVisible === _lastControlsVisible) return;
    _lastControlsVisible = controlsVisible;
    if (controlsVisible) {
      const controlsHeight = window.innerHeight - rect.top + 16;
      const userHeightPx = (window.innerHeight * cfg.subBottom) / 100;
      if (controlsHeight > userHeightPx) {
        el.style.bottom = `${controlsHeight}px`;
      }
    } else {
      el.style.bottom = cfg.subBottom + "%";
    }
  }

  function hideAllTracks(video) {
    for (const track of video.textTracks) track.mode = "hidden";
    video.textTracks.addEventListener("addtrack", (e) => {
      e.track.mode = "hidden";
    });
  }

  function hookVideo(video) {
    if (hookedVideos.has(video)) return;
    hookedVideos.add(video);

    // video 換了就重新初始化 audio
    initAudio(video);
    hideAllTracks(video);
    video.addEventListener("timeupdate", renderSubs);
  }

  function renderSubs() {
    const t = document.querySelector("video")?.currentTime ?? 0;
    const zh = findCue(primaryCues, t);
    const en = findCue(secondaryCues, t);
    const zhEl = document.getElementById("ds-zh");
    const enEl = document.getElementById("ds-en");
    if (zhEl) {
      zhEl.textContent = zh?.text ?? "";
      zhEl.style.backgroundColor = zh
        ? hexAlphaToRgba(cfg.zhBg, cfg.zhBgAlpha)
        : "transparent";
    }
    if (enEl) {
      enEl.textContent = en?.text ?? "";
      enEl.style.backgroundColor = en
        ? hexAlphaToRgba(cfg.enBg, cfg.enBgAlpha)
        : "transparent";
    }
  }

  // ── 更新設定面板的語言下拉選單 ───────────────────────────
  // 名稱與順序優先沿用播放器自己的選單，讀不到才用瀏覽器內建的語言名稱
  function getLangOptions() {
    const PREFIX = "player-ux-text-track-check-";
    const native = new Map();
    document
      .querySelectorAll('[data-testid="player-ux-text-track-button"]')
      .forEach((btn, i) => {
        const id = btn
          .querySelector(`[data-testid^="${PREFIX}"]`)
          ?.dataset.testid.slice(PREFIX.length);
        if (id)
          native.set(id, { label: btn.getAttribute("aria-label"), order: i });
      });
    const names = new Intl.DisplayNames(["zh-Hant"], { type: "language" });
    return Array.from(activeManifest.tracks, ([key, t]) => {
      let label = native.get(key)?.label;
      if (!label) {
        try {
          label = names.of(t.lang);
        } catch {
          label = t.lang;
        }
        if (t.cc) label += " CC";
      }
      return { key, label, order: native.get(key)?.order ?? 999 };
    }).sort((a, b) => a.order - b.order);
  }

  function updateLangSelects() {
    const options = activeManifest ? getLangOptions() : null;
    [
      ["hbo-primary-lang", cfg.primaryLang],
      ["hbo-secondary-lang", cfg.secondaryLang],
    ].forEach(([id, current]) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      if (!options) {
        sel.replaceChildren(new Option("-- 建立中 --", ""));
        return;
      }
      sel.replaceChildren(
        new Option("關閉", ""),
        ...options.map(
          (o) => new Option(o.label, o.key, false, o.key === current),
        ),
      );
    });
  }

  // ══════════════════════════════════════════════════════════
  // E. 主 rAF loop + 初始化
  // ══════════════════════════════════════════════════════════
  function run() {
    syncToolbar();
    syncSubPosition();
    requestAnimationFrame(run);
  }
  requestAnimationFrame(run);
  watchManifests();
  setInterval(syncSubtitles, 1000);
})();
