/* ==========================================================================
   LOBOS TAE KWON DO - PAGINA DE INICIO (MURO DE NOTICIAS & EVENTOS)
   ========================================================================== */

(function () {
  let activeCategory = "all";

  function renderNews() {
    const feed = document.getElementById("newsFeed");
    if (!feed) return;

    const items = window.LOBOS_DATA.NEWS.filter(
      (n) => activeCategory === "all" || n.category === activeCategory
    );

    feed.innerHTML = items
      .map(
        (item) => `
        <article class="news-card" data-news-id="${item.id}">
          <div class="news-media">
            <img src="${item.image}" alt="${item.title}" loading="lazy">
            <span class="news-badge ${item.badgeClass}">${item.badge}</span>
          </div>
          <div class="news-body">
            <div class="news-meta">
              <span>📅 ${item.date}</span>
              <span>|</span>
              <span>${item.tag}</span>
            </div>
            <h3 class="news-title">${item.title}</h3>
            <p class="news-excerpt">${item.excerpt}</p>
            <button class="news-cta" data-open-news="${item.id}">
              ${item.ctaLabel} <span>→</span>
            </button>
          </div>
        </article>
      `
      )
      .join("");

    feed.querySelectorAll("[data-open-news]").forEach((btn) => {
      btn.addEventListener("click", () => openNewsModal(btn.dataset.openNews));
    });
  }

  function openNewsModal(newsId) {
    const item = window.LOBOS_DATA.NEWS.find((n) => n.id === newsId);
    const modal = document.getElementById("newsModal");
    if (!item || !modal) return;

    document.getElementById("newsModalImg").src = item.image;
    document.getElementById("newsModalImg").alt = item.title;
    document.getElementById("newsModalBadge").textContent = item.badge;
    document.getElementById("newsModalMeta").textContent = `${item.date} • ${item.tag}`;
    document.getElementById("newsModalTitle").textContent = item.title;
    document.getElementById("newsModalLocation").textContent = item.location;
    document.getElementById("newsModalBody").textContent = item.fullText;

    modal.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeNewsModal() {
    const modal = document.getElementById("newsModal");
    if (!modal) return;
    modal.classList.remove("open");
    document.body.style.overflow = "";
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderNews();

    document.querySelectorAll("[data-news-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-news-filter]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeCategory = btn.dataset.newsFilter;
        renderNews();
      });
    });

    const closeBtn = document.getElementById("closeNewsModal");
    const modal = document.getElementById("newsModal");
    if (closeBtn) closeBtn.addEventListener("click", closeNewsModal);
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeNewsModal();
      });
    }

    const rsvpBtn = document.getElementById("newsModalConfirmBtn");
    if (rsvpBtn) {
      rsvpBtn.addEventListener("click", () => {
        window.LOBOS_APP.showToast("Solicitud registrada. Recepción del dojang confirmará tu asistencia.");
        closeNewsModal();
      });
    }
  });
})();
