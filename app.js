/**
 * YasserStocks — Main Application Logic (Vanilla JS)
 * Handles routing, i18n (French LTR / Moroccan Darija RTL), Dashboard & Chart,
 * Product Catalogue, Atomic Sales, Sales History & CSV Export, Cloud Sync & Modals.
 */
(function () {
  "use strict";

  const { roundMoney, uuid } = window.YasserUtils;
  const DataService = window.YasserData;
  const TRANSLATIONS = window.YASSER_TRANSLATIONS;

  const ICONS = {
    dashboard:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/></svg>',
    products:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
    sale:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>',
    history:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>',
    settings:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09c-.658.003-1.25.396-1.51 1Z"/></svg>',
    plus:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    refresh:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>',
    revenue:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/></svg>',
    trend:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/></svg>',
    wallet:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>',
    box:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
    search:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    close:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    edit:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    trash:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    image:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>',
    upload:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>',
    download:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>',
    check:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    shield:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    cloud:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>',
    alert:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/></svg>',
    tag:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/></svg>',
    moon:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
    sun:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    eye:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>'
  };

  // ===========================================================================
  // APPLICATION STATE
  // ===========================================================================
  const state = {
    lang: localStorage.getItem("yasserstocks_lang") === "dar" ? "dar" : "fr",
    theme: localStorage.getItem("yasserstocks_theme") === "dark" ? "dark" : "light",
    view: "dashboard",
    products: [],
    sales: [],
    categories: [],
    categoriesMissing: false,
    editingCategoryId: null,
    period: "today",
    customStart: "",
    customEnd: "",
    productSearch: "",
    productCategory: "all",
    productSort: "newest",
    historySearch: "",
    historyStart: "",
    historyEnd: "",
    saleSearch: "",
    saleProductId: "",
    saleRequestId: uuid(),
    isSubmittingSale: false,
    isSavingProduct: false,
    pendingStockOps: new Set(),
    deleteTargetId: null,
    viewingProductId: null,
    syncState: "connecting", // 'online' | 'syncing' | 'realtime' | 'offline' | 'error' | 'preview' | 'unconfigured'
    editingImageFile: null,
    editingImageRemoved: false,
    editingExistingImageUrl: "",
    realtimeRefreshTimer: null,
    lastSyncAt: null
  };

  // ===========================================================================
  // TRANSLATION & FORMATTING HELPERS
  // ===========================================================================
  function t(path, vars) {
    const dict = TRANSLATIONS[state.lang] || TRANSLATIONS.fr;
    const parts = path.split(".");
    let val = dict;
    for (const part of parts) {
      if (val && Object.prototype.hasOwnProperty.call(val, part)) {
        val = val[part];
      } else {
        val = null;
        break;
      }
    }
    if (typeof val !== "string") {
      // Fallback to French
      let fb = TRANSLATIONS.fr;
      for (const part of parts) fb = fb ? fb[part] : null;
      val = typeof fb === "string" ? fb : path;
    }
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        val = val.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
      }
    }
    return val;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getNumberLocale() {
    // Use western digits (1,500) even in Arabic Darija for crisp retail accounting readability
    return "fr-MA";
  }

  function formatMoney(amount) {
    const num = Number(amount) || 0;
    const hasDecimals = Math.abs(num % 1) > 0.001;
    const formatted = new Intl.NumberFormat(getNumberLocale(), {
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: 2
    }).format(num);
    return `${formatted} ${t("app.currency")}`;
  }

  function formatInt(num) {
    return new Intl.NumberFormat(getNumberLocale(), { maximumFractionDigits: 0 }).format(Number(num) || 0);
  }

  function formatDateKey(dateInput) {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function formatMonthKey(dateInput) {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
  }

  function formatShortDate(dateKey) {
    const [y, m, d] = dateKey.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return new Intl.DateTimeFormat(state.lang === "dar" ? "ar-MA-u-nu-latn" : "fr-FR", {
      day: "2-digit",
      month: "short"
    }).format(date);
  }

  function formatFullDate(isoStr) {
    if (!isoStr) return "—";
    const date = new Date(isoStr);
    return new Intl.DateTimeFormat(state.lang === "dar" ? "ar-MA-u-nu-latn" : "fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    }).format(date);
  }

  function formatDateTime(isoStr) {
    if (!isoStr) return "—";
    const date = new Date(isoStr);
    return new Intl.DateTimeFormat(state.lang === "dar" ? "ar-MA-u-nu-latn" : "fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(date);
  }

  function formatMonthLabel(monthKey) {
    const [y, m] = monthKey.split("-").map(Number);
    const date = new Date(y, m - 1, 1);
    return new Intl.DateTimeFormat(state.lang === "dar" ? "ar-MA-u-nu-latn" : "fr-FR", {
      month: "long",
      year: "numeric"
    }).format(date);
  }

  function shortId(id) {
    return String(id || "").slice(0, 8).toUpperCase();
  }

  function getCategoryLabel(cat) {
    return String(cat || "").trim() || "—";
  }

  function renderThumbHtml(imageUrl, _category, extraClass = "") {
    if (imageUrl) {
      return `<div class="item-thumb ${extraClass}"><img src="${escapeHtml(imageUrl)}" alt="" loading="lazy" /></div>`;
    }
    return `<div class="item-thumb ${extraClass}">${ICONS.box}</div>`;
  }

  function getProductImageForSale(sale) {
    if (sale.product_image_snapshot) return sale.product_image_snapshot;
    if (sale.product_id) {
      const prod = state.products.find((p) => p.id === sale.product_id);
      if (prod && prod.image_url) return prod.image_url;
    }
    return "";
  }

  // ===========================================================================
  // ICONS & STATIC I18N
  // ===========================================================================
  function hydrateIcons() {
    document.querySelectorAll("[data-icon]").forEach((el) => {
      const name = el.getAttribute("data-icon");
      if (ICONS[name]) el.innerHTML = ICONS[name];
    });
  }

  function applyTheme(theme) {
    state.theme = theme === "dark" ? "dark" : "light";
    localStorage.setItem("yasserstocks_theme", state.theme);
    document.documentElement.setAttribute("data-theme", state.theme);
    const meta = document.getElementById("metaThemeColor");
    if (meta) meta.setAttribute("content", state.theme === "dark" ? "#090D16" : "#FFFFFF");

    const label = state.theme === "dark" ? t("nav.lightMode") : t("nav.darkMode");
    const iconSvg = state.theme === "dark" ? ICONS.sun : ICONS.moon;

    document.querySelectorAll("[data-theme-icon]").forEach((el) => {
      el.innerHTML = iconSvg;
    });
    ["sidebarThemeToggle", "mobileThemeToggle"].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.setAttribute("aria-label", label);
        btn.setAttribute("title", label);
      }
    });

    if (state.view === "dashboard") renderDashboard();
  }

  function toggleTheme() {
    applyTheme(state.theme === "dark" ? "light" : "dark");
  }

  function applyLanguage(lang) {
    state.lang = lang === "dar" ? "dar" : "fr";
    localStorage.setItem("yasserstocks_lang", state.lang);

    const meta = TRANSLATIONS[state.lang].meta;
    document.documentElement.lang = meta.lang;
    document.documentElement.dir = meta.dir;
    document.title = meta.title;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.getAttribute("data-i18n"));
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      el.placeholder = t(el.getAttribute("data-i18n-placeholder"));
    });

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-lang") === state.lang);
    });

    renderSyncStatus();
    renderModeBanner();
    applyTheme(state.theme);
    renderAll();
  }

  // ===========================================================================
  // TOASTS & ERROR MAPPING
  // ===========================================================================
  function showToast(message, type = "info") {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    const iconSvg =
      type === "success"
        ? ICONS.check
        : type === "error" || type === "warning"
        ? ICONS.alert
        : ICONS.cloud;
    toast.innerHTML = `<span class="toast-icon" aria-hidden="true">${iconSvg}</span><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(8px)";
      toast.style.transition = "all 180ms ease";
      setTimeout(() => toast.remove(), 200);
    }, 3400);
  }

  function mapErrorMessage(err) {
    const raw = String((err && (err.message || err.code || err.details)) || err || "");
    if (raw.includes("INSUFFICIENT_STOCK")) {
      const match = raw.match(/INSUFFICIENT_STOCK:(\d+)/);
      const avail = match ? match[1] : "0";
      return t("toast.insufficientStock", { n: avail });
    }
    if (raw.includes("PRODUCT_NOT_FOUND")) return t("toast.productNotFound");
    if (raw.includes("INVALID_QUANTITY")) return t("toast.invalidQuantity");
    if (raw.includes("INVALID_IMAGE_TYPE")) return t("toast.invalidImageType");
    if (raw.includes("IMAGE_TOO_LARGE")) return t("toast.imageTooLarge");
    if (raw.includes("SERVICE_ROLE_BLOCKED")) return t("settings.serviceRoleBlocked");
    if (raw.includes("DUPLICATE_CATEGORY")) return t("categories.duplicateError");
    if (raw.includes("INVALID_CATEGORY_NAME")) return t("categories.invalidName");
    if (raw.includes("CATEGORY_NOT_FOUND")) return t("toast.genericError", { msg: raw });
    if (raw.includes("Failed to fetch") || raw.includes("NetworkError") || raw.includes("fetch")) {
      return t("toast.networkError");
    }
    return t("toast.genericError", { msg: raw || "error" });
  }

  // ===========================================================================
  // NAVIGATION
  // ===========================================================================
  function switchView(viewName) {
    if (!["dashboard", "products", "sell", "history"].includes(viewName)) return;
    state.view = viewName;

    document.querySelectorAll(".view").forEach((el) => {
      el.classList.toggle("active", el.id === `view-${viewName}`);
    });
    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-view") === viewName);
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
    if (viewName === "dashboard") renderDashboard();
    if (viewName === "products") renderProducts();
    if (viewName === "sell") renderSellView();
    if (viewName === "history") renderHistory();
  }

  // ===========================================================================
  // SYNC STATUS & MODE BANNER
  // ===========================================================================
  function renderSyncStatus() {
    const sideDot = document.getElementById("sidebarSyncDot");
    const sideText = document.getElementById("sidebarSyncText");
    const mobDot = document.getElementById("mobileSyncDot");

    let dotClass = "";
    let textKey = "status.connecting";

    if (!navigator.onLine && DataService.mode === "supabase") {
      dotClass = "warning";
      textKey = "status.offline";
    } else if (DataService.mode === "unconfigured") {
      dotClass = "warning";
      textKey = "status.notConfigured";
    } else if (DataService.mode === "preview") {
      dotClass = "warning";
      textKey = "status.localPreview";
    } else {
      switch (state.syncState) {
        case "realtime":
          dotClass = "online";
          textKey = "status.realtime";
          break;
        case "online":
          dotClass = "online";
          textKey = "status.synced";
          break;
        case "syncing":
          dotClass = "syncing";
          textKey = "status.syncing";
          break;
        case "error":
          dotClass = "error";
          textKey = "status.error";
          break;
        default:
          dotClass = "syncing";
          textKey = "status.connecting";
      }
    }

    sideDot.className = `sync-dot ${dotClass}`;
    mobDot.className = `sync-dot ${dotClass}`;
    sideText.textContent = t(textKey);
  }

  function renderModeBanner() {
    const banner = document.getElementById("modeBanner");
    const title = document.getElementById("modeBannerTitle");
    const body = document.getElementById("modeBannerBody");
    const actions = document.getElementById("modeBannerActions");

    if (DataService.mode === "supabase") {
      banner.hidden = true;
      return;
    }

    banner.hidden = false;
    actions.innerHTML = "";

    if (DataService.mode === "preview") {
      banner.classList.add("is-preview");
      title.textContent = t("setupBanner.title");
      body.textContent = t("setupBanner.body");
      const cfgBtn = document.createElement("button");
      cfgBtn.type = "button";
      cfgBtn.className = "btn btn-primary btn-sm";
      cfgBtn.textContent = t("setupBanner.btnConfig");
      cfgBtn.addEventListener("click", openSettingsModal);
      actions.appendChild(cfgBtn);
    } else {
      banner.classList.remove("is-preview");
      title.textContent = t("setupBanner.missingTitle");
      body.textContent = t("setupBanner.missingBody");

      const cfgBtn = document.createElement("button");
      cfgBtn.type = "button";
      cfgBtn.className = "btn btn-primary btn-sm";
      cfgBtn.textContent = t("setupBanner.btnConfig");
      cfgBtn.addEventListener("click", openSettingsModal);

      const previewBtn = document.createElement("button");
      previewBtn.type = "button";
      previewBtn.className = "btn btn-secondary btn-sm";
      previewBtn.textContent = t("setupBanner.btnPreview");
      previewBtn.addEventListener("click", async () => {
        DataService.enablePreviewMode();
        showToast(t("toast.localPreviewEnabled"), "success");
        await loadAllData();
      });

      actions.appendChild(cfgBtn);
      actions.appendChild(previewBtn);
    }
  }

  // ===========================================================================
  // DATA LOADING & REALTIME SYNC
  // ===========================================================================
  async function loadAllData(showToastOnSuccess = false) {
    if (DataService.mode === "unconfigured") {
      state.products = [];
      state.sales = [];
      state.categories = [];
      state.syncState = "unconfigured";
      renderSyncStatus();
      renderModeBanner();
      renderAll();
      return;
    }

    if (DataService.mode === "preview") {
      const data = await DataService.fetchAllData();
      state.products = data.products;
      state.sales = data.sales;
      state.categories = data.categories || [];
      state.categoriesMissing = false;
      state.syncState = "preview";
      state.lastSyncAt = new Date();
      renderSyncStatus();
      renderModeBanner();
      renderAll();
      if (showToastOnSuccess) showToast(t("toast.refreshed"), "info");
      return;
    }

    state.syncState = "syncing";
    renderSyncStatus();

    try {
      const data = await DataService.fetchAllData();
      state.products = data.products;
      state.sales = data.sales;
      state.categories = data.categories || [];
      state.categoriesMissing = Boolean(data.categoriesMissing);
      state.lastSyncAt = new Date();
      state.syncState = DataService.channel ? "realtime" : "online";
      renderSyncStatus();
      renderModeBanner();
      renderAll();
      if (showToastOnSuccess) showToast(t("toast.refreshed"), "info");
    } catch (err) {
      state.syncState = "error";
      renderSyncStatus();
      showToast(mapErrorMessage(err), "error");
    }
  }

  function startRealtime() {
    if (DataService.mode !== "supabase") return;
    DataService.subscribeRealtime(
      () => {
        clearTimeout(state.realtimeRefreshTimer);
        state.realtimeRefreshTimer = setTimeout(() => {
          loadAllData(false);
        }, 250);
      },
      (status) => {
        if (status === "SUBSCRIBED") {
          state.syncState = "realtime";
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          state.syncState = "online";
        }
        renderSyncStatus();
      }
    );
  }

  // ===========================================================================
  // DASHBOARD & CHART
  // ===========================================================================
  function getDashboardRange() {
    const today = new Date();
    const todayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);
    let start = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0, 0);
    let end = todayEnd;

    if (state.period === "7d") {
      start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6, 0, 0, 0, 0);
    } else if (state.period === "30d") {
      start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29, 0, 0, 0, 0);
    } else if (state.period === "custom" && state.customStart && state.customEnd) {
      const [sy, sm, sd] = state.customStart.split("-").map(Number);
      const [ey, em, ed] = state.customEnd.split("-").map(Number);
      start = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
      end = new Date(ey, em - 1, ed, 23, 59, 59, 999);
      if (start > end) {
        const tmp = start;
        start = end;
        end = tmp;
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
      }
    }
    return { start, end };
  }

  function renderDashboard() {
    const threshold = DataService.getStoredThreshold();
    const { start, end } = getDashboardRange();

    const filteredSales = state.sales.filter((s) => {
      const dt = new Date(s.created_at);
      return dt >= start && dt <= end;
    });

    const totalRevenue = roundMoney(filteredSales.reduce((sum, s) => sum + Number(s.revenue || 0), 0));
    const totalCost = roundMoney(filteredSales.reduce((sum, s) => sum + Number(s.cost || 0), 0));
    const totalProfit = roundMoney(filteredSales.reduce((sum, s) => sum + Number(s.profit || 0), 0));
    const totalUnitsSold = filteredSales.reduce((sum, s) => sum + Number(s.quantity || 0), 0);
    const marginPct = totalRevenue > 0 ? Math.round((totalProfit / totalRevenue) * 1000) / 10 : 0;

    const totalInventoryValue = roundMoney(
      state.products.reduce((sum, p) => sum + Number(p.purchase_price || 0) * Number(p.quantity || 0), 0)
    );
    const totalUnitsInStock = state.products.reduce((sum, p) => sum + Number(p.quantity || 0), 0);
    const lowStockProducts = state.products
      .filter((p) => Number(p.quantity) <= threshold)
      .sort((a, b) => a.quantity - b.quantity);

    // Live formatted date chip in dashboard header
    const dateChip = document.getElementById("dashboardDateChip");
    if (dateChip) {
      dateChip.textContent = new Intl.DateTimeFormat(state.lang === "dar" ? "ar-MA-u-nu-latn" : "fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      }).format(new Date());
    }

    // Update KPI labels depending on Today vs period
    document.getElementById("kpiRevenueLabel").textContent =
      state.period === "today" ? t("dashboard.kpiRevenueToday") : t("dashboard.kpiRevenue");
    document.getElementById("kpiProfitLabel").textContent =
      state.period === "today" ? t("dashboard.kpiProfitToday") : t("dashboard.kpiProfit");

    document.getElementById("kpiRevenueValue").textContent = formatMoney(totalRevenue);
    document.getElementById("kpiRevenueMeta").textContent = `${formatInt(filteredSales.length)} · ${formatInt(totalUnitsSold)} ${t("dashboard.kpiUnitsSold")}`;

    const profitValEl = document.getElementById("kpiProfitValue");
    profitValEl.textContent = formatMoney(totalProfit);
    profitValEl.className = `kpi-value ${totalProfit < 0 ? "text-danger" : "text-profit"}`;
    document.getElementById("kpiProfitMeta").textContent = `${t("dashboard.kpiMargin")}: ${marginPct}% · ${t("dashboard.kpiCost")}: ${formatMoney(totalCost)}`;

    // Live margin progress bar inside Profit KPI card
    const marginBar = document.getElementById("kpiMarginBar");
    if (marginBar) {
      const clampedWidth = totalRevenue > 0 ? Math.min(100, Math.max(4, Math.abs(marginPct))) : 0;
      marginBar.style.width = `${clampedWidth}%`;
      marginBar.classList.toggle("is-loss", totalProfit < 0);
    }

    // Chart header margin pill
    const chartMarginPill = document.getElementById("chartMarginPill");
    if (chartMarginPill) {
      if (totalRevenue > 0) {
        chartMarginPill.hidden = false;
        chartMarginPill.className = `chart-margin-pill ${totalProfit < 0 ? "is-loss" : ""}`;
        chartMarginPill.textContent = `${t("products.margin")}: ${marginPct >= 0 ? "+" : ""}${marginPct}%`;
      } else {
        chartMarginPill.hidden = true;
      }
    }

    document.getElementById("kpiStockValue").textContent = formatMoney(totalInventoryValue);
    document.getElementById("kpiStockCostMeta").textContent = t("products.countLabel", { n: formatInt(state.products.length) });

    document.getElementById("kpiUnitsValue").textContent = formatInt(totalUnitsInStock);
    document.getElementById("kpiUnitsMeta").textContent = `${formatInt(lowStockProducts.length)} ${t("dashboard.lowStockBadge").toLowerCase()}`;

    // Sidebar low stock badge
    const navBadge = document.getElementById("navLowStockBadge");
    if (lowStockProducts.length > 0) {
      navBadge.hidden = false;
      navBadge.textContent = String(lowStockProducts.length);
    } else {
      navBadge.hidden = true;
    }

    // Build daily buckets
    const dailyMap = new Map();
    const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const lastDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
    let guard = 0;
    while (cursor <= lastDay && guard < 120) {
      const key = formatDateKey(cursor);
      dailyMap.set(key, { dateKey: key, salesCount: 0, units: 0, revenue: 0, cost: 0, profit: 0 });
      cursor.setDate(cursor.getDate() + 1);
      guard++;
    }

    filteredSales.forEach((s) => {
      const key = formatDateKey(s.created_at);
      if (!dailyMap.has(key)) {
        dailyMap.set(key, { dateKey: key, salesCount: 0, units: 0, revenue: 0, cost: 0, profit: 0 });
      }
      const bucket = dailyMap.get(key);
      bucket.salesCount += 1;
      bucket.units += Number(s.quantity || 0);
      bucket.revenue = roundMoney(bucket.revenue + Number(s.revenue || 0));
      bucket.cost = roundMoney(bucket.cost + Number(s.cost || 0));
      bucket.profit = roundMoney(bucket.profit + Number(s.profit || 0));
    });

    const dailySeries = Array.from(dailyMap.values()).sort((a, b) => a.dateKey.localeCompare(b.dateKey));
    renderSalesChart(dailySeries);

    // Low stock alerts list
    document.getElementById("lowStockThresholdLabel").textContent = t("dashboard.thresholdLabel", { n: threshold });
    const countPill = document.getElementById("lowStockCountPill");
    countPill.textContent = String(lowStockProducts.length);
    countPill.className = `count-pill ${lowStockProducts.length > 0 ? "warning" : "success"}`;

    const lowList = document.getElementById("lowStockList");
    if (lowStockProducts.length === 0) {
      lowList.innerHTML = `<div class="empty-state empty-state-compact"><p>${escapeHtml(t("dashboard.lowStockEmpty"))}</p></div>`;
    } else {
      lowList.innerHTML = lowStockProducts
        .map((p) => {
          const isOut = Number(p.quantity) === 0;
          const badgeClass = isOut ? "danger" : "warning";
          const badgeLabel = isOut ? t("dashboard.outOfStockBadge") : `${formatInt(p.quantity)} ${t("sales.units")}`;
          const maxRef = Math.max(threshold, 1);
          const pct = isOut ? 6 : Math.min(100, Math.max(12, Math.round((Number(p.quantity) / maxRef) * 100)));
          return `
            <div class="alert-item">
              ${renderThumbHtml(p.image_url, p.category)}
              <div class="item-info">
                <div class="item-title">${escapeHtml(p.name)}</div>
                <div class="item-meta">${escapeHtml(getCategoryLabel(p.category))}</div>
                <div class="alert-stock-bar" aria-hidden="true">
                  <div class="alert-stock-fill ${isOut ? "is-out" : ""}" style="width:${pct}%"></div>
                </div>
              </div>
              <span class="count-pill ${badgeClass}">${escapeHtml(badgeLabel)}</span>
              <button type="button" class="icon-btn" data-edit-product="${escapeHtml(p.id)}" title="${escapeHtml(t("products.edit"))}">
                ${ICONS.edit}
              </button>
            </div>
          `;
        })
        .join("");
    }

    // Daily summary table
    const activeDaily = dailySeries.filter((d) => d.salesCount > 0).reverse();
    const dailyBody = document.getElementById("dailySummaryBody");
    if (activeDaily.length === 0) {
      dailyBody.innerHTML = `<tr><td colspan="5" class="table-empty">${escapeHtml(t("dashboard.noDataPeriod"))}</td></tr>`;
    } else {
      dailyBody.innerHTML = activeDaily
        .map(
          (d) => `
          <tr>
            <td><strong>${escapeHtml(formatShortDate(d.dateKey))}</strong></td>
            <td class="num">${formatInt(d.salesCount)}</td>
            <td class="num"><span class="qty-pill">${formatInt(d.units)}</span></td>
            <td class="num text-revenue"><strong>${escapeHtml(formatMoney(d.revenue))}</strong></td>
            <td class="num"><span class="table-profit-pill ${d.profit < 0 ? "is-loss" : ""}">${d.profit >= 0 ? "+" : ""}${escapeHtml(formatMoney(d.profit))}</span></td>
          </tr>
        `
        )
        .join("");
    }

    // Recent sales list
    const recentList = document.getElementById("recentSalesList");
    const recent = filteredSales.slice(0, 6);
    if (recent.length === 0) {
      recentList.innerHTML = `
        <div class="empty-state empty-state-compact">
          <p>${escapeHtml(t("dashboard.noSalesYet"))}</p>
          <button type="button" class="btn btn-primary btn-sm" id="emptyDashSellBtn">${escapeHtml(t("dashboard.registerFirstSale"))}</button>
        </div>
      `;
      const btn = document.getElementById("emptyDashSellBtn");
      if (btn) btn.addEventListener("click", () => switchView("sell"));
    } else {
      recentList.innerHTML = recent.map(renderRecentSaleItem).join("");
    }
  }

  function renderRecentSaleItem(s) {
    const img = getProductImageForSale(s);
    const prod = state.products.find((p) => p.id === s.product_id);
    const cat = prod ? prod.category : "other";
    const isLoss = Number(s.profit) < 0;
    return `
      <div class="recent-sale-item">
        ${renderThumbHtml(img, cat)}
        <div class="item-info">
          <div class="item-title">${escapeHtml(s.product_name_snapshot)}</div>
          <div class="item-meta">${formatInt(s.quantity)} × ${escapeHtml(formatMoney(s.selling_price_snapshot))} · ${escapeHtml(formatDateTime(s.created_at))}</div>
        </div>
        <div class="item-amounts">
          <div class="amt-rev">${escapeHtml(formatMoney(s.revenue))}</div>
          <div class="amt-profit-pill ${isLoss ? "is-loss" : ""}">${isLoss ? "" : "+"}${escapeHtml(formatMoney(s.profit))}</div>
        </div>
      </div>
    `;
  }

  function renderSalesChart(series) {
    const container = document.getElementById("salesChartContainer");
    const hasActivity = series.some((d) => d.revenue > 0 || d.profit !== 0);
    if (!hasActivity || series.length === 0) {
      container.innerHTML = `<div class="chart-empty">${ICONS.trend}<span>${escapeHtml(t("dashboard.chartEmpty"))}</span></div>`;
      return;
    }

    const width = Math.max(container.clientWidth || 620, 320);
    const height = 250;
    const padTop = 18;
    const padBottom = 34;
    const padLeft = 58;
    const padRight = 16;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const maxVal = Math.max(...series.map((d) => Math.max(d.revenue, d.profit, 0)), 100);
    const niceMax = Math.ceil((maxVal * 1.15) / 100) * 100;
    const ticks = 4;

    const isDark = state.theme === "dark";
    const gridColor = isDark ? "#1E293B" : "#E2E8F0";
    const labelColor = isDark ? "#94A3B8" : "#64748B";
    const revFill = "url(#ysRevGrad)";
    const profFill = "url(#ysProfGrad)";

    let gridSvg = "";
    for (let i = 0; i <= ticks; i++) {
      const ratio = i / ticks;
      const y = padTop + plotH - ratio * plotH;
      const val = Math.round(niceMax * ratio);
      const label = val >= 1000 ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : String(val);
      gridSvg += `
        <line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" stroke="${gridColor}" stroke-dasharray="${i === 0 ? "0" : "4 4"}" />
        <text x="${padLeft - 8}" y="${y + 4}" text-anchor="end" fill="${labelColor}" font-size="11" font-variant-numeric="tabular-nums">${escapeHtml(label)}</text>
      `;
    }

    const count = series.length;
    const slotW = plotW / count;
    const barGap = count > 18 ? 1 : 4;
    const maxBarW = count === 1 ? 38 : count <= 7 ? 24 : 12;
    const barW = Math.max(3, Math.min(maxBarW, (slotW - barGap - 8) / 2));
    const labelStep = count <= 10 ? 1 : count <= 20 ? 2 : Math.ceil(count / 8);

    let barsSvg = "";
    const profitPoints = [];
    series.forEach((d, idx) => {
      const centerX = padLeft + slotW * idx + slotW / 2;
      const revH = Math.max(0, (d.revenue / niceMax) * plotH);
      const profH = Math.max(0, (Math.max(0, d.profit) / niceMax) * plotH);
      const revX = centerX - barW - barGap / 2;
      const profX = centerX + barGap / 2;
      const revY = padTop + plotH - revH;
      const profY = padTop + plotH - profH;
      const showLabel = idx % labelStep === 0 || idx === count - 1;
      const delayMs = Math.min(idx * 22, 260);
      profitPoints.push({ x: centerX, y: profY, hasProfit: d.profit > 0 || d.revenue > 0 });

      barsSvg += `
        <g class="chart-bar-group" data-idx="${idx}">
          <rect class="chart-hover-bg" x="${padLeft + slotW * idx}" y="${padTop}" width="${slotW}" height="${plotH}" rx="8" />
          ${revH > 0 ? `<rect class="chart-bar-rect" style="animation-delay:${delayMs}ms" x="${revX}" y="${revY}" width="${barW}" height="${revH}" rx="${Math.min(6, barW / 2)}" fill="${revFill}" />` : ""}
          ${profH > 0 ? `<rect class="chart-bar-rect" style="animation-delay:${delayMs + 45}ms" x="${profX}" y="${profY}" width="${barW}" height="${profH}" rx="${Math.min(6, barW / 2)}" fill="${profFill}" />` : ""}
          ${
            showLabel
              ? `<text x="${centerX}" y="${height - 10}" text-anchor="middle" fill="${labelColor}" font-size="11">${escapeHtml(formatShortDate(d.dateKey))}</text>`
              : ""
          }
        </g>
      `;
    });

    // Subtle smooth profit trend line overlay when showing multiple days
    let trendLineSvg = "";
    if (count >= 2 && profitPoints.some((pt) => pt.hasProfit)) {
      let pathD = "";
      profitPoints.forEach((pt, i) => {
        if (i === 0) {
          pathD += `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
        } else {
          const prev = profitPoints[i - 1];
          const cx = ((prev.x + pt.x) / 2).toFixed(1);
          pathD += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
        }
      });
      trendLineSvg = `<path d="${pathD}" fill="none" stroke="${isDark ? "#34D399" : "#059669"}" stroke-width="2" stroke-opacity="0.48" stroke-linecap="round" pointer-events="none" />`;
    }

    container.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${escapeHtml(t("dashboard.chartTitle"))}">
        <defs>
          <linearGradient id="ysRevGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${isDark ? "#60A5FA" : "#3B82F6"}" />
            <stop offset="100%" stop-color="${isDark ? "#2563EB" : "#1D4ED8"}" />
          </linearGradient>
          <linearGradient id="ysProfGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${isDark ? "#34D399" : "#10B981"}" />
            <stop offset="100%" stop-color="${isDark ? "#059669" : "#047857"}" />
          </linearGradient>
        </defs>
        ${gridSvg}
        ${barsSvg}
        ${trendLineSvg}
      </svg>
      <div class="chart-tooltip" id="chartTooltip" hidden></div>
    `;

    const tooltip = container.querySelector("#chartTooltip");
    const svgEl = container.querySelector("svg");

    container.querySelectorAll(".chart-bar-group").forEach((group) => {
      const idx = Number(group.getAttribute("data-idx"));
      const d = series[idx];

      function showTip() {
        svgEl.classList.add("is-hovering");
        const rect = svgEl.getBoundingClientRect();
        const centerPx = ((padLeft + slotW * idx + slotW / 2) / width) * rect.width;
        const clampedX = Math.max(76, Math.min(rect.width - 76, centerPx));
        tooltip.innerHTML = `
          <div class="chart-tooltip-date">${escapeHtml(formatShortDate(d.dateKey))}</div>
          <div class="chart-tooltip-row"><span>${escapeHtml(t("dashboard.chartRevenue"))}:</span><strong>${escapeHtml(formatMoney(d.revenue))}</strong></div>
          <div class="chart-tooltip-row"><span>${escapeHtml(t("dashboard.chartProfit"))}:</span><strong style="color:#6EE7B7">${escapeHtml(formatMoney(d.profit))}</strong></div>
        `;
        tooltip.style.left = `${clampedX}px`;
        tooltip.style.top = `18px`;
        tooltip.hidden = false;
      }

      group.addEventListener("mouseenter", showTip);
      group.addEventListener("click", showTip);
      group.addEventListener("mouseleave", () => {
        svgEl.classList.remove("is-hovering");
        tooltip.hidden = true;
      });
    });
  }

  // ===========================================================================
  // PRODUCTS CATALOGUE
  // ===========================================================================
  function getFilteredProducts() {
    const q = state.productSearch.trim().toLowerCase();
    const list = state.products.filter((p) => {
      if (state.productCategory !== "all" && p.category !== state.productCategory) return false;
      if (q && !String(p.name || "").toLowerCase().includes(q)) return false;
      return true;
    });

    switch (state.productSort) {
      case "name":
        list.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "price_asc":
        list.sort((a, b) => Number(a.selling_price) - Number(b.selling_price));
        break;
      case "price_desc":
        list.sort((a, b) => Number(b.selling_price) - Number(a.selling_price));
        break;
      case "qty_asc":
        list.sort((a, b) => Number(a.quantity) - Number(b.quantity));
        break;
      case "qty_desc":
        list.sort((a, b) => Number(b.quantity) - Number(a.quantity));
        break;
      default:
        list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    return list;
  }

  function getAllCategoryNames() {
    const names = state.categories.map((c) => String(c.name || "").trim()).filter(Boolean);
    const seen = new Set(names.map((n) => n.toLowerCase()));
    state.products.forEach((p) => {
      const c = String(p.category || "").trim();
      if (c && !seen.has(c.toLowerCase())) {
        seen.add(c.toLowerCase());
        names.push(c);
      }
    });
    return names.sort((a, b) => a.localeCompare(b));
  }

  function renderCategoryFilterSelect() {
    const filterSelect = document.getElementById("productCategoryFilter");
    if (!filterSelect) return;
    const prev = state.productCategory || "all";
    const names = getAllCategoryNames();

    filterSelect.innerHTML = `<option value="all">${escapeHtml(t("categories.all"))}</option>`;
    names.forEach((name) => {
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = name;
      if (name === prev) opt.selected = true;
      filterSelect.appendChild(opt);
    });

    if (prev !== "all" && !names.includes(prev)) {
      state.productCategory = "all";
      filterSelect.value = "all";
    }
  }

  function renderProductCategoryOptions(selectedValue = "") {
    const sel = document.getElementById("prodCategoryInput");
    const hint = document.getElementById("prodNoCategoryHint");
    if (!sel) return;

    const names = state.categories.map((c) => String(c.name || "").trim()).filter(Boolean);
    if (selectedValue && !names.some((n) => n.toLowerCase() === selectedValue.toLowerCase())) {
      names.push(selectedValue);
    }

    sel.innerHTML = "";
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = t("categories.selectPlaceholder");
    sel.appendChild(placeholder);

    names.forEach((name) => {
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = name;
      if (selectedValue && name.toLowerCase() === selectedValue.toLowerCase()) {
        opt.selected = true;
      }
      sel.appendChild(opt);
    });

    if (hint) {
      hint.hidden = names.length > 0;
    }
  }

  function openCategoriesModal() {
    if (DataService.mode === "unconfigured") {
      openSettingsModal();
      return;
    }
    state.editingCategoryId = null;
    document.getElementById("categoryFormError").hidden = true;
    document.getElementById("newCategoryNameInput").value = "";
    renderCategoriesModalList();
    document.getElementById("categoriesModal").hidden = false;
    setTimeout(() => document.getElementById("newCategoryNameInput").focus(), 60);
  }

  function renderCategoriesModalList() {
    const list = document.getElementById("categoriesList");
    if (!list) return;

    if (state.categoriesMissing) {
      list.innerHTML = `<div class="inline-alert warning">Exécutez le script <code>sql/categories_migration.sql</code> dans Supabase → SQL Editor pour activer les catégories personnalisées.</div>`;
      return;
    }

    if (state.categories.length === 0) {
      list.innerHTML = `<div class="empty-state empty-state-compact"><p>${escapeHtml(t("categories.emptyList"))}</p></div>`;
      return;
    }

    list.innerHTML = state.categories
      .map((cat) => {
        const count = state.products.filter(
          (p) => String(p.category || "").trim().toLowerCase() === String(cat.name || "").trim().toLowerCase()
        ).length;

        if (state.editingCategoryId === cat.id) {
          return `
            <div class="category-row" data-cat-id="${escapeHtml(cat.id)}">
              <input type="text" class="category-rename-input" data-rename-input="${escapeHtml(cat.id)}" value="${escapeHtml(cat.name)}" maxlength="80" />
              <div class="category-row-actions">
                <button type="button" class="btn btn-primary btn-sm" data-save-cat="${escapeHtml(cat.id)}">${escapeHtml(t("categories.saveRename"))}</button>
                <button type="button" class="btn btn-secondary btn-sm" data-cancel-cat="${escapeHtml(cat.id)}">${escapeHtml(t("categories.cancelRename"))}</button>
              </div>
            </div>
          `;
        }

        return `
          <div class="category-row" data-cat-id="${escapeHtml(cat.id)}">
            <div class="category-row-info">
              <span class="category-row-icon">${ICONS.tag}</span>
              <span class="category-row-name">${escapeHtml(cat.name)}</span>
              <span class="count-pill neutral">${escapeHtml(t("categories.productCount", { n: formatInt(count) }))}</span>
            </div>
            <div class="category-row-actions">
              <button type="button" class="icon-btn" data-edit-cat="${escapeHtml(cat.id)}" title="${escapeHtml(t("products.edit"))}">${ICONS.edit}</button>
              <button type="button" class="icon-btn text-danger" data-delete-cat="${escapeHtml(cat.id)}" title="${escapeHtml(t("products.delete"))}">${ICONS.trash}</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  async function handleAddCategorySubmit(e) {
    e.preventDefault();
    const errBox = document.getElementById("categoryFormError");
    errBox.hidden = true;

    const input = document.getElementById("newCategoryNameInput");
    const name = input.value.trim();
    if (!name) {
      errBox.textContent = t("categories.invalidName");
      errBox.hidden = false;
      return;
    }

    const btn = document.getElementById("addCategorySubmitBtn");
    btn.disabled = true;
    try {
      const created = await DataService.createCategory(name);
      state.categories.push(created);
      state.categories.sort((a, b) => String(a.name).localeCompare(String(b.name)));
      input.value = "";
      showToast(t("categories.createdToast", { name: created.name }), "success");
      renderCategoriesModalList();
      renderCategoryFilterSelect();
      renderProductCategoryOptions(document.getElementById("prodCategoryInput").value);
    } catch (err) {
      errBox.textContent = mapErrorMessage(err);
      errBox.hidden = false;
    } finally {
      btn.disabled = false;
    }
  }

  async function handleInlineAddCategory() {
    const input = document.getElementById("inlineCategoryInput");
    const errBox = document.getElementById("prodFormError");
    errBox.hidden = true;
    const name = input.value.trim();
    if (!name) {
      errBox.textContent = t("categories.invalidName");
      errBox.hidden = false;
      return;
    }
    const btn = document.getElementById("inlineCategorySaveBtn");
    btn.disabled = true;
    try {
      const created = await DataService.createCategory(name);
      state.categories.push(created);
      state.categories.sort((a, b) => String(a.name).localeCompare(String(b.name)));
      input.value = "";
      document.getElementById("inlineCategoryAddRow").hidden = true;
      renderCategoryFilterSelect();
      renderProductCategoryOptions(created.name);
      showToast(t("categories.createdToast", { name: created.name }), "success");
    } catch (err) {
      errBox.textContent = mapErrorMessage(err);
      errBox.hidden = false;
    } finally {
      btn.disabled = false;
    }
  }

  function renderProducts() {
    renderCategoryFilterSelect();
    const threshold = DataService.getStoredThreshold();
    const filtered = getFilteredProducts();
    document.getElementById("productsCountPill").textContent = t("products.countLabel", { n: formatInt(filtered.length) });

    const grid = document.getElementById("productsGrid");
    if (state.products.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${ICONS.products}</div>
          <h3>${escapeHtml(t("products.emptyTitle"))}</h3>
          <p>${escapeHtml(t("products.emptyBody"))}</p>
          <button type="button" class="btn btn-primary" id="emptyAddProdBtn"><span class="btn-icon">${ICONS.plus}</span><span>${escapeHtml(t("products.addBtn"))}</span></button>
        </div>
      `;
      const btn = document.getElementById("emptyAddProdBtn");
      if (btn) btn.addEventListener("click", () => openProductModal(null));
      return;
    }

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${ICONS.search}</div>
          <h3>${escapeHtml(t("products.emptySearchTitle"))}</h3>
          <p>${escapeHtml(t("products.emptySearchBody"))}</p>
          <button type="button" class="btn btn-secondary" id="resetProdFilterBtn">${escapeHtml(t("products.resetFilters"))}</button>
        </div>
      `;
      const btn = document.getElementById("resetProdFilterBtn");
      if (btn) {
        btn.addEventListener("click", () => {
          state.productSearch = "";
          state.productCategory = "all";
          document.getElementById("productSearchInput").value = "";
          document.getElementById("productCategoryFilter").value = "all";
          renderProducts();
        });
      }
      return;
    }

    grid.innerHTML = filtered
      .map((p) => {
        const qty = Number(p.quantity || 0);
        const selling = Number(p.selling_price || 0);
        const unitProfit = roundMoney(selling - Number(p.purchase_price));
        const marginPct = selling > 0 ? Math.round((unitProfit / selling) * 100) : 0;
        const isOut = qty === 0;
        const isLow = qty > 0 && qty <= threshold;
        const badgeClass = isOut ? "out" : isLow ? "low" : "ok";
        const badgeLabel = isOut ? t("products.outOfStock") : isLow ? `${t("products.lowStock")} · ${qty}` : `${formatInt(qty)}`;
        const isBusy = state.pendingStockOps.has(p.id);

        return `
          <article class="product-card ${isOut ? "is-out" : isLow ? "is-low" : ""}" data-product-id="${escapeHtml(p.id)}">
            <div class="product-media clickable" data-view-product="${escapeHtml(p.id)}">
              ${
                p.image_url
                  ? `<img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" loading="lazy" />`
                  : `<div class="product-media-placeholder">${ICONS.box}</div>`
              }
              <span class="stock-badge-floating ${badgeClass}">${escapeHtml(badgeLabel)}</span>
            </div>

            <button type="button" class="view-eye-floating" data-view-product="${escapeHtml(p.id)}" title="${escapeHtml(t("products.view"))}" aria-label="${escapeHtml(t("products.view"))}">
              ${ICONS.eye}
            </button>

            <div class="product-body">
              <div class="product-title-row">
                <div class="product-meta-top">
                  <div class="product-meta-badges">
                    <span class="cat-badge">${escapeHtml(getCategoryLabel(p.category))}</span>
                    ${selling > 0 ? `<span class="margin-badge ${unitProfit < 0 ? "is-loss" : ""}">${marginPct >= 0 ? "+" : ""}${marginPct}%</span>` : ""}
                  </div>
                  <span class="product-id">${escapeHtml(t("products.idLabel"))}: ${escapeHtml(shortId(p.id))}</span>
                </div>
                <h3 class="product-name clickable" data-view-product="${escapeHtml(p.id)}">${escapeHtml(p.name)}</h3>
                <span class="stock-badge-inline ${badgeClass}">${escapeHtml(badgeLabel)}</span>
              </div>

              <div class="price-grid">
                <div class="price-cell">
                  <span>${escapeHtml(t("products.purchasePrice"))}</span>
                  <strong>${escapeHtml(formatMoney(p.purchase_price))}</strong>
                </div>
                <div class="price-cell">
                  <span>${escapeHtml(t("products.sellingPrice"))}</span>
                  <strong class="text-revenue">${escapeHtml(formatMoney(p.selling_price))}</strong>
                </div>
                <div class="price-cell">
                  <span>${escapeHtml(t("products.unitProfit"))}</span>
                  <strong class="${unitProfit < 0 ? "text-danger" : "text-profit"}">${unitProfit >= 0 ? "+" : ""}${escapeHtml(formatMoney(unitProfit))}</strong>
                </div>
              </div>

              <div class="stock-control-row">
                <span class="stock-label">${escapeHtml(t("products.inStock"))}</span>
                <div class="mini-stepper">
                  <button type="button" data-stock-delta="-1" data-product-id="${escapeHtml(p.id)}" ${qty <= 0 || isBusy ? "disabled" : ""} title="${escapeHtml(t("products.decreaseStock"))}">−</button>
                  <span>${formatInt(qty)}</span>
                  <button type="button" data-stock-delta="1" data-product-id="${escapeHtml(p.id)}" ${isBusy ? "disabled" : ""} title="${escapeHtml(t("products.increaseStock"))}">+</button>
                </div>
              </div>

              <div class="product-dates">
                <span>${escapeHtml(t("products.dateAdded"))}: ${escapeHtml(formatFullDate(p.created_at))}</span>
                <span>${escapeHtml(t("products.lastModified"))}: ${escapeHtml(formatFullDate(p.updated_at))}</span>
              </div>

              <div class="product-actions">
                <button type="button" class="btn btn-primary btn-sm" data-quick-sell="${escapeHtml(p.id)}" ${isOut ? "disabled" : ""}>
                  <span class="btn-icon">${ICONS.sale}</span>
                  <span>${escapeHtml(t("products.sell"))}</span>
                </button>
                <button type="button" class="btn btn-secondary btn-sm btn-edit-product" data-edit-product="${escapeHtml(p.id)}" title="${escapeHtml(t("products.edit"))}" aria-label="${escapeHtml(t("products.edit"))}">
                  <span class="btn-icon">${ICONS.edit}</span>
                  <span class="btn-label-desktop">${escapeHtml(t("products.edit"))}</span>
                </button>
                <button type="button" class="btn btn-ghost-danger btn-icon-danger" data-delete-product="${escapeHtml(p.id)}" title="${escapeHtml(t("products.delete"))}" aria-label="${escapeHtml(t("products.delete"))}">
                  <span class="btn-icon">${ICONS.trash}</span>
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  async function handleStockAdjust(productId, delta) {
    if (DataService.mode === "unconfigured") {
      openSettingsModal();
      return;
    }
    if (!navigator.onLine && DataService.mode === "supabase") {
      showToast(t("toast.offlineAction"), "warning");
      return;
    }
    if (state.pendingStockOps.has(productId)) return;

    state.pendingStockOps.add(productId);
    renderProducts();

    try {
      const updated = await DataService.adjustProductStock(productId, delta);
      const idx = state.products.findIndex((p) => p.id === productId);
      if (idx !== -1) state.products[idx] = updated;
      showToast(t("toast.stockUpdated", { qty: formatInt(updated.quantity) }), "success");
    } catch (err) {
      showToast(mapErrorMessage(err), "error");
    } finally {
      state.pendingStockOps.delete(productId);
      renderAll();
    }
  }

  // ===========================================================================
  // PRODUCT MODAL (ADD / EDIT + IMAGE UPLOAD)
  // ===========================================================================
  function openProductModal(productId) {
    if (DataService.mode === "unconfigured") {
      openSettingsModal();
      return;
    }

    const modal = document.getElementById("productModal");
    const errBox = document.getElementById("prodFormError");
    errBox.hidden = true;
    state.editingImageFile = null;
    state.editingImageRemoved = false;
    document.getElementById("prodImageFile").value = "";

    const product = productId ? state.products.find((p) => p.id === productId) : null;

    if (product) {
      document.getElementById("productModalTitle").textContent = t("products.modalEditTitle");
      document.getElementById("saveProductBtn").textContent = t("products.saveBtn");
      document.getElementById("prodIdInput").value = product.id;
      document.getElementById("prodNameInput").value = product.name;
      renderProductCategoryOptions(product.category || "");
      document.getElementById("prodPurchaseInput").value = product.purchase_price;
      document.getElementById("prodSellingInput").value = product.selling_price;
      document.getElementById("prodQtyInput").value = product.quantity;
      state.editingExistingImageUrl = product.image_url || "";
    } else {
      document.getElementById("productModalTitle").textContent = t("products.modalAddTitle");
      document.getElementById("saveProductBtn").textContent = t("products.addSaveBtn");
      document.getElementById("prodIdInput").value = "";
      document.getElementById("prodNameInput").value = "";
      renderProductCategoryOptions(state.categories.length > 0 ? state.categories[0].name : "");
      document.getElementById("prodPurchaseInput").value = "";
      document.getElementById("prodSellingInput").value = "";
      document.getElementById("prodQtyInput").value = "0";
      state.editingExistingImageUrl = "";
    }
    document.getElementById("inlineCategoryAddRow").hidden = state.categories.length > 0;
    document.getElementById("inlineCategoryInput").value = "";

    updateProductImagePreview(state.editingExistingImageUrl);
    updateProductProfitPreview();
    modal.hidden = false;
    setTimeout(() => document.getElementById("prodNameInput").focus(), 60);
  }

  function updateProductImagePreview(src) {
    const preview = document.getElementById("prodImagePreview");
    const chooseText = document.getElementById("chooseImageBtnText");
    const removeBtn = document.getElementById("removeImageBtn");

    if (src) {
      preview.innerHTML = `<img src="${escapeHtml(src)}" alt="" />`;
      chooseText.textContent = t("products.replaceImage");
      removeBtn.hidden = false;
    } else {
      preview.innerHTML = ICONS.image;
      chooseText.textContent = t("products.chooseImage");
      removeBtn.hidden = true;
    }
  }

  function updateProductProfitPreview() {
    const purchase = Number(document.getElementById("prodPurchaseInput").value);
    const selling = Number(document.getElementById("prodSellingInput").value);
    const box = document.getElementById("prodProfitPreviewBox");
    const valEl = document.getElementById("prodProfitPreviewValue");
    const warn = document.getElementById("prodLossWarning");

    const p = Number.isFinite(purchase) ? purchase : 0;
    const s = Number.isFinite(selling) ? selling : 0;
    const profit = roundMoney(s - p);

    valEl.textContent = `${profit >= 0 ? "+" : ""}${formatMoney(profit)}`;
    const isLoss = profit < 0 && document.getElementById("prodSellingInput").value !== "";
    box.classList.toggle("is-loss", isLoss);
    warn.hidden = !isLoss;
  }

  async function handleProductSubmit(e) {
    e.preventDefault();
    if (state.isSavingProduct) return;

    const errBox = document.getElementById("prodFormError");
    errBox.hidden = true;

    if (!navigator.onLine && DataService.mode === "supabase") {
      errBox.textContent = t("toast.offlineAction");
      errBox.hidden = false;
      return;
    }

    const id = document.getElementById("prodIdInput").value.trim();
    const name = document.getElementById("prodNameInput").value.trim();
    const category = document.getElementById("prodCategoryInput").value.trim();
    const purchaseVal = parseFloat(document.getElementById("prodPurchaseInput").value);
    const sellingVal = parseFloat(document.getElementById("prodSellingInput").value);
    const qtyVal = parseInt(document.getElementById("prodQtyInput").value, 10);

    if (!name) {
      errBox.textContent = t("toast.invalidName");
      errBox.hidden = false;
      return;
    }
    if (!category) {
      errBox.textContent = t("categories.requiredError");
      errBox.hidden = false;
      return;
    }
    if (!Number.isFinite(purchaseVal) || purchaseVal < 0 || !Number.isFinite(sellingVal) || sellingVal < 0) {
      errBox.textContent = t("toast.invalidPrice");
      errBox.hidden = false;
      return;
    }
    if (!Number.isFinite(qtyVal) || qtyVal < 0) {
      errBox.textContent = t("toast.invalidQuantity");
      errBox.hidden = false;
      return;
    }

    state.isSavingProduct = true;
    const saveBtn = document.getElementById("saveProductBtn");
    const prevLabel = saveBtn.textContent;
    saveBtn.disabled = true;
    saveBtn.textContent = state.editingImageFile ? t("products.uploadingImage") : t("sales.submittingBtn");

    try {
      let imageUrl = state.editingImageRemoved ? null : state.editingExistingImageUrl || null;
      let oldUrlToClean = null;

      if (state.editingImageFile) {
        imageUrl = await DataService.uploadProductImage(state.editingImageFile);
        if (state.editingExistingImageUrl) oldUrlToClean = state.editingExistingImageUrl;
      } else if (state.editingImageRemoved && state.editingExistingImageUrl) {
        oldUrlToClean = state.editingExistingImageUrl;
      }

      const payload = {
        name,
        category,
        purchase_price: purchaseVal,
        selling_price: sellingVal,
        quantity: qtyVal,
        image_url: imageUrl
      };

      if (id) {
        const updated = await DataService.updateProduct(id, payload);
        const idx = state.products.findIndex((p) => p.id === id);
        if (idx !== -1) state.products[idx] = updated;
        showToast(t("toast.productUpdated", { name }), "success");
      } else {
        const created = await DataService.createProduct(payload);
        state.products.unshift(created);
        showToast(t("toast.productAdded", { name }), "success");
      }

      if (oldUrlToClean) {
        DataService.removeProductImageByUrl(oldUrlToClean);
      }

      closeModal("productModal");
      renderAll();
    } catch (err) {
      errBox.textContent = mapErrorMessage(err);
      errBox.hidden = false;
    } finally {
      state.isSavingProduct = false;
      saveBtn.disabled = false;
      saveBtn.textContent = prevLabel;
    }
  }

  function openProductViewModal(productId) {
    const product = state.products.find((p) => p.id === productId);
    if (!product) return;
    state.viewingProductId = productId;

    const threshold = DataService.getStoredThreshold();
    const qty = Number(product.quantity || 0);
    const purchase = Number(product.purchase_price || 0);
    const selling = Number(product.selling_price || 0);
    const unitProfit = roundMoney(selling - purchase);
    const marginPct = selling > 0 ? Math.round((unitProfit / selling) * 1000) / 10 : 0;
    const stockValue = roundMoney(purchase * qty);
    const isOut = qty === 0;
    const isLow = qty > 0 && qty <= threshold;
    const badgeClass = isOut ? "danger" : isLow ? "warning" : "success";
    const badgeLabel = isOut ? t("products.outOfStock") : isLow ? `${t("products.lowStock")} · ${formatInt(qty)}` : `${formatInt(qty)} ${t("sales.units")}`;

    const prodSales = state.sales.filter((s) => s.product_id === product.id);
    const soldUnits = prodSales.reduce((sum, s) => sum + Number(s.quantity || 0), 0);
    const soldRevenue = roundMoney(prodSales.reduce((sum, s) => sum + Number(s.revenue || 0), 0));
    const soldProfit = roundMoney(prodSales.reduce((sum, s) => sum + Number(s.profit || 0), 0));

    const body = document.getElementById("productViewBody");
    body.innerHTML = `
      <div class="pv-image-wrap">
        ${
          product.image_url
            ? `<img src="${escapeHtml(product.image_url)}" alt="${escapeHtml(product.name)}" />`
            : `${ICONS.image}<span>${escapeHtml(t("products.noImage"))}</span>`
        }
      </div>

      <div class="pv-header-meta">
        <span class="cat-badge">${escapeHtml(getCategoryLabel(product.category))}</span>
        <span class="count-pill ${badgeClass}">${escapeHtml(badgeLabel)}</span>
      </div>
      <h3 class="pv-title">${escapeHtml(product.name)}</h3>

      <div class="pv-metrics-grid">
        <div class="pv-metric-box">
          <span>${escapeHtml(t("products.purchasePrice"))}</span>
          <strong>${escapeHtml(formatMoney(purchase))}</strong>
        </div>
        <div class="pv-metric-box is-revenue">
          <span>${escapeHtml(t("products.sellingPrice"))}</span>
          <strong class="text-revenue">${escapeHtml(formatMoney(selling))}</strong>
        </div>
        <div class="pv-metric-box ${unitProfit < 0 ? "is-loss" : "is-profit"}">
          <span>${escapeHtml(t("products.unitProfit"))}</span>
          <strong class="${unitProfit < 0 ? "text-danger" : "text-profit"}">${unitProfit >= 0 ? "+" : ""}${escapeHtml(formatMoney(unitProfit))}</strong>
        </div>
        <div class="pv-metric-box">
          <span>${escapeHtml(t("products.margin"))}</span>
          <strong>${marginPct}%</strong>
        </div>
        <div class="pv-metric-box">
          <span>${escapeHtml(t("products.inStock"))}</span>
          <strong>${formatInt(qty)}</strong>
        </div>
        <div class="pv-metric-box">
          <span>${escapeHtml(t("products.stockValuePurchase"))}</span>
          <strong>${escapeHtml(formatMoney(stockValue))}</strong>
        </div>
      </div>

      <div class="pv-section-title">${escapeHtml(t("products.salesStatsTitle"))}</div>
      <div class="pv-metrics-grid">
        <div class="pv-metric-box">
          <span>${escapeHtml(t("products.soldUnits"))}</span>
          <strong>${formatInt(soldUnits)}</strong>
        </div>
        <div class="pv-metric-box">
          <span>${escapeHtml(t("products.soldRevenue"))}</span>
          <strong class="text-revenue">${escapeHtml(formatMoney(soldRevenue))}</strong>
        </div>
        <div class="pv-metric-box ${soldProfit < 0 ? "is-loss" : "is-profit"}" style="grid-column: 1 / -1;">
          <span>${escapeHtml(t("products.soldProfit"))}</span>
          <strong class="${soldProfit < 0 ? "text-danger" : "text-profit"}">${soldProfit >= 0 ? "+" : ""}${escapeHtml(formatMoney(soldProfit))}</strong>
        </div>
      </div>

      <div class="pv-dates">
        <div class="pv-dates-row">
          <span>${escapeHtml(t("products.idLabel"))}</span>
          <strong class="product-id">${escapeHtml(shortId(product.id))}</strong>
        </div>
        <div class="pv-dates-row">
          <span>${escapeHtml(t("products.dateAdded"))}</span>
          <span>${escapeHtml(formatDateTime(product.created_at))}</span>
        </div>
        <div class="pv-dates-row">
          <span>${escapeHtml(t("products.lastModified"))}</span>
          <span>${escapeHtml(formatDateTime(product.updated_at))}</span>
        </div>
      </div>
    `;

    const sellBtn = document.getElementById("productViewSellBtn");
    sellBtn.disabled = isOut;

    document.getElementById("productViewModal").hidden = false;
  }

  function openDeleteModal(productId) {
    const prod = state.products.find((p) => p.id === productId);
    if (!prod) return;
    state.deleteTargetId = productId;
    document.getElementById("deleteModalBody").textContent = t("products.deleteConfirmBody", { name: prod.name });
    document.getElementById("deleteModal").hidden = false;
  }

  async function confirmDeleteProduct() {
    if (!state.deleteTargetId) return;
    const id = state.deleteTargetId;
    const prod = state.products.find((p) => p.id === id);
    const btn = document.getElementById("confirmDeleteBtn");
    btn.disabled = true;

    try {
      await DataService.deleteProduct(id);
      if (prod && prod.image_url) {
        DataService.removeProductImageByUrl(prod.image_url);
      }
      state.products = state.products.filter((p) => p.id !== id);
      if (state.saleProductId === id) state.saleProductId = "";
      closeModal("deleteModal");
      showToast(t("toast.productDeleted"), "success");
      renderAll();
    } catch (err) {
      showToast(mapErrorMessage(err), "error");
    } finally {
      btn.disabled = false;
      state.deleteTargetId = null;
    }
  }

  // ===========================================================================
  // SALES REGISTRATION
  // ===========================================================================
  function renderSellView() {
    const select = document.getElementById("saleProductSelect");
    const q = state.saleSearch.trim().toLowerCase();
    const candidates = state.products.filter((p) => !q || p.name.toLowerCase().includes(q));

    const prevSelected = state.saleProductId;
    select.innerHTML = `<option value="">${escapeHtml(t("sales.selectPlaceholder"))}</option>`;

    candidates.forEach((p) => {
      const opt = document.createElement("option");
      opt.value = p.id;
      const stockTxt = Number(p.quantity) > 0 ? `${formatInt(p.quantity)}` : t("products.outOfStock");
      opt.textContent = `${p.name} — ${formatMoney(p.selling_price)} (${stockTxt})`;
      if (p.id === prevSelected) opt.selected = true;
      select.appendChild(opt);
    });

    if (prevSelected && !candidates.some((p) => p.id === prevSelected)) {
      select.value = "";
    }

    // 1-tap POS quick-pick product grid synced with select & search
    const qpWrap = document.getElementById("saleQuickPickWrap");
    const qpGrid = document.getElementById("saleQuickPickGrid");
    if (qpWrap && qpGrid) {
      const quickItems = candidates.slice(0, 8);
      if (quickItems.length === 0) {
        qpWrap.hidden = true;
      } else {
        qpWrap.hidden = false;
        qpGrid.innerHTML = quickItems
          .map((p) => {
            const avail = Number(p.quantity || 0);
            const active = p.id === state.saleProductId;
            return `
              <button type="button" class="quick-pick-card ${active ? "active" : ""}" data-pick-sale="${escapeHtml(p.id)}" ${avail <= 0 ? "disabled" : ""}>
                <span class="quick-pick-thumb">${p.image_url ? `<img src="${escapeHtml(p.image_url)}" alt="" loading="lazy" />` : ICONS.box}</span>
                <span class="quick-pick-meta">
                  <span class="quick-pick-name">${escapeHtml(p.name)}</span>
                  <span class="quick-pick-price">${escapeHtml(formatMoney(p.selling_price))} · ${formatInt(avail)}</span>
                </span>
              </button>
            `;
          })
          .join("");
      }
    }

    updateSaleCalculation();

    // Today's recent sales
    const todayKey = formatDateKey(new Date());
    const todaySales = state.sales.filter((s) => formatDateKey(s.created_at) === todayKey).slice(0, 6);
    const list = document.getElementById("sellTodayList");
    if (todaySales.length === 0) {
      list.innerHTML = `<div class="empty-state empty-state-compact"><p>${escapeHtml(t("dashboard.noSalesYet"))}</p></div>`;
    } else {
      list.innerHTML = todaySales.map(renderRecentSaleItem).join("");
    }
  }

  function updateSaleCalculation() {
    const select = document.getElementById("saleProductSelect");
    const productId = select.value || "";
    state.saleProductId = productId;

    const product = state.products.find((p) => p.id === productId);
    const previewBox = document.getElementById("selectedProductBox");
    const summaryEmpty = document.getElementById("saleSummaryEmpty");
    const summaryRows = document.getElementById("saleSummaryRows");
    const errBox = document.getElementById("saleStockError");
    const unitBox = document.getElementById("saleUnitPriceBox");
    const confirmBtn = document.getElementById("confirmSaleBtn");
    const qtyInput = document.getElementById("saleQtyInput");

    errBox.hidden = true;

    if (!product) {
      previewBox.hidden = true;
      summaryEmpty.hidden = false;
      summaryRows.hidden = true;
      unitBox.textContent = "—";
      confirmBtn.disabled = true;
      const qqRow = document.getElementById("saleQuickQtyRow");
      if (qqRow) qqRow.hidden = true;
      return;
    }

    const avail = Number(product.quantity || 0);
    const qty = Math.max(0, parseInt(qtyInput.value, 10) || 0);
    const purchase = Number(product.purchase_price || 0);
    const selling = Number(product.selling_price || 0);

    const revenue = roundMoney(selling * qty);
    const cost = roundMoney(purchase * qty);
    const profit = roundMoney(revenue - cost);
    const remaining = avail - qty;

    previewBox.hidden = false;
    summaryEmpty.hidden = true;
    summaryRows.hidden = false;

    const thumb = document.getElementById("saleProductThumb");
    thumb.innerHTML = product.image_url
      ? `<img src="${escapeHtml(product.image_url)}" alt="" />`
      : ICONS.box;
    document.getElementById("saleProductName").textContent = product.name;
    document.getElementById("saleProductCategory").textContent = getCategoryLabel(product.category);
    const availEl = document.getElementById("saleAvailableQty");
    availEl.textContent = formatInt(avail);
    availEl.className = avail === 0 ? "text-danger" : "";

    unitBox.textContent = formatMoney(selling);
    document.getElementById("sumUnitPurchase").textContent = formatMoney(purchase);
    document.getElementById("sumUnitSelling").textContent = formatMoney(selling);
    document.getElementById("sumCost").textContent = formatMoney(cost);
    document.getElementById("sumRevenue").textContent = formatMoney(revenue);

    const sumProfit = document.getElementById("sumProfit");
    sumProfit.textContent = `${profit >= 0 ? "+" : ""}${formatMoney(profit)}`;
    sumProfit.className = profit < 0 ? "text-danger" : "";

    const sumMarginBadge = document.getElementById("sumMarginBadge");
    if (sumMarginBadge) {
      const mPct = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;
      sumMarginBadge.textContent = `${mPct >= 0 ? "+" : ""}${mPct}%`;
      sumMarginBadge.classList.toggle("is-loss", profit < 0);
    }

    // Quick-pick active card highlight
    document.querySelectorAll(".quick-pick-card[data-pick-sale]").forEach((card) => {
      card.classList.toggle("active", card.getAttribute("data-pick-sale") === productId);
    });

    // Quick quantity chips synced with available stock
    const qqRow = document.getElementById("saleQuickQtyRow");
    if (qqRow) {
      qqRow.hidden = avail <= 0;
      qqRow.querySelectorAll("[data-quick-qty]").forEach((chip) => {
        const val = parseInt(chip.getAttribute("data-quick-qty"), 10);
        chip.disabled = val > avail;
        chip.classList.toggle("active", val === qty);
      });
    }

    document.getElementById("sumStockAfter").textContent = formatInt(Math.max(0, remaining));

    if (avail === 0) {
      errBox.textContent = t("sales.outOfStockMsg");
      errBox.hidden = false;
      confirmBtn.disabled = true;
    } else if (qty <= 0) {
      errBox.textContent = t("toast.invalidQuantity");
      errBox.hidden = false;
      confirmBtn.disabled = true;
    } else if (qty > avail) {
      errBox.textContent = t("sales.insufficientStock", { n: formatInt(avail) });
      errBox.hidden = false;
      confirmBtn.disabled = true;
    } else {
      confirmBtn.disabled = state.isSubmittingSale;
    }
  }

  async function handleSaleSubmit(e) {
    e.preventDefault();
    if (state.isSubmittingSale) return;
    if (DataService.mode === "unconfigured") {
      openSettingsModal();
      return;
    }
    if (!navigator.onLine && DataService.mode === "supabase") {
      showToast(t("toast.offlineAction"), "warning");
      return;
    }

    const productId = document.getElementById("saleProductSelect").value;
    const qty = parseInt(document.getElementById("saleQtyInput").value, 10);
    const product = state.products.find((p) => p.id === productId);
    const errBox = document.getElementById("saleStockError");

    if (!product || !Number.isFinite(qty) || qty <= 0) {
      errBox.textContent = t("toast.invalidQuantity");
      errBox.hidden = false;
      return;
    }
    if (qty > Number(product.quantity)) {
      errBox.textContent = t("sales.insufficientStock", { n: formatInt(product.quantity) });
      errBox.hidden = false;
      return;
    }

    state.isSubmittingSale = true;
    const btn = document.getElementById("confirmSaleBtn");
    const btnText = document.getElementById("confirmSaleBtnText");
    btn.disabled = true;
    btnText.textContent = t("sales.submittingBtn");

    try {
      const sale = await DataService.registerSale(productId, qty, state.saleRequestId);

      // Update local state immediately & reset idempotency key for the next distinct sale
      const pIdx = state.products.findIndex((p) => p.id === productId);
      if (pIdx !== -1) {
        state.products[pIdx] = {
          ...state.products[pIdx],
          quantity: Math.max(0, Number(state.products[pIdx].quantity) - qty),
          updated_at: sale.created_at
        };
      }
      if (!state.sales.some((s) => s.id === sale.id)) {
        state.sales.unshift(sale);
      }

      state.saleRequestId = uuid();
      document.getElementById("saleQtyInput").value = "1";
      showToast(t("toast.saleSuccess", { profit: formatMoney(sale.profit) }), "success");
      renderAll();

      // Re-sync with authoritative database state in background
      if (DataService.mode === "supabase") {
        loadAllData(false);
      }
    } catch (err) {
      errBox.textContent = mapErrorMessage(err);
      errBox.hidden = false;
      showToast(mapErrorMessage(err), "error");
    } finally {
      state.isSubmittingSale = false;
      btnText.textContent = t("sales.confirmBtn");
      updateSaleCalculation();
    }
  }

  // ===========================================================================
  // SALES HISTORY & CSV EXPORT
  // ===========================================================================
  function getFilteredSalesHistory() {
    const q = state.historySearch.trim().toLowerCase();
    return state.sales.filter((s) => {
      if (q && !String(s.product_name_snapshot || "").toLowerCase().includes(q)) return false;
      const dateKey = formatDateKey(s.created_at);
      if (state.historyStart && dateKey < state.historyStart) return false;
      if (state.historyEnd && dateKey > state.historyEnd) return false;
      return true;
    });
  }

  function renderHistory() {
    const filtered = getFilteredSalesHistory();
    const totalUnits = filtered.reduce((sum, s) => sum + Number(s.quantity || 0), 0);
    const totalRevenue = roundMoney(filtered.reduce((sum, s) => sum + Number(s.revenue || 0), 0));
    const totalProfit = roundMoney(filtered.reduce((sum, s) => sum + Number(s.profit || 0), 0));

    document.getElementById("histTotalCount").textContent = formatInt(filtered.length);
    document.getElementById("histTotalUnits").textContent = formatInt(totalUnits);
    document.getElementById("histTotalRevenue").textContent = formatMoney(totalRevenue);
    const histProfEl = document.getElementById("histTotalProfit");
    histProfEl.textContent = formatMoney(totalProfit);
    histProfEl.className = totalProfit < 0 ? "text-danger" : "text-profit";

    const tbody = document.getElementById("historyTableBody");
    const mobileList = document.getElementById("historyMobileList");
    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="table-empty">${escapeHtml(t("history.emptyTitle"))} — ${escapeHtml(t("history.emptyBody"))}</td></tr>`;
      if (mobileList) {
        mobileList.innerHTML = `<div class="empty-state empty-state-compact"><h3>${escapeHtml(t("history.emptyTitle"))}</h3><p>${escapeHtml(t("history.emptyBody"))}</p></div>`;
      }
    } else {
      tbody.innerHTML = filtered
        .map((s) => {
          const img = getProductImageForSale(s);
          const prod = state.products.find((p) => p.id === s.product_id);
          const cat = prod ? prod.category : "other";
          const deletedTag = !prod && s.product_id ? ` <span class="cat-badge">${escapeHtml(t("history.deletedProduct"))}</span>` : "";
          return `
            <tr>
              <td>
                <div class="table-product-cell">
                  ${renderThumbHtml(img, cat)}
                  <div>
                    <strong>${escapeHtml(s.product_name_snapshot)}</strong>${deletedTag}
                  </div>
                </div>
              </td>
              <td class="num"><span class="qty-pill">×${formatInt(s.quantity)}</span></td>
              <td class="num text-muted">${escapeHtml(formatMoney(s.purchase_price_snapshot))}</td>
              <td class="num">${escapeHtml(formatMoney(s.selling_price_snapshot))}</td>
              <td class="num text-revenue"><strong>${escapeHtml(formatMoney(s.revenue))}</strong></td>
              <td class="num"><span class="table-profit-pill ${Number(s.profit) < 0 ? "is-loss" : ""}">${Number(s.profit) >= 0 ? "+" : ""}${escapeHtml(formatMoney(s.profit))}</span></td>
              <td>${escapeHtml(formatDateTime(s.created_at))}</td>
            </tr>
          `;
        })
        .join("");

      if (mobileList) {
        mobileList.innerHTML = filtered
          .map((s) => {
            const img = getProductImageForSale(s);
            const prod = state.products.find((p) => p.id === s.product_id);
            const cat = prod ? prod.category : "other";
            const deletedTag = !prod && s.product_id ? `<span class="cat-badge">${escapeHtml(t("history.deletedProduct"))}</span>` : "";
            const isLoss = Number(s.profit) < 0;
            return `
              <article class="mobile-sale-card">
                <div class="mobile-sale-top">
                  ${renderThumbHtml(img, cat)}
                  <div class="mobile-sale-title-wrap">
                    <div class="mobile-sale-title">${escapeHtml(s.product_name_snapshot)}</div>
                    <div class="mobile-sale-date">${escapeHtml(formatDateTime(s.created_at))} ${deletedTag}</div>
                  </div>
                  <span class="count-pill neutral">×${formatInt(s.quantity)}</span>
                </div>
                <div class="mobile-sale-metrics">
                  <div class="m-metric">
                    <span>${escapeHtml(t("history.colPurchase"))}</span>
                    <strong>${escapeHtml(formatMoney(s.purchase_price_snapshot))}</strong>
                  </div>
                  <div class="m-metric">
                    <span>${escapeHtml(t("history.colSelling"))}</span>
                    <strong>${escapeHtml(formatMoney(s.selling_price_snapshot))}</strong>
                  </div>
                  <div class="m-metric">
                    <span>${escapeHtml(t("history.colRevenue"))}</span>
                    <strong class="text-revenue">${escapeHtml(formatMoney(s.revenue))}</strong>
                  </div>
                  <div class="m-metric">
                    <span>${escapeHtml(t("history.colProfit"))}</span>
                    <strong class="${isLoss ? "text-danger" : "text-profit"}">${isLoss ? "" : "+"}${escapeHtml(formatMoney(s.profit))}</strong>
                  </div>
                </div>
              </article>
            `;
          })
          .join("");
      }
    }

    // Daily Totals
    const dailyMap = new Map();
    const monthlyMap = new Map();
    filtered.forEach((s) => {
      const dk = formatDateKey(s.created_at);
      if (!dailyMap.has(dk)) dailyMap.set(dk, { key: dk, units: 0, revenue: 0, profit: 0 });
      const d = dailyMap.get(dk);
      d.units += Number(s.quantity || 0);
      d.revenue = roundMoney(d.revenue + Number(s.revenue || 0));
      d.profit = roundMoney(d.profit + Number(s.profit || 0));

      const mk = formatMonthKey(s.created_at);
      if (!monthlyMap.has(mk)) monthlyMap.set(mk, { key: mk, units: 0, revenue: 0, profit: 0 });
      const m = monthlyMap.get(mk);
      m.units += Number(s.quantity || 0);
      m.revenue = roundMoney(m.revenue + Number(s.revenue || 0));
      m.profit = roundMoney(m.profit + Number(s.profit || 0));
    });

    const dailyRows = Array.from(dailyMap.values()).sort((a, b) => b.key.localeCompare(a.key));
    const monthlyRows = Array.from(monthlyMap.values()).sort((a, b) => b.key.localeCompare(a.key));
    const maxDailyRev = Math.max(...dailyRows.map((r) => Number(r.revenue || 0)), 1);
    const maxMonthlyRev = Math.max(...monthlyRows.map((r) => Number(r.revenue || 0)), 1);

    document.getElementById("historyDailyBody").innerHTML = dailyRows.length
      ? dailyRows
          .map((r) => {
            const pct = Math.max(4, Math.min(100, Math.round((Number(r.revenue || 0) / maxDailyRev) * 100)));
            return `
          <tr>
            <td><strong>${escapeHtml(formatShortDate(r.key))}</strong></td>
            <td class="num"><span class="qty-pill">${formatInt(r.units)}</span></td>
            <td class="num text-revenue">
              <strong>${escapeHtml(formatMoney(r.revenue))}</strong>
              <div class="table-ratio-bar" aria-hidden="true"><div class="table-ratio-fill" style="width:${pct}%"></div></div>
            </td>
            <td class="num"><span class="table-profit-pill ${r.profit < 0 ? "is-loss" : ""}">${r.profit >= 0 ? "+" : ""}${escapeHtml(formatMoney(r.profit))}</span></td>
          </tr>
        `;
          })
          .join("")
      : `<tr><td colspan="4" class="table-empty">${escapeHtml(t("history.emptyTitle"))}</td></tr>`;

    document.getElementById("historyMonthlyBody").innerHTML = monthlyRows.length
      ? monthlyRows
          .map((r) => {
            const pct = Math.max(4, Math.min(100, Math.round((Number(r.revenue || 0) / maxMonthlyRev) * 100)));
            return `
          <tr>
            <td><strong>${escapeHtml(formatMonthLabel(r.key))}</strong></td>
            <td class="num"><span class="qty-pill">${formatInt(r.units)}</span></td>
            <td class="num text-revenue">
              <strong>${escapeHtml(formatMoney(r.revenue))}</strong>
              <div class="table-ratio-bar" aria-hidden="true"><div class="table-ratio-fill" style="width:${pct}%"></div></div>
            </td>
            <td class="num"><span class="table-profit-pill ${r.profit < 0 ? "is-loss" : ""}">${r.profit >= 0 ? "+" : ""}${escapeHtml(formatMoney(r.profit))}</span></td>
          </tr>
        `;
          })
          .join("")
      : `<tr><td colspan="4" class="table-empty">${escapeHtml(t("history.emptyTitle"))}</td></tr>`;
  }

  function csvSafeCell(value) {
    let str = String(value ?? "");
    // Mitigate CSV formula injection in Excel
    if (/^[=+\-@\t\r]/.test(str)) {
      str = "'" + str;
    }
    return `"${str.replace(/"/g, '""')}"`;
  }

  function exportHistoryCsv() {
    const rows = getFilteredSalesHistory();
    if (rows.length === 0) {
      showToast(t("history.emptyTitle"), "warning");
      return;
    }

    const headers = [
      "ID",
      t("history.colProduct"),
      t("history.colQty"),
      `${t("history.colPurchase")} (MAD)`,
      `${t("history.colSelling")} (MAD)`,
      `${t("history.colRevenue")} (MAD)`,
      `${t("dashboard.dailyColCost")} (MAD)`,
      `${t("history.colProfit")} (MAD)`,
      t("history.colDate")
    ];

    const lines = [headers.map(csvSafeCell).join(",")];
    rows.forEach((s) => {
      lines.push(
        [
          s.id,
          s.product_name_snapshot,
          s.quantity,
          Number(s.purchase_price_snapshot).toFixed(2),
          Number(s.selling_price_snapshot).toFixed(2),
          Number(s.revenue).toFixed(2),
          Number(s.cost).toFixed(2),
          Number(s.profit).toFixed(2),
          s.created_at
        ]
          .map(csvSafeCell)
          .join(",")
      );
    });

    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `yasserstocks-ventes-${formatDateKey(new Date())}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(t("toast.csvExported"), "success");
  }

  // ===========================================================================
  // SETTINGS MODAL
  // ===========================================================================
  function openSettingsModal() {
    const cfg = DataService.loadConfig();
    document.getElementById("cfgUrlInput").value = cfg.SUPABASE_URL || "";
    document.getElementById("cfgKeyInput").value = cfg.SUPABASE_ANON_KEY || "";
    document.getElementById("cfgBucketInput").value = cfg.STORAGE_BUCKET || "product-images";
    document.getElementById("cfgThresholdInput").value = DataService.getStoredThreshold();
    document.getElementById("settingsError").hidden = true;

    const previewBtn = document.getElementById("togglePreviewBtn");
    const disconnectBtn = document.getElementById("disconnectSupabaseBtn");
    const previewTools = document.getElementById("previewTools");

    disconnectBtn.hidden = DataService.mode !== "supabase";
    previewTools.hidden = DataService.mode !== "preview";
    previewBtn.textContent =
      DataService.mode === "preview" ? t("settings.exitLocalPreview") : t("settings.enableLocalPreview");
    previewBtn.hidden = DataService.mode === "supabase";

    document.getElementById("settingsModal").hidden = false;
  }

  async function handleSettingsSubmit(e) {
    e.preventDefault();
    const errBox = document.getElementById("settingsError");
    errBox.hidden = true;

    const url = document.getElementById("cfgUrlInput").value.trim();
    const key = document.getElementById("cfgKeyInput").value.trim();
    const bucket = document.getElementById("cfgBucketInput").value.trim() || "product-images";
    const threshold = parseInt(document.getElementById("cfgThresholdInput").value, 10);

    // Always allow updating threshold even if Supabase fields are empty in preview mode
    if (!url && !key && DataService.mode === "preview") {
      DataService.setStoredThreshold(Number.isFinite(threshold) ? threshold : 3);
      closeModal("settingsModal");
      renderAll();
      return;
    }

    const saveBtn = document.getElementById("saveSettingsBtn");
    saveBtn.disabled = true;

    try {
      await DataService.saveAndTestSupabaseConfig(url, key, bucket, Number.isFinite(threshold) ? threshold : 3);
      startRealtime();
      await loadAllData(false);
      closeModal("settingsModal");
      showToast(t("settings.savedMsg"), "success");
    } catch (err) {
      if (err && err.code === "SERVICE_ROLE_BLOCKED") {
        errBox.textContent = t("settings.serviceRoleBlocked");
      } else {
        errBox.textContent = `${t("settings.connectionFailed")} (${err.message || ""})`;
      }
      errBox.hidden = false;
    } finally {
      saveBtn.disabled = false;
    }
  }

  // ===========================================================================
  // MODAL HELPERS & GLOBAL RENDER
  // ===========================================================================
  function checkParametreRoute() {
    const path = String(window.location.pathname || "").toLowerCase().replace(/\/+$/, "");
    const hash = String(window.location.hash || "").toLowerCase().replace(/\/+$/, "");
    const search = String(window.location.search || "").toLowerCase();
    const wantsSettings =
      path.endsWith("/parametre") ||
      path.endsWith("/parametres") ||
      hash === "#/parametre" ||
      hash === "#parametre" ||
      hash === "#/parametres" ||
      hash === "#parametres" ||
      search.includes("parametre");

    if (wantsSettings) {
      openSettingsModal();
    }
  }

  function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.hidden = true;
    if (modalId === "settingsModal") {
      const hash = String(window.location.hash || "").toLowerCase();
      if (hash.includes("parametre")) {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    }
  }

  function renderAll() {
    renderDashboard();
    renderProducts();
    renderSellView();
    renderHistory();
  }

  // ===========================================================================
  // EVENT BINDINGS
  // ===========================================================================
  function bindEvents() {
    // Navigation buttons (sidebar + mobile bottom nav)
    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.getAttribute("data-view")));
    });

    // Quick actions
    document.getElementById("sidebarQuickSaleBtn").addEventListener("click", () => switchView("sell"));
    document.getElementById("dashQuickSaleBtn").addEventListener("click", () => switchView("sell"));
    document.getElementById("dashAddProductBtn").addEventListener("click", () => openProductModal(null));
    document.getElementById("openAddProductBtn").addEventListener("click", () => openProductModal(null));
    document.getElementById("openCategoriesBtn").addEventListener("click", openCategoriesModal);
    document.getElementById("viewAllSalesBtn").addEventListener("click", () => switchView("history"));
    document.getElementById("refreshBtn").addEventListener("click", () => loadAllData(true));

    // Categories modal & inline quick-add
    document.getElementById("categoryAddForm").addEventListener("submit", handleAddCategorySubmit);
    document.getElementById("quickAddCategoryToggleBtn").addEventListener("click", () => {
      const row = document.getElementById("inlineCategoryAddRow");
      row.hidden = !row.hidden;
      if (!row.hidden) document.getElementById("inlineCategoryInput").focus();
    });
    document.getElementById("inlineCategorySaveBtn").addEventListener("click", handleInlineAddCategory);
    document.getElementById("inlineCategoryInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleInlineAddCategory();
      }
    });
    document.getElementById("categoriesList").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-edit-cat]");
      if (editBtn) {
        state.editingCategoryId = editBtn.getAttribute("data-edit-cat");
        renderCategoriesModalList();
        const input = document.querySelector(`[data-rename-input="${state.editingCategoryId}"]`);
        if (input) input.focus();
        return;
      }
      const cancelBtn = e.target.closest("[data-cancel-cat]");
      if (cancelBtn) {
        state.editingCategoryId = null;
        renderCategoriesModalList();
        return;
      }
      const saveBtn = e.target.closest("[data-save-cat]");
      if (saveBtn) {
        const id = saveBtn.getAttribute("data-save-cat");
        const input = document.querySelector(`[data-rename-input="${id}"]`);
        const cat = state.categories.find((c) => c.id === id);
        if (!cat || !input) return;
        const newName = input.value.trim();
        const errBox = document.getElementById("categoryFormError");
        errBox.hidden = true;
        if (!newName) {
          errBox.textContent = t("categories.invalidName");
          errBox.hidden = false;
          return;
        }
        saveBtn.disabled = true;
        try {
          const oldName = cat.name;
          const updated = await DataService.renameCategory(id, oldName, newName);
          const idx = state.categories.findIndex((c) => c.id === id);
          if (idx !== -1) state.categories[idx] = updated;
          state.categories.sort((a, b) => String(a.name).localeCompare(String(b.name)));
          state.products = state.products.map((p) =>
            String(p.category || "").trim().toLowerCase() === String(oldName).trim().toLowerCase()
              ? { ...p, category: updated.name }
              : p
          );
          state.editingCategoryId = null;
          showToast(t("categories.renamedToast", { name: updated.name }), "success");
          renderCategoriesModalList();
          renderAll();
        } catch (err) {
          errBox.textContent = mapErrorMessage(err);
          errBox.hidden = false;
        } finally {
          saveBtn.disabled = false;
        }
        return;
      }
      const delBtn = e.target.closest("[data-delete-cat]");
      if (delBtn) {
        const id = delBtn.getAttribute("data-delete-cat");
        const cat = state.categories.find((c) => c.id === id);
        if (!cat) return;
        const count = state.products.filter(
          (p) => String(p.category || "").trim().toLowerCase() === String(cat.name || "").trim().toLowerCase()
        ).length;
        const msg =
          count > 0
            ? t("categories.deleteConfirmUsed", { name: cat.name, n: count })
            : t("categories.deleteConfirm", { name: cat.name });
        if (!window.confirm(msg)) return;
        try {
          await DataService.deleteCategory(id);
          state.categories = state.categories.filter((c) => c.id !== id);
          showToast(t("categories.deletedToast"), "success");
          renderCategoriesModalList();
          renderAll();
        } catch (err) {
          showToast(mapErrorMessage(err), "error");
        }
      }
    });

    // Settings modal stays hidden from normal navigation and opens via /parametre
    // Sync pills refresh data instead of opening settings
    document.getElementById("sidebarSyncPill").addEventListener("click", () => loadAllData(true));
    document.getElementById("mobileSyncBtn").addEventListener("click", () => loadAllData(true));
    window.addEventListener("hashchange", checkParametreRoute);
    window.addEventListener("popstate", checkParametreRoute);

    // Theme toggles (desktop sidebar + mobile header)
    document.getElementById("sidebarThemeToggle").addEventListener("click", toggleTheme);
    document.getElementById("mobileThemeToggle").addEventListener("click", toggleTheme);

    // Language switchers
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => applyLanguage(btn.getAttribute("data-lang")));
    });

    // Period filter segmented buttons
    document.querySelectorAll(".seg-btn[data-period]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const period = btn.getAttribute("data-period");
        state.period = period;
        document.querySelectorAll(".seg-btn[data-period]").forEach((b) => b.classList.toggle("active", b === btn));
        const customBox = document.getElementById("dashCustomRange");
        customBox.hidden = period !== "custom";
        if (period === "custom" && (!state.customStart || !state.customEnd)) {
          const today = new Date();
          const weekAgo = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6);
          state.customStart = formatDateKey(weekAgo);
          state.customEnd = formatDateKey(today);
          document.getElementById("dashStartDate").value = state.customStart;
          document.getElementById("dashEndDate").value = state.customEnd;
        }
        renderDashboard();
      });
    });

    document.getElementById("dashApplyRangeBtn").addEventListener("click", () => {
      state.customStart = document.getElementById("dashStartDate").value;
      state.customEnd = document.getElementById("dashEndDate").value;
      renderDashboard();
    });

    // Product filters
    document.getElementById("productSearchInput").addEventListener("input", (e) => {
      state.productSearch = e.target.value;
      renderProducts();
    });
    document.getElementById("productCategoryFilter").addEventListener("change", (e) => {
      state.productCategory = e.target.value;
      renderProducts();
    });
    document.getElementById("productSortSelect").addEventListener("change", (e) => {
      state.productSort = e.target.value;
      renderProducts();
    });

    // Delegated clicks inside dashboard low stock & products grid
    document.getElementById("mainContent").addEventListener("click", (e) => {
      const stockBtn = e.target.closest("[data-stock-delta]");
      if (stockBtn) {
        const pid = stockBtn.getAttribute("data-product-id");
        const delta = parseInt(stockBtn.getAttribute("data-stock-delta"), 10);
        handleStockAdjust(pid, delta);
        return;
      }

      const viewBtn = e.target.closest("[data-view-product]");
      if (viewBtn) {
        openProductViewModal(viewBtn.getAttribute("data-view-product"));
        return;
      }

      const editBtn = e.target.closest("[data-edit-product]");
      if (editBtn) {
        openProductModal(editBtn.getAttribute("data-edit-product"));
        return;
      }

      const delBtn = e.target.closest("[data-delete-product]");
      if (delBtn) {
        openDeleteModal(delBtn.getAttribute("data-delete-product"));
        return;
      }

      const sellBtn = e.target.closest("[data-quick-sell]");
      if (sellBtn) {
        state.saleProductId = sellBtn.getAttribute("data-quick-sell");
        state.saleRequestId = uuid();
        document.getElementById("saleQtyInput").value = "1";
        switchView("sell");
      }
    });

    // Product modal form & image controls
    document.getElementById("productForm").addEventListener("submit", handleProductSubmit);
    document.getElementById("prodPurchaseInput").addEventListener("input", updateProductProfitPreview);
    document.getElementById("prodSellingInput").addEventListener("input", updateProductProfitPreview);

    document.getElementById("chooseImageBtn").addEventListener("click", () => {
      document.getElementById("prodImageFile").click();
    });
    document.getElementById("prodImageFile").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
        showToast(t("toast.invalidImageType"), "error");
        e.target.value = "";
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        showToast(t("toast.imageTooLarge"), "error");
        e.target.value = "";
        return;
      }
      state.editingImageFile = file;
      state.editingImageRemoved = false;
      const reader = new FileReader();
      reader.onload = (ev) => updateProductImagePreview(ev.target.result);
      reader.readAsDataURL(file);
    });
    document.getElementById("removeImageBtn").addEventListener("click", () => {
      state.editingImageFile = null;
      state.editingImageRemoved = true;
      document.getElementById("prodImageFile").value = "";
      updateProductImagePreview("");
    });

    // Product view modal footer actions
    document.getElementById("productViewEditBtn").addEventListener("click", () => {
      const id = state.viewingProductId;
      closeModal("productViewModal");
      if (id) openProductModal(id);
    });
    document.getElementById("productViewSellBtn").addEventListener("click", () => {
      const id = state.viewingProductId;
      closeModal("productViewModal");
      if (id) {
        state.saleProductId = id;
        state.saleRequestId = uuid();
        document.getElementById("saleQtyInput").value = "1";
        switchView("sell");
      }
    });

    // Delete modal confirm
    document.getElementById("confirmDeleteBtn").addEventListener("click", confirmDeleteProduct);

    // Sell view controls
    document.getElementById("saleProductSearch").addEventListener("input", (e) => {
      state.saleSearch = e.target.value;
      renderSellView();
    });
    document.getElementById("saleProductSelect").addEventListener("change", () => {
      state.saleRequestId = uuid();
      updateSaleCalculation();
    });
    document.getElementById("saleQuickPickGrid").addEventListener("click", (e) => {
      const card = e.target.closest("[data-pick-sale]");
      if (!card || card.disabled) return;
      const pid = card.getAttribute("data-pick-sale");
      document.getElementById("saleProductSelect").value = pid;
      state.saleProductId = pid;
      state.saleRequestId = uuid();
      updateSaleCalculation();
    });
    document.getElementById("saleQuickQtyRow").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-quick-qty]");
      if (!chip || chip.disabled) return;
      document.getElementById("saleQtyInput").value = chip.getAttribute("data-quick-qty");
      updateSaleCalculation();
    });
    document.getElementById("saleQtyInput").addEventListener("input", updateSaleCalculation);
    document.getElementById("saleQtyMinus").addEventListener("click", () => {
      const input = document.getElementById("saleQtyInput");
      input.value = String(Math.max(1, (parseInt(input.value, 10) || 1) - 1));
      updateSaleCalculation();
    });
    document.getElementById("saleQtyPlus").addEventListener("click", () => {
      const input = document.getElementById("saleQtyInput");
      const prod = state.products.find((p) => p.id === state.saleProductId);
      const max = prod ? Math.max(1, Number(prod.quantity)) : 9999;
      input.value = String(Math.min(max, (parseInt(input.value, 10) || 0) + 1));
      updateSaleCalculation();
    });
    document.getElementById("saleForm").addEventListener("submit", handleSaleSubmit);

    // History filters & CSV
    document.getElementById("historySearchInput").addEventListener("input", (e) => {
      state.historySearch = e.target.value;
      renderHistory();
    });
    document.getElementById("historyStartDate").addEventListener("change", (e) => {
      state.historyStart = e.target.value;
      renderHistory();
    });
    document.getElementById("historyEndDate").addEventListener("change", (e) => {
      state.historyEnd = e.target.value;
      renderHistory();
    });
    document.getElementById("historyClearFiltersBtn").addEventListener("click", () => {
      state.historySearch = "";
      state.historyStart = "";
      state.historyEnd = "";
      document.getElementById("historySearchInput").value = "";
      document.getElementById("historyStartDate").value = "";
      document.getElementById("historyEndDate").value = "";
      renderHistory();
    });
    document.getElementById("exportCsvBtn").addEventListener("click", exportHistoryCsv);

    // Settings form
    document.getElementById("settingsForm").addEventListener("submit", handleSettingsSubmit);
    document.getElementById("togglePreviewBtn").addEventListener("click", async () => {
      if (DataService.mode === "preview") {
        DataService.exitPreviewMode();
      } else {
        DataService.enablePreviewMode();
        showToast(t("toast.localPreviewEnabled"), "success");
      }
      closeModal("settingsModal");
      await loadAllData(false);
    });
    document.getElementById("disconnectSupabaseBtn").addEventListener("click", async () => {
      DataService.disconnectSupabase();
      showToast(t("toast.disconnected"), "info");
      closeModal("settingsModal");
      await loadAllData(false);
    });
    document.getElementById("resetDemoBtn").addEventListener("click", async () => {
      DataService.resetPreviewData();
      showToast(t("toast.demoReset"), "success");
      await loadAllData(false);
    });

    // Modal closing (close buttons, backdrop, Escape key)
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.getAttribute("data-close-modal")));
    });
    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) backdrop.hidden = true;
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-backdrop").forEach((m) => (m.hidden = true));
      }
    });

    // Responsive chart resize
    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (state.view === "dashboard") renderDashboard();
      }, 120);
    });

    // Online / offline / tab focus sync
    window.addEventListener("online", () => {
      if (DataService.mode === "supabase") {
        loadAllData(false);
        startRealtime();
      } else {
        renderSyncStatus();
      }
    });
    window.addEventListener("offline", () => {
      renderSyncStatus();
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && DataService.mode === "supabase" && navigator.onLine) {
        loadAllData(false);
      }
    });
  }

  // ===========================================================================
  // BOOTSTRAP
  // ===========================================================================
  async function init() {
    hydrateIcons();
    bindEvents();

    const initResult = DataService.init();
    applyLanguage(state.lang);

    if (initResult.error === "SERVICE_ROLE_BLOCKED") {
      showToast(t("settings.serviceRoleBlocked"), "error");
    }

    // Load IndexedDB cache immediately for instant startup when Supabase is configured
    if (DataService.mode === "supabase") {
      const cached = await DataService.loadCachedData();
      if (cached) {
        state.products = cached.products;
        state.sales = cached.sales;
        state.categories = cached.categories || [];
        renderAll();
      }
      startRealtime();
    }

    await loadAllData(false);
    checkParametreRoute();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
