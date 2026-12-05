/* ==========================================================================
   LOBOS TAE KWON DO & PRO SHOP - ESTADO COMPARTIDO, CARRITO Y NAVEGACION
   ========================================================================== */

(function () {
  const STORAGE_KEY_CART = "lobos_tkd_cart_v1";
  const STORAGE_KEY_COUPON = "lobos_tkd_coupon_v1";
  const STORAGE_KEY_DELIVERY = "lobos_tkd_delivery_v1";

  const DEFAULT_CART = [
    {
      id: "dobok-lobos-master",
      name: "Dobok Lobos Competencia Master",
      categoryLabel: "UNIFORMES • KYORUGI",
      price: 1450,
      size: "3 (160cm)",
      qty: 1,
      image: "assets/img/prod-dobok.jpg",
    },
    {
      id: "peto-reversible-kyorugi",
      name: "Peto Reversible de Combate Kyorugi",
      categoryLabel: "PROTECCIONES • COMBATE",
      price: 980,
      size: "M",
      qty: 1,
      image: "assets/img/prod-peto.svg",
    },
  ];

  const DEFAULT_DELIVERY = {
    name: "Carlos Mendoza Silva",
    email: "carlos.mendoza@email.com",
    phone: "(55) 8923-4410",
    type: "Entrega Residencial Express",
    address: "Calle Durango #245, Depto 402, Col. Roma Norte, Alcaldía Cuauhtémoc, CDMX, CP 06700",
    notes: "Entregar en recepción del dojang o con personal de vigilancia.",
  };

  function safeRead(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
      // Ignore storage quota / privacy mode errors
    }
  }

  function formatMXN(amount, decimals = 0) {
    return (
      "$" +
      Number(amount).toLocaleString("es-MX", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })
    );
  }

  function showToast(message) {
    let container = document.getElementById("toastContainer");
    if (!container) {
      container = document.createElement("div");
      container.id = "toastContainer";
      container.className = "toast-container";
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(8px)";
      toast.style.transition = "all 0.2s ease";
      setTimeout(() => toast.remove(), 220);
    }, 2800);
  }

  // Cart API
  function getCart() {
    const stored = safeRead(STORAGE_KEY_CART, null);
    if (stored === null) {
      safeWrite(STORAGE_KEY_CART, DEFAULT_CART);
      return [...DEFAULT_CART];
    }
    return stored;
  }

  function saveCart(cart) {
    safeWrite(STORAGE_KEY_CART, cart);
    updateCartUI();
    window.dispatchEvent(new CustomEvent("lobos:cart-updated", { detail: cart }));
  }

  function addToCart(item) {
    const cart = getCart();
    const existing = cart.find((c) => c.id === item.id && c.size === item.size);
    if (existing) {
      existing.qty += item.qty || 1;
    } else {
      cart.push({
        id: item.id,
        name: item.name,
        categoryLabel: item.categoryLabel || "EQUIPAMIENTO",
        price: item.price,
        size: item.size,
        qty: item.qty || 1,
        image: item.image,
      });
    }
    saveCart(cart);
    showToast(`Añadido al carrito: ${item.name} (Talla ${item.size})`);
  }

  function updateItemQty(index, delta) {
    const cart = getCart();
    if (!cart[index]) return;
    cart[index].qty += delta;
    if (cart[index].qty <= 0) {
      cart.splice(index, 1);
    }
    saveCart(cart);
  }

  function removeItem(index) {
    const cart = getCart();
    if (!cart[index]) return;
    const removed = cart.splice(index, 1)[0];
    saveCart(cart);
    showToast(`Eliminado: ${removed.name}`);
  }

  function clearCart() {
    saveCart([]);
  }

  function getTotals(cart = getCart()) {
    const { FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_COST } = window.LOBOS_DATA;
    const subtotal = cart.reduce((acc, item) => acc + item.price * item.qty, 0);
    const totalItems = cart.reduce((acc, item) => acc + item.qty, 0);
    const qualifiesFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0;
    const shipping = qualifiesFreeShipping ? 0 : STANDARD_SHIPPING_COST;
    return {
      subtotal,
      totalItems,
      qualifiesFreeShipping,
      shipping,
      total: subtotal + shipping,
    };
  }

  // Inject Slide-Over Cart Drawer HTML into page if not present
  function ensureCartDrawerDOM() {
    if (document.getElementById("cartDrawer")) return;
    const wrapper = document.createElement("div");
    wrapper.innerHTML = `
      <div class="drawer-backdrop" id="cartBackdrop"></div>
      <aside class="cart-drawer" id="cartDrawer" aria-label="Carrito de compras">
        <div class="drawer-header">
          <div class="drawer-title-group">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <path d="M16 10a4 4 0 0 1-8 0"></path>
            </svg>
            <div>
              <div class="drawer-title">TU CARRITO</div>
              <div class="drawer-count" id="drawerCountLabel">0 ARTÍCULOS MARCIALES</div>
            </div>
          </div>
          <button class="icon-btn" id="closeCartBtn" aria-label="Cerrar carrito">✕</button>
        </div>

        <div class="drawer-shipping-bar">
          <div class="shipping-bar-text">
            <span id="shippingBarMsg">AGREGA PRODUCTOS PARA ENVÍO GRATIS</span>
            <span id="shippingBarAmount">$0 / $1,500</span>
          </div>
          <div class="shipping-progress-track">
            <div class="shipping-progress-fill" id="shippingProgressFill" style="width: 0%"></div>
          </div>
        </div>

        <div class="drawer-items" id="drawerItemsContainer"></div>

        <div class="drawer-footer">
          <div class="summary-line">
            <span>Subtotal</span>
            <strong id="drawerSubtotal">$0 MXN</strong>
          </div>
          <div class="summary-line free-highlight">
            <span>Envío estimado</span>
            <strong id="drawerShipping">$0 MXN</strong>
          </div>
          <div class="summary-total-row">
            <span>TOTAL</span>
            <strong id="drawerTotal">$0 MXN</strong>
          </div>
          <a href="pago.html" class="btn btn-crimson drawer-checkout-btn" id="goToCheckoutBtn">
            IR A PAGAR →
          </a>
          <button class="drawer-continue-btn" id="continueShoppingBtn">CONTINUAR COMPRANDO</button>
          <div class="drawer-trust-row">
            <span>🔒 PAGO 256-BIT SSL</span>
            <span>🛡️ GARANTÍA LOBOS</span>
          </div>
        </div>
      </aside>
    `;
    document.body.appendChild(wrapper);

    document.getElementById("closeCartBtn").addEventListener("click", closeCartDrawer);
    document.getElementById("cartBackdrop").addEventListener("click", closeCartDrawer);
    document.getElementById("continueShoppingBtn").addEventListener("click", closeCartDrawer);
  }

  function openCartDrawer() {
    ensureCartDrawerDOM();
    updateCartUI();
    document.getElementById("cartBackdrop").classList.add("open");
    document.getElementById("cartDrawer").classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeCartDrawer() {
    const backdrop = document.getElementById("cartBackdrop");
    const drawer = document.getElementById("cartDrawer");
    if (backdrop) backdrop.classList.remove("open");
    if (drawer) drawer.classList.remove("open");
    document.body.style.overflow = "";
  }

  function updateCartUI() {
    const cart = getCart();
    const totals = getTotals(cart);
    const threshold = window.LOBOS_DATA.FREE_SHIPPING_THRESHOLD;

    // Update header badges
    document.querySelectorAll("[data-cart-badge]").forEach((badge) => {
      badge.textContent = totals.totalItems;
      badge.classList.toggle("is-empty", totals.totalItems === 0);
    });

    const drawer = document.getElementById("cartDrawer");
    if (!drawer) return;

    document.getElementById("drawerCountLabel").textContent = `${totals.totalItems} ${
      totals.totalItems === 1 ? "ARTÍCULO MARCIAL" : "ARTÍCULOS MARCIALES"
    }`;

    const pct = Math.min(100, Math.round((totals.subtotal / threshold) * 100));
    document.getElementById("shippingProgressFill").style.width = `${pct}%`;
    document.getElementById("shippingBarAmount").textContent = `${formatMXN(totals.subtotal)} / ${formatMXN(threshold)}`;

    const msgEl = document.getElementById("shippingBarMsg");
    if (totals.subtotal === 0) {
      msgEl.textContent = `ENVÍO GRATIS EN COMPRAS > ${formatMXN(threshold)}`;
    } else if (totals.qualifiesFreeShipping) {
      msgEl.textContent = "✓ ¡CALIFICAS PARA ENVÍO GRATIS!";
    } else {
      msgEl.textContent = `TE FALTAN ${formatMXN(threshold - totals.subtotal)} PARA ENVÍO GRATIS`;
    }

    const container = document.getElementById("drawerItemsContainer");
    if (cart.length === 0) {
      container.innerHTML = `
        <div style="text-align:center; padding: 36px 12px; color: var(--ink-secondary);">
          <p style="font-family: var(--font-serif); font-size: 1.2rem; color: var(--ink-primary); margin-bottom: 8px;">Tu carrito está vacío</p>
          <p style="font-size: 0.85rem; margin-bottom: 20px;">Explora nuestro catálogo oficial de Tae Kwon Do, Karate y deportes de contacto.</p>
          <a href="tienda.html" class="btn btn-primary btn-sm">EXPLORAR TIENDA</a>
        </div>
      `;
    } else {
      const itemsHTML = cart
        .map(
          (item, idx) => `
          <div class="cart-item-card">
            <img class="cart-item-img" src="${item.image}" alt="${item.name}">
            <div>
              <div class="cart-item-top">
                <div>
                  <div class="cart-item-title">${item.name}</div>
                  <div class="cart-item-size">TALLA: ${item.size}</div>
                </div>
                <button class="cart-remove-btn" data-remove-idx="${idx}" title="Eliminar" aria-label="Eliminar">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                    <path d="M10 11v6M14 11v6"></path>
                  </svg>
                </button>
              </div>
              <div class="cart-item-bottom">
                <div class="mini-stepper">
                  <button data-qty-idx="${idx}" data-delta="-1" aria-label="Disminuir">−</button>
                  <span>${item.qty}</span>
                  <button data-qty-idx="${idx}" data-delta="1" aria-label="Aumentar">+</button>
                </div>
                <div class="cart-item-subtotal">${formatMXN(item.price * item.qty)} <span style="font-family:var(--font-sans); font-size:0.65rem; color:var(--ink-muted);">MXN</span></div>
              </div>
            </div>
          </div>
        `
        )
        .join("");

      const upsell = window.LOBOS_DATA.CROSS_SELL_CINTA;
      const hasUpsell = cart.some((c) => c.id === upsell.id);
      const upsellHTML = hasUpsell
        ? ""
        : `
          <div class="cart-upsell-box">
            <div class="cart-upsell-info">
              <h5>¿NECESITAS CINTA OFICIAL?</h5>
              <p>+ ${formatMXN(upsell.price)} MXN ${upsell.name}</p>
            </div>
            <button class="btn btn-outline btn-sm" id="addUpsellCintaBtn">+ AÑADIR</button>
          </div>
        `;

      container.innerHTML = itemsHTML + upsellHTML;

      container.querySelectorAll("[data-remove-idx]").forEach((btn) => {
        btn.addEventListener("click", () => removeItem(Number(btn.dataset.removeIdx)));
      });
      container.querySelectorAll("[data-qty-idx]").forEach((btn) => {
        btn.addEventListener("click", () =>
          updateItemQty(Number(btn.dataset.qtyIdx), Number(btn.dataset.delta))
        );
      });
      const upsellBtn = document.getElementById("addUpsellCintaBtn");
      if (upsellBtn) {
        upsellBtn.addEventListener("click", () => addToCart(upsell));
      }
    }

    document.getElementById("drawerSubtotal").textContent = `${formatMXN(totals.subtotal)} MXN`;
    document.getElementById("drawerShipping").textContent =
      totals.subtotal === 0
        ? "$0 MXN"
        : totals.qualifiesFreeShipping
        ? `GRATIS (COMPRA > ${formatMXN(threshold)})`
        : `${formatMXN(totals.shipping)} MXN`;
    document.getElementById("drawerTotal").textContent = `${formatMXN(totals.total)} MXN`;

    const checkoutBtn = document.getElementById("goToCheckoutBtn");
    if (cart.length === 0) {
      checkoutBtn.style.pointerEvents = "none";
      checkoutBtn.style.opacity = "0.5";
    } else {
      checkoutBtn.style.pointerEvents = "auto";
      checkoutBtn.style.opacity = "1";
    }
  }

  function initGlobalHeader() {
    ensureCartDrawerDOM();
    updateCartUI();

    document.querySelectorAll("[data-open-cart]").forEach((btn) => {
      btn.addEventListener("click", openCartDrawer);
    });

    const mobileBtn = document.getElementById("mobileMenuBtn");
    const mainNav = document.getElementById("mainNav");
    if (mobileBtn && mainNav) {
      mobileBtn.addEventListener("click", () => {
        mainNav.classList.toggle("open");
      });
    }

    document.querySelectorAll("[data-account-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        showToast("Sesión activa: Atleta Lobos TKD • Matrícula #2026-0412");
      });
    });
  }

  window.LOBOS_APP = {
    getCart,
    saveCart,
    addToCart,
    updateItemQty,
    removeItem,
    clearCart,
    getTotals,
    openCartDrawer,
    closeCartDrawer,
    updateCartUI,
    formatMXN,
    showToast,
    getCoupon: () => safeRead(STORAGE_KEY_COUPON, null),
    setCoupon: (c) => safeWrite(STORAGE_KEY_COUPON, c),
    getDelivery: () => safeRead(STORAGE_KEY_DELIVERY, DEFAULT_DELIVERY),
    setDelivery: (d) => safeWrite(STORAGE_KEY_DELIVERY, d),
  };

  document.addEventListener("DOMContentLoaded", initGlobalHeader);
})();
