/* ==========================================================================
   LOBOS PRO SHOP - TIENDA, BUSCADOR, FILTROS Y DETALLE DE ARTICULO
   ========================================================================== */

(function () {
  const ITEMS_PER_PAGE = 8;
  let PRODUCTS = [];
  function tallaDisponible(p) {
    const hay = (sz) => !p.stock || p.stock[sz] > 0;
    const elegida = state.selectedSizes[p.id] || p.defaultSize || p.sizes[0];
    return hay(elegida) ? elegida : p.sizes.find(hay) || elegida;
  }

  let state = {
    search: "",
    category: "all",
    sort: "popular",
    page: 1,
    selectedSizes: {},
  };

  let activeModalProduct = null;
  let modalQty = 1;
  let modalSize = "";

  function getFilteredProducts() {
    const query = state.search.trim().toLowerCase();
    let list = PRODUCTS.filter((p) => {
      const matchCat =
        state.category === "all" || p.category === state.category;
      const matchSearch =
        !query ||
        p.name.toLowerCase().includes(query) ||
        p.categoryLabel.toLowerCase().includes(query) ||
        p.discipline.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query);
      return matchCat && matchSearch;
    });

    if (state.sort === "price-asc") {
      list.sort((a, b) => a.price - b.price);
    } else if (state.sort === "price-desc") {
      list.sort((a, b) => b.price - a.price);
    } else if (state.sort === "newest") {
      list.sort(
        (a, b) =>
          Number(b.isNew) - Number(a.isNew) || b.popularity - a.popularity,
      );
    } else {
      list.sort((a, b) => b.popularity - a.popularity);
    }

    return list;
  }

  function renderProducts() {
    const grid = document.getElementById("productsGrid");
    if (!grid) return;

    const filtered = getFilteredProducts();
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));
    if (state.page > totalPages) state.page = totalPages;

    const startIdx = (state.page - 1) * ITEMS_PER_PAGE;
    const pageItems = filtered.slice(startIdx, startIdx + ITEMS_PER_PAGE);

    const countStat = document.getElementById("storeItemsCount");
    if (countStat) countStat.textContent = `${total} Artículos`;

    if (pageItems.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <h3>No encontramos artículos con esa búsqueda</h3>
          <p>Intenta con otra palabra clave (ej. dobok, karate, peto, careta) o restablece los filtros.</p>
          <button class="btn btn-primary btn-sm" id="resetFiltersBtn">MOSTRAR TODOS LOS PRODUCTOS</button>
        </div>
      `;
      document
        .getElementById("resetFiltersBtn")
        .addEventListener("click", resetFilters);
    } else {
      grid.innerHTML = pageItems
        .map((p) => {
          const chosenSize = tallaDisponible(p);
          const sizesHTML = p.sizes
            .map((sz) => {
              const agotada = p.stock && p.stock[sz] <= 0;
              return `<button type="button" class="size-pill ${
                sz === chosenSize ? "selected" : ""
              } ${agotada ? "sold-out" : ""}" data-card-size="${p.id}" data-size="${sz}" ${
                agotada ? "disabled" : ""
              }>${sz}</button>`;
            })
            .join("");

          return `
            <article class="product-card">
              <div class="product-media" data-open-detail="${p.id}">
                <span class="product-badge ${p.badgeType}">${p.badge}</span>
                <img src="${p.image}" alt="${p.name}" loading="lazy">
                <span class="product-quick-view-hint">VER DETALLE</span>
              </div>
              <div class="product-body">
                <div class="product-cat">${p.categoryLabel}</div>
                <h3 class="product-name" data-open-detail="${p.id}">${p.name}</h3>
                <div class="product-price-row">
                  <span class="product-price">${window.LOBOS_APP.formatMXN(p.price)}</span>
                  <span class="product-currency">MXN</span>
                </div>
                <div class="product-sizes-label">TALLAS DISPONIBLES:</div>
                <div class="size-pills">${sizesHTML}</div>
                <div class="product-card-footer">
                  <button type="button" class="btn-add-cart" data-quick-add="${p.id}">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle>
                      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                    </svg>
                    AGREGAR AL CARRITO
                  </button>
                  <button type="button" class="btn-info-icon" data-open-detail="${p.id}" title="Ver ficha completa" aria-label="Ver detalles">
                    ⓘ
                  </button>
                </div>
              </div>
            </article>
          `;
        })
        .join("");

      grid.querySelectorAll("[data-card-size]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          state.selectedSizes[btn.dataset.cardSize] = btn.dataset.size;
          renderProducts();
        });
      });

      grid.querySelectorAll("[data-open-detail]").forEach((el) => {
        el.addEventListener("click", () =>
          openProductModal(el.dataset.openDetail),
        );
      });

      grid.querySelectorAll("[data-quick-add]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const prod = PRODUCTS.find((x) => x.id === btn.dataset.quickAdd);
          if (!prod) return;
          const sz = tallaDisponible(prod);
          window.LOBOS_APP.addToCart({
            id: prod.id,
            name: prod.name,
            categoryLabel: prod.categoryLabel,
            price: prod.price,
            size: sz,
            qty: 1,
            image: prod.image,
          });
        });
      });
    }

    renderPagination(total, totalPages, startIdx, pageItems.length);
  }

  function renderPagination(total, totalPages, startIdx, countOnPage) {
    const infoEl = document.getElementById("paginationInfo");
    const ctrlEl = document.getElementById("paginationControls");
    if (!infoEl || !ctrlEl) return;

    if (total === 0) {
      infoEl.innerHTML = "MOSTRANDO <strong>0</strong> PRODUCTOS";
      ctrlEl.innerHTML = "";
      return;
    }

    const from = startIdx + 1;
    const to = startIdx + countOnPage;
    infoEl.innerHTML = `MOSTRANDO <strong>${from} – ${to}</strong> DE <strong>${total}</strong> PRODUCTOS`;

    let btns = "";
    for (let i = 1; i <= totalPages; i++) {
      btns += `<button class="page-btn ${i === state.page ? "active" : ""}" data-page="${i}">${i}</button>`;
    }
    btns += `<button class="page-btn" data-page-next ${state.page >= totalPages ? "disabled" : ""}>SIGUIENTE ›</button>`;
    ctrlEl.innerHTML = btns;

    ctrlEl.querySelectorAll("[data-page]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.page = Number(btn.dataset.page);
        renderProducts();
        window.scrollTo({ top: 220, behavior: "smooth" });
      });
    });

    const nextBtn = ctrlEl.querySelector("[data-page-next]");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (state.page < totalPages) {
          state.page += 1;
          renderProducts();
          window.scrollTo({ top: 220, behavior: "smooth" });
        }
      });
    }
  }

  function openProductModal(productId) {
    const prod = PRODUCTS.find((p) => p.id === productId);
    const modal = document.getElementById("productModal");
    if (!prod || !modal) return;

    activeModalProduct = prod;
    modalQty = 1;
    modalSize = tallaDisponible(prod);

    document.getElementById("detailBreadcrumb").textContent =
      `TIENDA / ${prod.categoryLabel} / ${prod.name}`;
    document.getElementById("detailTitle").textContent = prod.name;
    document.getElementById("detailDiscipline").textContent =
      `Disciplina: ${prod.discipline}`;
    document.getElementById("detailPrice").innerHTML =
      `${window.LOBOS_APP.formatMXN(
        prod.price,
      )} <small>MXN • IVA incluido</small>`;
    document.getElementById("detailDesc").textContent = prod.description;

    document.getElementById("detailSpecs").innerHTML = prod.specs
      .map((s) => `<div>• ${s}</div>`)
      .join("");

    const mainImg = document.getElementById("detailMainImg");
    mainImg.src = prod.gallery[0];
    mainImg.alt = prod.name;

    const thumbsContainer = document.getElementById("detailThumbs");
    thumbsContainer.innerHTML = prod.gallery
      .map(
        (imgUrl, idx) => `
        <button type="button" class="detail-thumb ${idx === 0 ? "active" : ""}" data-thumb-idx="${idx}">
          <img src="${imgUrl}" alt="${prod.name} vista ${idx + 1}">
        </button>
      `,
      )
      .join("");

    thumbsContainer.querySelectorAll(".detail-thumb").forEach((btn) => {
      btn.addEventListener("click", () => {
        thumbsContainer
          .querySelectorAll(".detail-thumb")
          .forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        mainImg.src = prod.gallery[Number(btn.dataset.thumbIdx)];
      });
    });

    renderModalSizes();
    document.getElementById("detailQtyValue").textContent = modalQty;

    modal.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function renderModalSizes() {
    if (!activeModalProduct) return;
    document.getElementById("detailSelectedSizeLabel").textContent = modalSize;
    const container = document.getElementById("detailSizesGrid");
    container.innerHTML = activeModalProduct.sizes
      .map((sz) => {
        const agotada =
          activeModalProduct.stock && activeModalProduct.stock[sz] <= 0;
        return `<button type="button" class="detail-size-btn ${
          sz === modalSize ? "selected" : ""
        } ${agotada ? "sold-out" : ""}" data-modal-size="${sz}" ${
          agotada ? "disabled" : ""
        }>${sz}</button>`;
      })
      .join("");

    container.querySelectorAll("[data-modal-size]").forEach((btn) => {
      btn.addEventListener("click", () => {
        modalSize = btn.dataset.modalSize;
        state.selectedSizes[activeModalProduct.id] = modalSize;
        renderModalSizes();
        renderProducts();
      });
    });
  }

  function closeProductModal() {
    const modal = document.getElementById("productModal");
    if (!modal) return;
    modal.classList.remove("open");
    document.body.style.overflow = "";
  }

  function resetFilters() {
    state.search = "";
    state.category = "all";
    state.page = 1;
    const searchInput = document.getElementById("storeSearchInput");
    const clearBtn = document.getElementById("searchClearBtn");
    if (searchInput) searchInput.value = "";
    if (clearBtn) clearBtn.classList.remove("visible");

    document.querySelectorAll("[data-cat-filter]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.catFilter === "all");
    });
    renderProducts();
  }

  async function cargarProductos() {
    const grid = document.getElementById("productsGrid");
    if (grid) grid.innerHTML = "<p>Cargando productos...</p>";
    try {
      const res = await fetch("/api/productos");
      if (!res.ok) throw new Error("HTTP " + res.status);
      PRODUCTS = await res.json();
    } catch (err) {
      console.error(err);
      if (grid) {
        grid.innerHTML = `
          <div class="empty-state">
            <h3>No pudimos cargar los productos</h3>
            <p>Intenta de nuevo en unos minutos.</p>
          </div>`;
      }
      return;
    }
    renderProducts();
  }

  document.addEventListener("DOMContentLoaded", () => {
    // Check URL query params for pre-selected category or search
    const params = new URLSearchParams(window.location.search);
    const catParam = params.get("cat");
    if (
      catParam &&
      ["all", "uniformes", "protecciones", "cinturones", "accesorios"].includes(
        catParam,
      )
    ) {
      state.category = catParam;
      document.querySelectorAll("[data-cat-filter]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.catFilter === catParam);
      });
    }

    const searchInput = document.getElementById("storeSearchInput");
    const clearBtn = document.getElementById("searchClearBtn");
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        state.search = searchInput.value;
        state.page = 1;
        if (clearBtn)
          clearBtn.classList.toggle("visible", state.search.length > 0);
        renderProducts();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        state.search = "";
        searchInput.value = "";
        clearBtn.classList.remove("visible");
        state.page = 1;
        renderProducts();
      });
    }

    document.querySelectorAll("[data-cat-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document
          .querySelectorAll("[data-cat-filter]")
          .forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.category = btn.dataset.catFilter;
        state.page = 1;
        renderProducts();
      });
    });

    const sortSelect = document.getElementById("storeSortSelect");
    if (sortSelect) {
      sortSelect.addEventListener("change", () => {
        state.sort = sortSelect.value;
        state.page = 1;
        renderProducts();
      });
    }

    // Modal Controls
    const closeBtn = document.getElementById("closeProductModal");
    const modal = document.getElementById("productModal");
    if (closeBtn) closeBtn.addEventListener("click", closeProductModal);
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeProductModal();
      });
    }

    document.getElementById("detailQtyMinus")?.addEventListener("click", () => {
      if (modalQty > 1) {
        modalQty -= 1;
        document.getElementById("detailQtyValue").textContent = modalQty;
      }
    });

    document.getElementById("detailQtyPlus")?.addEventListener("click", () => {
      modalQty += 1;
      document.getElementById("detailQtyValue").textContent = modalQty;
    });

    document
      .getElementById("detailAddCartBtn")
      ?.addEventListener("click", () => {
        if (!activeModalProduct) return;
        window.LOBOS_APP.addToCart({
          id: activeModalProduct.id,
          name: activeModalProduct.name,
          categoryLabel: activeModalProduct.categoryLabel,
          price: activeModalProduct.price,
          size: modalSize,
          qty: modalQty,
          image: activeModalProduct.image,
        });
        closeProductModal();
        window.LOBOS_APP.openCartDrawer();
      });

    document
      .getElementById("detailBuyNowBtn")
      ?.addEventListener("click", () => {
        if (!activeModalProduct) return;
        window.LOBOS_APP.addToCart({
          id: activeModalProduct.id,
          name: activeModalProduct.name,
          categoryLabel: activeModalProduct.categoryLabel,
          price: activeModalProduct.price,
          size: modalSize,
          qty: modalQty,
          image: activeModalProduct.image,
        });
        window.location.href = "pago.html";
      });

    cargarProductos();
  });
})();
