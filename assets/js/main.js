/* ==========================================================================
   Shared Site Interactions: Theme Toggle, Lightbox, Quick Nav, Copy & YouTube
   ========================================================================== */

(function () {
  const THEME_KEY = "b115241158_portfolio_theme";

  function applyTheme(theme) {
    const root = document.documentElement;
    if (theme === "dark") {
      root.setAttribute("data-theme", "dark");
    } else {
      root.removeAttribute("data-theme");
    }
    const btn = document.getElementById("themeToggleBtn");
    if (btn) {
      btn.textContent = theme === "dark" ? "☀ 切換淺色建築風" : "🌙 切換深色工地風";
    }
  }

  function initTheme() {
    let saved = "light";
    try {
      saved = localStorage.getItem(THEME_KEY) || "light";
    } catch (_) {}
    applyTheme(saved);

    const btn = document.getElementById("themeToggleBtn");
    if (btn) {
      btn.addEventListener("click", function () {
        const isDark = document.documentElement.getAttribute("data-theme") === "dark";
        const next = isDark ? "light" : "dark";
        applyTheme(next);
        try {
          localStorage.setItem(THEME_KEY, next);
        } catch (_) {}
      });
    }
  }

  function initLightbox() {
    const lightbox = document.getElementById("lightbox");
    if (!lightbox) return;
    const imgEl = document.getElementById("lightboxImg");
    const titleEl = document.getElementById("lightboxTitle");
    const closeBtn = document.getElementById("lightboxClose");
    const prevBtn = document.getElementById("lightboxPrev");
    const nextBtn = document.getElementById("lightboxNext");
    const rawLink = document.getElementById("lightboxRaw");

    let currentGroup = [];
    let currentIndex = -1;

    function showCurrent() {
      const item = currentGroup[currentIndex];
      if (!item) return;
      imgEl.src = item.src;
      imgEl.alt = item.title || "檢視圖片";
      titleEl.textContent = item.title || "圖片檢視";
      if (rawLink) rawLink.href = item.src;
      const showNav = currentGroup.length > 1;
      if (prevBtn) prevBtn.style.display = showNav ? "inline-flex" : "none";
      if (nextBtn) nextBtn.style.display = showNav ? "inline-flex" : "none";
    }

    window.openLightbox = function (src, title, groupItems, idx) {
      currentGroup = groupItems && groupItems.length ? groupItems : [{ src: src, title: title }];
      currentIndex = typeof idx === "number" && idx >= 0 ? idx : 0;
      showCurrent();
      lightbox.classList.add("open");
      document.body.style.overflow = "hidden";
    };

    function closeLightbox() {
      lightbox.classList.remove("open");
      document.body.style.overflow = "";
    }

    function step(delta) {
      if (currentGroup.length < 2) return;
      currentIndex = (currentIndex + delta + currentGroup.length) % currentGroup.length;
      showCurrent();
    }

    if (closeBtn) closeBtn.addEventListener("click", closeLightbox);
    if (prevBtn) prevBtn.addEventListener("click", function () { step(-1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { step(1); });
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener("keydown", function (e) {
      if (!lightbox.classList.contains("open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    });

    const allTriggers = Array.from(document.querySelectorAll("[data-lightbox-src]"));
    allTriggers.forEach(function (el) {
      el.addEventListener("click", function () {
        const groupName = el.getAttribute("data-lightbox-group");
        const siblings = groupName
          ? allTriggers.filter(function (n) { return n.getAttribute("data-lightbox-group") === groupName; })
          : [el];
        const items = siblings.map(function (n) {
          return {
            src: n.getAttribute("data-lightbox-src"),
            title: n.getAttribute("data-lightbox-title") || ""
          };
        });
        const idx = siblings.indexOf(el);
        window.openLightbox(items[idx].src, items[idx].title, items, idx);
      });
    });
  }

  function initQuickNav() {
    const container = document.getElementById("sidebarQuickNav");
    if (!container || !window.PORTFOLIO_UNITS) return;
    const currentId = Number(container.getAttribute("data-current-unit") || "0");
    container.innerHTML = window.PORTFOLIO_UNITS.map(function (u) {
      const isCurrent = u.id === currentId;
      return (
        '<a class="quick-nav-item' +
        (isCurrent ? " active" : "") +
        '" href="unit' +
        u.id +
        '.html">' +
        '<span class="font-mono" style="font-size:0.75rem;opacity:0.8;">0' +
        u.id +
        "</span>" +
        "<span>" +
        u.unitTitle.replace(/^【單元\d+】/, "") +
        "</span></a>"
      );
    }).join("");
  }

  function initCopyButtons() {
    document.querySelectorAll("[data-copy-target]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const targetId = btn.getAttribute("data-copy-target");
        const targetEl = document.getElementById(targetId);
        if (!targetEl) return;
        const text = targetEl.textContent || "";
        navigator.clipboard.writeText(text).then(function () {
          const orig = btn.textContent;
          btn.textContent = "已複製 ✓";
          setTimeout(function () {
            btn.textContent = orig;
          }, 1800);
        });
      });
    });
  }

  window.extractYouTubeId = function (url) {
    if (!url) return "";
    const trimmed = url.trim();
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/,
      /^([A-Za-z0-9_-]{11})$/
    ];
    for (let i = 0; i < patterns.length; i++) {
      const m = trimmed.match(patterns[i]);
      if (m && m[1]) return m[1];
    }
    return "";
  };

  window.renderPdfToContainer = function (pdfUrl, containerId, statusId) {
    const container = document.getElementById(containerId);
    const status = document.getElementById(statusId);
    if (!container || !window.pdfjsLib) return;

    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

    window.pdfjsLib
      .getDocument(pdfUrl)
      .promise.then(function (pdf) {
        if (status) status.textContent = "共 " + pdf.numPages + " 頁（可直接捲動瀏覽或點擊上方按鈕下載原始 PDF）";
        const promises = [];
        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          promises.push(
            pdf.getPage(pageNum).then(function (page) {
              const viewport = page.getViewport({ scale: 1.8 });
              const canvas = document.createElement("canvas");
              canvas.className = "pdf-page-canvas";
              canvas.width = viewport.width;
              canvas.height = viewport.height;
              const ctx = canvas.getContext("2d");
              return page.render({ canvasContext: ctx, viewport: viewport }).promise.then(function () {
                return { pageNum: pageNum, canvas: canvas };
              });
            })
          );
        }
        return Promise.all(promises);
      })
      .then(function (rendered) {
        rendered.sort(function (a, b) {
          return a.pageNum - b.pageNum;
        });
        rendered.forEach(function (item) {
          container.appendChild(item.canvas);
        });
      })
      .catch(function () {
        if (status) {
          status.innerHTML =
            '瀏覽器無法直接預覽 PDF，請點擊上方「下載／新分頁開啟 PDF」檢視完整內容。';
        }
      });
  };

  document.addEventListener("DOMContentLoaded", function () {
    initTheme();
    initLightbox();
    initQuickNav();
    initCopyButtons();
  });
})();
