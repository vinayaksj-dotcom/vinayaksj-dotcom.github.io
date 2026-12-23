/* ==========================================================================
   Vinayak Grandhi — Interactive Chip Floorplan Logic (Vanilla JS)
   ========================================================================== */

(() => {
  "use strict";

  const SECTIONS = [
    { id: "about", macro: "BIO_CORE" },
    { id: "project", macro: "KWS_ACCEL" },
    { id: "skills", macro: "TOOLCHAIN" },
    { id: "contact", macro: "IO_PORT" },
  ];

  const SECTION_IDS = SECTIONS.map((s) => s.id);
  const SVG_NS = "http://www.w3.org/2000/svg";

  // DOM references
  const chipStage = document.getElementById("chipStage");
  const mobileFloorplan = document.getElementById("mobileFloorplan");
  const chipCamera = document.getElementById("chipCamera");
  const decorativePads = document.getElementById("decorativePads");
  const macroBlocks = Array.from(document.querySelectorAll(".macro-block"));
  const mobileBlocks = Array.from(document.querySelectorAll(".mobile-block"));
  const githubPad = document.getElementById("githubPad");
  const tracePaths = Array.from(document.querySelectorAll("[data-route]"));

  const sectionOverlay = document.getElementById("sectionOverlay");
  const overlayBackdrop = document.getElementById("overlayBackdrop");
  const overlayBody = document.getElementById("overlayBody");
  const backToDieBtn = document.getElementById("backToDieBtn");
  const brandHomeBtn = document.getElementById("brandHomeBtn");
  const crumbMacro = document.getElementById("crumbMacro");
  const prevSectionBtn = document.getElementById("prevSectionBtn");
  const nextSectionBtn = document.getElementById("nextSectionBtn");
  const panels = Array.from(document.querySelectorAll(".detail-panel"));

  const menuToggle = document.getElementById("menuToggle");
  const mobileMenu = document.getElementById("mobileMenu");
  const mobileMenuLinks = Array.from(mobileMenu.querySelectorAll("a[data-nav]"));

  const copyGithubBtn = document.getElementById("copyGithubBtn");
  const copyStatus = document.getElementById("copyStatus");

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  let activeSection = null;
  let lastTriggerEl = null;
  let openTimer = null;
  let closeTimer = null;

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */

  function prefersReducedMotion() {
    return reducedMotionQuery.matches;
  }

  function isDesktopFloorplan() {
    return window.matchMedia("(min-width: 768px)").matches;
  }

  function createSvgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [key, val] of Object.entries(attrs)) {
      el.setAttribute(key, String(val));
    }
    return el;
  }

  /* ------------------------------------------------------------------------
     Build decorative copper bond pads around the die perimeter
     ------------------------------------------------------------------------ */

  function buildDecorativePads() {
    if (!decorativePads) return;

    const addHorizontalPad = (cx, yPad, yDieEdge) => {
      const w = 28;
      const h = 22;
      const x = cx - w / 2;
      // Short copper bond stub connecting die edge to pad
      decorativePads.appendChild(
        createSvgEl("line", {
          class: "pad-stub",
          x1: cx,
          y1: yDieEdge,
          x2: cx,
          y2: yPad < yDieEdge ? yPad + h : yPad,
        })
      );
      decorativePads.appendChild(
        createSvgEl("rect", { class: "pad-rect", x, y: yPad, width: w, height: h, rx: 2 })
      );
      decorativePads.appendChild(
        createSvgEl("rect", {
          class: "pad-inner",
          x: x + 5,
          y: yPad + 5,
          width: w - 10,
          height: h - 10,
          rx: 1,
        })
      );
    };

    const addVerticalPad = (cy, xPad, xDieEdge) => {
      const w = 22;
      const h = 28;
      const y = cy - h / 2;
      decorativePads.appendChild(
        createSvgEl("line", {
          class: "pad-stub",
          x1: xDieEdge,
          y1: cy,
          x2: xPad < xDieEdge ? xPad + w : xPad,
          y2: cy,
        })
      );
      decorativePads.appendChild(
        createSvgEl("rect", { class: "pad-rect", x: xPad, y, width: w, height: h, rx: 2 })
      );
      decorativePads.appendChild(
        createSvgEl("rect", {
          class: "pad-inner",
          x: xPad + 5,
          y: y + 5,
          width: w - 10,
          height: h - 10,
          rx: 1,
        })
      );
    };

    // Die outer edges match index.html: x=152..1128, y=82..698
    const topBottomX = [260, 355, 450, 545, 640, 735, 830, 925, 1020];
    topBottomX.forEach((cx) => {
      addHorizontalPad(cx, 54, 82);   // top edge
      addHorizontalPad(cx, 704, 698); // bottom edge
    });

    const leftY = [200, 295, 390, 485, 580];
    leftY.forEach((cy) => {
      addVerticalPad(cy, 124, 152); // left edge
    });

    // Right edge leaves cy=390 open for the interactive GITHUB pad
    const rightY = [200, 295, 485, 580];
    rightY.forEach((cy) => {
      addVerticalPad(cy, 1134, 1128); // right edge
    });
  }

  /* ------------------------------------------------------------------------
     Trace highlighting
     ------------------------------------------------------------------------ */

  function setHotRoute(routeName) {
    tracePaths.forEach((path) => {
      if (!routeName) {
        path.classList.remove("is-hot");
        return;
      }
      const routes = (path.getAttribute("data-route") || "").split(/\s+/);
      path.classList.toggle("is-hot", routes.includes(routeName));
    });
  }

  /* ------------------------------------------------------------------------
     Floorplan Camera Zoom
     ------------------------------------------------------------------------ */

  function zoomToBlock(sectionId) {
    if (!isDesktopFloorplan() || prefersReducedMotion() || !chipStage || !chipCamera) {
      return;
    }
    const block = macroBlocks.find((b) => b.dataset.section === sectionId);
    if (!block) return;

    // Reset transform briefly if already transformed so measurements are accurate
    const prevTransform = chipCamera.style.transform;
    if (prevTransform && prevTransform !== "none") {
      chipCamera.style.transition = "none";
      chipCamera.style.transform = "none";
      void chipCamera.offsetWidth;
      chipCamera.style.transition = "";
    }

    const stageRect = chipStage.getBoundingClientRect();
    const blockRect = block.getBoundingClientRect();

    const stageCx = stageRect.left + stageRect.width / 2;
    const stageCy = stageRect.top + stageRect.height / 2;
    const blockCx = blockRect.left + blockRect.width / 2;
    const blockCy = blockRect.top + blockRect.height / 2;

    const scale = 2.15;
    const dx = (stageCx - blockCx) * scale;
    const dy = (stageCy - blockCy) * scale;

    chipCamera.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${scale})`;
  }

  function resetCamera() {
    if (!chipCamera) return;
    chipCamera.style.transform = "";
  }

  /* ------------------------------------------------------------------------
     Mobile Menu
     ------------------------------------------------------------------------ */

  function closeMobileMenu() {
    if (!mobileMenu || !menuToggle) return;
    mobileMenu.hidden = true;
    menuToggle.setAttribute("aria-expanded", "false");
  }

  function toggleMobileMenu() {
    if (!mobileMenu || !menuToggle) return;
    const willOpen = mobileMenu.hidden;
    mobileMenu.hidden = !willOpen;
    menuToggle.setAttribute("aria-expanded", String(willOpen));
  }

  /* ------------------------------------------------------------------------
     Open / Close Sections
     ------------------------------------------------------------------------ */

  function showPanelContent(sectionId) {
    const meta = SECTIONS.find((s) => s.id === sectionId);
    if (!meta) return;

    panels.forEach((panel) => {
      panel.hidden = panel.dataset.panel !== sectionId;
    });

    if (crumbMacro) {
      crumbMacro.textContent = meta.macro;
    }

    sectionOverlay.setAttribute("aria-labelledby", `title-${sectionId}`);
    if (overlayBody) {
      overlayBody.scrollTop = 0;
    }
  }

  function updateHash(sectionId) {
    const target = sectionId ? `#${sectionId}` : "#";
    if (window.location.hash !== target) {
      if (sectionId) {
        history.pushState(null, "", target);
      } else {
        history.pushState(null, "", window.location.pathname + window.location.search);
      }
    }
  }

  function openSection(sectionId, options = {}) {
    if (!SECTION_IDS.includes(sectionId)) return;

    const { triggerEl = null, skipHash = false, instant = false } = options;

    window.clearTimeout(openTimer);
    window.clearTimeout(closeTimer);
    closeMobileMenu();

    const wasAlreadyOpen = activeSection !== null;
    activeSection = sectionId;
    if (triggerEl) {
      lastTriggerEl = triggerEl;
    }

    setHotRoute(sectionId);
    showPanelContent(sectionId);

    if (!skipHash) {
      updateHash(sectionId);
    }

    const noDelay = instant || wasAlreadyOpen || !isDesktopFloorplan() || prefersReducedMotion();

    if (!wasAlreadyOpen && isDesktopFloorplan() && !prefersReducedMotion()) {
      zoomToBlock(sectionId);
    }

    const reveal = () => {
      sectionOverlay.hidden = false;
      document.body.classList.add("overlay-open");
      if (chipStage) chipStage.inert = true;
      if (mobileFloorplan) mobileFloorplan.inert = true;
      // Trigger transition frame
      requestAnimationFrame(() => {
        sectionOverlay.classList.add("is-visible");
        backToDieBtn.focus({ preventScroll: true });
      });
    };

    if (noDelay) {
      reveal();
    } else {
      openTimer = window.setTimeout(reveal, 190);
    }
  }

  function closeSection(options = {}) {
    if (!activeSection && sectionOverlay.hidden) return;

    const { skipHash = false, restoreFocus = true } = options;

    window.clearTimeout(openTimer);
    window.clearTimeout(closeTimer);

    activeSection = null;
    setHotRoute(null);
    sectionOverlay.classList.remove("is-visible");
    document.body.classList.remove("overlay-open");

    if (!skipHash) {
      updateHash(null);
    }

    resetCamera();

    const finalize = () => {
      sectionOverlay.hidden = true;
      if (chipStage) chipStage.inert = false;
      if (mobileFloorplan) mobileFloorplan.inert = false;
      if (restoreFocus && lastTriggerEl && typeof lastTriggerEl.focus === "function") {
        // Restore focus only if the trigger is visible in current layout
        if (lastTriggerEl.offsetParent !== null || lastTriggerEl.tagName === "g") {
          lastTriggerEl.focus({ preventScroll: true });
        }
      }
    };

    if (prefersReducedMotion()) {
      finalize();
    } else {
      closeTimer = window.setTimeout(finalize, 250);
    }
  }

  function stepSection(delta) {
    if (!activeSection) return;
    const idx = SECTION_IDS.indexOf(activeSection);
    const nextIdx = (idx + delta + SECTION_IDS.length) % SECTION_IDS.length;
    openSection(SECTION_IDS[nextIdx]);
  }

  /* ------------------------------------------------------------------------
     Copy GitHub URL helper
     ------------------------------------------------------------------------ */

  async function handleCopyGithub() {
    if (!copyGithubBtn || !copyStatus) return;
    const url = copyGithubBtn.getAttribute("data-copy") || "https://github.com/vinayaksj-dotcom";

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
      } else {
        const tmp = document.createElement("textarea");
        tmp.value = url;
        tmp.setAttribute("readonly", "");
        tmp.style.position = "fixed";
        tmp.style.opacity = "0";
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand("copy");
        document.body.removeChild(tmp);
      }
      copyStatus.textContent = "Copied: " + url;
      copyGithubBtn.textContent = "Copied";
      window.setTimeout(() => {
        copyGithubBtn.textContent = "Copy URL";
      }, 2000);
    } catch {
      copyStatus.textContent = "Copy failed — use: " + url;
    }
  }

  /* ------------------------------------------------------------------------
     Event Listeners
     ------------------------------------------------------------------------ */

  // Desktop SVG macro blocks
  macroBlocks.forEach((block) => {
    const id = block.dataset.section;

    block.addEventListener("mouseenter", () => setHotRoute(id));
    block.addEventListener("mouseleave", () => {
      if (!activeSection) setHotRoute(null);
    });
    block.addEventListener("focus", () => setHotRoute(id));
    block.addEventListener("blur", () => {
      if (!activeSection) setHotRoute(null);
    });

    block.addEventListener("click", () => openSection(id, { triggerEl: block }));
    block.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openSection(id, { triggerEl: block });
      }
    });
  });

  // Interactive GitHub pad illuminates its copper trace
  if (githubPad) {
    githubPad.addEventListener("mouseenter", () => setHotRoute("github"));
    githubPad.addEventListener("mouseleave", () => {
      if (!activeSection) setHotRoute(null);
    });
    githubPad.addEventListener("focus", () => setHotRoute("github"));
    githubPad.addEventListener("blur", () => {
      if (!activeSection) setHotRoute(null);
    });
  }

  // Mobile stacked macro blocks
  mobileBlocks.forEach((btn) => {
    btn.addEventListener("click", () => openSection(btn.dataset.section, { triggerEl: btn }));
  });

  // Mobile menu
  if (menuToggle) {
    menuToggle.addEventListener("click", toggleMobileMenu);
  }
  mobileMenuLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const id = link.dataset.nav;
      openSection(id, { triggerEl: menuToggle });
    });
  });

  // Close mobile menu when clicking outside
  document.addEventListener("click", (e) => {
    if (
      mobileMenu &&
      !mobileMenu.hidden &&
      !mobileMenu.contains(e.target) &&
      !menuToggle.contains(e.target)
    ) {
      closeMobileMenu();
    }
  });

  // Overlay controls
  backToDieBtn.addEventListener("click", () => closeSection());
  overlayBackdrop.addEventListener("click", () => closeSection());
  brandHomeBtn.addEventListener("click", () => {
    closeMobileMenu();
    if (activeSection) {
      closeSection();
    } else {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }
  });

  prevSectionBtn.addEventListener("click", () => stepSection(-1));
  nextSectionBtn.addEventListener("click", () => stepSection(1));

  if (copyGithubBtn) {
    copyGithubBtn.addEventListener("click", handleCopyGithub);
  }

  // Global keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (e.key === "Escape") {
      if (mobileMenu && !mobileMenu.hidden) {
        closeMobileMenu();
        menuToggle.focus();
      } else if (activeSection) {
        closeSection();
      }
      return;
    }

    // Number shortcuts 1–4 open sections from anywhere
    if (!e.metaKey && !e.ctrlKey && !e.altKey) {
      const idx = ["1", "2", "3", "4"].indexOf(e.key);
      if (idx !== -1) {
        const targetId = SECTION_IDS[idx];
        const trigger = macroBlocks[idx] || mobileBlocks[idx] || null;
        openSection(targetId, { triggerEl: trigger });
        return;
      }
    }

    // Arrow keys cycle between sections when the overlay is open
    if (activeSection && !e.metaKey && !e.ctrlKey && !e.altKey) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepSection(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepSection(1);
      }
    }
  });

  // Hash navigation (direct links & browser back/forward)
  function syncFromHash(instant = false) {
    const hash = window.location.hash.replace(/^#/, "").toLowerCase();
    if (SECTION_IDS.includes(hash)) {
      if (activeSection !== hash) {
        openSection(hash, { skipHash: true, instant });
      }
    } else if (activeSection) {
      closeSection({ skipHash: true, restoreFocus: false });
    }
  }

  window.addEventListener("hashchange", () => syncFromHash(false));
  window.addEventListener("popstate", () => syncFromHash(false));

  // Clear desktop camera zoom if resized down to mobile
  window.addEventListener("resize", () => {
    if (!isDesktopFloorplan()) {
      resetCamera();
    } else {
      closeMobileMenu();
    }
  });

  // Boot
  buildDecorativePads();
  syncFromHash(true);
})();
