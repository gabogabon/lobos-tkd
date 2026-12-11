/* ==========================================================================
   LOBOS PRO SHOP - CHECKOUT & PAGO CON TARJETA
   ========================================================================== */

(function () {
  const COUPONS = {
    LOBOS10: {
      rate: 0.1,
      label: "Cupón LOBOS10 verificado (10% descuento de matrícula aplicado)",
    },
    DOJO15: {
      rate: 0.15,
      label: "Cupón DOJO15 verificado (15% descuento selección aplicada)",
    },
  };

  let editingDelivery = false;

  function renderDelivery() {
    const d = window.LOBOS_APP.getDelivery();
    const viewEl = document.getElementById("deliveryReadView");
    const editEl = document.getElementById("deliveryEditForm");
    const toggleBtn = document.getElementById("toggleDeliveryEditBtn");

    if (!viewEl || !editEl) return;

    if (!editingDelivery) {
      viewEl.style.display = "grid";
      editEl.style.display = "none";
      toggleBtn.textContent = "MODIFICAR";

      document.getElementById("delivNameVal").textContent = d.name;
      document.getElementById("delivEmailVal").textContent = d.email;
      document.getElementById("delivPhoneVal").textContent = d.phone;
      document.getElementById("delivTypeVal").textContent = d.type;
      document.getElementById("delivAddressVal").textContent = d.address;
      document.getElementById("delivNotesVal").textContent = d.notes;
    } else {
      viewEl.style.display = "none";
      editEl.style.display = "grid";
      toggleBtn.textContent = "CANCELAR";

      document.getElementById("editDelivName").value = d.name;
      document.getElementById("editDelivEmail").value = d.email;
      document.getElementById("editDelivPhone").value = d.phone;
      document.getElementById("editDelivType").value = d.type;
      document.getElementById("editDelivAddress").value = d.address;
      document.getElementById("editDelivNotes").value = d.notes;
    }
  }

  function renderOrderSummary() {
    const cart = window.LOBOS_APP.getCart();
    const totals = window.LOBOS_APP.getTotals(cart);
    const couponCode = window.LOBOS_APP.getCoupon();
    const coupon =
      couponCode && COUPONS[couponCode] ? COUPONS[couponCode] : null;

    document.getElementById("summaryItemsCount").textContent =
      `${totals.totalItems} ${
        totals.totalItems === 1 ? "PRODUCTO" : "PRODUCTOS"
      }`;

    const itemsEl = document.getElementById("checkoutOrderItems");
    if (cart.length === 0) {
      itemsEl.innerHTML = `
        <div style="padding: 20px; text-align:center; background: var(--bg-page); border: 1px dashed var(--border-strong);">
          <p style="font-size:0.9rem; color: var(--ink-secondary); margin-bottom:12px;">No hay artículos en tu pedido.</p>
          <a href="tienda.html" class="btn btn-primary btn-sm">IR A LA TIENDA</a>
        </div>
      `;
    } else {
      itemsEl.innerHTML = cart
        .map(
          (item) => `
          <div class="cart-item-card" style="background: var(--bg-page); margin-bottom: 10px;">
            <img class="cart-item-img" src="${item.image}" alt="${item.name}">
            <div>
              <div class="cart-item-top">
                <div>
                  <div style="font-size:0.58rem; font-weight:700; letter-spacing:0.12em; text-transform:uppercase; color:var(--ink-muted);">${
                    item.categoryLabel || "EQUIPAMIENTO"
                  }</div>
                  <div class="cart-item-title">${item.name} (${item.qty}x)</div>
                  <div class="cart-item-size">TALLA: ${item.size} • <span style="color:var(--success);">● En Stock</span></div>
                </div>
                <div style="text-align:right; font-family:var(--font-serif); font-weight:700;">
                  ${window.LOBOS_APP.formatMXN(item.price * item.qty)}
                  <div style="font-family:var(--font-sans); font-size:0.6rem; color:var(--ink-muted);">MXN</div>
                </div>
              </div>
            </div>
          </div>
        `,
        )
        .join("");
    }

    const discount = coupon ? Math.round(totals.subtotal * coupon.rate) : 0;
    const finalTotal = Math.max(
      0,
      totals.subtotal - discount + totals.shipping,
    );
    const ivaIncluded = finalTotal - finalTotal / 1.16;

    document.getElementById("sumSubtotalLabel").textContent =
      `Subtotal (${totals.totalItems} ${
        totals.totalItems === 1 ? "artículo" : "artículos"
      })`;
    document.getElementById("sumSubtotalVal").textContent =
      `${window.LOBOS_APP.formatMXN(totals.subtotal, 2)} MXN`;
    document.getElementById("sumShippingVal").textContent =
      totals.subtotal === 0
        ? "$0.00 MXN"
        : totals.shipping === 0
          ? "GRATIS"
          : `${window.LOBOS_APP.formatMXN(totals.shipping, 2)} MXN`;
    document.getElementById("sumDiscountVal").textContent =
      `-${window.LOBOS_APP.formatMXN(discount, 2)} MXN`;
    document.getElementById("sumIvaVal").textContent =
      `${window.LOBOS_APP.formatMXN(ivaIncluded, 2)} MXN`;
    document.getElementById("sumTotalVal").textContent =
      window.LOBOS_APP.formatMXN(finalTotal, 2);

    const payBtn = document.getElementById("payNowBtn");
    if (payBtn) {
      payBtn.textContent = `🔒 PAGAR AHORA (${window.LOBOS_APP.formatMXN(finalTotal, 2)} MXN)`;
      payBtn.disabled = cart.length === 0;
    }

    const couponMsgEl = document.getElementById("couponMessage");
    const couponInput = document.getElementById("couponInput");
    if (coupon && couponMsgEl) {
      if (couponInput && !couponInput.value) couponInput.value = couponCode;
      couponMsgEl.className = "coupon-msg ok";
      couponMsgEl.textContent = `✓ ${coupon.label}`;
    }
  }

  function detectCardBrand(digits) {
    if (/^4/.test(digits)) return "VISA";
    if (/^(5[1-5]|2[2-7])/.test(digits)) return "MASTERCARD";
    if (/^3[47]/.test(digits)) return "AMEX";
    return "TARJETA";
  }

  function luhnCheck(numStr) {
    let sum = 0;
    let shouldDouble = false;
    for (let i = numStr.length - 1; i >= 0; i--) {
      let digit = parseInt(numStr.charAt(i), 10);
      if (shouldDouble) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
      shouldDouble = !shouldDouble;
    }
    return sum % 10 === 0;
  }

  function setError(inputId, errorId, show, msg) {
    const input = document.getElementById(inputId);
    const err = document.getElementById(errorId);
    if (!input || !err) return;
    input.classList.toggle("is-invalid", show);
    err.classList.toggle("visible", show);
    if (msg) err.textContent = msg;
  }

  function validateCardForm() {
    let valid = true;

    const cardDigits = document
      .getElementById("cardNumber")
      .value.replace(/\D/g, "");
    if (
      cardDigits.length < 15 ||
      cardDigits.length > 16 ||
      !luhnCheck(cardDigits)
    ) {
      setError(
        "cardNumber",
        "cardNumberErr",
        true,
        "Ingresa un número de tarjeta válido (15 o 16 dígitos).",
      );
      valid = false;
    } else {
      setError("cardNumber", "cardNumberErr", false);
    }

    const holder = document.getElementById("cardHolder").value.trim();
    if (holder.length < 4) {
      setError(
        "cardHolder",
        "cardHolderErr",
        true,
        "Ingresa el nombre completo impreso en la tarjeta.",
      );
      valid = false;
    } else {
      setError("cardHolder", "cardHolderErr", false);
    }

    const exp = document.getElementById("cardExpiry").value.trim();
    const expMatch = exp.match(/^(\d{2})\s*\/\s*(\d{2})$/);
    let expValid = false;
    if (expMatch) {
      const mm = parseInt(expMatch[1], 10);
      const yy = 2000 + parseInt(expMatch[2], 10);
      const now = new Date();
      const expDate = new Date(yy, mm, 0);
      expValid =
        mm >= 1 &&
        mm <= 12 &&
        expDate >= new Date(now.getFullYear(), now.getMonth(), 1);
    }
    if (!expValid) {
      setError(
        "cardExpiry",
        "cardExpiryErr",
        true,
        "Fecha inválida o vencida (usa formato MM / AA).",
      );
      valid = false;
    } else {
      setError("cardExpiry", "cardExpiryErr", false);
    }

    const cvv = document.getElementById("cardCvv").value.replace(/\D/g, "");
    if (cvv.length < 3 || cvv.length > 4) {
      setError(
        "cardCvv",
        "cardCvvErr",
        true,
        "Código de seguridad inválido (3 o 4 dígitos).",
      );
      valid = false;
    } else {
      setError("cardCvv", "cardCvvErr", false);
    }

    return valid;
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderDelivery();
    renderOrderSummary();

    window.addEventListener("lobos:cart-updated", renderOrderSummary);

    document
      .getElementById("toggleDeliveryEditBtn")
      ?.addEventListener("click", () => {
        editingDelivery = !editingDelivery;
        renderDelivery();
      });

    document
      .getElementById("saveDeliveryBtn")
      ?.addEventListener("click", () => {
        const updated = {
          name:
            document.getElementById("editDelivName").value.trim() ||
            "Cliente Lobos",
          email:
            document.getElementById("editDelivEmail").value.trim() ||
            "cliente@lobostkd.mx",
          phone:
            document.getElementById("editDelivPhone").value.trim() ||
            "(55) 0000-0000",
          type: document.getElementById("editDelivType").value,
          address:
            document.getElementById("editDelivAddress").value.trim() ||
            "Recoger en Dojang Central",
          notes:
            document.getElementById("editDelivNotes").value.trim() ||
            "Sin instrucciones adicionales",
        };
        window.LOBOS_APP.setDelivery(updated);
        editingDelivery = false;
        renderDelivery();
        window.LOBOS_APP.showToast("Información de entrega actualizada.");
      });

    document.getElementById("applyCouponBtn")?.addEventListener("click", () => {
      const code = document
        .getElementById("couponInput")
        .value.trim()
        .toUpperCase();
      const msgEl = document.getElementById("couponMessage");
      if (COUPONS[code]) {
        window.LOBOS_APP.setCoupon(code);
        msgEl.className = "coupon-msg ok";
        msgEl.textContent = `✓ ${COUPONS[code].label}`;
        renderOrderSummary();
      } else {
        window.LOBOS_APP.setCoupon(null);
        msgEl.className = "coupon-msg err";
        msgEl.textContent = "Código inválido. Prueba con LOBOS10 o DOJO15.";
        renderOrderSummary();
      }
    });

    // Card formatting
    const cardNumberEl = document.getElementById("cardNumber");
    const brandPill = document.getElementById("cardBrandPill");
    cardNumberEl?.addEventListener("input", () => {
      const digits = cardNumberEl.value.replace(/\D/g, "").slice(0, 16);
      cardNumberEl.value = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
      if (brandPill) brandPill.textContent = detectCardBrand(digits);
    });

    const cardExpiryEl = document.getElementById("cardExpiry");
    cardExpiryEl?.addEventListener("input", () => {
      let digits = cardExpiryEl.value.replace(/\D/g, "").slice(0, 4);
      if (digits.length >= 3) {
        cardExpiryEl.value = `${digits.slice(0, 2)} / ${digits.slice(2)}`;
      } else {
        cardExpiryEl.value = digits;
      }
    });

    const cardCvvEl = document.getElementById("cardCvv");
    cardCvvEl?.addEventListener("input", () => {
      cardCvvEl.value = cardCvvEl.value.replace(/\D/g, "").slice(0, 4);
    });

    document
      .getElementById("paymentForm")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const cart = window.LOBOS_APP.getCart();
        if (cart.length === 0) {
          window.LOBOS_APP.showToast(
            "Agrega artículos al carrito antes de realizar el pago.",
          );
          return;
        }
        if (!validateCardForm()) return;

        const payBtn = document.getElementById("payNowBtn");
        const originalText = payBtn.textContent;
        payBtn.disabled = true;
        payBtn.textContent = "PROCESANDO TRANSACCIÓN SEGURA...";

        const d = window.LOBOS_APP.getDelivery();
        const digits = cardNumberEl.value.replace(/\D/g, "");
        const last4 = digits.slice(-4);
        const brand = detectCardBrand(digits);

        try {
          // Los datos de la tarjeta NO se envían: solo el carrito y los datos de entrega
          const res = await fetch("/api/pedidos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              items: cart.map((i) => ({ id: i.id, size: i.size, qty: i.qty })),
              cupon: window.LOBOS_APP.getCoupon(),
              cliente: {
                nombre: d.name,
                correo: d.email,
                telefono: d.phone,
                tipo: d.type,
                direccion: d.address,
                notas: d.notes,
              },
            }),
          });
          const data = await res.json();
          if (!res.ok)
            throw new Error(data.error || "No se pudo procesar el pedido");

          document.getElementById("confirmFolio").textContent = data.folio;
          document.getElementById("confirmCustomer").textContent =
            `${d.name} (${d.email})`;
          document.getElementById("confirmCard").textContent =
            `${brand} terminación •••• ${last4}`;
          document.getElementById("confirmAddress").textContent =
            `${d.type} — ${d.address}`;

          window.LOBOS_APP.clearCart();
          window.LOBOS_APP.setCoupon(null);

          document.getElementById("orderConfirmModal").classList.add("open");
          document.body.style.overflow = "hidden";
        } catch (err) {
          window.LOBOS_APP.showToast(err.message);
          payBtn.disabled = false;
          payBtn.textContent = originalText;
        }
      });
  });
})();
