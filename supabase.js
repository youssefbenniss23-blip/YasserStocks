/**
 * YasserStocks - Data & Cloud Synchronization Layer
 * Supports:
 *   1. Supabase (PostgreSQL + Atomic RPCs + Storage + Realtime) as primary source of truth.
 *   2. IndexedDB read-cache for instant loads & offline visibility (never silently loses writes).
 *   3. Optional explicit Local Preview mode (clearly labeled) for testing before Supabase setup.
 */
(function () {
  "use strict";

  const STORAGE_KEYS = {
    CONFIG: "yasserstocks_supabase_config_v1",
    PREVIEW_MODE: "yasserstocks_local_preview_v1",
    THRESHOLD: "yasserstocks_low_stock_threshold_v1",
    LOCAL_PRODUCTS: "yasserstocks_local_products_v1",
    LOCAL_SALES: "yasserstocks_local_sales_v1"
  };

  const IDB_NAME = "yasserstocks_cache_v1";
  const IDB_VERSION = 1;

  function roundMoney(value) {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  }

  function uuid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  /**
   * Safety guard: block accidental use of a Supabase service_role or secret key.
   */
  function isForbiddenSecretKey(key) {
    if (!key || typeof key !== "string") return false;
    const trimmed = key.trim();
    if (trimmed.startsWith("sb_secret_")) return true;
    const parts = trimmed.split(".");
    if (parts.length === 3) {
      try {
        const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
        if (payload && payload.role === "service_role") return true;
      } catch (_err) {
        // Non-JWT publishable keys (e.g. sb_publishable_...) are fine
      }
    }
    return false;
  }

  /**
   * Optional IndexedDB read-cache helpers
   */
  function openCacheDB() {
    return new Promise((resolve) => {
      if (!window.indexedDB) {
        resolve(null);
        return;
      }
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = function (e) {
        const db = e.target.result;
        if (!db.objectStoreNames.contains("cache")) {
          db.createObjectStore("cache", { keyPath: "key" });
        }
      };
      req.onsuccess = function (e) {
        resolve(e.target.result);
      };
      req.onerror = function () {
        resolve(null);
      };
    });
  }

  async function cacheSet(key, value) {
    try {
      const db = await openCacheDB();
      if (!db) return;
      await new Promise((resolve) => {
        const tx = db.transaction("cache", "readwrite");
        tx.objectStore("cache").put({ key, value, updatedAt: Date.now() });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch (_err) {
      // Cache failure should never break app
    }
  }

  async function cacheGet(key) {
    try {
      const db = await openCacheDB();
      if (!db) return null;
      return await new Promise((resolve) => {
        const tx = db.transaction("cache", "readonly");
        const req = tx.objectStore("cache").get(key);
        req.onsuccess = () => resolve(req.result ? req.result.value : null);
        req.onerror = () => resolve(null);
      });
    } catch (_err) {
      return null;
    }
  }

  /**
   * Compress & resize uploaded images cleanly in browser before sending to Supabase Storage.
   * Keeps shop photos sharp and fast on mobile connections.
   */
  async function compressImage(file) {
    if (!file) return null;
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      const err = new Error("INVALID_IMAGE_TYPE");
      err.code = "INVALID_IMAGE_TYPE";
      throw err;
    }
    if (file.size > 5 * 1024 * 1024) {
      const err = new Error("IMAGE_TOO_LARGE");
      err.code = "IMAGE_TOO_LARGE";
      throw err;
    }
    // Keep GIFs as-is to preserve animations
    if (file.type === "image/gif") {
      return { blob: file, ext: "gif", contentType: "image/gif" };
    }

    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = function (ev) {
        const img = new Image();
        img.onload = function () {
          const maxDim = 960;
          let width = img.width;
          let height = img.height;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(
            function (blob) {
              if (blob) {
                resolve({ blob, ext: "webp", contentType: "image/webp" });
              } else {
                const fallbackExt = file.type === "image/png" ? "png" : "jpg";
                resolve({ blob: file, ext: fallbackExt, contentType: file.type });
              }
            },
            "image/webp",
            0.84
          );
        };
        img.onerror = function () {
          const fallbackExt = file.type === "image/png" ? "png" : "jpg";
          resolve({ blob: file, ext: fallbackExt, contentType: file.type });
        };
        img.src = ev.target.result;
      };
      reader.onerror = function () {
        const fallbackExt = file.type === "image/png" ? "png" : "jpg";
        resolve({ blob: file, ext: fallbackExt, contentType: file.type });
      };
      reader.readAsDataURL(file);
    });
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("IMAGE_READ_FAILED"));
      reader.readAsDataURL(file);
    });
  }

  function createSeedPreviewData() {
    const now = Date.now();
    const day = 86400000;
    const products = [
      {
        id: "11111111-1111-4111-8111-111111111101",
        name: "iPhone 15 128 Go Noir",
        category: "smartphones",
        image_url: "",
        purchase_price: 6800,
        selling_price: 7600,
        quantity: 6,
        created_at: new Date(now - 14 * day).toISOString(),
        updated_at: new Date(now - 1 * day).toISOString()
      },
      {
        id: "11111111-1111-4111-8111-111111111102",
        name: "Samsung Galaxy A55 5G",
        category: "smartphones",
        image_url: "",
        purchase_price: 2700,
        selling_price: 3250,
        quantity: 2,
        created_at: new Date(now - 12 * day).toISOString(),
        updated_at: new Date(now - 2 * day).toISOString()
      },
      {
        id: "11111111-1111-4111-8111-111111111103",
        name: "iPad Air M2 11\"",
        category: "tablets",
        image_url: "",
        purchase_price: 5400,
        selling_price: 6200,
        quantity: 4,
        created_at: new Date(now - 10 * day).toISOString(),
        updated_at: new Date(now - 3 * day).toISOString()
      },
      {
        id: "11111111-1111-4111-8111-111111111104",
        name: "MacBook Air M2 256 Go",
        category: "computers",
        image_url: "",
        purchase_price: 8900,
        selling_price: 9950,
        quantity: 3,
        created_at: new Date(now - 20 * day).toISOString(),
        updated_at: new Date(now - 1 * day).toISOString()
      },
      {
        id: "11111111-1111-4111-8111-111111111105",
        name: "Chargeur Rapide USB-C 20W",
        category: "accessories",
        image_url: "",
        purchase_price: 75,
        selling_price: 150,
        quantity: 24,
        created_at: new Date(now - 18 * day).toISOString(),
        updated_at: new Date(now - 2 * day).toISOString()
      },
      {
        id: "11111111-1111-4111-8111-111111111106",
        name: "AirPods Pro 2ème gén.",
        category: "accessories",
        image_url: "",
        purchase_price: 1650,
        selling_price: 2100,
        quantity: 1,
        created_at: new Date(now - 9 * day).toISOString(),
        updated_at: new Date(now - 1 * day).toISOString()
      },
      {
        id: "11111111-1111-4111-8111-111111111107",
        name: "HP Pavilion 15 i5 16 Go",
        category: "computers",
        image_url: "",
        purchase_price: 4900,
        selling_price: 5750,
        quantity: 0,
        created_at: new Date(now - 22 * day).toISOString(),
        updated_at: new Date(now - 1 * day).toISOString()
      },
      {
        id: "11111111-1111-4111-8111-111111111108",
        name: "Montre Connectée Redmi Watch 4",
        category: "other",
        image_url: "",
        purchase_price: 580,
        selling_price: 790,
        quantity: 8,
        created_at: new Date(now - 8 * day).toISOString(),
        updated_at: new Date(now - 2 * day).toISOString()
      }
    ];

    function makeSale(idx, product, qty, daysAgo, hoursOffset) {
      const revenue = roundMoney(product.selling_price * qty);
      const cost = roundMoney(product.purchase_price * qty);
      const profit = roundMoney(revenue - cost);
      const d = new Date(now - daysAgo * day);
      d.setHours(Math.min(20, Math.max(9, 10 + hoursOffset)), (idx * 17) % 60, 0, 0);
      return {
        id: "22222222-2222-4222-8222-" + String(100000000000 + idx),
        product_id: product.id,
        product_name_snapshot: product.name,
        product_image_snapshot: product.image_url || "",
        purchase_price_snapshot: product.purchase_price,
        selling_price_snapshot: product.selling_price,
        quantity: qty,
        revenue,
        cost,
        profit,
        client_request_id: "seed-" + idx,
        created_at: d.toISOString()
      };
    }

    const sales = [
      makeSale(1, products[1], 1, 0, 1),
      makeSale(2, products[4], 3, 0, 3),
      makeSale(3, products[5], 1, 0, 4),
      makeSale(4, products[0], 1, 1, 2),
      makeSale(5, products[4], 2, 1, 5),
      makeSale(6, products[7], 2, 2, 1),
      makeSale(7, products[2], 1, 3, 3),
      makeSale(8, products[3], 1, 4, 2),
      makeSale(9, products[1], 2, 5, 4),
      makeSale(10, products[4], 4, 6, 1),
      makeSale(11, products[6], 1, 9, 3),
      makeSale(12, products[0], 1, 12, 2)
    ];

    return { products, sales };
  }

  /**
   * Main Data Service
   */
  const DataService = {
    client: null,
    channel: null,
    mode: "unconfigured", // 'supabase' | 'preview' | 'unconfigured'
    config: {
      SUPABASE_URL: "",
      SUPABASE_ANON_KEY: "",
      STORAGE_BUCKET: "product-images",
      LOW_STOCK_THRESHOLD: 3
    },
    realtimeCallbacks: [],

    getStoredThreshold() {
      const saved = localStorage.getItem(STORAGE_KEYS.THRESHOLD);
      const parsed = saved !== null ? parseInt(saved, 10) : NaN;
      if (Number.isFinite(parsed) && parsed >= 0) return parsed;
      const fileConfig = window.YASSERSTOCKS_CONFIG || {};
      if (Number.isFinite(Number(fileConfig.LOW_STOCK_THRESHOLD)) && Number(fileConfig.LOW_STOCK_THRESHOLD) >= 0) {
        return Number(fileConfig.LOW_STOCK_THRESHOLD);
      }
      return 3;
    },

    setStoredThreshold(value) {
      const n = Math.max(0, parseInt(value, 10) || 0);
      localStorage.setItem(STORAGE_KEYS.THRESHOLD, String(n));
      this.config.LOW_STOCK_THRESHOLD = n;
    },

    loadConfig() {
      const fileCfg = window.YASSERSTOCKS_CONFIG || {};
      let storedCfg = {};
      try {
        storedCfg = JSON.parse(localStorage.getItem(STORAGE_KEYS.CONFIG) || "{}") || {};
      } catch (_err) {
        storedCfg = {};
      }

      // Stored browser config overrides file config if explicitly set
      const url = String(storedCfg.SUPABASE_URL || fileCfg.SUPABASE_URL || "").trim().replace(/\/+$/, "");
      const anonKey = String(storedCfg.SUPABASE_ANON_KEY || fileCfg.SUPABASE_ANON_KEY || "").trim();
      const bucket = String(storedCfg.STORAGE_BUCKET || fileCfg.STORAGE_BUCKET || "product-images").trim() || "product-images";
      const threshold = this.getStoredThreshold();

      this.config = {
        SUPABASE_URL: url,
        SUPABASE_ANON_KEY: anonKey,
        STORAGE_BUCKET: bucket,
        LOW_STOCK_THRESHOLD: threshold
      };

      return this.config;
    },

    init() {
      this.loadConfig();

      if (this.config.SUPABASE_URL && this.config.SUPABASE_ANON_KEY) {
        if (isForbiddenSecretKey(this.config.SUPABASE_ANON_KEY)) {
          this.mode = "unconfigured";
          this.client = null;
          return { mode: this.mode, error: "SERVICE_ROLE_BLOCKED" };
        }
        if (window.supabase && typeof window.supabase.createClient === "function") {
          this.client = window.supabase.createClient(
            this.config.SUPABASE_URL,
            this.config.SUPABASE_ANON_KEY,
            {
              auth: { persistSession: false, autoRefreshToken: false },
              realtime: { params: { eventsPerSecond: 10 } }
            }
          );
          this.mode = "supabase";
          return { mode: this.mode };
        }
      }

      if (localStorage.getItem(STORAGE_KEYS.PREVIEW_MODE) === "true") {
        this.ensurePreviewSeed();
        this.mode = "preview";
        this.client = null;
        return { mode: this.mode };
      }

      this.mode = "unconfigured";
      this.client = null;
      return { mode: this.mode };
    },

    ensurePreviewSeed() {
      if (!localStorage.getItem(STORAGE_KEYS.LOCAL_PRODUCTS) || !localStorage.getItem(STORAGE_KEYS.LOCAL_SALES)) {
        const seed = createSeedPreviewData();
        localStorage.setItem(STORAGE_KEYS.LOCAL_PRODUCTS, JSON.stringify(seed.products));
        localStorage.setItem(STORAGE_KEYS.LOCAL_SALES, JSON.stringify(seed.sales));
      }
    },

    resetPreviewData() {
      const seed = createSeedPreviewData();
      localStorage.setItem(STORAGE_KEYS.LOCAL_PRODUCTS, JSON.stringify(seed.products));
      localStorage.setItem(STORAGE_KEYS.LOCAL_SALES, JSON.stringify(seed.sales));
    },

    enablePreviewMode() {
      localStorage.setItem(STORAGE_KEYS.PREVIEW_MODE, "true");
      this.ensurePreviewSeed();
      this.teardownRealtime();
      this.client = null;
      this.mode = "preview";
    },

    exitPreviewMode() {
      localStorage.removeItem(STORAGE_KEYS.PREVIEW_MODE);
      this.init();
    },

    async saveAndTestSupabaseConfig(url, anonKey, bucket, threshold) {
      const cleanUrl = String(url || "").trim().replace(/\/+$/, "");
      const cleanKey = String(anonKey || "").trim();
      const cleanBucket = String(bucket || "product-images").trim() || "product-images";

      if (isForbiddenSecretKey(cleanKey)) {
        const err = new Error("SERVICE_ROLE_BLOCKED");
        err.code = "SERVICE_ROLE_BLOCKED";
        throw err;
      }

      if (!cleanUrl || !cleanKey) {
        const err = new Error("INVALID_CONFIG");
        err.code = "INVALID_CONFIG";
        throw err;
      }

      if (!window.supabase || typeof window.supabase.createClient !== "function") {
        const err = new Error("SUPABASE_SDK_MISSING");
        err.code = "SUPABASE_SDK_MISSING";
        throw err;
      }

      const testClient = window.supabase.createClient(cleanUrl, cleanKey, {
        auth: { persistSession: false, autoRefreshToken: false }
      });

      const { error } = await testClient.from("products").select("id", { head: true, count: "exact" });
      if (error) {
        throw error;
      }

      localStorage.setItem(
        STORAGE_KEYS.CONFIG,
        JSON.stringify({
          SUPABASE_URL: cleanUrl,
          SUPABASE_ANON_KEY: cleanKey,
          STORAGE_BUCKET: cleanBucket
        })
      );
      localStorage.removeItem(STORAGE_KEYS.PREVIEW_MODE);
      this.setStoredThreshold(threshold);
      this.config = {
        SUPABASE_URL: cleanUrl,
        SUPABASE_ANON_KEY: cleanKey,
        STORAGE_BUCKET: cleanBucket,
        LOW_STOCK_THRESHOLD: this.getStoredThreshold()
      };
      this.teardownRealtime();
      this.client = testClient;
      this.mode = "supabase";
      return true;
    },

    disconnectSupabase() {
      this.teardownRealtime();
      localStorage.removeItem(STORAGE_KEYS.CONFIG);
      this.client = null;
      this.config.SUPABASE_URL = "";
      this.config.SUPABASE_ANON_KEY = "";
      this.mode = localStorage.getItem(STORAGE_KEYS.PREVIEW_MODE) === "true" ? "preview" : "unconfigured";
    },

    subscribeRealtime(onChange, onStatusChange) {
      this.teardownRealtime();
      if (this.mode !== "supabase" || !this.client) return;

      this.channel = this.client
        .channel("yasserstocks-live")
        .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => {
          onChange("products");
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "sales" }, () => {
          onChange("sales");
        })
        .subscribe((status) => {
          if (typeof onStatusChange === "function") {
            onStatusChange(status);
          }
        });
    },

    teardownRealtime() {
      if (this.channel && this.client) {
        try {
          this.client.removeChannel(this.channel);
        } catch (_err) {
          // Ignore cleanup errors
        }
      }
      this.channel = null;
    },

    // -------------------------------------------------------------------------
    // READ OPERATIONS
    // -------------------------------------------------------------------------
    async fetchAllData() {
      if (this.mode === "supabase" && this.client) {
        const [prodRes, salesRes] = await Promise.all([
          this.client.from("products").select("*").order("created_at", { ascending: false }),
          this.client.from("sales").select("*").order("created_at", { ascending: false })
        ]);
        if (prodRes.error) throw prodRes.error;
        if (salesRes.error) throw salesRes.error;

        const products = prodRes.data || [];
        const sales = salesRes.data || [];

        // Cache locally in IndexedDB for faster startup & offline viewing
        cacheSet("products", products);
        cacheSet("sales", sales);
        return { products, sales, fromCache: false };
      }

      if (this.mode === "preview") {
        this.ensurePreviewSeed();
        const products = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOCAL_PRODUCTS) || "[]");
        const sales = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOCAL_SALES) || "[]");
        products.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        sales.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        return { products, sales, fromCache: false };
      }

      return { products: [], sales: [], fromCache: false };
    },

    async loadCachedData() {
      if (this.mode !== "supabase") return null;
      const [products, sales] = await Promise.all([cacheGet("products"), cacheGet("sales")]);
      if (Array.isArray(products) && Array.isArray(sales)) {
        return { products, sales, fromCache: true };
      }
      return null;
    },

    // -------------------------------------------------------------------------
    // IMAGE STORAGE
    // -------------------------------------------------------------------------
    extractStoragePath(publicUrl) {
      if (!publicUrl || !this.config.SUPABASE_URL) return null;
      const marker = `/storage/v1/object/public/${this.config.STORAGE_BUCKET}/`;
      const idx = publicUrl.indexOf(marker);
      if (idx === -1) return null;
      return decodeURIComponent(publicUrl.slice(idx + marker.length));
    },

    async uploadProductImage(file) {
      if (!file) return null;
      const prepared = await compressImage(file);

      if (this.mode === "supabase" && this.client) {
        const path = `products/${Date.now()}-${uuid()}.${prepared.ext}`;
        const { error } = await this.client.storage
          .from(this.config.STORAGE_BUCKET)
          .upload(path, prepared.blob, {
            cacheControl: "31536000",
            contentType: prepared.contentType,
            upsert: false
          });
        if (error) throw error;
        const { data } = this.client.storage.from(this.config.STORAGE_BUCKET).getPublicUrl(path);
        return data.publicUrl;
      }

      if (this.mode === "preview") {
        return await fileToDataUrl(prepared.blob);
      }

      throw new Error("NOT_CONFIGURED");
    },

    async removeProductImageByUrl(imageUrl) {
      if (this.mode !== "supabase" || !this.client || !imageUrl) return;
      const path = this.extractStoragePath(imageUrl);
      if (!path) return;
      try {
        await this.client.storage.from(this.config.STORAGE_BUCKET).remove([path]);
      } catch (_err) {
        // Non-blocking cleanup
      }
    },

    // -------------------------------------------------------------------------
    // PRODUCT CRUD
    // -------------------------------------------------------------------------
    async createProduct(payload) {
      const clean = {
        name: String(payload.name || "").trim(),
        category: payload.category,
        image_url: payload.image_url || null,
        purchase_price: roundMoney(payload.purchase_price),
        selling_price: roundMoney(payload.selling_price),
        quantity: Math.max(0, parseInt(payload.quantity, 10) || 0)
      };

      if (this.mode === "supabase" && this.client) {
        const { data, error } = await this.client.from("products").insert(clean).select("*").single();
        if (error) throw error;
        return data;
      }

      if (this.mode === "preview") {
        const now = new Date().toISOString();
        const item = { id: uuid(), ...clean, created_at: now, updated_at: now };
        const products = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOCAL_PRODUCTS) || "[]");
        products.unshift(item);
        localStorage.setItem(STORAGE_KEYS.LOCAL_PRODUCTS, JSON.stringify(products));
        return item;
      }

      throw new Error("NOT_CONFIGURED");
    },

    async updateProduct(id, payload) {
      const clean = {
        name: String(payload.name || "").trim(),
        category: payload.category,
        image_url: payload.image_url !== undefined ? (payload.image_url || null) : undefined,
        purchase_price: roundMoney(payload.purchase_price),
        selling_price: roundMoney(payload.selling_price),
        quantity: Math.max(0, parseInt(payload.quantity, 10) || 0)
      };
      if (clean.image_url === undefined) delete clean.image_url;

      if (this.mode === "supabase" && this.client) {
        const { data, error } = await this.client
          .from("products")
          .update(clean)
          .eq("id", id)
          .select("*")
          .single();
        if (error) throw error;
        return data;
      }

      if (this.mode === "preview") {
        const products = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOCAL_PRODUCTS) || "[]");
        const idx = products.findIndex((p) => p.id === id);
        if (idx === -1) {
          const err = new Error("PRODUCT_NOT_FOUND");
          err.code = "PRODUCT_NOT_FOUND";
          throw err;
        }
        products[idx] = { ...products[idx], ...clean, updated_at: new Date().toISOString() };
        localStorage.setItem(STORAGE_KEYS.LOCAL_PRODUCTS, JSON.stringify(products));
        return products[idx];
      }

      throw new Error("NOT_CONFIGURED");
    },

    async adjustProductStock(id, delta) {
      const intDelta = parseInt(delta, 10);
      if (!Number.isFinite(intDelta) || intDelta === 0) throw new Error("INVALID_QUANTITY");

      if (this.mode === "supabase" && this.client) {
        const { data, error } = await this.client.rpc("adjust_product_stock", {
          p_product_id: id,
          p_delta: intDelta
        });
        if (error) throw error;
        return data;
      }

      if (this.mode === "preview") {
        const products = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOCAL_PRODUCTS) || "[]");
        const idx = products.findIndex((p) => p.id === id);
        if (idx === -1) {
          const err = new Error("PRODUCT_NOT_FOUND");
          err.code = "PRODUCT_NOT_FOUND";
          throw err;
        }
        const nextQty = products[idx].quantity + intDelta;
        if (nextQty < 0) {
          const err = new Error("INSUFFICIENT_STOCK:" + products[idx].quantity);
          err.code = "INSUFFICIENT_STOCK";
          throw err;
        }
        products[idx] = {
          ...products[idx],
          quantity: nextQty,
          updated_at: new Date().toISOString()
        };
        localStorage.setItem(STORAGE_KEYS.LOCAL_PRODUCTS, JSON.stringify(products));
        return products[idx];
      }

      throw new Error("NOT_CONFIGURED");
    },

    async deleteProduct(id) {
      if (this.mode === "supabase" && this.client) {
        const { error } = await this.client.from("products").delete().eq("id", id);
        if (error) throw error;
        return true;
      }

      if (this.mode === "preview") {
        const products = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOCAL_PRODUCTS) || "[]");
        const next = products.filter((p) => p.id !== id);
        localStorage.setItem(STORAGE_KEYS.LOCAL_PRODUCTS, JSON.stringify(next));
        return true;
      }

      throw new Error("NOT_CONFIGURED");
    },

    // -------------------------------------------------------------------------
    // ATOMIC SALE REGISTRATION
    // -------------------------------------------------------------------------
    async registerSale(productId, quantity, clientRequestId) {
      const qty = parseInt(quantity, 10);
      if (!Number.isFinite(qty) || qty <= 0) {
        const err = new Error("INVALID_QUANTITY");
        err.code = "INVALID_QUANTITY";
        throw err;
      }

      const reqId = clientRequestId || uuid();

      if (this.mode === "supabase" && this.client) {
        const { data, error } = await this.client.rpc("register_sale", {
          p_product_id: productId,
          p_quantity: qty,
          p_client_request_id: reqId
        });
        if (error) throw error;
        return data;
      }

      if (this.mode === "preview") {
        const products = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOCAL_PRODUCTS) || "[]");
        const sales = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOCAL_SALES) || "[]");

        const existing = sales.find((s) => s.client_request_id && s.client_request_id === reqId);
        if (existing) return existing;

        const idx = products.findIndex((p) => p.id === productId);
        if (idx === -1) {
          const err = new Error("PRODUCT_NOT_FOUND");
          err.code = "PRODUCT_NOT_FOUND";
          throw err;
        }
        const product = products[idx];
        if (product.quantity < qty) {
          const err = new Error("INSUFFICIENT_STOCK:" + product.quantity);
          err.code = "INSUFFICIENT_STOCK";
          throw err;
        }

        const revenue = roundMoney(Number(product.selling_price) * qty);
        const cost = roundMoney(Number(product.purchase_price) * qty);
        const profit = roundMoney(revenue - cost);
        const now = new Date().toISOString();

        products[idx] = { ...product, quantity: product.quantity - qty, updated_at: now };

        const sale = {
          id: uuid(),
          product_id: product.id,
          product_name_snapshot: product.name,
          product_image_snapshot: product.image_url || "",
          purchase_price_snapshot: roundMoney(product.purchase_price),
          selling_price_snapshot: roundMoney(product.selling_price),
          quantity: qty,
          revenue,
          cost,
          profit,
          client_request_id: reqId,
          created_at: now
        };
        sales.unshift(sale);

        localStorage.setItem(STORAGE_KEYS.LOCAL_PRODUCTS, JSON.stringify(products));
        localStorage.setItem(STORAGE_KEYS.LOCAL_SALES, JSON.stringify(sales));
        return sale;
      }

      throw new Error("NOT_CONFIGURED");
    }
  };

  window.YasserData = DataService;
  window.YasserUtils = { roundMoney, uuid, isForbiddenSecretKey };
})();
