/* ==========================================================================
   ONYX — Luxury Minimalist Fashion E-Commerce Engine
   Zero dependencies · GPU-accelerated interactions · Local persistence
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.ONYX_DATA;
  const STORE_KEY = "onyx_atelier_state_v2";

  /* ------------------------------------------------------------------------
     State Management & Persistence
     ------------------------------------------------------------------------ */
  const defaultState = {
    currency: "INR",
    products: JSON.parse(JSON.stringify(DATA.products)),
    coupons: JSON.parse(JSON.stringify(DATA.defaultCoupons)),
    cart: [],
    wishlist: ["onyx-002", "onyx-006"],
    recentlyViewed: ["onyx-001", "onyx-002"],
    recentSearches: ["black hoodie", "oversized tee"],
    appliedCoupon: null,
    giftNote: "",
    selectedCourier: "bluedart",
    pincode: "400001",
    profile: {
      name: "Aarav Kapoor",
      email: "aarav.k@onyx-client.in",
      phone: "+91 98201 44120",
      tier: "Noir VIP",
      points: 2840,
      referralCode: "ONYX-VIP-8421",
      referralCount: 4
    },
    addresses: [
      { id: "addr-1", label: "Residence", line1: "14B Seaface Tower, Worli", city: "Mumbai", pin: "400018", phone: "+91 98201 44120", default: true },
      { id: "addr-2", label: "Studio", line1: "Unit 402, Kala Ghoda Precinct", city: "Mumbai", pin: "400001", phone: "+91 98201 44120", default: false }
    ],
    orders: JSON.parse(JSON.stringify(DATA.seedOrders)),
    returns: JSON.parse(JSON.stringify(DATA.seedReturns)),
    customers: JSON.parse(JSON.stringify(DATA.seedCustomers)),
    newsletterJoined: false
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY) || localStorage.getItem("onyx_atelier_state_v1");
      if (!raw) return defaultState;
      const parsed = JSON.parse(raw);
      // Always pull latest catalog photography URLs from DATA.products so updates show instantly
      const freshProducts = JSON.parse(JSON.stringify(DATA.products));
      return { ...defaultState, ...parsed, products: freshProducts };
    } catch {
      return defaultState;
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch { /* ignore quota errors */ }
  }

  /* ------------------------------------------------------------------------
     Helpers & Formatters
     ------------------------------------------------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatPrice(inr) {
    const cur = DATA.currencies[state.currency] || DATA.currencies.INR;
    const val = Math.round(inr * cur.rate);
    if (cur.code === "INR") {
      return `${cur.symbol}${val.toLocaleString("en-IN")}`;
    }
    return `${cur.symbol}${val.toLocaleString("en-US")}`;
  }

  function discountPct(p) {
    if (!p.comparePriceINR || p.comparePriceINR <= p.priceINR) return 0;
    return Math.round(((p.comparePriceINR - p.priceINR) / p.comparePriceINR) * 100);
  }

  function getProductBySlug(slug) {
    return state.products.find((p) => p.slug === slug) || state.products[0];
  }

  function getProductById(id) {
    return state.products.find((p) => p.id === id);
  }

  function parseRoute() {
    const raw = (window.location.hash || "#/home").replace(/^#/, "");
    const [pathPart, queryPart] = raw.split("?");
    const path = pathPart.startsWith("/") ? pathPart : `/${pathPart}`;
    const segments = path.split("/").filter(Boolean);
    const params = new URLSearchParams(queryPart || "");
    return { path, segments, params };
  }

  function toast(message) {
    const wrap = $("#toast-container");
    if (!wrap) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    wrap.appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    setTimeout(() => {
      el.classList.remove("show");
      setTimeout(() => el.remove(), 420);
    }, 3200);
  }

  /* ------------------------------------------------------------------------
     Cart & Totals Math
     ------------------------------------------------------------------------ */
  function cartCount() {
    return state.cart.reduce((sum, item) => sum + item.qty, 0);
  }

  function cartTotals() {
    const subtotalINR = state.cart.reduce((sum, item) => {
      const p = getProductById(item.productId);
      return sum + (p ? p.priceINR * item.qty : 0);
    }, 0);
    let discountINR = 0;
    let couponInfo = null;
    if (state.appliedCoupon && state.coupons[state.appliedCoupon]) {
      const c = state.coupons[state.appliedCoupon];
      if (subtotalINR >= (c.minINR || 0)) {
        couponInfo = { code: state.appliedCoupon, ...c };
        discountINR = c.type === "percent" ? Math.round(subtotalINR * (c.value / 100)) : Math.min(c.value, subtotalINR);
      }
    }
    const courier = DATA.couriers.find((c) => c.id === state.selectedCourier) || DATA.couriers[0];
    const taxable = Math.max(0, subtotalINR - discountINR);
    const freeShipThreshold = 7500;
    const shippingINR = state.cart.length === 0 ? 0 : (courier.id === "easyship" ? courier.feeINR : (taxable >= freeShipThreshold ? 0 : (courier.feeINR || 250)));
    const taxINR = Math.round(taxable * 0.12);
    const totalINR = taxable + shippingINR + taxINR;
    return { subtotalINR, discountINR, couponInfo, shippingINR, taxINR, totalINR, courier, freeShipThreshold };
  }

  function addToCart(productId, size, colorName, qty = 1, openDrawer = true) {
    const p = getProductById(productId);
    if (!p) return;
    if (!p.inStock) {
      toast(`${p.name} is currently sold out — added to notify queue.`);
      return;
    }
    const chosenSize = size || p.sizes[Math.min(2, p.sizes.length - 1)] || p.sizes[0];
    const chosenColor = colorName || p.colorName;
    const existing = state.cart.find(
      (i) => i.productId === productId && i.size === chosenSize && i.colorName === chosenColor
    );
    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({ productId, size: chosenSize, colorName: chosenColor, qty });
    }
    saveState();
    updateBadges();
    toast(`Added ${p.name} (${chosenSize}) to bag.`);
    if (openDrawer) openCartDrawer();
  }

  function toggleWishlist(productId) {
    const idx = state.wishlist.indexOf(productId);
    const p = getProductById(productId);
    if (idx >= 0) {
      state.wishlist.splice(idx, 1);
      toast(`Removed ${p ? p.name : "item"} from wishlist.`);
    } else {
      state.wishlist.push(productId);
      toast(`Saved ${p ? p.name : "item"} to wishlist.`);
    }
    saveState();
    updateBadges();
    $$(`[data-wish="${productId}"]`).forEach((btn) => {
      btn.classList.toggle("active", state.wishlist.includes(productId));
      btn.setAttribute("aria-pressed", String(state.wishlist.includes(productId)));
    });
  }

  function updateBadges() {
    const c = cartCount();
    const cb = $("#cart-badge");
    if (cb) {
      cb.textContent = c;
      cb.hidden = c === 0;
    }
    const w = state.wishlist.length;
    const wb = $("#wishlist-badge");
    if (wb) {
      wb.textContent = w;
      wb.hidden = w === 0;
    }
    const curLabel = (DATA.currencies[state.currency] || DATA.currencies.INR).label;
    if ($("#currency-toggle")) $("#currency-toggle").textContent = curLabel;
    if ($("#mobile-currency-btn")) $("#mobile-currency-btn").textContent = `Currency: ${curLabel}`;
  }

  /* ------------------------------------------------------------------------
     Luxury Loading Screen
     ------------------------------------------------------------------------ */
  function runLoader() {
    const loader = $("#loader");
    const bar = $("#loader-bar");
    const pct = $("#loader-pct");
    if (!loader) return;
    if (sessionStorage.getItem("onyx_loaded_once")) {
      loader.style.display = "none";
      return;
    }
    let val = 0;
    const timer = setInterval(() => {
      val += Math.floor(Math.random() * 14) + 10;
      if (val >= 100) {
        val = 100;
        clearInterval(timer);
        if (bar) bar.style.width = "100%";
        if (pct) pct.textContent = "100%";
        setTimeout(() => {
          loader.classList.add("done");
          sessionStorage.setItem("onyx_loaded_once", "1");
          setTimeout(() => { loader.style.display = "none"; }, 950);
        }, 260);
      } else {
        if (bar) bar.style.width = `${val}%`;
        if (pct) pct.textContent = `${String(val).padStart(2, "0")}%`;
      }
    }, 65);
  }

  /* ------------------------------------------------------------------------
     Custom Cursor + Magnetic Hover + Button Ripple + 3D Card Tilt
     ------------------------------------------------------------------------ */
  function initCursorAndInteractions() {
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (finePointer && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.body.classList.add("has-cursor");
      const glow = $("#cursor-glow");
      const ring = $("#cursor-ring");
      const dot = $("#cursor-dot");
      const label = $("#cursor-label");
      let mx = window.innerWidth / 2;
      let my = window.innerHeight / 2;
      let rx = mx;
      let ry = my;
      let gx = mx;
      let gy = my;
      let hasMoved = false;

      const GLOW_CARDS = ".product-media, .collection-card, .surface-card, .stat-card, .review-card, .journal-card, .choice-card, .filter-sidebar, .delivery-box, .season-portrait-frame, .season-glass-panel";

      function showCursor() {
        if (!hasMoved) return;
        ring.classList.add("visible");
        dot.classList.add("visible");
        if (glow) glow.classList.add("visible");
      }

      function hideCursor() {
        ring.classList.remove("visible");
        dot.classList.remove("visible");
        if (glow) glow.classList.remove("visible");
      }

      function updateSpotlight(el, clientX, clientY) {
        if (!el || typeof el.closest !== "function") return;
        const card = el.closest(GLOW_CARDS);
        if (!card) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${(clientX - r.left).toFixed(1)}px`);
        card.style.setProperty("--my", `${(clientY - r.top).toFixed(1)}px`);
      }

      function updateHoverTarget(el) {
        if (!el || typeof el.closest !== "function") {
          ring.classList.remove("has-label", "hovered");
          dot.classList.remove("has-label");
          label.textContent = "";
          return;
        }
        const interactive = el.closest("a, button, input, select, textarea, .choice-card, .product-card, .collection-card");
        const labeled = el.closest("[data-cursor]");
        if (labeled && labeled.dataset.cursor) {
          ring.classList.add("has-label");
          ring.classList.remove("hovered");
          dot.classList.add("has-label");
          label.textContent = labeled.dataset.cursor;
        } else if (interactive) {
          ring.classList.remove("has-label");
          ring.classList.add("hovered");
          dot.classList.remove("has-label");
          label.textContent = "";
        } else {
          ring.classList.remove("has-label", "hovered");
          dot.classList.remove("has-label");
          label.textContent = "";
        }
      }

      function onMove(e) {
        if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
        mx = e.clientX;
        my = e.clientY;
        if (!hasMoved) {
          hasMoved = true;
          rx = mx;
          ry = my;
          gx = mx;
          gy = my;
        }
        showCursor();
        dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
        updateHoverTarget(e.target);
        updateSpotlight(e.target, mx, my);
      }

      document.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("mousemove", onMove, { passive: true });
      document.addEventListener("pointerenter", showCursor, { passive: true });
      document.addEventListener("pointerdown", () => { showCursor(); ring.classList.add("pressed"); }, { passive: true });
      document.addEventListener("pointerup", () => ring.classList.remove("pressed"), { passive: true });

      // Never let scrolling or trackpad wheel hide the cursor; refresh hovered state & spotlight underneath it
      const keepVisibleOnScroll = () => {
        if (!hasMoved) return;
        showCursor();
        dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
        const under = document.elementFromPoint(mx, my);
        updateHoverTarget(under);
        updateSpotlight(under, mx, my);
      };
      window.addEventListener("wheel", keepVisibleOnScroll, { passive: true });
      window.addEventListener("scroll", keepVisibleOnScroll, { passive: true });

      // Only hide when pointer genuinely exits the browser viewport (not during scroll)
      document.documentElement.addEventListener("pointerleave", (e) => {
        if (e.relatedTarget === null && !e.buttons) hideCursor();
      });
      window.addEventListener("blur", hideCursor);
      window.addEventListener("focus", showCursor);

      function tick() {
        rx += (mx - rx) * 0.18;
        ry += (my - ry) * 0.18;
        ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
        if (glow) {
          gx += (mx - gx) * 0.11;
          gy += (my - gy) * 0.11;
          glow.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }

    // Delegated button ripple effect
    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".btn");
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const ripple = document.createElement("span");
      const size = Math.max(rect.width, rect.height);
      ripple.className = "btn-ripple";
      ripple.style.width = ripple.style.height = `${size}px`;
      ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
      btn.appendChild(ripple);
      setTimeout(() => ripple.remove(), 780);
    });

    // Global header scroll state + hero parallax
    let ticking = false;
    window.addEventListener("scroll", () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const header = $("#site-header");
        if (header) header.classList.toggle("scrolled", y > 40);
        const heroMedia = $(".hero-media");
        if (heroMedia && y < window.innerHeight * 1.4) {
          heroMedia.style.transform = `translate3d(0, ${y * 0.24}px, 0)`;
        }
        const stickyAtc = $("#sticky-atc");
        if (stickyAtc) {
          stickyAtc.classList.toggle("visible", y > 540);
        }
        ticking = false;
      });
    }, { passive: true });
  }

  function bindDynamicEffects(scope = document) {
    // Scroll Reveal observer
    const reveals = $$(".reveal:not(.visible)", scope);
    if ("IntersectionObserver" in window && reveals.length) {
      const obs = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
      reveals.forEach((el) => obs.observe(el));
    } else {
      reveals.forEach((el) => el.classList.add("visible"));
    }

    // Magnetic hover & 3D tilt (desktop fine pointer only)
    if (window.matchMedia("(pointer: fine)").matches) {
      $$(".magnetic", scope).forEach((el) => {
        if (el.dataset.magBound) return;
        el.dataset.magBound = "1";
        el.addEventListener("pointermove", (e) => {
          const r = el.getBoundingClientRect();
          const dx = (e.clientX - (r.left + r.width / 2)) * 0.18;
          const dy = (e.clientY - (r.top + r.height / 2)) * 0.18;
          el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        });
        el.addEventListener("pointerleave", () => {
          el.style.transform = "";
        });
      });

      $$(".tilt-card", scope).forEach((card) => {
        if (card.dataset.tiltBound) return;
        card.dataset.tiltBound = "1";
        card.addEventListener("pointermove", (e) => {
          const r = card.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width;
          const py = (e.clientY - r.top) / r.height;
          card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
          card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
          const rx = (0.5 - py) * 6;
          const ry = (px - 0.5) * 6;
          card.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
        });
        card.addEventListener("pointerleave", () => {
          card.style.transform = "";
        });
      });
    }
  }

  /* ------------------------------------------------------------------------
     Mega Menu
     ------------------------------------------------------------------------ */
  function buildMegaMenu() {
    const inner = $("#mega-inner");
    if (!inner) return;
    const featured = state.products.slice(0, 3);
    inner.innerHTML = `
      <div>
        <p class="mega-col-title">Collections</p>
        <div class="mega-cat-list">
          ${DATA.collections.map((c) => `
            <a href="#/shop?category=${encodeURIComponent(c.name)}" class="mega-cat-item" data-close-mega>
              <span class="mega-cat-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5">${c.icon}</svg>
              </span>
              <span>
                <div class="mega-cat-name">${esc(c.name)}</div>
                <div class="mega-cat-meta">${esc(c.short)}</div>
              </span>
            </a>
          `).join("")}
        </div>
      </div>
      <div>
        <p class="mega-col-title">Highlighted Silhouettes</p>
        <div class="mega-featured-grid">
          ${featured.map((p) => `
            <a href="#/product/${esc(p.slug)}" class="mega-feat-card" data-close-mega data-cursor="VIEW">
              <img src="${esc(p.images[0])}" alt="${esc(p.name)}" loading="lazy" />
              <div class="mega-feat-info">
                <span>${esc(p.name)}</span>
                <span>${formatPrice(p.priceINR)}</span>
              </div>
            </a>
          `).join("")}
        </div>
      </div>
    `;

    const triggerWrap = $("#nav-shop-mega");
    const menu = $("#mega-menu");
    const triggerLink = $(".nav-trigger", triggerWrap);
    let closeTimer = null;

    function open() {
      clearTimeout(closeTimer);
      menu.hidden = false;
      triggerLink.setAttribute("aria-expanded", "true");
      requestAnimationFrame(() => menu.classList.add("open"));
    }
    function close() {
      closeTimer = setTimeout(() => {
        menu.classList.remove("open");
        triggerLink.setAttribute("aria-expanded", "false");
        setTimeout(() => { if (!menu.classList.contains("open")) menu.hidden = true; }, 380);
      }, 160);
    }
    triggerWrap.addEventListener("pointerenter", open);
    triggerWrap.addEventListener("pointerleave", close);
    menu.addEventListener("pointerenter", () => clearTimeout(closeTimer));
    menu.addEventListener("pointerleave", close);
    menu.addEventListener("click", (e) => {
      if (e.target.closest("[data-close-mega]")) {
        menu.classList.remove("open");
        triggerLink.setAttribute("aria-expanded", "false");
        menu.hidden = true;
      }
    });
  }

  /* ------------------------------------------------------------------------
     Shared Product Card Renderer
     ------------------------------------------------------------------------ */
  function renderProductCard(p, delayClass = "") {
    const wished = state.wishlist.includes(p.id);
    const hasAlt = p.images.length > 1;
    const disc = discountPct(p);
    const defaultSize = p.sizes.includes("M") ? "M" : p.sizes[0];
    return `
      <article class="product-card reveal ${delayClass} ${hasAlt ? "has-auto-mockups" : ""}" data-card-id="${esc(p.id)}">
        <div class="product-media" data-cursor="VIEW">
          <a href="#/product/${esc(p.slug)}" class="product-img-link" aria-label="${esc(p.name)}">
            ${p.images.map((src, idx) => `
              <img class="product-img auto-layer ${idx === 0 ? "is-active" : ""}" data-layer-idx="${idx}" src="${esc(src)}" alt="${esc(p.name)}${idx > 0 ? ` angle ${idx + 1}` : ""}" loading="lazy" />
            `).join("")}
          </a>
          ${hasAlt ? `
            <div class="mockup-dots" aria-hidden="true">
              ${p.images.map((_, idx) => `<span class="mockup-dot ${idx === 0 ? "active" : ""}"></span>`).join("")}
            </div>
          ` : ""}
          <div class="card-badges">
            ${!p.inStock ? `<span class="badge">SOLD OUT</span>` : (p.badge ? `<span class="badge ${p.badge.includes("BEST") ? "badge-light" : ""}">${esc(p.badge)}</span>` : "")}
            ${disc > 0 && p.inStock && !(p.badge || "").includes("%") ? `<span class="badge">-${disc}%</span>` : ""}
          </div>
          <div class="card-actions-top">
            <button type="button" class="card-action-icon ${wished ? "active" : ""}" data-wish="${esc(p.id)}" aria-label="Save ${esc(p.name)} to wishlist" aria-pressed="${wished}">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="${wished ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.7">
                <path d="M12 20.5s-7.5-4.7-9.5-9.1C1 8.1 3.1 4.5 6.8 4.5c2 0 3.6 1 5.2 2.9 1.6-1.9 3.2-2.9 5.2-2.9 3.7 0 5.8 3.6 4.3 6.9-2 4.4-9.5 9.1-9.5 9.1z"/>
              </svg>
            </button>
            <button type="button" class="card-action-icon" data-quick-360="${esc(p.id)}" aria-label="360 degree preview of ${esc(p.name)}" title="360° Preview">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7">
                <path d="M4 12c0-2.5 3.6-4.5 8-4.5s8 2 8 4.5-3.6 4.5-8 4.5"/>
                <path d="M10 14.5l2 2-2 2"/>
              </svg>
            </button>
          </div>
          ${p.inStock ? `
            <div class="card-quick-overlay">
              <div class="quick-size-row" role="group" aria-label="Select size">
                ${p.sizes.slice(0, 6).map((sz) => `
                  <button type="button" class="quick-size-btn ${sz === defaultSize ? "selected" : ""}" data-qsize="${esc(sz)}">${esc(sz)}</button>
                `).join("")}
              </div>
              <button type="button" class="quick-add-btn" data-quick-add="${esc(p.id)}" data-selected-size="${esc(defaultSize)}">QUICK ADD &middot; ${formatPrice(p.priceINR)}</button>
            </div>
          ` : ""}
        </div>
        <div class="product-info">
          <div class="product-row-top">
            <a href="#/product/${esc(p.slug)}" class="product-name">${esc(p.name)}</a>
            <div class="product-price">
              ${formatPrice(p.priceINR)}
              ${p.comparePriceINR ? `<span class="product-compare">${formatPrice(p.comparePriceINR)}</span>` : ""}
            </div>
          </div>
          <div class="product-meta-row">
            <span class="product-category">${esc(p.gsm)} &middot; ${esc(p.fit)}</span>
            <div class="swatch-row">
              ${p.colors.map((c, idx) => `
                <span class="swatch ${idx === 0 ? "active" : ""}" style="background:${esc(c.hex)}" title="${esc(c.name)}"></span>
              `).join("")}
            </div>
          </div>
        </div>
      </article>
    `;
  }

  /* ------------------------------------------------------------------------
     Cart Drawer
     ------------------------------------------------------------------------ */
  function openCartDrawer() {
    renderCartDrawer();
    const bd = $("#cart-backdrop");
    const dr = $("#cart-drawer");
    bd.hidden = false;
    dr.hidden = false;
    document.body.classList.add("no-scroll");
    requestAnimationFrame(() => {
      bd.classList.add("open");
      dr.classList.add("open");
    });
  }

  function closeCartDrawer() {
    const bd = $("#cart-backdrop");
    const dr = $("#cart-drawer");
    bd.classList.remove("open");
    dr.classList.remove("open");
    document.body.classList.remove("no-scroll");
    setTimeout(() => {
      bd.hidden = true;
      dr.hidden = true;
    }, 480);
  }

  function renderCartDrawer() {
    const body = $("#cart-body");
    const foot = $("#cart-footer");
    const cnt = $("#cart-item-count");
    const count = cartCount();
    if (cnt) cnt.textContent = `${count} ${count === 1 ? "piece" : "pieces"} selected`;

    if (state.cart.length === 0) {
      body.innerHTML = `
        <div style="text-align:center; padding: 64px 16px; display:flex; flex-direction:column; align-items:center; gap:18px;">
          <svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" stroke-width="1.2" style="color:var(--text-muted)">
            <path d="M5 8h14l-1.2 12H6.2L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>
          </svg>
          <p style="font-family:var(--font-display); letter-spacing:0.14em; text-transform:uppercase; font-size:0.86rem;">Your bag is empty</p>
          <p style="color:var(--text-muted); font-size:0.86rem; max-width:260px;">Explore Collection 04 architectural essentials engineered in matte monochrome.</p>
          <a href="#/shop" class="btn btn-solid btn-sm" id="cart-empty-shop">EXPLORE COLLECTION</a>
        </div>
      `;
      foot.innerHTML = "";
      const btn = $("#cart-empty-shop");
      if (btn) btn.addEventListener("click", closeCartDrawer);
      return;
    }

    const t = cartTotals();
    const pct = Math.min(100, Math.round((Math.max(0, t.subtotalINR - t.discountINR) / t.freeShipThreshold) * 100));
    const rem = Math.max(0, t.freeShipThreshold - (t.subtotalINR - t.discountINR));

    body.innerHTML = `
      <div class="free-ship-bar">
        ${rem === 0
          ? `Complimentary express shipping unlocked via <strong>${esc(t.courier.name)}</strong>.`
          : `Add <strong>${formatPrice(rem)}</strong> more for complimentary express delivery.`}
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      </div>

      ${state.cart.map((item, idx) => {
        const p = getProductById(item.productId);
        if (!p) return "";
        return `
          <div class="cart-item">
            <img src="${esc(p.images[0])}" alt="${esc(p.name)}" />
            <div class="cart-item-info">
              <div>
                <div style="display:flex; justify-content:space-between; gap:8px;">
                  <a href="#/product/${esc(p.slug)}" style="font-size:0.88rem; font-weight:500;" data-cart-nav>${esc(p.name)}</a>
                  <button type="button" data-cart-remove="${idx}" aria-label="Remove item" style="color:var(--text-muted); font-size:0.82rem;">&times;</button>
                </div>
                <p style="font-size:0.76rem; color:var(--text-muted); margin-top:2px;">${esc(item.colorName)} &middot; Size ${esc(item.size)}</p>
              </div>
              <div style="display:flex; align-items:center; justify-content:space-between;">
                <div class="qty-stepper">
                  <button type="button" data-cart-dec="${idx}" aria-label="Decrease quantity">&minus;</button>
                  <span>${item.qty}</span>
                  <button type="button" data-cart-inc="${idx}" aria-label="Increase quantity">+</button>
                </div>
                <span style="font-size:0.88rem; font-variant-numeric:tabular-nums;">${formatPrice(p.priceINR * item.qty)}</span>
              </div>
            </div>
          </div>
        `;
      }).join("")}

      <div class="delivery-box" style="padding:14px;">
        <label class="filter-label" for="cart-coupon-input">Discount Code</label>
        <div class="pincode-row">
          <input type="text" id="cart-coupon-input" class="input-field" placeholder="ONYX10 / ATELIER15" value="${esc(state.appliedCoupon || "")}" style="padding:10px 12px; font-size:0.82rem;" />
          <button type="button" class="btn btn-outline btn-sm" id="cart-coupon-btn">APPLY</button>
        </div>
        <label class="filter-label" for="cart-courier-select" style="margin-top:6px;">Shipping Calculator</label>
        <select id="cart-courier-select" class="input-field" style="padding:10px 12px; font-size:0.82rem;">
          ${DATA.couriers.map((c) => `
            <option value="${esc(c.id)}" ${c.id === state.selectedCourier ? "selected" : ""}>${esc(c.name)} (${esc(c.eta)})</option>
          `).join("")}
        </select>
        <label class="filter-label" for="cart-gift-note" style="margin-top:6px;">Gift Note (Archival Box)</label>
        <input type="text" id="cart-gift-note" class="input-field" placeholder="Optional personal message..." value="${esc(state.giftNote)}" style="padding:10px 12px; font-size:0.82rem;" />
      </div>
    `;

    foot.innerHTML = `
      <div class="summary-row"><span>Subtotal</span><span>${formatPrice(t.subtotalINR)}</span></div>
      ${t.discountINR > 0 ? `<div class="summary-row"><span>Discount (${esc(t.couponInfo.code)})</span><span>&minus;${formatPrice(t.discountINR)}</span></div>` : ""}
      <div class="summary-row"><span>Shipping (${esc(t.courier.name.split(" ")[0])})</span><span>${t.shippingINR === 0 ? "Complimentary" : formatPrice(t.shippingINR)}</span></div>
      <div class="summary-row"><span>Estimated Taxes (GST 12%)</span><span>${formatPrice(t.taxINR)}</span></div>
      <div class="summary-row total"><span>Total</span><span>${formatPrice(t.totalINR)}</span></div>
      <a href="#/checkout" class="btn btn-solid" id="cart-checkout-btn" style="width:100%; margin-top:6px;">PROCEED TO CHECKOUT</a>
    `;

    $$("[data-cart-inc]", body).forEach((b) => b.addEventListener("click", () => {
      state.cart[Number(b.dataset.cartInc)].qty += 1;
      saveState(); updateBadges(); renderCartDrawer();
    }));
    $$("[data-cart-dec]", body).forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.cartDec);
      if (state.cart[i].qty > 1) state.cart[i].qty -= 1;
      else state.cart.splice(i, 1);
      saveState(); updateBadges(); renderCartDrawer();
    }));
    $$("[data-cart-remove]", body).forEach((b) => b.addEventListener("click", () => {
      state.cart.splice(Number(b.dataset.cartRemove), 1);
      saveState(); updateBadges(); renderCartDrawer();
    }));
    $$("[data-cart-nav]", body).forEach((a) => a.addEventListener("click", closeCartDrawer));
    $("#cart-coupon-btn", body).addEventListener("click", () => {
      const code = $("#cart-coupon-input", body).value.trim().toUpperCase();
      if (!code) {
        state.appliedCoupon = null;
        saveState(); renderCartDrawer(); return;
      }
      const c = state.coupons[code];
      if (!c) { toast("Invalid code. Try ONYX10, ATELIER15, or ARCHIVE."); return; }
      state.appliedCoupon = code;
      saveState(); renderCartDrawer();
      toast(`Applied ${code}: ${c.label}`);
    });
    $("#cart-courier-select", body).addEventListener("change", (e) => {
      state.selectedCourier = e.target.value;
      saveState(); renderCartDrawer();
    });
    $("#cart-gift-note", body).addEventListener("input", (e) => {
      state.giftNote = e.target.value;
      saveState();
    });
    $("#cart-checkout-btn", foot).addEventListener("click", closeCartDrawer);
  }

  /* ------------------------------------------------------------------------
     AI-Powered Search Overlay (Intent Parser + Voice Search Ready)
     ------------------------------------------------------------------------ */
  function openSearch() {
    const modal = $("#search-modal");
    modal.hidden = false;
    document.body.classList.add("no-scroll");
    requestAnimationFrame(() => modal.classList.add("open"));
    const input = $("#ai-search-input");
    setTimeout(() => input.focus(), 60);
    renderSearchResults(input.value);
  }

  function closeSearch() {
    const modal = $("#search-modal");
    modal.classList.remove("open");
    document.body.classList.remove("no-scroll");
    setTimeout(() => { modal.hidden = true; }, 340);
  }

  function aiSearchMatch(query) {
    const q = query.trim().toLowerCase();
    if (!q) return { items: [], intent: "" };
    let maxPrice = null;
    const priceMatch = q.match(/(?:under|below|less than|<)\s*(?:₹|rs\.?|inr|\$)?\s*(\d+(?:k)?)/i);
    if (priceMatch) {
      let raw = priceMatch[1].toLowerCase();
      maxPrice = raw.endsWith("k") ? parseFloat(raw) * 1000 : parseFloat(raw);
    }
    const cleanTerms = q
      .replace(/(?:under|below|less than|<)\s*(?:₹|rs\.?|inr|\$)?\s*\d+k?/gi, "")
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 1 && !["for", "the", "and", "with", "show", "me", "find", "in"].includes(w));

    const intentParts = [];
    if (maxPrice) intentParts.push(`Price ≤ ${formatPrice(maxPrice)}`);
    if (cleanTerms.length) intentParts.push(`Semantic terms: ${cleanTerms.join(", ")}`);

    const scored = state.products.map((p) => {
      let score = 0;
      let matchedTerms = 0;
      const hay = `${p.name} ${p.category} ${p.colorName} ${p.fit} ${p.material} ${p.description} ${(p.tags || []).join(" ")}`.toLowerCase();
      if (maxPrice !== null && p.priceINR > maxPrice) return { p, score: -1 };
      cleanTerms.forEach((t) => {
        if (p.name.toLowerCase().includes(t)) { score += 6; matchedTerms += 1; }
        else if ((p.tags || []).some((tg) => tg.includes(t))) { score += 4; matchedTerms += 1; }
        else if (hay.includes(t)) { score += 2; matchedTerms += 1; }
      });
      if (cleanTerms.length > 0 && matchedTerms === 0) return { p, score: -1 };
      if (cleanTerms.length === 0 && maxPrice !== null) score += 4;
      if (score > 0) score += (maxPrice !== null ? 1 : 0) + p.popularity / 100;
      return { p, score };
    }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);

    return { items: scored.map((x) => x.p), intent: intentParts.join(" · ") };
  }

  function renderSearchResults(q) {
    const status = $("#search-status");
    const box = $("#search-results");
    const trimmed = q.trim();
    const trending = ["black oversized hoodie", "320 gsm tee", "leather bag", "gifts under 5000", "pintuck jogger", "titanium bracelet"];

    if (!trimmed) {
      status.textContent = "AI Search — understands natural queries, colors, fits, and price ceilings.";
      box.innerHTML = `
        <div>
          <p class="filter-label" style="margin-bottom:10px;">Recent Searches</p>
          <div class="chip-wrap">
            ${state.recentSearches.map((s) => `<button type="button" class="filter-chip" data-pick-q="${esc(s)}">${esc(s)}</button>`).join("")}
          </div>
        </div>
        <div>
          <p class="filter-label" style="margin-bottom:10px;">Trending Now</p>
          <div class="chip-wrap">
            ${trending.map((s) => `<button type="button" class="filter-chip" data-pick-q="${esc(s)}">${esc(s)}</button>`).join("")}
          </div>
        </div>
        <div>
          <p class="filter-label" style="margin-bottom:12px;">Suggested Highlights</p>
          <div class="search-preview-grid">
            ${state.products.slice(0, 4).map((p) => `
              <a href="#/product/${esc(p.slug)}" class="search-hit" data-close-search>
                <img src="${esc(p.images[0])}" alt="${esc(p.name)}" />
                <div class="search-hit-body"><strong>${esc(p.name)}</strong><span>${formatPrice(p.priceINR)}</span></div>
              </a>
            `).join("")}
          </div>
        </div>
      `;
    } else {
      const { items, intent } = aiSearchMatch(trimmed);
      status.innerHTML = `AI parsed &rarr; ${esc(intent || trimmed)} &middot; <strong>${items.length}</strong> ${items.length === 1 ? "match" : "matches"}`;
      if (items.length === 0) {
        box.innerHTML = `<p style="color:var(--text-secondary); padding:28px 0;">No exact silhouette matched "${esc(trimmed)}". Try "hoodie", "tee under 6000", or "accessories".</p>`;
      } else {
        box.innerHTML = `
          <div class="search-preview-grid">
            ${items.map((p) => `
              <a href="#/product/${esc(p.slug)}" class="search-hit" data-close-search data-record-q="${esc(trimmed)}">
                <img src="${esc(p.images[0])}" alt="${esc(p.name)}" />
                <div class="search-hit-body">
                  <strong>${esc(p.name)}</strong>
                  <span>${formatPrice(p.priceINR)} &middot; ${esc(p.fit)}</span>
                </div>
              </a>
            `).join("")}
          </div>
        `;
      }
    }

    $$("[data-pick-q]", box).forEach((btn) => btn.addEventListener("click", () => {
      const input = $("#ai-search-input");
      input.value = btn.dataset.pickQ;
      renderSearchResults(input.value);
    }));
    $$("[data-close-search]", box).forEach((a) => a.addEventListener("click", () => {
      if (a.dataset.recordQ) {
        const rq = a.dataset.recordQ;
        state.recentSearches = [rq, ...state.recentSearches.filter((x) => x !== rq)].slice(0, 5);
        saveState();
      }
      closeSearch();
    }));
  }

  function initVoiceSearch() {
    const btn = $("#voice-search-btn");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!Speech) {
        toast("Voice input requires a Web Speech enabled browser. Try typing 'hoodie under 9000'.");
        return;
      }
      const rec = new Speech();
      rec.lang = "en-IN";
      btn.classList.add("voice-listening");
      toast("Listening… speak a product name or style query.");
      rec.onresult = (e) => {
        const transcript = e.results[0][0].transcript;
        $("#ai-search-input").value = transcript;
        renderSearchResults(transcript);
        btn.classList.remove("voice-listening");
      };
      rec.onerror = () => {
        btn.classList.remove("voice-listening");
        toast("Could not capture voice audio. Please type your query.");
      };
      rec.onend = () => btn.classList.remove("voice-listening");
      rec.start();
    });
  }

  /* ------------------------------------------------------------------------
     Luxury Modals (360° Scrubber, Size Guide, Campaign Film Reel, Journal)
     ------------------------------------------------------------------------ */
  let activeModalTimer = null;

  function openModal(html) {
    clearInterval(activeModalTimer);
    const overlay = $("#modal-overlay");
    $("#modal-content").innerHTML = html;
    overlay.hidden = false;
    document.body.classList.add("no-scroll");
    requestAnimationFrame(() => overlay.classList.add("open"));
  }

  function closeModal() {
    clearInterval(activeModalTimer);
    const overlay = $("#modal-overlay");
    overlay.classList.remove("open");
    document.body.classList.remove("no-scroll");
    setTimeout(() => { overlay.hidden = true; $("#modal-content").innerHTML = ""; }, 340);
  }

  function open360Modal(productId) {
    const p = getProductById(productId);
    if (!p) return;
    const frames = p.images.length >= 2 ? p.images : [p.images[0], p.images[0]];
    openModal(`
      <div style="display:flex; flex-direction:column; gap:20px;">
        <div>
          <span class="eyebrow">Interactive 360° Inspection</span>
          <h2 style="margin-top:10px; font-size:1.4rem; letter-spacing:0.1em; text-transform:uppercase;">${esc(p.name)}</h2>
          <p style="color:var(--text-secondary); font-size:0.86rem; margin-top:4px;">Drag horizontally across the garment or scrub the slider to cycle views &amp; angles.</p>
        </div>
        <div id="m360-stage" class="pdp-main-stage mode-360" style="max-height:56vh; margin:0 auto; width:min(420px, 100%);" data-cursor="DRAG">
          <img id="m360-img" src="${esc(frames[0])}" alt="${esc(p.name)} 360 view" />
          <div class="viewer-360-hud"><span id="m360-deg">0°</span> &middot; Drag to Rotate</div>
        </div>
        <div style="display:flex; align-items:center; gap:14px; max-width:440px; width:100%; margin:0 auto;">
          <input type="range" id="m360-range" class="range-slider" min="0" max="360" value="0" aria-label="Rotation angle" />
          <button type="button" class="btn btn-outline btn-sm" id="m360-spin">AUTO SPIN</button>
        </div>
        <div style="display:flex; justify-content:center; gap:12px;">
          <a href="#/product/${esc(p.slug)}" class="btn btn-solid btn-sm" id="m360-go">VIEW FULL PAGE</a>
        </div>
      </div>
    `);
    attach360Controller($("#m360-stage"), $("#m360-img"), $("#m360-deg"), $("#m360-range"), $("#m360-spin"), frames);
    $("#m360-go").addEventListener("click", closeModal);
  }

  function attach360Controller(stage, imgEl, degEl, rangeEl, spinBtn, frames) {
    let angle = 0;
    let dragging = false;
    let startX = 0;
    let spinning = false;

    function render(deg) {
      angle = ((deg % 360) + 360) % 360;
      const idx = Math.floor((angle / 360) * frames.length) % frames.length;
      if (imgEl.getAttribute("src") !== frames[idx]) imgEl.src = frames[idx];
      const tilt = Math.sin((angle * Math.PI) / 180) * 14;
      imgEl.style.transform = `perspective(900px) rotateY(${tilt.toFixed(1)}deg) scale(1.03)`;
      if (degEl) degEl.textContent = `${Math.round(angle)}°`;
      if (rangeEl && Number(rangeEl.value) !== Math.round(angle)) rangeEl.value = Math.round(angle);
    }

    stage.addEventListener("pointerdown", (e) => {
      dragging = true;
      startX = e.clientX;
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      startX = e.clientX;
      render(angle + dx * 0.9);
    });
    stage.addEventListener("pointerup", () => { dragging = false; });

    if (rangeEl) {
      rangeEl.addEventListener("input", () => render(Number(rangeEl.value)));
    }
    if (spinBtn) {
      spinBtn.addEventListener("click", () => {
        spinning = !spinning;
        spinBtn.textContent = spinning ? "PAUSE SPIN" : "AUTO SPIN";
        clearInterval(activeModalTimer);
        if (spinning) {
          activeModalTimer = setInterval(() => render(angle + 2.5), 35);
        }
      });
    }
  }

  function openSizeGuideModal() {
    let unit = "cm";
    function draw() {
      const rows = DATA.sizeGuide[unit];
      $("#modal-content").innerHTML = `
        <div style="display:flex; flex-direction:column; gap:20px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px;">
            <div>
              <span class="eyebrow">Atelier Fit Architecture</span>
              <h2 style="margin-top:8px; font-size:1.5rem; letter-spacing:0.1em; text-transform:uppercase;">Size Guide</h2>
            </div>
            <div style="display:flex; gap:6px;">
              <button type="button" class="mode-pill ${unit === "cm" ? "active" : ""}" id="sg-cm">CM</button>
              <button type="button" class="mode-pill ${unit === "in" ? "active" : ""}" id="sg-in">INCHES</button>
            </div>
          </div>
          <p style="color:var(--text-secondary); font-size:0.88rem;">All ONYX oversized tees and boxy hoodies are intentionally cut generous across the shoulders. Take your regular size for the signature silhouette or size down once for a closer fit.</p>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>Size</th><th>Chest (${unit})</th><th>Length (${unit})</th><th>Shoulder (${unit})</th><th>Sleeve (${unit})</th></tr></thead>
              <tbody>
                ${rows.map((r) => `<tr><td><strong>${r.size}</strong></td><td>${r.chest}</td><td>${r.length}</td><td>${r.shoulder}</td><td>${r.sleeve}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
      $("#sg-cm").addEventListener("click", () => { unit = "cm"; draw(); });
      $("#sg-in").addEventListener("click", () => { unit = "in"; draw(); });
    }
    openModal("");
    draw();
  }

  function openFilmModal() {
    const scenes = [
      { img: "assets/images/season-winter.webp?v=1", tag: "SCENE 01 / 04", title: "Winter · Sardi (सर्दी)" },
      { img: "assets/images/editorial-fleece.webp?v=2", tag: "SCENE 02 / 04", title: "520 GSM Structured Loopback" },
      { img: "assets/images/editorial-tailoring.webp?v=2", tag: "SCENE 03 / 04", title: "Permanent Pintuck Geometry" },
      { img: "assets/images/editorial-craft.webp?v=2", tag: "SCENE 04 / 04", title: "Calfskin & Satin Titanium" }
    ];
    let idx = 0;
    openModal(`
      <div style="display:flex; flex-direction:column; gap:18px;">
        <div>
          <span class="eyebrow">Collection 04 Motion Film</span>
          <h2 style="margin-top:8px; font-size:1.35rem; letter-spacing:0.12em; text-transform:uppercase;">Quiet Monolith</h2>
        </div>
        <div class="film-stage" id="film-stage">
          ${scenes.map((s, i) => `<img src="${s.img}" alt="${esc(s.title)}" class="${i === 0 ? "active" : ""}" data-film-idx="${i}" />`).join("")}
          <div style="position:absolute; inset:0; background:linear-gradient(180deg, transparent 40%, rgba(0,0,0,0.78) 100%); z-index:2;"></div>
          <div class="film-caption">
            <span id="film-tag" class="eyebrow" style="font-size:0.6rem;">${scenes[0].tag}</span>
            <p id="film-title" class="editorial-serif" style="font-size:1.9rem; margin-top:4px;">${scenes[0].title}</p>
          </div>
        </div>
        <div style="display:flex; gap:8px; justify-content:center;">
          ${scenes.map((s, i) => `<button type="button" class="mode-pill ${i === 0 ? "active" : ""}" data-scene="${i}">0${i + 1}</button>`).join("")}
        </div>
      </div>
    `);
    function setScene(i) {
      idx = i % scenes.length;
      $$("[data-film-idx]").forEach((el) => el.classList.toggle("active", Number(el.dataset.filmIdx) === idx));
      $$("[data-scene]").forEach((el) => el.classList.toggle("active", Number(el.dataset.scene) === idx));
      const tg = $("#film-tag"), tt = $("#film-title");
      if (tg) tg.textContent = scenes[idx].tag;
      if (tt) tt.textContent = scenes[idx].title;
    }
    $$("[data-scene]").forEach((b) => b.addEventListener("click", () => setScene(Number(b.dataset.scene))));
    activeModalTimer = setInterval(() => setScene(idx + 1), 3600);
  }

  function openJournalArticle(id) {
    const post = DATA.journal.find((j) => j.id === id);
    if (!post) return;
    openModal(`
      <article style="display:flex; flex-direction:column; gap:22px;">
        <div>
          <span class="eyebrow">${esc(post.category)} &middot; ${esc(post.date)} &middot; ${esc(post.readTime)}</span>
          <h2 class="editorial-serif" style="font-size:clamp(2rem, 4vw, 2.8rem); margin-top:12px; font-weight:500;">${esc(post.title)}</h2>
        </div>
        <img src="${esc(post.image)}" alt="${esc(post.title)}" style="width:100%; aspect-ratio:16/9; object-fit:cover; border-radius:14px; border:1px solid var(--border);" />
        <div style="display:flex; flex-direction:column; gap:16px; color:var(--text-secondary); font-size:0.98rem; line-height:1.85; font-weight:300;">
          ${post.body.map((p) => `<p>${esc(p)}</p>`).join("")}
        </div>
      </article>
    `);
  }

  /* ------------------------------------------------------------------------
     Automatic 4-Season System (Month-Driven, Zero Manual Edits Needed)
     Spring – Basant (बसंत): Feb–Apr | Summer – Garmi (गर्मी): May–Aug
     Autumn – Patjhad (पतझड़): Sep–Nov | Winter – Sardi (सर्दी): Dec–Jan
     ------------------------------------------------------------------------ */
  const SEASONS = {
    spring: {
      key: "spring",
      nameEn: "Spring",
      nameHiLatin: "Basant",
      nameHi: "बसंत",
      fullLabel: "Spring – Basant (बसंत)",
      shortLabel: "Spring · Basant",
      months: [1, 2, 3],
      monthsText: "Feb – Apr",
      eyebrow: "Spring · Basant (बसंत) Edit",
      heroSub: "Crisp transitional poplin overshirts and breathable matte cotton calibrated for mild daylight.",
      desc: "Light structured overshirts layered over matte-black essentials for crisp Basant mornings and calm studio evenings.",
      ticker: "Spring · Basant (बसंत) Edit",
      portrait: "assets/images/season-spring.webp?v=1",
      portraitAlt: "Model wearing ONYX Spring Basant slate-silver overshirt over matte black tee",
      productIds: ["onyx-004", "onyx-011", "onyx-001", "onyx-005"]
    },
    summer: {
      key: "summer",
      nameEn: "Summer",
      nameHiLatin: "Garmi",
      nameHi: "गर्मी",
      fullLabel: "Summer – Garmi (गर्मी)",
      shortLabel: "Summer · Garmi",
      months: [4, 5, 6, 7],
      monthsText: "May – Aug",
      eyebrow: "Summer · Garmi (गर्मी) Edit",
      heroSub: "Breathable 320 GSM organic cotton silhouettes, smoked acetate eyewear, and sharp monochrome ease.",
      desc: "Airy heavyweight tees cut with dropped shoulders, paired with UV-smoked eyewear engineered for bright Garmi afternoons.",
      ticker: "Summer · Garmi (गर्मी) Edit",
      portrait: "assets/images/season-summer.webp?v=1",
      portraitAlt: "Model wearing ONYX Summer Garmi oversized charcoal tee with dark smoked sunglasses",
      productIds: ["onyx-001", "onyx-005", "onyx-013", "onyx-009"]
    },
    autumn: {
      key: "autumn",
      nameEn: "Autumn",
      nameHiLatin: "Patjhad",
      nameHi: "पतझड़",
      fullLabel: "Autumn – Patjhad (पतझड़)",
      shortLabel: "Autumn · Patjhad",
      months: [8, 9, 10],
      monthsText: "Sep – Nov",
      eyebrow: "Autumn · Patjhad (पतझड़) Edit",
      heroSub: "Structured layering, permanent pintuck joggers, full-grain calfskin, and cool evening utility.",
      desc: "Transitional stone-grey fleece under utility overshirts, tailored joggers, and tactile basalt leather for Patjhad nights.",
      ticker: "Autumn · Patjhad (पतझड़) Edit",
      portrait: "assets/images/season-autumn.webp?v=1",
      portraitAlt: "Model wearing ONYX Autumn Patjhad stone-grey hoodie under matte black utility overshirt",
      productIds: ["onyx-003", "onyx-012", "onyx-004", "onyx-006"]
    },
    winter: {
      key: "winter",
      nameEn: "Winter",
      nameHiLatin: "Sardi",
      nameHi: "सर्दी",
      fullLabel: "Winter – Sardi (सर्दी)",
      shortLabel: "Winter · Sardi",
      months: [11, 0],
      monthsText: "Dec – Jan",
      eyebrow: "Winter · Sardi (सर्दी) Edit",
      heroSub: "Heavyweight 520 GSM double-hood fleece, tailored wool layers, and deep architectural warmth.",
      desc: "Substantial double-hood pullovers, brushed wool headwear, and structured outerwear built for deep Sardi temperatures.",
      ticker: "Winter · Sardi (सर्दी) Edit",
      portrait: "assets/images/season-winter-portrait.webp?v=1",
      portraitAlt: "Model wearing ONYX Winter Sardi double-hood hoodie beneath a charcoal wool overcoat",
      productIds: ["onyx-002", "onyx-008", "onyx-014", "onyx-010"]
    }
  };

  const SEASON_ORDER = ["spring", "summer", "autumn", "winter"];
  let selectedSeasonKey = null; // null = Auto real-time month

  function getAutoSeasonKey(dateObj = new Date()) {
    const m = dateObj.getMonth();
    const match = SEASON_ORDER.find((k) => SEASONS[k].months.includes(m));
    return match || "winter";
  }

  function getActiveSeasonKey() {
    return selectedSeasonKey && SEASONS[selectedSeasonKey] ? selectedSeasonKey : getAutoSeasonKey();
  }

  function getMonthYearLabel(dateObj = new Date()) {
    return dateObj.toLocaleString("en-US", { month: "long", year: "numeric" }).toUpperCase();
  }

  // Brand-new Nano Banana seasonal hero lookbook slides (replaces previous homepage model slides)
  const SEASONAL_HERO_SLIDES_MAP = {
    winter: {
      season: "winter",
      type: "full",
      src: "assets/images/season-winter.webp?v=1",
      mobileSrc: "assets/images/season-winter-mobile.webp?v=1",
      alt: "Model wearing ONYX Winter Sardi matte-black double-hood hoodie under long charcoal wool overcoat",
      title: "Winter · Sardi (सर्दी)"
    },
    spring: {
      season: "spring",
      type: "portrait",
      src: "assets/images/season-spring.webp?v=1",
      alt: "Model wearing ONYX Spring Basant slate-silver overshirt over matte black tee",
      title: "Spring · Basant (बसंत)"
    },
    summer: {
      season: "summer",
      type: "portrait",
      src: "assets/images/season-summer.webp?v=1",
      alt: "Model wearing ONYX Summer Garmi oversized charcoal tee with dark sunglasses",
      title: "Summer · Garmi (गर्मी)"
    },
    autumn: {
      season: "autumn",
      type: "portrait",
      src: "assets/images/season-autumn.webp?v=1",
      alt: "Model wearing ONYX Autumn Patjhad stone-grey hoodie under matte-black overshirt",
      title: "Autumn · Patjhad (पतझड़)"
    }
  };

  function getOrderedHeroSlides(primarySeasonKey) {
    const orderedKeys = [primarySeasonKey, ...SEASON_ORDER.filter((k) => k !== primarySeasonKey)];
    return orderedKeys.map((k, idx) => ({
      ...SEASONAL_HERO_SLIDES_MAP[k],
      label: `0${idx + 1} / 04 · ${SEASONAL_HERO_SLIDES_MAP[k].title}`
    }));
  }

  let activeHeroSlides = [];
  let heroController = null;

  const COLLECTION_LOOK_POOLS = {
    "Oversized T-Shirts": [
      "assets/images/tee-black-front.webp?v=2",
      "assets/images/tee-slate-front.webp?v=2",
      "assets/images/tee-black-back.webp?v=2",
      "assets/images/tee-graphite-front.webp?v=2"
    ],
    "Premium Hoodies": [
      "assets/images/hoodie-black-front.webp?v=2",
      "assets/images/hoodie-ash-front.webp?v=2",
      "assets/images/lookbook-monolith.webp?v=2"
    ],
    "Joggers": [
      "assets/images/joggers-black-front.webp?v=2",
      "assets/images/joggers-slate-front.webp?v=2",
      "assets/images/detail-jogger-aglet.webp?v=2"
    ],
    "Minimal Shirts": [
      "assets/images/shirt-black-front.webp?v=2",
      "assets/images/shirt-silver-front.webp?v=2",
      "assets/images/detail-shirt-placket.webp?v=2"
    ],
    "Luxury Accessories": [
      "assets/images/accessories-collection.webp?v=2",
      "assets/images/acc-sling-bag.webp?v=2",
      "assets/images/acc-bracelet.webp?v=2",
      "assets/images/acc-eyewear.webp?v=2",
      "assets/images/cap-black-front.webp?v=2"
    ]
  };

  const EDITORIAL_MANIFESTO_SHOTS = [
    "assets/images/editorial-arch.webp?v=2",
    "assets/images/editorial-fleece.webp?v=2",
    "assets/images/editorial-craft.webp?v=2",
    "assets/images/editorial-tailoring.webp?v=2"
  ];

  let autoRotateTimers = [];
  let cardRotateTimers = [];
  let cardStartTimers = [];

  function clearAutoRotators(scope = "all") {
    if (scope === "all") {
      autoRotateTimers.forEach((id) => clearInterval(id));
      autoRotateTimers = [];
      heroController = null;
    }
    cardStartTimers.forEach((id) => clearTimeout(id));
    cardStartTimers = [];
    cardRotateTimers.forEach((id) => clearInterval(id));
    cardRotateTimers = [];
  }

  function getSeasonProducts(season) {
    return season.productIds.map((id) => getProductById(id)).filter(Boolean);
  }

  function renderSeasonProductsGrid(season) {
    const items = getSeasonProducts(season);
    return items.map((p, i) => renderProductCard(p, `reveal-delay-${(i % 4) + 1}`)).join("");
  }

  /* ------------------------------------------------------------------------
     VIEW: HOME PAGE
     ------------------------------------------------------------------------ */
  function renderHome() {
    const newArrivals = state.products.filter((p) => p.isNew);
    const bestSellers = state.products.filter((p) => p.isBestSeller).slice(0, 4);
    const autoSeasonKey = getAutoSeasonKey();
    const activeSeasonKey = getActiveSeasonKey();
    const activeSeason = SEASONS[activeSeasonKey];
    const autoSeason = SEASONS[autoSeasonKey];
    const monthYear = getMonthYearLabel();
    const isAuto = !selectedSeasonKey;
    activeHeroSlides = getOrderedHeroSlides(activeSeasonKey);

    return `
      <!-- Hero Section (New Nano Banana Seasonal Models · Auto-Ordered by Month) -->
      <section class="hero" aria-label="ONYX Hero Campaign">
        <div class="hero-media" id="hero-slide-stage">
          ${activeHeroSlides.map((s, idx) => s.type === "full" ? `
            <div class="hero-slide-layer full-bleed ${idx === 0 ? "active" : ""}" data-hero-slide="${idx}" data-hero-season="${esc(s.season)}">
              <picture>
                <source media="(max-width: 680px)" srcset="${esc(s.mobileSrc)}" />
                <img src="${esc(s.src)}" alt="${esc(s.alt)}" fetchpriority="${idx === 0 ? "high" : "auto"}" />
              </picture>
            </div>
          ` : `
            <div class="hero-slide-layer portrait-stage ${idx === 0 ? "active" : ""}" data-hero-slide="${idx}" data-hero-season="${esc(s.season)}">
              <img class="hero-bg-blur" src="${esc(s.src)}" alt="" aria-hidden="true" loading="${idx === 0 ? "eager" : "lazy"}" />
              <div class="hero-portrait-frame">
                <img src="${esc(s.src)}" alt="${esc(s.alt)}" loading="${idx === 0 ? "eager" : "lazy"}" />
              </div>
            </div>
          `).join("")}
        </div>
        <div class="hero-vignette" aria-hidden="true"></div>
        <div class="hero-content">
          <span class="eyebrow" id="hero-eyebrow">${esc(activeSeason.eyebrow)} &middot; ${esc(monthYear)}</span>
          <h1 class="hero-headline">
            <span class="line-clip"><span class="line-inner">Crafted For Those</span></span>
            <span class="line-clip"><span class="line-inner">Who Stand Apart.</span></span>
          </h1>
          <p class="hero-sub" id="hero-sub">${esc(activeSeason.heroSub)}</p>
          <div class="hero-actions">
            <a href="#/shop" class="btn btn-solid btn-lg magnetic" data-cursor="SHOP">Shop Now</a>
            <a href="#seasonal-edit" class="btn btn-outline btn-sm magnetic" id="hero-explore-btn">Explore Seasonal Edit</a>
          </div>
          <div class="hero-footer-strip">
            <button type="button" class="hero-film-btn magnetic" id="hero-play-film" data-cursor="PLAY">
              <span class="play-circle" aria-hidden="true">
                <svg viewBox="0 0 16 16" width="11" height="11" fill="currentColor"><polygon points="5,3 13,8 5,13"/></svg>
              </span>
              Watch Campaign Film
            </button>
            <div class="hero-slide-controls" aria-label="Seasonal lookbook slideshow controls">
              <span class="hero-slide-caption" id="hero-slide-caption">${esc(activeHeroSlides[0].label)}</span>
              <div class="hero-bars" id="hero-bars">
                ${activeHeroSlides.map((s, idx) => `
                  <button type="button" class="hero-bar-btn ${idx === 0 ? "active" : ""}" data-hero-dot="${idx}" aria-label="Show look ${idx + 1}: ${esc(s.label)}">
                    <span class="hero-bar-track"><span class="hero-bar-fill"></span></span>
                  </button>
                `).join("")}
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Architectural Monochrome Ticker -->
      <div class="brand-band" aria-hidden="true">
        <div class="marquee-track">
          ${Array(2).fill(`
            <span class="ticker-season-label">${esc(activeSeason.ticker)}</span>
            <span>320 GSM Organic Cotton</span>
            <span>520 GSM Loopback Fleece</span>
            <span>Grade 5 Brushed Titanium</span>
            <span>Full-Grain Italian Calfskin</span>
            <span>Complimentary Express Shipping Over ₹7,500</span>
          `).join("")}
        </div>
      </div>

      <!-- Automatic 4-Season System Showcase -->
      <section class="section season-section" id="seasonal-edit" aria-label="Automatic Seasonal Collection">
        <div class="container">
          <div class="section-header reveal">
            <div class="section-header-left">
              <span class="eyebrow">Auto Season Engine &middot; Changes Every Month</span>
              <h2 class="section-heading" id="season-section-heading">${esc(activeSeason.fullLabel)}</h2>
            </div>
            <span class="season-auto-badge" id="season-auto-badge">
              <span class="season-auto-dot" aria-hidden="true"></span>
              <span id="season-auto-text">${isAuto ? `AUTO · ${esc(monthYear)}` : `PREVIEW · ${esc(activeSeason.shortLabel.toUpperCase())}`}</span>
            </span>
          </div>

          <div class="season-topbar reveal">
            <div class="season-pills" role="tablist" aria-label="Preview seasons">
              <button type="button" role="tab" class="season-pill ${isAuto ? "active" : ""}" data-season-pick="auto" aria-selected="${isAuto}">
                Auto <span class="season-hi">(${esc(autoSeason.nameEn)})</span>
              </button>
              ${SEASON_ORDER.map((k) => {
                const s = SEASONS[k];
                const active = !isAuto && activeSeasonKey === k;
                return `
                  <button type="button" role="tab" class="season-pill ${active ? "active" : ""}" data-season-pick="${esc(k)}" aria-selected="${active}">
                    ${esc(s.nameEn)} &middot; ${esc(s.nameHiLatin)} <span class="season-hi">(${esc(s.nameHi)})</span>
                  </button>
                `;
              }).join("")}
            </div>
          </div>

          <div class="season-layout reveal">
            <div class="season-portrait-frame" data-cursor="SEASON">
              <img class="season-portrait-img" id="season-portrait-img" src="${esc(activeSeason.portrait)}" alt="${esc(activeSeason.portraitAlt)}" />
              <div class="season-portrait-scrim" aria-hidden="true"></div>
              <div class="season-portrait-info">
                <span class="season-months-tag" id="season-months-tag">${esc(activeSeason.monthsText)} &middot; ${esc(isAuto ? "ACTIVE NOW" : "PREVIEW")}</span>
                <h3 class="season-title" id="season-card-title">${esc(activeSeason.nameEn)} &ndash; ${esc(activeSeason.nameHiLatin)}</h3>
                <span class="season-hindi-sub" id="season-hindi-sub">${esc(activeSeason.nameHi)} &middot; Curated Seasonal Uniform</span>
                <p class="season-desc" id="season-desc">${esc(activeSeason.desc)}</p>
                <div style="margin-top:6px;">
                  <a href="#/shop" class="btn btn-solid btn-sm magnetic">Shop ${esc(activeSeason.nameEn)} Edit</a>
                </div>
              </div>
            </div>

            <div class="season-glass-panel">
              <div class="season-panel-head">
                <div>
                  <span class="eyebrow">Curated For The Climate</span>
                  <h3 style="margin-top:6px; font-size:1.08rem; letter-spacing:0.1em; text-transform:uppercase;" id="season-panel-title">${esc(activeSeason.shortLabel)} Rotation</h3>
                </div>
                <span style="font-size:0.78rem; color:var(--text-muted);" id="season-live-note">Auto-detects current month (${esc(monthYear)})</span>
              </div>

              <div class="season-products-grid" id="season-products-grid">
                ${renderSeasonProductsGrid(activeSeason)}
              </div>

              <div class="season-calendar-strip" aria-label="Yearly automatic season calendar">
                ${SEASON_ORDER.map((k) => {
                  const s = SEASONS[k];
                  return `
                    <button type="button" class="season-cal-item ${activeSeasonKey === k ? "active" : ""}" data-season-pick="${esc(k)}">
                      <strong>${esc(s.nameEn)} &middot; ${esc(s.nameHiLatin)}</strong>
                      <span>${esc(s.monthsText)} &middot; ${esc(s.nameHi)}</span>
                    </button>
                  `;
                }).join("")}
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Featured Collections -->
      <section class="section" id="collections">
        <div class="container">
          <div class="section-header reveal">
            <div class="section-header-left">
              <span class="eyebrow">Curated Architecture</span>
              <h2 class="section-heading">Featured Collections</h2>
            </div>
            <p class="section-sub">Five disciplined categories calibrated between pure matte obsidian and brushed titanium silver.</p>
          </div>
          <div class="collections-grid">
            ${DATA.collections.map((c, idx) => `
              <a href="#/shop?category=${encodeURIComponent(c.name)}" class="collection-card tilt-card ${c.span} reveal reveal-delay-${(idx % 3) + 1}" data-cursor="EXPLORE" data-col-pool="${esc(c.name)}">
                <img class="swap-frame-img" src="${esc(c.image)}" alt="${esc(c.name)}" loading="lazy" />
                <div class="collection-overlay">
                  <div class="collection-meta">
                    <span class="collection-index">NO. ${c.index}</span>
                    <h3 class="collection-title">${esc(c.name)}</h3>
                    <span class="collection-desc">${esc(c.short)}</span>
                  </div>
                  <span class="collection-arrow" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 17L17 7M9 7h8v8"/></svg>
                  </span>
                </div>
              </a>
            `).join("")}
          </div>
        </div>
      </section>

      <!-- New Arrivals Horizontal Luxury Carousel -->
      <section class="section section-alt" id="new-arrivals">
        <div class="container">
          <div class="section-header reveal">
            <div class="section-header-left">
              <span class="eyebrow">Just Released</span>
              <h2 class="section-heading">New Arrivals</h2>
            </div>
            <div class="carousel-controls">
              <button type="button" class="carousel-btn magnetic" id="arrivals-prev" aria-label="Scroll previous">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M15 6l-6 6 6 6"/></svg>
              </button>
              <button type="button" class="carousel-btn magnetic" id="arrivals-next" aria-label="Scroll next">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 6l6 6-6 6"/></svg>
              </button>
            </div>
          </div>
          <div class="carousel-track" id="arrivals-track" role="region" aria-label="New Arrivals Carousel">
            ${newArrivals.map((p, i) => `<div class="carousel-slide">${renderProductCard(p, `reveal-delay-${(i % 4) + 1}`)}</div>`).join("")}
          </div>
        </div>
      </section>

      <!-- Editorial Craftsmanship Manifesto -->
      <section class="section">
        <div class="container">
          <div class="editorial-split">
            <div class="editorial-media-frame reveal" id="manifesto-frame">
              <img class="swap-frame-img" id="manifesto-img" src="assets/images/editorial-arch.webp?v=2" alt="ONYX architectural brutalist study" loading="lazy" />
            </div>
            <div class="editorial-copy reveal reveal-delay-2">
              <span class="eyebrow">Design Philosophy</span>
              <h2 class="editorial-quote">“True luxury never raises its voice. It is felt in weight, silence, and proportion.”</h2>
              <p style="color:var(--text-secondary); font-weight:300; line-height:1.8;">
                Every ONYX garment starts with custom-milled fabric density and precision pattern geometry. Stripped of loud graphics and fleeting color trends, each piece integrates effortlessly into a timeless monochrome uniform.
              </p>
              <div class="specs-strip">
                <div class="spec-item"><strong>520</strong><span>GSM Fleece</span></div>
                <div class="spec-item"><strong>Gr. 5</strong><span>Solid Titanium</span></div>
                <div class="spec-item"><strong>100%</strong><span>Small-Batch</span></div>
              </div>
              <div>
                <a href="#/about" class="btn btn-outline magnetic">Read Our Story</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Best Sellers Grid -->
      <section class="section section-alt" id="best-sellers">
        <div class="container">
          <div class="section-header reveal">
            <div class="section-header-left">
              <span class="eyebrow">Most Acquired</span>
              <h2 class="section-heading">Best Sellers</h2>
            </div>
            <a href="#/shop?sort=best" class="btn btn-ghost">View Complete Catalog &rarr;</a>
          </div>
          <div class="products-grid mobile-2">
            ${bestSellers.map((p, i) => renderProductCard(p, `reveal-delay-${i + 1}`)).join("")}
          </div>
        </div>
      </section>

      <!-- Editorial Journal Teaser -->
      <section class="section">
        <div class="container">
          <div class="section-header reveal">
            <div class="section-header-left">
              <span class="eyebrow">Editorial Dispatches</span>
              <h2 class="section-heading">The Journal</h2>
            </div>
            <a href="#/journal" class="btn btn-ghost">All Stories &rarr;</a>
          </div>
          <div class="three-col">
            ${DATA.journal.slice(0, 3).map((post, i) => `
              <article class="journal-card reveal reveal-delay-${i + 1}" style="cursor:pointer;" data-open-article="${esc(post.id)}" data-cursor="READ">
                <div class="journal-card-img">
                  <img src="${esc(post.image)}" alt="${esc(post.title)}" loading="lazy" />
                </div>
                <div class="journal-card-body">
                  <span class="eyebrow" style="font-size:0.58rem;">${esc(post.category)} &middot; ${esc(post.readTime)}</span>
                  <h3>${esc(post.title)}</h3>
                  <p>${esc(post.excerpt)}</p>
                </div>
              </article>
            `).join("")}
          </div>
        </div>
      </section>

      <!-- How & Where to Pay / Secure Checkout Band -->
      <section class="section section-alt" id="payments">
        <div class="container">
          <div class="section-header reveal">
            <div class="section-header-left">
              <span class="eyebrow">Seamless Checkout &middot; wearonyx.in</span>
              <h2 class="section-heading">How &amp; Where to Pay</h2>
            </div>
            <div style="display:flex; gap:12px; flex-wrap:wrap;">
              <a href="#/checkout" class="btn btn-solid btn-sm magnetic">Go to Checkout</a>
              <a href="#/policies?tab=payments" class="btn btn-outline btn-sm">Payment Guide</a>
            </div>
          </div>
          <div class="three-col" style="margin-bottom:28px;">
            <div class="surface-card reveal reveal-delay-1">
              <span class="eyebrow">Step 01</span>
              <h3 style="margin:12px 0 8px; font-size:0.96rem; letter-spacing:0.12em; text-transform:uppercase;">Select &amp; Add to Bag</h3>
              <p style="color:var(--text-secondary); font-size:0.88rem; font-weight:300;">Pick your silhouette, tone, and size. Apply coupon codes like <strong>ONYX10</strong> and optional gift notes inside the bag drawer.</p>
            </div>
            <div class="surface-card reveal reveal-delay-2">
              <span class="eyebrow">Step 02</span>
              <h3 style="margin:12px 0 8px; font-size:0.96rem; letter-spacing:0.12em; text-transform:uppercase;">Choose Delivery Courier</h3>
              <p style="color:var(--text-secondary); font-size:0.88rem; font-weight:300;">Proceed to Checkout and select Blue Dart, Delhivery, Shiprocket, DTDC, Xpressbees, India Post, or EasyShip Global Air.</p>
            </div>
            <div class="surface-card reveal reveal-delay-3">
              <span class="eyebrow">Step 03</span>
              <h3 style="margin:12px 0 8px; font-size:0.96rem; letter-spacing:0.12em; text-transform:uppercase;">Pay Securely</h3>
              <p style="color:var(--text-secondary); font-size:0.88rem; font-weight:300;">Pay via UPI (PhonePe, GPay, Paytm), Razorpay, Cashfree, Cards, Stripe, PayPal, Apple Pay, or Cash on Delivery (India).</p>
            </div>
          </div>
          <div class="footer-payments reveal" style="justify-content:flex-start; gap:8px;">
            <span class="pay-pill">UPI</span>
            <span class="pay-pill">PhonePe</span>
            <span class="pay-pill">Google Pay</span>
            <span class="pay-pill">Paytm</span>
            <span class="pay-pill">Razorpay</span>
            <span class="pay-pill">Cashfree</span>
            <span class="pay-pill">Visa</span>
            <span class="pay-pill">Mastercard</span>
            <span class="pay-pill">Amex</span>
            <span class="pay-pill">Stripe</span>
            <span class="pay-pill">PayPal</span>
            <span class="pay-pill">Apple Pay</span>
            <span class="pay-pill">Cash on Delivery</span>
          </div>
          <p style="margin-top:14px; font-size:0.78rem; color:var(--text-muted);">* Checkout runs in Sandbox/Demo mode until live Razorpay, Cashfree, Stripe, or merchant UPI keys are connected on wearonyx.in.</p>
        </div>
      </section>
    `;
  }

  function applySeasonToHome(seasonChoice) {
    if (seasonChoice === "auto") {
      selectedSeasonKey = null;
    } else if (SEASONS[seasonChoice]) {
      selectedSeasonKey = seasonChoice;
    }
    const autoKey = getAutoSeasonKey();
    const activeKey = getActiveSeasonKey();
    const season = SEASONS[activeKey];
    const isAuto = !selectedSeasonKey;
    const monthYear = getMonthYearLabel();

    // Update Hero eyebrow, subheadline, and active slide
    const heroEyebrow = $("#hero-eyebrow");
    const heroSub = $("#hero-sub");
    if (heroEyebrow) heroEyebrow.textContent = `${season.eyebrow} · ${monthYear}`;
    if (heroSub) heroSub.textContent = season.heroSub;
    if (heroController && typeof heroController.jumpToSeason === "function") {
      heroController.jumpToSeason(activeKey);
    }

    // Update marquee ticker seasonal phrase
    $$(".ticker-season-label").forEach((el) => { el.textContent = season.ticker; });

    // Update Seasonal Edit section header & badges
    const secHead = $("#season-section-heading");
    const autoText = $("#season-auto-text");
    const monthsTag = $("#season-months-tag");
    const cardTitle = $("#season-card-title");
    const hindiSub = $("#season-hindi-sub");
    const descEl = $("#season-desc");
    const panelTitle = $("#season-panel-title");
    const liveNote = $("#season-live-note");
    const ctaBtn = $(".season-portrait-info a.btn");

    if (secHead) secHead.textContent = season.fullLabel;
    if (autoText) autoText.textContent = isAuto ? `AUTO · ${monthYear}` : `PREVIEW · ${season.shortLabel.toUpperCase()}`;
    if (monthsTag) monthsTag.textContent = `${season.monthsText} · ${isAuto ? "ACTIVE NOW" : "PREVIEW"}`;
    if (cardTitle) cardTitle.textContent = `${season.nameEn} – ${season.nameHiLatin}`;
    if (hindiSub) hindiSub.textContent = `${season.nameHi} · Curated Seasonal Uniform`;
    if (descEl) descEl.textContent = season.desc;
    if (panelTitle) panelTitle.textContent = `${season.shortLabel} Rotation`;
    if (liveNote) liveNote.textContent = isAuto
      ? `Auto-detects current month (${monthYear})`
      : `Previewing ${season.shortLabel} · Real month: ${SEASONS[autoKey].nameEn} (${monthYear})`;
    if (ctaBtn) ctaBtn.textContent = `Shop ${season.nameEn} Edit`;

    // Crossfade seasonal model portrait
    const portrait = $("#season-portrait-img");
    if (portrait && portrait.getAttribute("src") !== season.portrait) {
      portrait.classList.add("swapping");
      setTimeout(() => {
        portrait.src = season.portrait;
        portrait.alt = season.portraitAlt;
        portrait.classList.remove("swapping");
      }, 240);
    }

    // Update pills and calendar strip active states
    $$(".season-pill[data-season-pick]").forEach((btn) => {
      const pick = btn.dataset.seasonPick;
      const isActive = pick === "auto" ? isAuto : (!isAuto && pick === activeKey);
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
    $$(".season-cal-item[data-season-pick]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.seasonPick === activeKey);
    });

    // Re-render curated seasonal products and ensure reveal + auto-rotators work immediately
    const grid = $("#season-products-grid");
    if (grid) {
      grid.innerHTML = renderSeasonProductsGrid(season);
      $$(".reveal", grid).forEach((el) => el.classList.add("in-view", "visible"));
      bindCardAutoRotators(grid, false);
    }
  }

  function bindHome() {
    const play = $("#hero-play-film");
    if (play) play.addEventListener("click", openFilmModal);

    const explore = $("#hero-explore-btn");
    if (explore) {
      explore.addEventListener("click", (e) => {
        e.preventDefault();
        const el = $("#seasonal-edit") || $("#collections");
        if (el) el.scrollIntoView({ behavior: "smooth" });
      });
    }

    // Automatic 4-Season preview pill & calendar handlers
    $$("[data-season-pick]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applySeasonToHome(btn.dataset.seasonPick);
      });
    });

    // Horizontal Carousel drag + arrow buttons
    const track = $("#arrivals-track");
    if (track) {
      $("#arrivals-prev").addEventListener("click", () => track.scrollBy({ left: -380, behavior: "smooth" }));
      $("#arrivals-next").addEventListener("click", () => track.scrollBy({ left: 380, behavior: "smooth" }));
      let isDown = false, startX = 0, scrollLeft = 0;
      track.addEventListener("pointerdown", (e) => {
        if (e.target.closest("button, a")) return;
        isDown = true;
        track.classList.add("dragging");
        startX = e.pageX - track.offsetLeft;
        scrollLeft = track.scrollLeft;
      });
      ["pointerup", "pointerleave"].forEach((ev) => track.addEventListener(ev, () => {
        isDown = false;
        track.classList.remove("dragging");
      }));
      track.addEventListener("pointermove", (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.pageX - track.offsetLeft;
        track.scrollLeft = scrollLeft - (x - startX) * 1.3;
      });
    }

    initHeroAndEditorialRotators();
  }

  function initHeroAndEditorialRotators() {
    // 1. Hero 4-slide seasonal Nano Banana showcase with clickable progress bars
    const slides = $$("[data-hero-slide]");
    const barBtns = $$("[data-hero-dot]");
    const capEl = $("#hero-slide-caption");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (slides.length > 1) {
      let heroIdx = 0;
      let heroTimer = null;

      const setHeroSlide = (nextIdx) => {
        heroIdx = ((nextIdx % slides.length) + slides.length) % slides.length;
        slides.forEach((el, i) => el.classList.toggle("active", i === heroIdx));
        barBtns.forEach((b, i) => {
          b.classList.remove("active", "done");
          if (i < heroIdx) b.classList.add("done");
          else if (i === heroIdx) {
            void b.offsetWidth;
            b.classList.add("active");
          }
        });
        if (capEl && activeHeroSlides[heroIdx]) {
          capEl.style.opacity = "0";
          setTimeout(() => {
            if (capEl && activeHeroSlides[heroIdx]) {
              capEl.textContent = activeHeroSlides[heroIdx].label;
              capEl.style.opacity = "1";
            }
          }, 220);
        }
      };

      const startHeroTimer = () => {
        if (reduced) return;
        clearInterval(heroTimer);
        heroTimer = setInterval(() => setHeroSlide(heroIdx + 1), 5200);
        autoRotateTimers.push(heroTimer);
      };

      heroController = {
        jumpToSeason(seasonKey) {
          const targetIdx = activeHeroSlides.findIndex((s) => s.season === seasonKey);
          if (targetIdx >= 0) {
            setHeroSlide(targetIdx);
            startHeroTimer();
          }
        }
      };

      barBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          setHeroSlide(Number(btn.dataset.heroDot));
          startHeroTimer();
        });
      });
      startHeroTimer();
    }

    if (reduced) return;

    // 2. Featured Collection Cards — staggered smooth crossfade across category mockups
    $$("[data-col-pool]").forEach((card, cardIdx) => {
      const pool = COLLECTION_LOOK_POOLS[card.dataset.colPool];
      const img = $("img.swap-frame-img", card);
      if (!pool || pool.length < 2 || !img) return;
      let idx = 0;
      let hovered = false;
      card.addEventListener("pointerenter", () => { hovered = true; });
      card.addEventListener("pointerleave", () => { hovered = false; });

      const t = setInterval(() => {
        if (hovered || !document.body.contains(card)) return;
        idx = (idx + 1) % pool.length;
        img.classList.add("swapping");
        setTimeout(() => {
          img.src = pool[idx];
          img.classList.remove("swapping");
        }, 420);
      }, 4800 + (cardIdx % 3) * 850);
      autoRotateTimers.push(t);
    });

    // 3. Editorial Manifesto frame — calm rotation across 4 studio banners
    const manImg = $("#manifesto-img");
    const manFrame = $("#manifesto-frame");
    if (manImg && manFrame) {
      let mIdx = 0;
      let mHover = false;
      manFrame.addEventListener("pointerenter", () => { mHover = true; });
      manFrame.addEventListener("pointerleave", () => { mHover = false; });
      const mt = setInterval(() => {
        if (mHover || !document.body.contains(manImg)) return;
        mIdx = (mIdx + 1) % EDITORIAL_MANIFESTO_SHOTS.length;
        manImg.classList.add("swapping");
        setTimeout(() => {
          manImg.src = EDITORIAL_MANIFESTO_SHOTS[mIdx];
          manImg.classList.remove("swapping");
        }, 420);
      }, 5400);
      autoRotateTimers.push(mt);
    }
  }

  function bindCardAutoRotators(scope = document, resetAll = true) {
    if (resetAll) clearAutoRotators("cards");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    $$(".product-card.has-auto-mockups", scope).forEach((card, cardIdx) => {
      const layers = $$(".product-img.auto-layer", card);
      const dots = $$(".mockup-dot", card);
      if (layers.length < 2) return;
      let idx = 0;
      let hovered = false;

      card.addEventListener("pointerenter", () => { hovered = true; });
      card.addEventListener("pointerleave", () => { hovered = false; });

      const showLayer = (nextIdx) => {
        idx = nextIdx % layers.length;
        layers.forEach((im, i) => im.classList.toggle("is-active", i === idx));
        dots.forEach((d, i) => d.classList.toggle("active", i === idx));
      };

      const startTimer = setTimeout(() => {
        if (!document.body.contains(card)) return;
        const intervalId = setInterval(() => {
          if (hovered || !document.body.contains(card)) return;
          showLayer(idx + 1);
        }, 4200 + (cardIdx % 4) * 520);
        cardRotateTimers.push(intervalId);
      }, (cardIdx % 5) * 650);
      cardStartTimers.push(startTimer);
    });
  }

  /* ------------------------------------------------------------------------
     VIEW: SHOP PAGE (Advanced Filter Sidebar & Sort)
     ------------------------------------------------------------------------ */
  let shopState = {
    category: "All",
    color: "All",
    size: "All",
    fit: "All",
    maxPrice: 18000,
    inStockOnly: false,
    discountedOnly: false,
    sort: "featured",
    sidebarOpen: true
  };

  function renderShop(params) {
    if (params.get("category")) shopState.category = params.get("category");
    if (params.get("sort")) shopState.sort = params.get("sort");
    if (params.get("filter") === "new") shopState.sort = "newest";

    const categories = ["All", ...DATA.collections.map((c) => c.name)];
    const colors = ["All", "Black", "Slate", "Silver"];
    const sizes = ["All", "XS", "S", "M", "L", "XL", "XXL", "ONE SIZE"];
    const fits = ["All", "Oversized", "Boxy", "Tailored", "Relaxed", "Structured"];

    return `
      <div class="page-hero">
        <div class="container">
          <span class="eyebrow">Collection 04 Catalog</span>
          <h1>${esc(shopState.category === "All" ? "All Creations" : shopState.category)}</h1>
          <p>Filter by silhouette, weight, monochrome tone, and fit. Crafted in limited studio runs.</p>
        </div>
      </div>

      <section class="section" style="padding-top:28px;">
        <div class="container">
          <div class="shop-toolbar">
            <div class="shop-toolbar-left">
              <button type="button" class="btn btn-outline btn-sm" id="toggle-filters-btn">${shopState.sidebarOpen ? "Hide Filters" : "Show Filters"}</button>
              <span id="shop-count" style="font-size:0.84rem; color:var(--text-muted);"></span>
            </div>
            <div style="display:flex; align-items:center; gap:12px;">
              <label for="shop-sort" class="sr-only">Sort products</label>
              <select id="shop-sort" class="sort-select">
                <option value="featured" ${shopState.sort === "featured" ? "selected" : ""}>Sort: Featured</option>
                <option value="newest" ${shopState.sort === "newest" ? "selected" : ""}>Newest</option>
                <option value="best" ${shopState.sort === "best" ? "selected" : ""}>Best Selling</option>
                <option value="popularity" ${shopState.sort === "popularity" ? "selected" : ""}>Popularity</option>
                <option value="price-asc" ${shopState.sort === "price-asc" ? "selected" : ""}>Price: Low to High</option>
                <option value="price-desc" ${shopState.sort === "price-desc" ? "selected" : ""}>Price: High to Low</option>
                <option value="discount" ${shopState.sort === "discount" ? "selected" : ""}>Highest Discount</option>
              </select>
            </div>
          </div>

          <div class="shop-layout ${shopState.sidebarOpen ? "" : "filters-collapsed"}" id="shop-layout">
            <aside class="filter-sidebar" aria-label="Product Filters">
              <div class="filter-group">
                <span class="filter-label">Category</span>
                <div class="chip-wrap">
                  ${categories.map((c) => `<button type="button" class="filter-chip ${shopState.category === c ? "active" : ""}" data-fcat="${esc(c)}">${esc(c)}</button>`).join("")}
                </div>
              </div>
              <div class="filter-group">
                <span class="filter-label">Tone / Color</span>
                <div class="chip-wrap">
                  ${colors.map((c) => `<button type="button" class="filter-chip ${shopState.color === c ? "active" : ""}" data-fcol="${esc(c)}">${esc(c)}</button>`).join("")}
                </div>
              </div>
              <div class="filter-group">
                <div style="display:flex; justify-content:space-between;">
                  <span class="filter-label">Max Price</span>
                  <span id="price-val" style="font-size:0.8rem; color:var(--text-primary); font-variant-numeric:tabular-nums;">${formatPrice(shopState.maxPrice)}</span>
                </div>
                <input type="range" id="shop-price-range" class="range-slider" min="3000" max="18000" step="500" value="${shopState.maxPrice}" aria-label="Maximum price" />
              </div>
              <div class="filter-group">
                <span class="filter-label">Size</span>
                <div class="chip-wrap">
                  ${sizes.map((s) => `<button type="button" class="filter-chip ${shopState.size === s ? "active" : ""}" data-fsize="${esc(s)}">${esc(s)}</button>`).join("")}
                </div>
              </div>
              <div class="filter-group">
                <span class="filter-label">Fit</span>
                <div class="chip-wrap">
                  ${fits.map((f) => `<button type="button" class="filter-chip ${shopState.fit === f ? "active" : ""}" data-ffit="${esc(f)}">${esc(f)}</button>`).join("")}
                </div>
              </div>
              <div class="filter-group">
                <span class="filter-label">Availability</span>
                <label class="toggle-row"><span>In Stock Only</span><input type="checkbox" id="f-stock" ${shopState.inStockOnly ? "checked" : ""} /></label>
                <label class="toggle-row"><span>Archive / Discounted</span><input type="checkbox" id="f-disc" ${shopState.discountedOnly ? "checked" : ""} /></label>
              </div>
              <button type="button" class="btn btn-outline btn-sm" id="reset-filters-btn">RESET ALL</button>
            </aside>

            <div>
              <div class="active-filters-bar" id="active-filters-bar"></div>
              <div class="products-grid cols-3 mobile-2" id="shop-grid"></div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function refreshShopGrid(showSkeleton = true) {
    const grid = $("#shop-grid");
    if (!grid) return;

    const filtered = state.products.filter((p) => {
      if (shopState.category !== "All" && p.category !== shopState.category) return false;
      if (shopState.color !== "All" && p.colorKey !== shopState.color) return false;
      if (shopState.size !== "All" && !p.sizes.includes(shopState.size)) return false;
      if (shopState.fit !== "All" && p.fit !== shopState.fit) return false;
      if (p.priceINR > shopState.maxPrice) return false;
      if (shopState.inStockOnly && !p.inStock) return false;
      if (shopState.discountedOnly && discountPct(p) === 0) return false;
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      switch (shopState.sort) {
        case "newest": return new Date(b.createdAt) - new Date(a.createdAt);
        case "best": return b.soldCount - a.soldCount;
        case "popularity": return b.popularity - a.popularity;
        case "price-asc": return a.priceINR - b.priceINR;
        case "price-desc": return b.priceINR - a.priceINR;
        case "discount": return discountPct(b) - discountPct(a);
        default: return (b.isBestSeller ? 1 : 0) - (a.isBestSeller ? 1 : 0);
      }
    });

    const countEl = $("#shop-count");
    if (countEl) countEl.textContent = `${sorted.length} ${sorted.length === 1 ? "piece" : "pieces"} shown`;

    const draw = () => {
      if (sorted.length === 0) {
        grid.innerHTML = `<div class="surface-card" style="grid-column:1/-1; text-align:center; padding:56px 24px;">
          <h3 style="text-transform:uppercase; letter-spacing:0.12em;">No silhouettes match your filter</h3>
          <p style="color:var(--text-secondary); margin:10px 0 20px;">Broaden your criteria to explore Collection 04.</p>
          <button type="button" class="btn btn-solid btn-sm" id="empty-reset-btn">Clear Filters</button>
        </div>`;
        const b = $("#empty-reset-btn");
        if (b) b.addEventListener("click", () => $("#reset-filters-btn").click());
        return;
      }
      grid.innerHTML = sorted.map((p, i) => renderProductCard(p, `reveal-delay-${(i % 3) + 1}`)).join("");
      bindDynamicEffects(grid);
      bindCardAutoRotators(grid);
    };

    if (showSkeleton) {
      grid.innerHTML = Array(6).fill(`<div class="skeleton" style="aspect-ratio:3/4;"></div>`).join("");
      setTimeout(draw, 190);
    } else {
      draw();
    }
  }

  function bindShop() {
    refreshShopGrid(false);
    $("#toggle-filters-btn").addEventListener("click", () => {
      shopState.sidebarOpen = !shopState.sidebarOpen;
      $("#shop-layout").classList.toggle("filters-collapsed", !shopState.sidebarOpen);
      $("#toggle-filters-btn").textContent = shopState.sidebarOpen ? "Hide Filters" : "Show Filters";
    });
    $("#shop-sort").addEventListener("change", (e) => { shopState.sort = e.target.value; refreshShopGrid(true); });
    $$("[data-fcat]").forEach((b) => b.addEventListener("click", () => {
      shopState.category = b.dataset.fcat;
      $$("[data-fcat]").forEach((x) => x.classList.toggle("active", x === b));
      refreshShopGrid(true);
    }));
    $$("[data-fcol]").forEach((b) => b.addEventListener("click", () => {
      shopState.color = b.dataset.fcol;
      $$("[data-fcol]").forEach((x) => x.classList.toggle("active", x === b));
      refreshShopGrid(true);
    }));
    $$("[data-fsize]").forEach((b) => b.addEventListener("click", () => {
      shopState.size = b.dataset.fsize;
      $$("[data-fsize]").forEach((x) => x.classList.toggle("active", x === b));
      refreshShopGrid(true);
    }));
    $$("[data-ffit]").forEach((b) => b.addEventListener("click", () => {
      shopState.fit = b.dataset.ffit;
      $$("[data-ffit]").forEach((x) => x.classList.toggle("active", x === b));
      refreshShopGrid(true);
    }));
    $("#shop-price-range").addEventListener("input", (e) => {
      shopState.maxPrice = Number(e.target.value);
      $("#price-val").textContent = formatPrice(shopState.maxPrice);
      refreshShopGrid(false);
    });
    $("#f-stock").addEventListener("change", (e) => { shopState.inStockOnly = e.target.checked; refreshShopGrid(true); });
    $("#f-disc").addEventListener("change", (e) => { shopState.discountedOnly = e.target.checked; refreshShopGrid(true); });
    $("#reset-filters-btn").addEventListener("click", () => {
      shopState = { ...shopState, category: "All", color: "All", size: "All", fit: "All", maxPrice: 18000, inStockOnly: false, discountedOnly: false, sort: "featured" };
      renderView();
    });
  }

  /* ------------------------------------------------------------------------
     VIEW: PRODUCT DETAIL PAGE
     ------------------------------------------------------------------------ */
  function renderProductPage(slug) {
    const p = getProductBySlug(slug);
    state.recentlyViewed = [p.id, ...state.recentlyViewed.filter((id) => id !== p.id)].slice(0, 6);
    saveState();

    const wished = state.wishlist.includes(p.id);
    const defaultSize = p.sizes.includes("M") ? "M" : p.sizes[0];
    const related = state.products.filter((x) => x.id !== p.id && x.category === p.category).concat(state.products.filter((x) => x.id !== p.id && x.category !== p.category)).slice(0, 4);
    const recent = state.recentlyViewed.filter((id) => id !== p.id).map(getProductById).filter(Boolean).slice(0, 4);

    return `
      <div class="container">
        <div class="pdp-grid">
          <!-- Gallery / Zoom / 360 / Video Preview -->
          <div class="pdp-gallery">
            <div class="pdp-stage-modes" role="tablist" aria-label="Product viewer mode">
              <button type="button" class="mode-pill active" data-stage-mode="gallery">Gallery Zoom</button>
              <button type="button" class="mode-pill" data-stage-mode="360">360° View</button>
              <button type="button" class="mode-pill" data-stage-mode="video">Video Preview</button>
            </div>
            <div class="pdp-main-stage" id="pdp-stage" data-cursor="ZOOM">
              <img id="pdp-main-img" src="${esc(p.images[0])}" alt="${esc(p.name)}" />
              <div class="viewer-360-hud" id="pdp-hud" hidden><span id="pdp-deg">0°</span> &middot; Drag to Rotate</div>
              <div class="video-reel-bar" id="pdp-reel-bar" hidden><div class="video-reel-fill" id="pdp-reel-fill"></div></div>
            </div>
            <div class="pdp-thumbs">
              ${p.images.map((src, i) => `
                <button type="button" class="pdp-thumb ${i === 0 ? "active" : ""}" data-thumb-src="${esc(src)}" aria-label="View image ${i + 1}">
                  <img src="${esc(src)}" alt="${esc(p.name)} view ${i + 1}" loading="lazy" />
                </button>
              `).join("")}
            </div>
          </div>

          <!-- Purchase & Details Column -->
          <div class="pdp-info">
            <nav class="pdp-breadcrumbs" aria-label="Breadcrumb">
              <a href="#/home">Home</a><span>/</span>
              <a href="#/shop?category=${encodeURIComponent(p.category)}">${esc(p.category)}</a><span>/</span>
              <span style="color:var(--text-primary);">${esc(p.name)}</span>
            </nav>

            <div>
              ${p.badge ? `<span class="eyebrow" style="margin-bottom:10px;">${esc(p.badge)}</span>` : ""}
              <h1 class="pdp-title">${esc(p.name)}</h1>
            </div>

            <div class="pdp-price-row">
              <span class="pdp-price">${formatPrice(p.priceINR)}</span>
              ${p.comparePriceINR ? `<span class="product-compare" style="font-size:1.05rem;">${formatPrice(p.comparePriceINR)}</span>` : ""}
              <a href="#reviews-section" class="pdp-rating-link">
                <span class="stars">&#9733;&#9733;&#9733;&#9733;&#9733;</span>
                ${p.rating.toFixed(1)} (${p.reviewCount} reviews)
              </a>
            </div>

            <p class="pdp-desc">${esc(p.description)}</p>

            <!-- Color selector -->
            <div class="pdp-selector-group">
              <div class="pdp-selector-head"><span>Tone</span><span id="pdp-color-name" style="color:var(--text-primary);">${esc(p.colorName)}</span></div>
              <div class="color-option-row">
                ${p.colors.map((c, idx) => `
                  <button type="button" class="color-pill ${idx === 0 ? "active" : ""}" data-pdp-color="${esc(c.name)}" data-pdp-cimg="${esc(c.image)}">
                    <span class="color-dot" style="background:${esc(c.hex)}"></span>
                    ${esc(c.name)}
                  </button>
                `).join("")}
              </div>
            </div>

            <!-- Size selector -->
            <div class="pdp-selector-group">
              <div class="pdp-selector-head">
                <span>Select Size &middot; <span id="pdp-selected-size" style="color:var(--text-primary);">${esc(defaultSize)}</span></span>
                <button type="button" id="open-size-guide" style="color:var(--text-primary); text-decoration:underline; text-underline-offset:4px;">Size Guide</button>
              </div>
              <div class="size-btn-grid">
                ${p.sizes.map((sz) => `
                  <button type="button" class="size-pill ${sz === defaultSize ? "active" : ""}" data-pdp-size="${esc(sz)}">${esc(sz)}</button>
                `).join("")}
              </div>
            </div>

            <!-- CTA Row -->
            <div class="pdp-cta-row">
              <button type="button" class="btn btn-solid btn-lg magnetic" id="pdp-add-btn" ${p.inStock ? "" : "disabled style='opacity:0.5;'"}>
                ${p.inStock ? `Add to Bag &middot; ${formatPrice(p.priceINR)}` : "Sold Out — Join Restock"}
              </button>
              <button type="button" class="card-action-icon ${wished ? "active" : ""}" style="width:56px; height:56px;" data-wish="${esc(p.id)}" aria-label="Save to wishlist">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="${wished ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.6">
                  <path d="M12 20.5s-7.5-4.7-9.5-9.1C1 8.1 3.1 4.5 6.8 4.5c2 0 3.6 1 5.2 2.9 1.6-1.9 3.2-2.9 5.2-2.9 3.7 0 5.8 3.6 4.3 6.9-2 4.4-9.5 9.1-9.5 9.1z"/>
                </svg>
              </button>
            </div>

            <!-- Estimated Delivery Box -->
            <div class="delivery-box">
              <span class="filter-label">Estimated Delivery &amp; Pincode Check</span>
              <div class="pincode-row">
                <input type="text" id="pdp-pin-input" class="input-field" maxlength="6" placeholder="Enter 6-digit pincode" value="${esc(state.pincode)}" style="padding:10px 14px;" />
                <button type="button" class="btn btn-outline btn-sm" id="pdp-pin-btn">CHECK</button>
              </div>
              <p id="pdp-eta-text" style="font-size:0.82rem; color:var(--text-secondary);">Estimated delivery to <strong>${esc(state.pincode)}</strong>: <strong>2–4 business days</strong> via Blue Dart Air / Delhivery. Complimentary insured express shipping over ₹7,500.</p>
            </div>

            <!-- Technical Specification Accordions -->
            <div class="accordion-list">
              <div class="accordion-item open">
                <button type="button" class="accordion-trigger" aria-expanded="true">Material Details <span class="accordion-plus">+</span></button>
                <div class="accordion-panel" style="max-height:220px;"><div class="accordion-panel-inner">${esc(p.material)} &mdash; Weight: ${esc(p.gsm)}. Fit profile: ${esc(p.fit)}. Origin: ${esc(p.origin)}.</div></div>
              </div>
              <div class="accordion-item">
                <button type="button" class="accordion-trigger" aria-expanded="false">Fabric Information <span class="accordion-plus">+</span></button>
                <div class="accordion-panel"><div class="accordion-panel-inner">Enzyme-washed for a quiet matte finish that resists pilling and optical glare. Pre-shrunk under controlled tension for consistent shoulder geometry after washing.</div></div>
              </div>
              <div class="accordion-item">
                <button type="button" class="accordion-trigger" aria-expanded="false">Care Instructions <span class="accordion-plus">+</span></button>
                <div class="accordion-panel"><div class="accordion-panel-inner">${esc(p.care)}</div></div>
              </div>
              <div class="accordion-item">
                <button type="button" class="accordion-trigger" aria-expanded="false">Shipping Information <span class="accordion-plus">+</span></button>
                <div class="accordion-panel"><div class="accordion-panel-inner">Dispatched in matte obsidian archival boxes via Shiprocket, Blue Dart, Delhivery, DTDC, Xpressbees, India Post, or EasyShip Global Air. 14-day effortless exchanges.</div></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Reviews & Ratings -->
      <section class="section section-alt" id="reviews-section">
        <div class="container">
          <div class="section-header reveal">
            <div class="section-header-left">
              <span class="eyebrow">Verified Impressions</span>
              <h2 class="section-heading">Reviews (${p.reviews.length})</h2>
            </div>
            <div style="font-family:var(--font-display); font-size:1.3rem;">&#9733; ${p.rating.toFixed(1)} / 5.0</div>
          </div>
          <div class="two-col">
            <div style="display:flex; flex-direction:column; gap:16px;" id="reviews-list">
              ${p.reviews.map((r) => `
                <div class="review-card">
                  <div style="display:flex; justify-content:space-between; align-items:center;">
                    <span class="stars">${"&#9733;".repeat(r.rating)}</span>
                    <span style="font-size:0.75rem; color:var(--text-muted);">${esc(r.date)}</span>
                  </div>
                  <p style="color:var(--text-secondary); font-size:0.92rem; line-height:1.7;">"${esc(r.text)}"</p>
                  <div style="font-size:0.78rem; color:var(--accent-silver);">${esc(r.author)} &middot; ${esc(r.city)} ${r.verified ? "&middot; Verified Buyer" : ""}</div>
                </div>
              `).join("")}
            </div>
            <form class="surface-card" id="review-form" style="display:flex; flex-direction:column; gap:16px; height:fit-content;">
              <h3 style="font-size:0.9rem; letter-spacing:0.16em; text-transform:uppercase;">Leave an Impression</h3>
              <input type="text" id="rev-author" class="input-field" placeholder="Your name" required />
              <input type="text" id="rev-city" class="input-field" placeholder="City" required />
              <select id="rev-rating" class="input-field">
                <option value="5">5 Stars — Exceptional</option>
                <option value="4">4 Stars — Refined</option>
                <option value="3">3 Stars — Good</option>
              </select>
              <textarea id="rev-text" class="input-field" placeholder="Share notes on drape, weight, and sizing..." required></textarea>
              <button type="submit" class="btn btn-solid btn-sm" style="width:fit-content;">PUBLISH REVIEW</button>
            </form>
          </div>
        </div>
      </section>

      <!-- Related Products -->
      <section class="section">
        <div class="container">
          <div class="section-header reveal">
            <div class="section-header-left">
              <span class="eyebrow">Pair With</span>
              <h2 class="section-heading">Related Products</h2>
            </div>
          </div>
          <div class="products-grid mobile-2">
            ${related.map((item, i) => renderProductCard(item, `reveal-delay-${i + 1}`)).join("")}
          </div>
        </div>
      </section>

      ${recent.length ? `
      <section class="section section-alt">
        <div class="container">
          <div class="section-header reveal">
            <div class="section-header-left">
              <span class="eyebrow">Your Session</span>
              <h2 class="section-heading">Recently Viewed</h2>
            </div>
          </div>
          <div class="products-grid mobile-2">
            ${recent.map((item, i) => renderProductCard(item, `reveal-delay-${i + 1}`)).join("")}
          </div>
        </div>
      </section>` : ""}

      <!-- Sticky Bottom Add to Cart -->
      <div class="sticky-atc" id="sticky-atc">
        <div class="sticky-atc-inner">
          <div class="sticky-atc-prod">
            <img src="${esc(p.images[0])}" alt="${esc(p.name)}" />
            <div class="sticky-name">
              <div style="font-size:0.88rem; font-weight:500;">${esc(p.name)}</div>
              <div style="font-size:0.78rem; color:var(--accent-silver);">${formatPrice(p.priceINR)} &middot; Size <span id="sticky-size-val">${esc(defaultSize)}</span></div>
            </div>
          </div>
          <button type="button" class="btn btn-solid btn-sm" id="sticky-add-btn" ${p.inStock ? "" : "disabled"}>${p.inStock ? "ADD TO BAG" : "SOLD OUT"}</button>
        </div>
      </div>
    `;
  }

  let pdpReelInterval = null;

  function bindProductPage(slug) {
    const p = getProductBySlug(slug);
    let selectedSize = p.sizes.includes("M") ? "M" : p.sizes[0];
    let selectedColor = p.colorName;
    let mode = "gallery";
    let zoomActive = false;
    let angle360 = 0;

    const stage = $("#pdp-stage");
    const mainImg = $("#pdp-main-img");
    const hud = $("#pdp-hud");
    const degEl = $("#pdp-deg");
    const reelBar = $("#pdp-reel-bar");
    const reelFill = $("#pdp-reel-fill");

    // Size & Color pills
    $$("[data-pdp-size]").forEach((btn) => btn.addEventListener("click", () => {
      selectedSize = btn.dataset.pdpSize;
      $$("[data-pdp-size]").forEach((b) => b.classList.toggle("active", b === btn));
      $("#pdp-selected-size").textContent = selectedSize;
      const ss = $("#sticky-size-val"); if (ss) ss.textContent = selectedSize;
    }));
    $$("[data-pdp-color]").forEach((btn) => btn.addEventListener("click", () => {
      selectedColor = btn.dataset.pdpColor;
      $$("[data-pdp-color]").forEach((b) => b.classList.toggle("active", b === btn));
      $("#pdp-color-name").textContent = selectedColor;
      mainImg.src = btn.dataset.pdpCimg;
    }));

    // Thumbnails
    $$("[data-thumb-src]").forEach((btn) => btn.addEventListener("click", () => {
      $$("[data-thumb-src]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      mainImg.src = btn.dataset.thumbSrc;
    }));

    // Mode switch (Gallery Zoom / 360° / Video Preview)
    $$("[data-stage-mode]").forEach((btn) => btn.addEventListener("click", () => {
      clearInterval(pdpReelInterval);
      mode = btn.dataset.stageMode;
      $$("[data-stage-mode]").forEach((b) => b.classList.toggle("active", b === btn));
      stage.classList.toggle("mode-360", mode === "360");
      stage.classList.remove("zooming");
      mainImg.style.transform = "";
      hud.hidden = mode !== "360";
      reelBar.hidden = mode !== "video";
      stage.dataset.cursor = mode === "360" ? "DRAG" : (mode === "video" ? "REEL" : "ZOOM");
      if (mode === "video") {
        let pct = 0, fi = 0;
        pdpReelInterval = setInterval(() => {
          pct += 1.5;
          if (pct >= 100) {
            pct = 0;
            fi = (fi + 1) % p.images.length;
            mainImg.src = p.images[fi];
          }
          if (reelFill) reelFill.style.width = `${pct}%`;
          mainImg.style.transform = `scale(${(1 + (pct / 100) * 0.08).toFixed(3)})`;
        }, 55);
      }
    }));

    // Gallery hover zoom & 360° drag
    let dragging = false, startX = 0;
    stage.addEventListener("pointermove", (e) => {
      if (mode === "gallery" && zoomActive) {
        const r = stage.getBoundingClientRect();
        const ox = ((e.clientX - r.left) / r.width) * 100;
        const oy = ((e.clientY - r.top) / r.height) * 100;
        mainImg.style.transformOrigin = `${ox}% ${oy}%`;
        mainImg.style.transform = "scale(2.1)";
      } else if (mode === "360" && dragging) {
        const dx = e.clientX - startX;
        startX = e.clientX;
        angle360 = ((angle360 + dx * 0.8) % 360 + 360) % 360;
        const idx = Math.floor((angle360 / 360) * p.images.length) % p.images.length;
        mainImg.src = p.images[idx];
        const tilt = Math.sin((angle360 * Math.PI) / 180) * 12;
        mainImg.style.transform = `perspective(900px) rotateY(${tilt.toFixed(1)}deg) scale(1.03)`;
        degEl.textContent = `${Math.round(angle360)}°`;
      }
    });
    stage.addEventListener("pointerdown", (e) => {
      if (mode === "360") { dragging = true; startX = e.clientX; }
    });
    stage.addEventListener("pointerup", () => { dragging = false; });
    stage.addEventListener("click", () => {
      if (mode === "gallery") {
        zoomActive = !zoomActive;
        stage.classList.toggle("zooming", zoomActive);
        if (!zoomActive) mainImg.style.transform = "";
      }
    });
    stage.addEventListener("pointerleave", () => {
      if (mode === "gallery") { zoomActive = false; stage.classList.remove("zooming"); mainImg.style.transform = ""; }
    });

    // Actions
    $("#open-size-guide").addEventListener("click", openSizeGuideModal);
    $("#pdp-add-btn").addEventListener("click", () => addToCart(p.id, selectedSize, selectedColor, 1, true));
    $("#sticky-add-btn").addEventListener("click", () => addToCart(p.id, selectedSize, selectedColor, 1, true));

    // Pincode Estimator
    $("#pdp-pin-btn").addEventListener("click", () => {
      const pin = $("#pdp-pin-input").value.trim();
      if (!/^\d{6}$/.test(pin)) { toast("Enter a valid 6-digit Indian pincode."); return; }
      state.pincode = pin;
      saveState();
      const metro = ["4", "1", "5", "6", "3"].includes(pin[0]);
      $("#pdp-eta-text").innerHTML = `Estimated delivery to <strong>${esc(pin)}</strong>: <strong>${metro ? "2–3 business days" : "4–6 business days"}</strong> via ${metro ? "Blue Dart Air / Delhivery" : "Shiprocket / DTDC / India Post"}.`;
    });

    // Accordions
    bindAccordions();

    // Review Form
    $("#review-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const newRev = {
        author: $("#rev-author").value.trim(),
        city: $("#rev-city").value.trim(),
        rating: Number($("#rev-rating").value),
        date: "25 Dec 2026",
        verified: false,
        text: $("#rev-text").value.trim()
      };
      p.reviews.unshift(newRev);
      p.reviewCount += 1;
      saveState();
      toast("Thank you — your review is now live.");
      renderView();
    });
  }

  function bindAccordions() {
    $$(".accordion-trigger").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = btn.closest(".accordion-item");
        const panel = $(".accordion-panel", item);
        const isOpen = item.classList.toggle("open");
        btn.setAttribute("aria-expanded", String(isOpen));
        panel.style.maxHeight = isOpen ? `${panel.scrollHeight + 24}px` : "0px";
      });
    });
  }

  /* ------------------------------------------------------------------------
     VIEW: ABOUT PAGE (Animated Editorial Storytelling)
     ------------------------------------------------------------------------ */
  function renderAbout() {
    return `
      <div class="page-hero">
        <div class="container">
          <span class="eyebrow">Behind The Brand</span>
          <h1>Quiet Architectural Luxury.</h1>
          <p>ONYX was founded on a singular conviction: modern streetwear deserves the engineering precision, material honesty, and calm restraint of fine industrial design.</p>
        </div>
      </div>

      <section class="section">
        <div class="container">
          <div class="editorial-split">
            <div class="editorial-media-frame tall reveal">
              <img src="assets/images/lookbook-monolith.webp?v=2" alt="ONYX silhouette in dark brutalist studio" loading="lazy" />
            </div>
            <div class="editorial-copy reveal reveal-delay-2">
              <span class="eyebrow">Our Story</span>
              <h2 class="editorial-quote">Stripping away everything unnecessary until only form remains.</h2>
              <p style="color:var(--text-secondary); font-weight:300; line-height:1.85;">
                Established between Mumbai and Bengaluru, ONYX rejects fast seasonal churn, neon trends, and oversized branding. Each drop is conceived as a cohesive permanent capsule — engineered to wear cleanly across years and continents.
              </p>
              <div class="specs-strip">
                <div class="spec-item"><strong>04</strong><span>Collections</span></div>
                <div class="spec-item"><strong>14</strong><span>Core Forms</span></div>
                <div class="spec-item"><strong>19K+</strong><span>Pincodes</span></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="section section-alt">
        <div class="container">
          <div class="three-col">
            <div class="surface-card reveal">
              <span class="eyebrow">Mission</span>
              <h3 style="margin:14px 0 10px; font-size:1.15rem; text-transform:uppercase; letter-spacing:0.1em;">Timeless Utility</h3>
              <p style="color:var(--text-secondary); font-weight:300; font-size:0.92rem; line-height:1.8;">To engineer monochrome wardrobe foundations of exceptional weight, drape, and permanence — free from visual noise.</p>
            </div>
            <div class="surface-card reveal reveal-delay-2">
              <span class="eyebrow">Vision</span>
              <h3 style="margin:14px 0 10px; font-size:1.15rem; text-transform:uppercase; letter-spacing:0.1em;">Global House</h3>
              <p style="color:var(--text-secondary); font-weight:300; font-size:0.92rem; line-height:1.8;">To establish India's benchmark international luxury streetwear house, recognized from Mumbai and Tokyo to London and New York.</p>
            </div>
            <div class="surface-card reveal reveal-delay-3">
              <span class="eyebrow">Craftsmanship</span>
              <h3 style="margin:14px 0 10px; font-size:1.15rem; text-transform:uppercase; letter-spacing:0.1em;">Material Rigor</h3>
              <p style="color:var(--text-secondary); font-weight:300; font-size:0.92rem; line-height:1.8;">Long-staple combed organic cottons, Okayama poplin, Grade 5 brushed titanium, and full-grain Italian calfskin inspected piece by piece.</p>
            </div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="editorial-split">
            <div class="editorial-copy reveal">
              <span class="eyebrow">Precision Standards</span>
              <h2 class="section-heading">Every Seam Accounted For.</h2>
              <p style="color:var(--text-secondary); font-weight:300; line-height:1.85;">
                Our knitwear undergoes pre-shrink steaming and matte enzyme baths before cutting. Every zipper, drawcord aglet, and clasp is custom-machined in dark satin titanium so hardware ages gracefully alongside the textile.
              </p>
              <a href="#/shop" class="btn btn-solid" style="width:fit-content;">Explore Collection 04</a>
            </div>
            <div class="editorial-media-frame reveal reveal-delay-2">
              <img src="assets/images/editorial-craft.webp?v=2" alt="ONYX calfskin leather and titanium hardware close-up" loading="lazy" />
            </div>
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     VIEW: JOURNAL / BLOG
     ------------------------------------------------------------------------ */
  function renderJournal() {
    return `
      <div class="page-hero">
        <div class="container">
          <span class="eyebrow">Editorial Archive</span>
          <h1>The ONYX Journal</h1>
          <p>Fashion stories, textile engineering notes, style guides, and capsule announcements.</p>
        </div>
      </div>
      <section class="section">
        <div class="container">
          <div class="chip-wrap" style="margin-bottom:36px;">
            ${["All", "Fashion Stories", "Style Guides", "Announcements"].map((cat, i) => `
              <button type="button" class="filter-chip ${i === 0 ? "active" : ""}" data-jcat="${esc(cat)}">${esc(cat)}</button>
            `).join("")}
          </div>
          <div class="two-col" id="journal-grid">
            ${DATA.journal.map((post, i) => `
              <article class="journal-card reveal reveal-delay-${(i % 2) + 1}" style="cursor:pointer;" data-open-article="${esc(post.id)}" data-jcard-cat="${esc(post.category)}" data-cursor="READ">
                <div class="journal-card-img"><img src="${esc(post.image)}" alt="${esc(post.title)}" loading="lazy" /></div>
                <div class="journal-card-body">
                  <span class="eyebrow" style="font-size:0.58rem;">${esc(post.category)} &middot; ${esc(post.date)} &middot; ${esc(post.readTime)}</span>
                  <h3>${esc(post.title)}</h3>
                  <p>${esc(post.excerpt)}</p>
                  <span style="margin-top:8px; font-family:var(--font-display); font-size:0.65rem; letter-spacing:0.18em; text-transform:uppercase; color:var(--text-primary);">Read Dispatch &rarr;</span>
                </div>
              </article>
            `).join("")}
          </div>
        </div>
      </section>
    `;
  }

  function bindJournal() {
    $$("[data-jcat]").forEach((btn) => btn.addEventListener("click", () => {
      const cat = btn.dataset.jcat;
      $$("[data-jcat]").forEach((b) => b.classList.toggle("active", b === btn));
      $$("[data-jcard-cat]").forEach((card) => {
        card.style.display = (cat === "All" || card.dataset.jcardCat === cat) ? "" : "none";
      });
    }));
  }

  /* ------------------------------------------------------------------------
     VIEW: CONTACT PAGE (Form + Stylized Monochrome Map + FAQ)
     ------------------------------------------------------------------------ */
  function renderContact() {
    return `
      <div class="page-hero">
        <div class="container">
          <span class="eyebrow">Private Concierge</span>
          <h1>Contact ONYX</h1>
          <p>Reach our Mumbai Flagship Atelier for private sizing appointments, order support, wholesale inquiries, or press pulls.</p>
        </div>
      </div>

      <section class="section">
        <div class="container">
          <div class="two-col">
            <form class="surface-card reveal" id="contact-form" style="display:flex; flex-direction:column; gap:18px;">
              <h2 style="font-size:1.15rem; letter-spacing:0.14em; text-transform:uppercase;">Send a Message</h2>
              <div class="two-col" style="gap:12px;">
                <input type="text" class="input-field" id="cf-name" placeholder="Full Name" required />
                <input type="email" class="input-field" id="cf-email" placeholder="Email Address" required />
              </div>
              <input type="text" class="input-field" id="cf-subject" placeholder="Subject (e.g. Sizing, Order, Wholesale)" required />
              <textarea class="input-field" id="cf-msg" placeholder="How can our concierge assist you?" required></textarea>
              <button type="submit" class="btn btn-solid magnetic" style="width:fit-content;">SEND INQUIRY</button>
              <p id="cf-feedback" style="font-size:0.84rem; color:var(--accent-silver);"></p>
            </form>

            <div style="display:flex; flex-direction:column; gap:20px;">
              <div class="surface-card reveal reveal-delay-1" style="display:flex; flex-direction:column; gap:14px;">
                <span class="eyebrow">Direct Channels</span>
                <p><strong>Website:</strong> <a href="https://wearonyx.in" style="text-decoration:underline; text-underline-offset:4px;">wearonyx.in</a></p>
                <p><strong>Email:</strong> concierge@wearonyx.in</p>
                <p><strong>Phone / WhatsApp:</strong> +91 22 4890 2100</p>
                <p><strong>Flagship:</strong> 14 Kala Ghoda Precinct, Fort, Mumbai 400001</p>
                <p><strong>Hours:</strong> Mon–Sun, 11:00 AM – 8:30 PM IST</p>
                <div class="footer-socials" style="padding-top:10px; border-top:1px solid var(--border-subtle);">
                  <a href="https://www.instagram.com/wearonyx.co?evlk=MXJ1dDljYTAxZTEyZw==" target="_blank" rel="noopener noreferrer">Instagram</a>
                  <a href="https://www.facebook.com/share/1EcUviuioE/" target="_blank" rel="noopener noreferrer">Facebook</a>
                  <a href="https://x.com/Wearonyx" target="_blank" rel="noopener noreferrer">X (@Wearonyx)</a>
                </div>
              </div>

              <!-- Dark Minimalist Architectural Map Card -->
              <div class="surface-card reveal reveal-delay-2" style="padding:0; overflow:hidden;">
                <svg viewBox="0 0 600 240" width="100%" height="220" role="img" aria-label="Map of ONYX Flagship Atelier at Kala Ghoda Mumbai" style="display:block; background:#101010;">
                  <g stroke="#242424" stroke-width="1">
                    <line x1="0" y1="40" x2="600" y2="40"/><line x1="0" y1="90" x2="600" y2="90"/>
                    <line x1="0" y1="145" x2="600" y2="145"/><line x1="0" y1="195" x2="600" y2="195"/>
                    <line x1="90" y1="0" x2="90" y2="240"/><line x1="185" y1="0" x2="185" y2="240"/>
                    <line x1="300" y1="0" x2="300" y2="240"/><line x1="415" y1="0" x2="415" y2="240"/>
                    <line x1="510" y1="0" x2="510" y2="240"/>
                  </g>
                  <path d="M0 160 Q180 110 300 120 T600 80" fill="none" stroke="#363636" stroke-width="5"/>
                  <path d="M120 0 L240 240" fill="none" stroke="#2D2D2D" stroke-width="3"/>
                  <circle cx="300" cy="120" r="32" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.22)"/>
                  <circle cx="300" cy="120" r="7" fill="#FFFFFF"/>
                  <text x="300" y="172" text-anchor="middle" fill="#FFFFFF" font-family="Montserrat, sans-serif" font-size="11" letter-spacing="3">ONYX ATELIER · FORT, MUMBAI</text>
                  <text x="300" y="190" text-anchor="middle" fill="#8E8E8E" font-family="Inter, sans-serif" font-size="10">18.9281° N, 72.8321° E</text>
                </svg>
                <div style="padding:14px 20px; display:flex; justify-content:space-between; align-items:center; border-top:1px solid var(--border);">
                  <span style="font-size:0.82rem; color:var(--text-secondary);">Kala Ghoda Art Precinct</span>
                  <a href="https://maps.google.com/?q=Kala+Ghoda+Mumbai" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">Open Google Maps &nearr;</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="section section-alt" id="faq">
        <div class="container" style="max-width:860px;">
          <div class="section-header reveal">
            <div class="section-header-left">
              <span class="eyebrow">Client Answers</span>
              <h2 class="section-heading">FAQ</h2>
            </div>
          </div>
          <div class="accordion-list">
            ${DATA.faqs.map((f, i) => `
              <div class="accordion-item ${i === 0 ? "open" : ""}">
                <button type="button" class="accordion-trigger" aria-expanded="${i === 0}">${esc(f.q)} <span class="accordion-plus">+</span></button>
                <div class="accordion-panel" style="${i === 0 ? "max-height:200px;" : ""}"><div class="accordion-panel-inner">${esc(f.a)}</div></div>
              </div>
            `).join("")}
          </div>
        </div>
      </section>
    `;
  }

  function bindContact() {
    bindAccordions();
    $("#contact-form").addEventListener("submit", (e) => {
      e.preventDefault();
      $("#cf-feedback").textContent = "Received. Our Mumbai concierge responds within 4 business hours.";
      toast("Message dispatched to ONYX Concierge.");
      e.target.reset();
    });
  }

  /* ------------------------------------------------------------------------
     VIEW: WISHLIST
     ------------------------------------------------------------------------ */
  function renderWishlist() {
    const items = state.wishlist.map(getProductById).filter(Boolean);
    return `
      <div class="page-hero">
        <div class="container" style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:20px;">
          <div>
            <span class="eyebrow">Saved Archive</span>
            <h1>Wishlist (${items.length})</h1>
            <p>Your curated monochrome selection, synced cleanly across this session.</p>
          </div>
          ${items.length ? `<button type="button" class="btn btn-solid btn-sm" id="wish-add-all">ADD ALL TO BAG</button>` : ""}
        </div>
      </div>
      <section class="section">
        <div class="container">
          ${items.length === 0 ? `
            <div class="surface-card" style="text-align:center; padding:64px 24px;">
              <h2 style="font-size:1.3rem; text-transform:uppercase; letter-spacing:0.12em;">No saved pieces yet</h2>
              <p style="color:var(--text-secondary); margin:12px 0 24px;">Tap the heart icon on any silhouette to save it here.</p>
              <a href="#/shop" class="btn btn-solid">Explore Collection</a>
            </div>
          ` : `
            <div class="products-grid mobile-2">
              ${items.map((p, i) => renderProductCard(p, `reveal-delay-${(i % 4) + 1}`)).join("")}
            </div>
          `}
        </div>
      </section>
    `;
  }

  function bindWishlist() {
    const btn = $("#wish-add-all");
    if (btn) btn.addEventListener("click", () => {
      state.wishlist.forEach((id) => {
        const p = getProductById(id);
        if (p && p.inStock) addToCart(p.id, p.sizes[Math.min(2, p.sizes.length - 1)], p.colorName, 1, false);
      });
      openCartDrawer();
    });
  }

  /* ------------------------------------------------------------------------
     VIEW: CHECKOUT (3-Step Minimal Encrypted Flow)
     ------------------------------------------------------------------------ */
  let checkoutStep = 1;
  let checkoutPay = "upi";
  let checkoutMode = "guest";

  function renderCheckout() {
    if (state.cart.length === 0) {
      return `
        <div class="page-hero"><div class="container"><span class="eyebrow">Checkout</span><h1>Your Bag is Empty</h1><p>Add silhouettes before proceeding to checkout.</p><a href="#/shop" class="btn btn-solid" style="margin-top:20px;">Explore Collection</a></div></div>
      `;
    }
    const t = cartTotals();
    return `
      <div class="page-hero" style="padding-bottom:32px;">
        <div class="container">
          <span class="eyebrow">SSL Encrypted Checkout</span>
          <h1 style="font-size:clamp(1.8rem, 3.2vw, 2.6rem);">Complete Your Order</h1>
        </div>
      </div>

      <section class="section" style="padding-top:36px;">
        <div class="container">
          <div class="step-indicator" role="navigation" aria-label="Checkout progress">
            <span class="step-node ${checkoutStep === 1 ? "active" : (checkoutStep > 1 ? "done" : "")}"><span class="step-num">1</span> Information</span>
            <span class="step-line"></span>
            <span class="step-node ${checkoutStep === 2 ? "active" : (checkoutStep > 2 ? "done" : "")}"><span class="step-num">2</span> Shipping</span>
            <span class="step-line"></span>
            <span class="step-node ${checkoutStep === 3 ? "active" : ""}"><span class="step-num">3</span> Payment</span>
          </div>

          <div class="pdp-grid" style="padding-top:0; grid-template-columns:1.15fr 0.85fr;">
            <div class="surface-card" id="checkout-left">
              ${checkoutStep === 1 ? `
                <div style="display:flex; gap:10px; margin-bottom:22px;">
                  <button type="button" class="mode-pill ${checkoutMode === "guest" ? "active" : ""}" data-cmode="guest">Guest Checkout</button>
                  <button type="button" class="mode-pill ${checkoutMode === "account" ? "active" : ""}" data-cmode="account">Account Login (${esc(state.profile.name)})</button>
                </div>
                <form id="co-step1-form" style="display:flex; flex-direction:column; gap:14px;">
                  <div class="two-col" style="gap:12px;">
                    <input class="input-field" id="co-name" placeholder="Full Name" value="${esc(checkoutMode === "account" ? state.profile.name : "")}" required />
                    <input class="input-field" id="co-email" type="email" placeholder="Email Address" value="${esc(checkoutMode === "account" ? state.profile.email : "")}" required />
                  </div>
                  <input class="input-field" id="co-phone" placeholder="Mobile Number (for WhatsApp tracking)" value="${esc(checkoutMode === "account" ? state.profile.phone : "")}" required />
                  <input class="input-field" id="co-addr" placeholder="Street Address / Apartment" value="${esc(checkoutMode === "account" && state.addresses[0] ? state.addresses[0].line1 : "")}" required />
                  <div class="two-col" style="gap:12px;">
                    <input class="input-field" id="co-city" placeholder="City" value="${esc(checkoutMode === "account" && state.addresses[0] ? state.addresses[0].city : "")}" required />
                    <input class="input-field" id="co-pin" placeholder="Pincode" value="${esc(state.pincode)}" required />
                  </div>
                  <button type="submit" class="btn btn-solid" style="margin-top:10px; width:fit-content;">Continue to Shipping &rarr;</button>
                </form>
              ` : checkoutStep === 2 ? `
                <div style="display:flex; flex-direction:column; gap:12px;">
                  <h2 style="font-size:1rem; letter-spacing:0.16em; text-transform:uppercase; margin-bottom:8px;">Select Express Courier</h2>
                  ${DATA.couriers.map((c) => `
                    <div class="choice-card ${state.selectedCourier === c.id ? "selected" : ""}" data-co-courier="${esc(c.id)}">
                      <div>
                        <strong style="font-size:0.9rem;">${esc(c.name)}</strong>
                        <p style="font-size:0.78rem; color:var(--text-muted);">${esc(c.eta)} &middot; ${esc(c.note)}</p>
                      </div>
                      <span style="font-size:0.86rem;">${c.id === "easyship" ? formatPrice(c.feeINR) : (t.subtotalINR >= 7500 ? "Free" : formatPrice(c.feeINR || 250))}</span>
                    </div>
                  `).join("")}
                  <div style="display:flex; gap:12px; margin-top:14px;">
                    <button type="button" class="btn btn-outline btn-sm" id="co-back-1">&larr; Back</button>
                    <button type="button" class="btn btn-solid" id="co-next-3">Continue to Payment &rarr;</button>
                  </div>
                </div>
              ` : `
                <div style="display:flex; flex-direction:column; gap:12px;">
                  <h2 style="font-size:1rem; letter-spacing:0.16em; text-transform:uppercase; margin-bottom:8px;">Encrypted Payment Method</h2>
                  ${DATA.paymentMethods.map((m) => `
                    <div class="choice-card ${checkoutPay === m.id ? "selected" : ""}" data-co-pay="${esc(m.id)}">
                      <div>
                        <strong style="font-size:0.9rem;">${esc(m.name)}</strong>
                        <p style="font-size:0.78rem; color:var(--text-muted);">${esc(m.desc)}</p>
                      </div>
                      <div style="display:flex; gap:4px; flex-wrap:wrap; justify-content:flex-end;">
                        ${m.tags.map((tg) => `<span class="pay-pill">${esc(tg)}</span>`).join("")}
                      </div>
                    </div>
                  `).join("")}
                  <div style="margin-top:6px; padding:18px; border-radius:var(--radius-md); background:var(--bg-primary); border:1px solid var(--border); display:flex; flex-direction:column; gap:12px;">
                    ${checkoutPay === "upi" ? `
                      <span class="filter-label">UPI App / ID Payment</span>
                      <div class="chip-wrap">
                        <button type="button" class="filter-chip active" data-upi-app="PhonePe">PhonePe</button>
                        <button type="button" class="filter-chip" data-upi-app="Google Pay">Google Pay</button>
                        <button type="button" class="filter-chip" data-upi-app="Paytm">Paytm</button>
                        <button type="button" class="filter-chip" data-upi-app="BHIM UPI">BHIM UPI</button>
                      </div>
                      <input type="text" id="co-upi-id" class="input-field" placeholder="Enter your UPI ID (e.g. name@oksbi)" autocomplete="off" />
                      <p style="font-size:0.78rem; color:var(--text-muted);">Live setup: Connect your Razorpay / Cashfree / merchant UPI gateway on <strong>wearonyx.in</strong> to generate real collect requests &amp; QR codes.</p>
                    ` : checkoutPay === "cards" ? `
                      <span class="filter-label">Card Details (Visa / Mastercard / Amex)</span>
                      <input type="text" id="co-card-name" class="input-field" placeholder="Cardholder Name" autocomplete="off" />
                      <input type="text" id="co-card-num" class="input-field" placeholder="Card Number (•••• •••• •••• ••••)" maxlength="19" autocomplete="off" />
                      <div class="two-col" style="gap:10px;">
                        <input type="text" id="co-card-exp" class="input-field" placeholder="MM / YY" maxlength="5" autocomplete="off" />
                        <input type="password" id="co-card-cvv" class="input-field" placeholder="CVV" maxlength="4" autocomplete="off" />
                      </div>
                      <p style="font-size:0.76rem; color:var(--text-muted);">Sandbox preview only — do not enter real card numbers until live SSL tokenized gateway keys are connected.</p>
                    ` : checkoutPay === "cod" ? `
                      <span class="filter-label">Cash on Delivery (India)</span>
                      <p style="font-size:0.86rem; color:var(--text-secondary);">Pay <strong>${formatPrice(t.totalINR)}</strong> directly via cash or courier QR scan when your parcel arrives at pincode <strong>${esc(state.pincode)}</strong>.</p>
                    ` : `
                      <span class="filter-label">Gateway Checkout Preview</span>
                      <p style="font-size:0.86rem; color:var(--text-secondary);">Upon clicking Place Order, visitors will complete <strong>${formatPrice(t.totalINR)}</strong> inside the encrypted <strong>${esc((DATA.paymentMethods.find((x) => x.id === checkoutPay) || {}).name || "Gateway")}</strong> sheet once live merchant keys are linked to <strong>wearonyx.in</strong>.</p>
                    `}
                  </div>
                  <p style="font-size:0.76rem; color:var(--text-muted); margin-top:4px;">Demo / Sandbox Mode: No real payment is charged. Placing this order records it inside your ONYX Account &amp; Atelier Admin console.</p>
                  <div style="display:flex; gap:12px; margin-top:12px; flex-wrap:wrap;">
                    <button type="button" class="btn btn-outline btn-sm" id="co-back-2">&larr; Back</button>
                    <button type="button" class="btn btn-solid btn-lg" id="co-place-order">Place Order &middot; ${formatPrice(t.totalINR)}</button>
                  </div>
                </div>
              `}
            </div>

            <!-- Order Summary -->
            <div class="surface-card" style="display:flex; flex-direction:column; gap:14px;">
              <h2 style="font-size:0.92rem; letter-spacing:0.16em; text-transform:uppercase;">Order Summary</h2>
              ${state.cart.map((item) => {
                const p = getProductById(item.productId);
                return p ? `<div style="display:flex; gap:12px; align-items:center; padding-bottom:12px; border-bottom:1px solid var(--border-subtle);">
                  <img src="${esc(p.images[0])}" alt="${esc(p.name)}" style="width:52px; height:68px; object-fit:cover; border-radius:8px; border:1px solid var(--border);" />
                  <div style="flex:1; font-size:0.84rem;"><strong>${esc(p.name)}</strong><div style="color:var(--text-muted); font-size:0.76rem;">${esc(item.size)} &times; ${item.qty}</div></div>
                  <span style="font-size:0.86rem;">${formatPrice(p.priceINR * item.qty)}</span>
                </div>` : "";
              }).join("")}
              <div class="pincode-row">
                <input id="co-coupon" class="input-field" placeholder="Coupon (ONYX10)" value="${esc(state.appliedCoupon || "")}" style="padding:10px 12px; font-size:0.82rem;" />
                <button type="button" class="btn btn-outline btn-sm" id="co-coupon-btn">APPLY</button>
              </div>
              <div class="summary-row"><span>Subtotal</span><span>${formatPrice(t.subtotalINR)}</span></div>
              ${t.discountINR > 0 ? `<div class="summary-row"><span>Coupon (${esc(t.couponInfo.code)})</span><span>&minus;${formatPrice(t.discountINR)}</span></div>` : ""}
              <div class="summary-row"><span>Shipping</span><span>${t.shippingINR === 0 ? "Free" : formatPrice(t.shippingINR)}</span></div>
              <div class="summary-row"><span>Estimated Taxes (12%)</span><span>${formatPrice(t.taxINR)}</span></div>
              <div class="summary-row total"><span>Total</span><span>${formatPrice(t.totalINR)}</span></div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function bindCheckout() {
    $$("[data-cmode]").forEach((b) => b.addEventListener("click", () => { checkoutMode = b.dataset.cmode; renderView(); }));
    const f1 = $("#co-step1-form");
    if (f1) f1.addEventListener("submit", (e) => {
      e.preventDefault();
      state.pincode = $("#co-pin").value.trim();
      saveState();
      checkoutStep = 2; renderView();
    });
    $$("[data-co-courier]").forEach((el) => el.addEventListener("click", () => {
      state.selectedCourier = el.dataset.coCourier; saveState(); renderView();
    }));
    $$("[data-co-pay]").forEach((el) => el.addEventListener("click", () => {
      checkoutPay = el.dataset.coPay; renderView();
    }));
    $$("[data-upi-app]").forEach((el) => el.addEventListener("click", () => {
      $$("[data-upi-app]").forEach((x) => x.classList.toggle("active", x === el));
      toast(`Selected ${el.dataset.upiApp}`);
    }));
    const b1 = $("#co-back-1"); if (b1) b1.addEventListener("click", () => { checkoutStep = 1; renderView(); });
    const n3 = $("#co-next-3"); if (n3) n3.addEventListener("click", () => { checkoutStep = 3; renderView(); });
    const b2 = $("#co-back-2"); if (b2) b2.addEventListener("click", () => { checkoutStep = 2; renderView(); });

    const cb = $("#co-coupon-btn");
    if (cb) cb.addEventListener("click", () => {
      const code = $("#co-coupon").value.trim().toUpperCase();
      if (state.coupons[code]) { state.appliedCoupon = code; saveState(); toast(`Applied ${code}`); renderView(); }
      else toast("Invalid coupon code.");
    });

    const place = $("#co-place-order");
    if (place) place.addEventListener("click", () => {
      const t = cartTotals();
      const payLabel = (DATA.paymentMethods.find((m) => m.id === checkoutPay) || { name: "UPI" }).name;
      const orderId = `ONX-2026-${Math.floor(5000 + Math.random() * 4900)}`;
      const items = state.cart.map((i) => {
        const p = getProductById(i.productId);
        if (p && p.stockQty >= i.qty) p.stockQty -= i.qty;
        return { name: p ? p.name : "Piece", size: i.size, qty: i.qty, priceINR: p ? p.priceINR : 0, image: p ? p.images[0] : "" };
      });
      state.orders.unshift({
        id: orderId,
        date: "25 Dec 2026",
        status: "Confirmed",
        courier: t.courier.name,
        paymentMethod: payLabel,
        tracking: `ONX${Math.floor(100000000 + Math.random() * 899999999)}IN`,
        totalINR: t.totalINR,
        items
      });
      state.profile.points += Math.round(t.totalINR / 50);
      state.cart = [];
      state.appliedCoupon = null;
      checkoutStep = 1;
      saveState();
      updateBadges();
      toast(`Order ${orderId} confirmed.`);
      openModal(`
        <div style="text-align:center; padding:24px 12px; display:flex; flex-direction:column; align-items:center; gap:18px;">
          <svg viewBox="0 0 64 64" width="56" height="56" fill="none" stroke="#FFFFFF" stroke-width="1.8">
            <circle cx="32" cy="32" r="28"/><path d="M20 33l8 8 16-17"/>
          </svg>
          <span class="eyebrow">Order Confirmed</span>
          <h2 style="font-size:1.8rem; letter-spacing:0.1em; text-transform:uppercase;">${esc(orderId)}</h2>
          <p style="color:var(--text-secondary); max-width:440px;">Payment: <strong>${esc(payLabel)}</strong> (Demo Mode) &middot; Courier: <strong>${esc(t.courier.name)}</strong>. You earned <strong>+${Math.round(t.totalINR / 50)} ONYX Noir Points</strong>.</p>
          <a href="#/account?tab=orders" class="btn btn-solid" id="conf-orders-link">View Order Status</a>
        </div>
      `);
      $("#conf-orders-link").addEventListener("click", closeModal);
      window.location.hash = "#/account?tab=orders";
    });
  }

  /* ------------------------------------------------------------------------
     VIEW: USER ACCOUNT
     ------------------------------------------------------------------------ */
  let accountTab = "profile";

  function renderAccount(params) {
    if (params.get("tab")) accountTab = params.get("tab");
    const tabs = [
      ["profile", "Profile"], ["orders", "Orders"], ["wishlist", "Wishlist"],
      ["addresses", "Addresses"], ["returns", "Returns"], ["rewards", "Rewards"], ["referral", "Referral"]
    ];

    let panel = "";
    if (accountTab === "profile") {
      panel = `
        <form class="surface-card" id="acc-profile-form" style="display:flex; flex-direction:column; gap:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <h2 style="font-size:1.05rem; text-transform:uppercase; letter-spacing:0.14em;">Profile Details</h2>
            <span class="status-pill">${esc(state.profile.tier)}</span>
          </div>
          <div class="two-col" style="gap:14px;">
            <div><label class="filter-label">Full Name</label><input class="input-field" id="ap-name" value="${esc(state.profile.name)}" style="margin-top:6px;" /></div>
            <div><label class="filter-label">Email</label><input class="input-field" id="ap-email" value="${esc(state.profile.email)}" style="margin-top:6px;" /></div>
          </div>
          <div><label class="filter-label">Mobile</label><input class="input-field" id="ap-phone" value="${esc(state.profile.phone)}" style="margin-top:6px;" /></div>
          <button type="submit" class="btn btn-solid btn-sm" style="width:fit-content;">SAVE CHANGES</button>
        </form>`;
    } else if (accountTab === "orders") {
      panel = `
        <div style="display:flex; flex-direction:column; gap:18px;">
          ${state.orders.map((o) => `
            <div class="surface-card">
              <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:10px; padding-bottom:14px; border-bottom:1px solid var(--border-subtle);">
                <div><strong>${esc(o.id)}</strong> <span style="color:var(--text-muted); font-size:0.82rem;">&middot; ${esc(o.date)}</span></div>
                <div style="display:flex; gap:10px; align-items:center;"><span class="status-pill">${esc(o.status)}</span><strong>${formatPrice(o.totalINR)}</strong></div>
              </div>
              <p style="font-size:0.82rem; color:var(--text-muted); margin:12px 0;">Courier: ${esc(o.courier)} &middot; Tracking: ${esc(o.tracking)}</p>
              <div style="display:flex; flex-direction:column; gap:8px;">
                ${o.items.map((i) => `<div style="display:flex; justify-content:space-between; font-size:0.86rem;"><span>${esc(i.name)} (${esc(i.size)}) &times; ${i.qty}</span><span>${formatPrice(i.priceINR * i.qty)}</span></div>`).join("")}
              </div>
            </div>
          `).join("")}
        </div>`;
    } else if (accountTab === "wishlist") {
      const items = state.wishlist.map(getProductById).filter(Boolean);
      panel = items.length ? `<div class="products-grid cols-3 mobile-2">${items.map((p) => renderProductCard(p)).join("")}</div>` : `<div class="surface-card">No saved items yet.</div>`;
    } else if (accountTab === "addresses") {
      panel = `
        <div style="display:flex; flex-direction:column; gap:16px;">
          <div class="two-col">
            ${state.addresses.map((a) => `
              <div class="surface-card">
                <div style="display:flex; justify-content:space-between;"><strong>${esc(a.label)}</strong>${a.default ? `<span class="status-pill">Default</span>` : ""}</div>
                <p style="color:var(--text-secondary); font-size:0.88rem; margin:10px 0;">${esc(a.line1)}<br/>${esc(a.city)} ${esc(a.pin)}<br/>${esc(a.phone)}</p>
                <button type="button" class="btn btn-danger btn-sm" data-del-addr="${esc(a.id)}">Remove</button>
              </div>
            `).join("")}
          </div>
          <form class="surface-card" id="addr-form" style="display:flex; flex-direction:column; gap:12px;">
            <h3 style="font-size:0.88rem; letter-spacing:0.14em; text-transform:uppercase;">Add New Address</h3>
            <div class="two-col" style="gap:10px;">
              <input class="input-field" id="na-label" placeholder="Label (e.g. Office)" required />
              <input class="input-field" id="na-phone" placeholder="Phone" required />
            </div>
            <input class="input-field" id="na-line" placeholder="Address line" required />
            <div class="two-col" style="gap:10px;">
              <input class="input-field" id="na-city" placeholder="City" required />
              <input class="input-field" id="na-pin" placeholder="Pincode" required />
            </div>
            <button type="submit" class="btn btn-solid btn-sm" style="width:fit-content;">SAVE ADDRESS</button>
          </form>
        </div>`;
    } else if (accountTab === "returns") {
      panel = `
        <div style="display:flex; flex-direction:column; gap:16px;">
          <div class="data-table-wrap"><table class="data-table"><thead><tr><th>ID</th><th>Order</th><th>Item</th><th>Reason</th><th>Status</th></tr></thead><tbody>
            ${state.returns.map((r) => `<tr><td><strong>${esc(r.id)}</strong></td><td>${esc(r.orderId)}</td><td>${esc(r.item)}</td><td>${esc(r.reason)}</td><td><span class="status-pill">${esc(r.status)}</span></td></tr>`).join("")}
          </tbody></table></div>
          <form class="surface-card" id="ret-form" style="display:flex; flex-direction:column; gap:12px;">
            <h3 style="font-size:0.88rem; letter-spacing:0.14em; text-transform:uppercase;">Request Return / Exchange</h3>
            <input class="input-field" id="rf-order" placeholder="Order ID (e.g. ONX-2026-4812)" required />
            <input class="input-field" id="rf-item" placeholder="Item & desired size" required />
            <select class="input-field" id="rf-reason"><option>Size Exchange</option><option>Color Preference</option><option>Damaged in Transit</option></select>
            <button type="submit" class="btn btn-solid btn-sm" style="width:fit-content;">SUBMIT REQUEST</button>
          </form>
        </div>`;
    } else if (accountTab === "rewards") {
      panel = `
        <div style="display:flex; flex-direction:column; gap:20px;">
          <div class="three-col">
            <div class="stat-card"><span>Noir Points</span><strong>${state.profile.points.toLocaleString()}</strong><small>Worth ${formatPrice(state.profile.points * 0.5)}</small></div>
            <div class="stat-card"><span>Current Tier</span><strong>${esc(state.profile.tier)}</strong><small>Priority numbered drops</small></div>
            <div class="stat-card"><span>Orders Placed</span><strong>${state.orders.length}</strong><small>Lifetime atelier member</small></div>
          </div>
          <div class="surface-card"><p style="color:var(--text-secondary);">Earn 2 Noir Points for every ₹100 spent. Redeem points against limited drops or complimentary archival garment care.</p></div>
        </div>`;
    } else if (accountTab === "referral") {
      panel = `
        <div class="surface-card" style="display:flex; flex-direction:column; gap:18px;">
          <span class="eyebrow">Private Invitation</span>
          <h2 style="font-size:1.4rem; letter-spacing:0.1em; text-transform:uppercase;">Share ONYX, Earn Credit</h2>
          <p style="color:var(--text-secondary);">Invite friends with your private code. They receive 10% off their first piece; you receive ₹1,000 in Noir Credit.</p>
          <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
            <code style="padding:14px 22px; background:var(--bg-primary); border:1px solid var(--border); border-radius:12px; font-family:var(--font-display); letter-spacing:0.2em;">${esc(state.profile.referralCode)}</code>
            <button type="button" class="btn btn-solid btn-sm" id="copy-ref-btn">COPY CODE</button>
          </div>
          <p style="font-size:0.84rem; color:var(--accent-silver);">${state.profile.referralCount} invitations redeemed so far.</p>
        </div>`;
    }

    return `
      <div class="page-hero">
        <div class="container">
          <span class="eyebrow">${esc(state.profile.tier)}</span>
          <h1>${esc(state.profile.name)}</h1>
          <p>Manage orders, saved archive, addresses, returns, rewards, and private invitations.</p>
        </div>
      </div>
      <section class="section">
        <div class="container">
          <div class="tab-layout">
            <nav class="tab-nav" aria-label="Account sections">
              ${tabs.map(([id, label]) => `<button type="button" class="tab-btn ${accountTab === id ? "active" : ""}" data-acct-tab="${id}">${label}</button>`).join("")}
            </nav>
            <div>${panel}</div>
          </div>
        </div>
      </section>
    `;
  }

  function bindAccount() {
    $$("[data-acct-tab]").forEach((b) => b.addEventListener("click", () => {
      accountTab = b.dataset.acctTab;
      renderView();
    }));
    const pf = $("#acc-profile-form");
    if (pf) pf.addEventListener("submit", (e) => {
      e.preventDefault();
      state.profile.name = $("#ap-name").value.trim();
      state.profile.email = $("#ap-email").value.trim();
      state.profile.phone = $("#ap-phone").value.trim();
      saveState(); toast("Profile saved."); renderView();
    });
    $$("[data-del-addr]").forEach((b) => b.addEventListener("click", () => {
      state.addresses = state.addresses.filter((a) => a.id !== b.dataset.delAddr);
      saveState(); toast("Address removed."); renderView();
    }));
    const af = $("#addr-form");
    if (af) af.addEventListener("submit", (e) => {
      e.preventDefault();
      state.addresses.push({ id: `addr-${Date.now()}`, label: $("#na-label").value, phone: $("#na-phone").value, line1: $("#na-line").value, city: $("#na-city").value, pin: $("#na-pin").value, default: false });
      saveState(); toast("Address added."); renderView();
    });
    const rf = $("#ret-form");
    if (rf) rf.addEventListener("submit", (e) => {
      e.preventDefault();
      state.returns.unshift({ id: `RET-${Math.floor(910 + Math.random() * 89)}`, orderId: $("#rf-order").value, item: $("#rf-item").value, reason: $("#rf-reason").value, status: "Pending" });
      saveState(); toast("Return request registered."); renderView();
    });
    const cp = $("#copy-ref-btn");
    if (cp) cp.addEventListener("click", () => {
      navigator.clipboard?.writeText(state.profile.referralCode);
      toast(`Copied ${state.profile.referralCode}`);
    });
  }

  /* ------------------------------------------------------------------------
     VIEW: ATELIER ADMIN STUDIO
     ------------------------------------------------------------------------ */
  let adminTab = "dashboard";

  function renderAdmin() {
    const revenue = DATA.salesMonthlyINR.reduce((s, d) => s + d.value, 0) + state.orders.reduce((s, o) => s + o.totalINR, 0);
    const maxVal = Math.max(...DATA.salesMonthlyINR.map((d) => d.value));
    const tabs = [
      ["dashboard", "Sales Dashboard"], ["products", "Products"], ["inventory", "Inventory"],
      ["orders", "Orders"], ["customers", "Customers"], ["coupons", "Coupons"],
      ["returns", "Returns"], ["reviews", "Reviews"], ["integrations", "Integrations"]
    ];

    let body = "";
    if (adminTab === "dashboard") {
      body = `
        <div style="display:flex; flex-direction:column; gap:24px;">
          <div class="four-col">
            <div class="stat-card"><span>6-Mo Revenue</span><strong>${formatPrice(revenue)}</strong><small>+30.3% MoM growth</small></div>
            <div class="stat-card"><span>Active Orders</span><strong>${state.orders.length}</strong><small>Insured express queue</small></div>
            <div class="stat-card"><span>Catalog SKUs</span><strong>${state.products.length}</strong><small>${state.products.filter((p) => !p.inStock).length} sold out</small></div>
            <div class="stat-card"><span>Conversion</span><strong>4.8%</strong><small>Luxury benchmark 2.1%</small></div>
          </div>
          <div class="surface-card">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
              <h2 style="font-size:0.9rem; text-transform:uppercase; letter-spacing:0.16em;">Monthly Revenue Analytics (INR)</h2>
              <span class="status-pill">Live Report</span>
            </div>
            <svg viewBox="0 0 640 220" width="100%" height="220" role="img" aria-label="Monthly sales bar chart">
              ${DATA.salesMonthlyINR.map((d, i) => {
                const bh = Math.round((d.value / maxVal) * 150);
                const x = 44 + i * 96;
                return `
                  <rect x="${x}" y="${180 - bh}" width="48" height="${bh}" rx="6" fill="${i === 5 ? "#FFFFFF" : "#3A3A3A"}" />
                  <text x="${x + 24}" y="204" text-anchor="middle" fill="#8E8E8E" font-size="11" font-family="Inter">${d.month}</text>
                  <text x="${x + 24}" y="${172 - bh}" text-anchor="middle" fill="#C7C7C7" font-size="10" font-family="Inter">${(d.value / 100000).toFixed(1)}L</text>
                `;
              }).join("")}
            </svg>
          </div>
        </div>`;
    } else if (adminTab === "products" || adminTab === "inventory") {
      body = `
        <div style="display:flex; flex-direction:column; gap:18px;">
          ${adminTab === "products" ? `
          <form class="surface-card" id="admin-add-prod" style="display:flex; flex-direction:column; gap:12px;">
            <h3 style="font-size:0.86rem; letter-spacing:0.14em; text-transform:uppercase;">Add New Product (Syncs Live to Storefront)</h3>
            <div class="three-col" style="gap:10px;">
              <input class="input-field" id="ap-pname" placeholder="Product Name" required />
              <select class="input-field" id="ap-pcat">${DATA.collections.map((c) => `<option>${esc(c.name)}</option>`).join("")}</select>
              <input class="input-field" id="ap-pprice" type="number" placeholder="Price INR" required />
            </div>
            <button type="submit" class="btn btn-solid btn-sm" style="width:fit-content;">CREATE SKU</button>
          </form>` : ""}
          <div class="data-table-wrap"><table class="data-table"><thead><tr><th>SKU</th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Action</th></tr></thead><tbody>
            ${state.products.map((p) => `
              <tr>
                <td>${esc(p.id)}</td>
                <td><strong>${esc(p.name)}</strong></td>
                <td>${esc(p.category)}</td>
                <td>${formatPrice(p.priceINR)}</td>
                <td>${p.stockQty}</td>
                <td><button type="button" class="btn btn-outline btn-sm" data-restock="${esc(p.id)}">+10 Stock</button></td>
              </tr>
            `).join("")}
          </tbody></table></div>
        </div>`;
    } else if (adminTab === "orders") {
      body = `<div class="data-table-wrap"><table class="data-table"><thead><tr><th>Order</th><th>Date</th><th>Courier</th><th>Total</th><th>Status</th></tr></thead><tbody>
        ${state.orders.map((o, i) => `
          <tr>
            <td><strong>${esc(o.id)}</strong></td><td>${esc(o.date)}</td><td>${esc(o.courier)}</td><td>${formatPrice(o.totalINR)}</td>
            <td>
              <select class="sort-select" style="padding:6px 10px;" data-order-status="${i}">
                ${["Confirmed", "Packed", "In Transit", "Delivered"].map((st) => `<option ${o.status === st ? "selected" : ""}>${st}</option>`).join("")}
              </select>
            </td>
          </tr>
        `).join("")}
      </tbody></table></div>`;
    } else if (adminTab === "customers") {
      body = `<div class="data-table-wrap"><table class="data-table"><thead><tr><th>Client</th><th>Email</th><th>City</th><th>Orders</th><th>Spent</th><th>Tier</th></tr></thead><tbody>
        ${state.customers.map((c) => `<tr><td><strong>${esc(c.name)}</strong></td><td>${esc(c.email)}</td><td>${esc(c.city)}</td><td>${c.orders}</td><td>${formatPrice(c.spentINR)}</td><td><span class="status-pill">${esc(c.tier)}</span></td></tr>`).join("")}
      </tbody></table></div>`;
    } else if (adminTab === "coupons") {
      body = `
        <div style="display:flex; flex-direction:column; gap:18px;">
          <form class="surface-card" id="admin-coupon-form" style="display:flex; flex-wrap:wrap; gap:10px; align-items:center;">
            <input class="input-field" id="ac-code" placeholder="CODE (e.g. DROP20)" style="max-width:200px;" required />
            <input class="input-field" id="ac-val" type="number" placeholder="% Off" style="max-width:120px;" required />
            <button type="submit" class="btn btn-solid btn-sm">ADD COUPON</button>
          </form>
          <div class="data-table-wrap"><table class="data-table"><thead><tr><th>Code</th><th>Type</th><th>Value</th><th>Rule</th></tr></thead><tbody>
            ${Object.entries(state.coupons).map(([k, v]) => `<tr><td><strong>${esc(k)}</strong></td><td>${esc(v.type)}</td><td>${v.type === "percent" ? v.value + "%" : formatPrice(v.value)}</td><td>${esc(v.label)}</td></tr>`).join("")}
          </tbody></table></div>
        </div>`;
    } else if (adminTab === "returns") {
      body = `<div class="data-table-wrap"><table class="data-table"><thead><tr><th>ID</th><th>Order</th><th>Item</th><th>Reason</th><th>Status</th></tr></thead><tbody>
        ${state.returns.map((r) => `<tr><td><strong>${esc(r.id)}</strong></td><td>${esc(r.orderId)}</td><td>${esc(r.item)}</td><td>${esc(r.reason)}</td><td><span class="status-pill">${esc(r.status)}</span></td></tr>`).join("")}
      </tbody></table></div>`;
    } else if (adminTab === "reviews") {
      const allRevs = state.products.flatMap((p) => p.reviews.map((r) => ({ ...r, prod: p.name })));
      body = `<div class="data-table-wrap"><table class="data-table"><thead><tr><th>Product</th><th>Author</th><th>Rating</th><th>Review</th></tr></thead><tbody>
        ${allRevs.slice(0, 12).map((r) => `<tr><td><strong>${esc(r.prod)}</strong></td><td>${esc(r.author)}</td><td>${r.rating}/5</td><td>${esc(r.text)}</td></tr>`).join("")}
      </tbody></table></div>`;
    } else if (adminTab === "integrations") {
      body = `
        <div style="display:flex; flex-direction:column; gap:24px;">
          <div class="surface-card">
            <h3 class="filter-label" style="margin-bottom:14px;">E-Commerce Platforms &amp; APIs</h3>
            <div class="two-col" style="gap:12px;">
              ${DATA.integrations.ecommerce.map((x) => `<div class="choice-card" style="cursor:default;"><div><strong>${esc(x.name)}</strong><p style="font-size:0.78rem; color:var(--text-muted);">${esc(x.detail)}</p></div><span class="status-pill">${esc(x.status)}</span></div>`).join("")}
            </div>
          </div>
          <div class="surface-card">
            <h3 class="filter-label" style="margin-bottom:14px;">Print-On-Demand Connectors</h3>
            <div class="three-col" style="gap:12px;">
              ${DATA.integrations.pod.map((x) => `<div class="choice-card" style="cursor:default;"><div><strong>${esc(x.name)}</strong><p style="font-size:0.74rem; color:var(--text-muted);">${esc(x.region)}</p></div><span class="status-pill">${esc(x.status)}</span></div>`).join("")}
            </div>
          </div>
          <div class="surface-card">
            <h3 class="filter-label" style="margin-bottom:14px;">Marketing &amp; Growth Stack</h3>
            <div class="chip-wrap">${DATA.integrations.marketing.map((m) => `<span class="filter-chip">${esc(m)}</span>`).join("")}</div>
          </div>
        </div>`;
    }

    return `
      <div class="page-hero">
        <div class="container">
          <span class="eyebrow">Atelier Studio &middot; Admin Console</span>
          <h1>Operations &amp; Analytics</h1>
          <p>Live product management, stock control, orders, coupons, customer directory, and POD / API integration matrix.</p>
        </div>
      </div>
      <section class="section">
        <div class="container">
          <div class="tab-layout">
            <nav class="tab-nav">${tabs.map(([id, label]) => `<button type="button" class="tab-btn ${adminTab === id ? "active" : ""}" data-adm-tab="${id}">${label}</button>`).join("")}</nav>
            <div>${body}</div>
          </div>
        </div>
      </section>
    `;
  }

  function bindAdmin() {
    $$("[data-adm-tab]").forEach((b) => b.addEventListener("click", () => { adminTab = b.dataset.admTab; renderView(); }));
    $$("[data-restock]").forEach((b) => b.addEventListener("click", () => {
      const p = getProductById(b.dataset.restock);
      if (p) { p.stockQty += 10; p.inStock = true; saveState(); toast(`Restocked +10 units of ${p.name}`); renderView(); }
    }));
    $$("[data-order-status]").forEach((sel) => sel.addEventListener("change", () => {
      state.orders[Number(sel.dataset.orderStatus)].status = sel.value;
      saveState(); toast("Order status updated.");
    }));
    const pf = $("#admin-add-prod");
    if (pf) pf.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = $("#ap-pname").value.trim();
      const id = `onyx-${String(state.products.length + 1).padStart(3, "0")}`;
      const cat = $("#ap-pcat").value;
      const col = DATA.collections.find((c) => c.name === cat);
      const img = col ? col.image : "assets/images/tee-black-front.webp?v=2";
      state.products.unshift({
        id, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name, category: cat,
        priceINR: Number($("#ap-pprice").value) || 5990, comparePriceINR: null,
        rating: 5.0, reviewCount: 0, popularity: 80, soldCount: 0, isNew: true, isBestSeller: false,
        badge: "NEW DROP", fit: "Oversized", colorName: "Obsidian Black", colorKey: "Black",
        inStock: true, stockQty: 25, createdAt: "2026-12-25", gsm: "360 GSM",
        material: "Organic Atelier Cotton", origin: "Mumbai Atelier", care: "Cold gentle wash.",
        description: "Studio edition silhouette added via Atelier Admin.",
        sizes: ["S", "M", "L", "XL"],
        colors: [{ name: "Obsidian Black", hex: "#141414", image: img }],
        images: [img, "assets/images/tee-black-back.webp?v=2"],
        tags: [name.toLowerCase(), cat.toLowerCase(), "black"], reviews: []
      });
      saveState(); toast(`Created ${name} — live on storefront!`); renderView();
    });
    const cf = $("#admin-coupon-form");
    if (cf) cf.addEventListener("submit", (e) => {
      e.preventDefault();
      const code = $("#ac-code").value.trim().toUpperCase();
      const val = Number($("#ac-val").value);
      state.coupons[code] = { type: "percent", value: val, minINR: 0, label: `${val}% Custom Campaign` };
      saveState(); toast(`Coupon ${code} created.`); renderView();
    });
  }

  /* ------------------------------------------------------------------------
     VIEW: POLICIES
     ------------------------------------------------------------------------ */
  function renderPolicies(params) {
    const tab = params.get("tab") || "shipping";
    const docData = DATA.policies[tab] || DATA.policies.shipping;
    return `
      <div class="page-hero">
        <div class="container">
          <span class="eyebrow">Governance &amp; Care</span>
          <h1>${esc(docData.title)}</h1>
        </div>
      </div>
      <section class="section">
        <div class="container">
          <div class="tab-layout">
            <nav class="tab-nav">
              ${Object.entries(DATA.policies).map(([k, v]) => `<a href="#/policies?tab=${k}" class="tab-btn ${tab === k ? "active" : ""}">${esc(v.title)}</a>`).join("")}
            </nav>
            <div class="surface-card" style="display:flex; flex-direction:column; gap:24px;">
              ${docData.sections.map(([h, p]) => `<div><h2 style="font-size:1rem; letter-spacing:0.12em; text-transform:uppercase; margin-bottom:8px;">${esc(h)}</h2><p style="color:var(--text-secondary); line-height:1.8; font-weight:300;">${esc(p)}</p></div>`).join("")}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     Main Router & Global Card Event Delegation
     ------------------------------------------------------------------------ */
  function renderView() {
    clearInterval(pdpReelInterval);
    clearAutoRotators("all");
    const { segments, params } = parseRoute();
    const route = segments[0] || "home";
    const app = $("#app");

    $$(".primary-nav .nav-link").forEach((a) => {
      a.classList.toggle("active", a.dataset.route === route || (route === "shop" && params.get("filter") === "new" && a.dataset.route === "new"));
    });

    if (route === "home") {
      document.title = "ONYX — Crafted For Those Who Stand Apart.";
      app.innerHTML = renderHome();
      bindHome();
    } else if (route === "shop") {
      document.title = "Shop — ONYX Luxury Streetwear";
      app.innerHTML = renderShop(params);
      bindShop();
    } else if (route === "product") {
      const slug = segments[1] || state.products[0].slug;
      const p = getProductBySlug(slug);
      document.title = `${p.name} — ONYX`;
      app.innerHTML = renderProductPage(slug);
      bindProductPage(slug);
    } else if (route === "about") {
      document.title = "About — ONYX Atelier";
      app.innerHTML = renderAbout();
    } else if (route === "journal") {
      document.title = "Journal — ONYX Editorial";
      app.innerHTML = renderJournal();
      bindJournal();
    } else if (route === "contact") {
      document.title = "Contact — ONYX Flagship";
      app.innerHTML = renderContact();
      bindContact();
    } else if (route === "wishlist") {
      document.title = "Wishlist — ONYX";
      app.innerHTML = renderWishlist();
      bindWishlist();
    } else if (route === "checkout") {
      document.title = "Checkout — ONYX";
      app.innerHTML = renderCheckout();
      bindCheckout();
    } else if (route === "account") {
      document.title = "Account — ONYX";
      app.innerHTML = renderAccount(params);
      bindAccount();
    } else if (route === "admin") {
      document.title = "Atelier Studio — ONYX Admin";
      app.innerHTML = renderAdmin();
      bindAdmin();
    } else if (route === "policies") {
      document.title = "Client Care Policies — ONYX";
      app.innerHTML = renderPolicies(params);
    } else {
      app.innerHTML = renderHome();
      bindHome();
    }

    bindDynamicEffects(app);
    bindCardAutoRotators(app);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function bindGlobalEvents() {
    window.addEventListener("hashchange", renderView);

    // Delegated card actions (Wishlist, Quick Size, Quick Add, 360° Preview, Journal Article)
    document.addEventListener("click", (e) => {
      const wishBtn = e.target.closest("[data-wish]");
      if (wishBtn) { e.preventDefault(); toggleWishlist(wishBtn.dataset.wish); return; }

      const q360 = e.target.closest("[data-quick-360]");
      if (q360) { e.preventDefault(); open360Modal(q360.dataset.quick360); return; }

      const qSize = e.target.closest("[data-qsize]");
      if (qSize) {
        e.preventDefault();
        const card = qSize.closest(".card-quick-overlay");
        $$("[data-qsize]", card).forEach((x) => x.classList.remove("selected"));
        qSize.classList.add("selected");
        const addBtn = $("[data-quick-add]", card);
        if (addBtn) addBtn.dataset.selectedSize = qSize.dataset.qsize;
        return;
      }

      const qAdd = e.target.closest("[data-quick-add]");
      if (qAdd) {
        e.preventDefault();
        addToCart(qAdd.dataset.quickAdd, qAdd.dataset.selectedSize, null, 1, true);
        return;
      }

      const art = e.target.closest("[data-open-article]");
      if (art) { openJournalArticle(art.dataset.openArticle); return; }
    });

    // Header Controls
    $("#open-cart-btn").addEventListener("click", openCartDrawer);
    $("#close-cart-btn").addEventListener("click", closeCartDrawer);
    $("#cart-backdrop").addEventListener("click", closeCartDrawer);

    $("#open-search-btn").addEventListener("click", openSearch);
    $("#close-search-btn").addEventListener("click", closeSearch);
    $("#search-modal").addEventListener("click", (e) => { if (e.target.id === "search-modal") closeSearch(); });
    $("#ai-search-input").addEventListener("input", (e) => renderSearchResults(e.target.value));

    $("#modal-close-btn").addEventListener("click", closeModal);
    $("#modal-overlay").addEventListener("click", (e) => { if (e.target.id === "modal-overlay") closeModal(); });

    // Keyboard shortcuts (Ctrl+K / Cmd+K search, Escape close)
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
      } else if (e.key === "Escape") {
        closeSearch();
        closeCartDrawer();
        closeModal();
        closeMobileNav();
      }
    });

    // Currency cycle
    function cycleCurrency() {
      const order = ["INR", "USD", "EUR"];
      state.currency = order[(order.indexOf(state.currency) + 1) % order.length];
      saveState();
      updateBadges();
      renderView();
      toast(`Currency switched to ${DATA.currencies[state.currency].label}`);
    }
    $("#currency-toggle").addEventListener("click", cycleCurrency);
    $("#mobile-currency-btn").addEventListener("click", cycleCurrency);

    // Mobile Nav Drawer
    const mBtn = $("#mobile-menu-btn"), mNav = $("#mobile-nav"), mBd = $("#mobile-nav-backdrop");
    function openMobileNav() {
      mNav.hidden = false; mBd.hidden = false; document.body.classList.add("no-scroll");
      mBtn.setAttribute("aria-expanded", "true");
      requestAnimationFrame(() => { mNav.classList.add("open"); mBd.classList.add("open"); });
    }
    function closeMobileNav() {
      mNav.classList.remove("open"); mBd.classList.remove("open"); document.body.classList.remove("no-scroll");
      mBtn.setAttribute("aria-expanded", "false");
      setTimeout(() => { mNav.hidden = true; mBd.hidden = true; }, 420);
    }
    mBtn.addEventListener("click", openMobileNav);
    $("#close-mobile-nav").addEventListener("click", closeMobileNav);
    mBd.addEventListener("click", closeMobileNav);
    $$(".mobile-nav-links a").forEach((a) => a.addEventListener("click", closeMobileNav));

    // Newsletter signup
    $("#newsletter-form").addEventListener("submit", (e) => {
      e.preventDefault();
      state.newsletterJoined = true;
      saveState();
      $("#newsletter-note").textContent = "Welcome to the Private List. Use code ONYX10 for 10% off.";
      toast("Joined ONYX Private List — code: ONYX10");
      e.target.reset();
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  function init() {
    updateBadges();
    buildMegaMenu();
    initCursorAndInteractions();
    initVoiceSearch();
    bindGlobalEvents();
    renderView();
    runLoader();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
