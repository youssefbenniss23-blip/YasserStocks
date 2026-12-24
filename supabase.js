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
    LOCAL_PRODUCTS: "yasserstocks_local_products_v2",
    LOCAL_SALES: "yasserstocks_local_sales_v2",
    LOCAL_CATEGORIES: "yasserstocks_local_categories_v1",
    LEGACY_LOCAL_PRODUCTS: "yasserstocks_local_products_v1",
    LEGACY_LOCAL_SALES: "yasserstocks_local_sales_v1"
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

  function createEmptyLocalData() {
    return { products: [], sales: [], categories: [] };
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
      // Remove legacy v1 demo-seeded storage keys if present
      localStorage.removeItem(STORAGE_KEYS.LEGACY_LOCAL_PRODUCTS);
      localStorage.removeItem(STORAGE_KEYS.LEGACY_LOCAL_SALES);

      if (!localStorage.getItem(STORAGE_KEYS.LOCAL_PRODUCTS) || !localStorage.getItem(STORAGE_KEYS.LOCAL_SALES)) {
        const empty = createEmptyLocalData();
        localStorage.setItem(STORAGE_KEYS.LOCAL_PRODUCTS, JSON.stringify(empty.products));
        localStorage.setItem(STORAGE_KEYS.LOCAL_SALES, JSON.stringify(empty.sales));
      }
      if (!localStorage.getItem(STORAGE_KEYS.LOCAL_CATEGORIES)) {
        localStorage.setItem(STORAGE_KEYS.LOCAL_CATEGORIES, JSON.stringify([]));
      }
    },

    resetPreviewData() {
      localStorage.removeItem(STORAGE_KEYS.LEGACY_LOCAL_PRODUCTS);
      localStorage.removeItem(STORAGE_KEYS.LEGACY_LOCAL_SALES);
      const empty = createEmptyLocalData();
      localStorage.setItem(STORAGE_KEYS.LOCAL_PRODUCTS, JSON.stringify(empty.products));
      localStorage.setItem(STORAGE_KEYS.LOCAL_SALES, JSON.stringify(empty.sales));
      localStorage.setItem(STORAGE_KEYS.LOCAL_CATEGORIES, JSON.stringify(empty.categories));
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
        .on("postgres_changes", { event: "*", schema: "public", table: "categories" }, () => {
          onChange("categories");
        })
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
        const [prodRes, salesRes, catRes] = await Promise.all([
          this.client.from("products").select("*").order("created_at", { ascending: false }),
          this.client.from("sales").select("*").order("created_at", { ascending: false }),
          this.client.from("categories").select("*").order("name", { ascending: true })
        ]);
        if (prodRes.error) throw prodRes.error;
        if (salesRes.error) throw salesRes.error;

        let categories = [];
        let categoriesMissing = false;
        if (catRes.error) {
          // Graceful warning if categories migration SQL hasn't been executed yet
          const msg = String(catRes.error.message || "");
          if (catRes.error.code === "42P01" || catRes.error.code === "PGRST205" || msg.includes("categories")) {
            categoriesMissing = true;
          } else {
            throw catRes.error;
          }
        } else {
          categories = catRes.data || [];
        }

        const products = prodRes.data || [];
        const sales = salesRes.data || [];

        // Cache locally in IndexedDB for faster startup & offline viewing
        cacheSet("products", products);
        cacheSet("sales", sales);
        if (!categoriesMissing) cacheSet("categories", categories);
        return { products, sales, categories, categoriesMissing, fromCache: false };
      }

      if (this.mode === "preview") {
        this.ensurePreviewSeed();
        const products = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOCAL_PRODUCTS) || "[]");
        const sales = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOCAL_SALES) || "[]");
        const categories = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOCAL_CATEGORIES) || "[]");
        products.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        sales.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        categories.sort((a, b) => String(a.name).localeCompare(String(b.name)));
        return { products, sales, categories, categoriesMissing: false, fromCache: false };
      }

      return { products: [], sales: [], categories: [], categoriesMissing: false, fromCache: false };
    },

    async loadCachedData() {
      if (this.mode !== "supabase") return null;
      const [products, sales, categories] = await Promise.all([
        cacheGet("products"),
        cacheGet("sales"),
        cacheGet("categories")
      ]);
      if (Array.isArray(products) && Array.isArray(sales)) {
        return { products, sales, categories: Array.isArray(categories) ? categories : [], fromCache: true };
      }
      return null;
    },

    // -------------------------------------------------------------------------
    // CUSTOM CATEGORIES CRUD
    // -------------------------------------------------------------------------
    async createCategory(name) {
      const cleanName = String(name || "").trim();
      if (!cleanName || cleanName.length > 80) {
        const err = new Error("INVALID_CATEGORY_NAME");
        err.code = "INVALID_CATEGORY_NAME";
        throw err;
      }

      if (this.mode === "supabase" && this.client) {
        const { data, error } = await this.client
          .from("categories")
          .insert({ name: cleanName })
          .select("*")
          .single();
        if (error) {
          if (error.code === "23505") {
            const dup = new Error("DUPLICATE_CATEGORY");
            dup.code = "DUPLICATE_CATEGORY";
            throw dup;
          }
          throw error;
        }
        return data;
      }

      if (this.mode === "preview") {
        const categories = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOCAL_CATEGORIES) || "[]");
        if (categories.some((c) => String(c.name).trim().toLowerCase() === cleanName.toLowerCase())) {
          const dup = new Error("DUPLICATE_CATEGORY");
          dup.code = "DUPLICATE_CATEGORY";
          throw dup;
        }
        const item = { id: uuid(), name: cleanName, created_at: new Date().toISOString() };
        categories.push(item);
        localStorage.setItem(STORAGE_KEYS.LOCAL_CATEGORIES, JSON.stringify(categories));
        return item;
      }

      throw new Error("NOT_CONFIGURED");
    },

    async renameCategory(id, oldName, newName) {
      const cleanName = String(newName || "").trim();
      if (!cleanName || cleanName.length > 80) {
        const err = new Error("INVALID_CATEGORY_NAME");
        err.code = "INVALID_CATEGORY_NAME";
        throw err;
      }

      if (this.mode === "supabase" && this.client) {
        // Use atomic RPC if available, fallback to sequential updates
        const rpcRes = await this.client.rpc("rename_category", {
          p_category_id: id,
          p_new_name: cleanName
        });
        if (!rpcRes.error) return rpcRes.data;

        if (rpcRes.error.code === "23505") {
          const dup = new Error("DUPLICATE_CATEGORY");
          dup.code = "DUPLICATE_CATEGORY";
          throw dup;
        }

        const { data, error } = await this.client
          .from("categories")
          .update({ name: cleanName })
          .eq("id", id)
          .select("*")
          .single();
        if (error) {
          if (error.code === "23505") {
            const dup = new Error("DUPLICATE_CATEGORY");
            dup.code = "DUPLICATE_CATEGORY";
            throw dup;
          }
          throw error;
        }
        if (oldName && oldName.trim().toLowerCase() !== cleanName.toLowerCase()) {
          await this.client
            .from("products")
            .update({ category: cleanName })
            .eq("category", oldName);
        }
        return data;
      }

      if (this.mode === "preview") {
        const categories = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOCAL_CATEGORIES) || "[]");
        const idx = categories.findIndex((c) => c.id === id);
        if (idx === -1) throw new Error("CATEGORY_NOT_FOUND");
        if (
          categories.some(
            (c) => c.id !== id && String(c.name).trim().toLowerCase() === cleanName.toLowerCase()
          )
        ) {
          const dup = new Error("DUPLICATE_CATEGORY");
          dup.code = "DUPLICATE_CATEGORY";
          throw dup;
        }
        const prev = categories[idx].name;
        categories[idx] = { ...categories[idx], name: cleanName };
        localStorage.setItem(STORAGE_KEYS.LOCAL_CATEGORIES, JSON.stringify(categories));

        const products = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOCAL_PRODUCTS) || "[]");
        const updatedProducts = products.map((p) =>
          String(p.category || "").trim().toLowerCase() === String(prev).trim().toLowerCase()
            ? { ...p, category: cleanName, updated_at: new Date().toISOString() }
            : p
        );
        localStorage.setItem(STORAGE_KEYS.LOCAL_PRODUCTS, JSON.stringify(updatedProducts));
        return categories[idx];
      }

      throw new Error("NOT_CONFIGURED");
    },

    async deleteCategory(id) {
      if (this.mode === "supabase" && this.client) {
        const { error } = await this.client.from("categories").delete().eq("id", id);
        if (error) throw error;
        return true;
      }

      if (this.mode === "preview") {
        const categories = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOCAL_CATEGORIES) || "[]");
        const next = categories.filter((c) => c.id !== id);
        localStorage.setItem(STORAGE_KEYS.LOCAL_CATEGORIES, JSON.stringify(next));
        return true;
      }

      throw new Error("NOT_CONFIGURED");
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
