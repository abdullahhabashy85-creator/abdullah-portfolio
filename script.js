/* ==========================================================
   Abdullah Habashy – Portfolio
   One script for the main page and the case-study pages.
   Every feature checks that its elements exist first, so it is
   safe to include on any page.
========================================================== */
(function () {
  "use strict";

  const root = document.documentElement;
  const $ = (selector, scope) => (scope || document).querySelector(selector);
  const $$ = (selector, scope) =>
    Array.from((scope || document).querySelectorAll(selector));

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const prefersReducedMotion = reducedMotionQuery.matches;

  root.classList.add("js");

  /* ==========================================================
     THEME (applied immediately to avoid a flash of the wrong theme)
  ========================================================== */
  const THEME_KEY = "portfolio-theme";
  const systemLight = window.matchMedia("(prefers-color-scheme: light)");

  function readSavedTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === "light" || saved === "dark" ? saved : null;
    } catch (error) {
      return null;
    }
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (error) {
      /* Theme still works without storage. */
    }
  }

  function preferredTheme() {
    return readSavedTheme() || (systemLight.matches ? "light" : "dark");
  }

  function applyTheme(theme) {
    root.dataset.theme = theme;
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#f5f7fb" : "#080d16");
  }

  applyTheme(preferredTheme());

  /* ==========================================================
     LOADING SCREEN (first visit of the session only, short)
  ========================================================== */
  function setupLoader() {
    if (prefersReducedMotion) return;

    try {
      if (sessionStorage.getItem("portfolio-loaded") === "1") return;
    } catch (error) {
      /* Continue and show the loader. */
    }

    const loader = document.createElement("div");
    loader.className = "site-loader";
    loader.setAttribute("role", "status");
    loader.setAttribute("aria-label", "Loading");
    loader.innerHTML =
      '<div class="loader-content">' +
      '<img class="loader-logo" src="favicon.png" alt="" width="76" height="76">' +
      '<p class="loader-name">Abdullah Habashy</p>' +
      '<div class="loader-track"><div class="loader-bar"></div></div>' +
      "</div>";
    document.body.prepend(loader);

    const startedAt = performance.now();
    let closed = false;

    function closeLoader() {
      if (closed) return;
      closed = true;

      const wait = Math.max(0, 450 - (performance.now() - startedAt));
      setTimeout(function () {
        loader.classList.add("loader-hidden");
        try {
          sessionStorage.setItem("portfolio-loaded", "1");
        } catch (error) {
          /* Ignore. */
        }
        setTimeout(function () {
          loader.remove();
        }, 650);
      }, wait);
    }

    if (document.readyState === "complete") {
      closeLoader();
    } else {
      window.addEventListener("load", closeLoader, { once: true });
    }

    /* Never keep visitors waiting on slow image loads. */
    setTimeout(closeLoader, 1800);
  }

  /* ==========================================================
     NAVIGATION: theme toggle, mobile menu, active link
  ========================================================== */
  function setupNav() {
    const nav = $(".nav");
    if (!nav || $(".theme-toggle", nav)) return;

    const navLinks = $(".nav-links", nav);
    const actions = document.createElement("div");
    actions.className = "nav-actions";

    if (navLinks) {
      if (!navLinks.id) navLinks.id = "primary-nav";
      actions.appendChild(navLinks);
    }

    /* Theme toggle */
    const themeButton = document.createElement("button");
    themeButton.className = "theme-toggle";
    themeButton.type = "button";
    themeButton.innerHTML =
      '<span class="theme-toggle-icon" aria-hidden="true"></span>';
    actions.appendChild(themeButton);

    function updateThemeButton(theme) {
      const next = theme === "dark" ? "light" : "dark";
      themeButton.setAttribute("aria-label", "Switch to " + next + " mode");
      themeButton.setAttribute("title", "Switch to " + next + " mode");
      $(".theme-toggle-icon", themeButton).textContent =
        theme === "dark" ? "☀️" : "🌙";
    }

    updateThemeButton(root.dataset.theme === "light" ? "light" : "dark");

    themeButton.addEventListener("click", function () {
      const next = root.dataset.theme === "light" ? "dark" : "light";
      applyTheme(next);
      updateThemeButton(next);
      saveTheme(next);
    });

    const onSystemChange = function (event) {
      if (readSavedTheme()) return;
      const theme = event.matches ? "light" : "dark";
      applyTheme(theme);
      updateThemeButton(theme);
    };

    if (systemLight.addEventListener) {
      systemLight.addEventListener("change", onSystemChange);
    } else if (systemLight.addListener) {
      systemLight.addListener(onSystemChange);
    }

    /* Mobile menu (the links used to disappear on small screens) */
    let menuButton = null;

    function setMenu(open) {
      if (!menuButton || !navLinks) return;
      navLinks.classList.toggle("is-open", open);
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }

    if (navLinks) {
      menuButton = document.createElement("button");
      menuButton.className = "menu-toggle";
      menuButton.type = "button";
      menuButton.setAttribute("aria-controls", navLinks.id);
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "Open menu");
      menuButton.innerHTML = "<span></span><span></span><span></span>";
      actions.appendChild(menuButton);

      menuButton.addEventListener("click", function () {
        setMenu(menuButton.getAttribute("aria-expanded") !== "true");
      });

      navLinks.addEventListener("click", function (event) {
        if (event.target.closest("a")) setMenu(false);
      });

      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") setMenu(false);
      });

      document.addEventListener("click", function (event) {
        if (!event.target.closest(".site-header")) setMenu(false);
      });

      window.addEventListener("resize", function () {
        if (window.innerWidth > 900) setMenu(false);
      });
    }

    nav.appendChild(actions);

    /* Highlight the link of the section currently in view */
    if (!navLinks || !("IntersectionObserver" in window)) return;

    const linkById = {};
    $$('a[href^="#"]', navLinks).forEach(function (link) {
      const id = link.getAttribute("href").slice(1);
      if (id && document.getElementById(id)) linkById[id] = link;
    });

    const sectionIds = Object.keys(linkById);
    if (!sectionIds.length) return;

    const activeObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          Object.keys(linkById).forEach(function (id) {
            linkById[id].classList.toggle("is-active", id === entry.target.id);
          });
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );

    sectionIds.forEach(function (id) {
      activeObserver.observe(document.getElementById(id));
    });
  }

  /* ==========================================================
     SCROLL REVEAL
  ========================================================== */
  function setupReveal() {
    const groups = [
      { selector: ".section-title", animation: "reveal-left" },
      { selector: ".hero-content", animation: "reveal-left" },
      { selector: ".hero-card", animation: "reveal-right" },
      { selector: ".card", animation: "reveal" },
      { selector: ".project-card", animation: "reveal-scale" },
      { selector: ".timeline-item", animation: "reveal-left" },
      { selector: ".contact-card", animation: "reveal-scale" }
    ];

    groups.forEach(function (group) {
      $$(group.selector).forEach(function (element, index) {
        element.classList.add("reveal");
        if (group.animation !== "reveal") element.classList.add(group.animation);
        element.classList.add("reveal-delay-" + ((index % 4) + 1));
      });
    });

    /* Two-column grid: stagger per row, not per card, so lower cards don't lag */
    $$(".projects-grid .project-card").forEach(function (card, index) {
      card.style.setProperty("--project-reveal-delay", (index % 2) * 120 + "ms");
    });

    /* Case-study dashboards slide in from alternating sides */
    $$(".case-study-image").forEach(function (image, index) {
      image.classList.add(index % 2 === 0 ? "reveal-from-left" : "reveal-from-right");
    });

    const targets = $$(".reveal, .case-study-image");

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      targets.forEach(function (element) {
        element.classList.add("is-visible");
      });
      return;
    }

    const observer = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          const element = entry.target;
          element.classList.add("is-visible");
          obs.unobserve(element);

          /* Drop the entrance delay afterwards so hover effects feel instant */
          setTimeout(function () {
            element.className = element.className.replace(/\breveal-delay-\d\b/g, "").trim();
            element.style.removeProperty("--project-reveal-delay");
          }, 1500);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -45px 0px" }
    );

    targets.forEach(function (element) {
      observer.observe(element);
    });
  }

  /* ==========================================================
     NUMBER COUNTERS
     Any element with data-count animates. The hero project counter
     is filled from the real number of project cards.
  ========================================================== */
  function setupCounters() {
    const projectsCounter = $("#projects-count");
    const projectsTotal = $$(".project-card").length;
    if (projectsCounter && projectsTotal) {
      projectsCounter.dataset.count = String(projectsTotal);
    }

    const counters = $$("[data-count]");
    if (!counters.length) return;

    function format(element, value) {
      const decimals = Number(element.dataset.decimals || 0);
      return (
        (element.dataset.prefix || "") +
        value.toLocaleString("en-US", {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals
        }) +
        (element.dataset.suffix || "")
      );
    }

    function animate(element) {
      const target = Number(element.dataset.count);
      if (!isFinite(target)) return;

      if (prefersReducedMotion) {
        element.textContent = format(element, target);
        return;
      }

      const duration = 1300;
      const start = performance.now();

      function tick(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        element.textContent = format(element, target * eased);
        if (progress < 1) requestAnimationFrame(tick);
      }

      requestAnimationFrame(tick);
    }

    counters.forEach(function (counter) {
      counter.classList.add("counter-number");
    });

    if (!("IntersectionObserver" in window)) {
      counters.forEach(function (counter) {
        counter.textContent = format(counter, Number(counter.dataset.count));
      });
      return;
    }

    const observer = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          animate(entry.target);
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.5 }
    );

    counters.forEach(function (counter) {
      observer.observe(counter);
    });
  }

  /* ==========================================================
     SCROLL PROGRESS BAR + BACK TO TOP
  ========================================================== */
  function setupScrollUI() {
    const progressBar = document.createElement("div");
    progressBar.className = "scroll-progress";
    progressBar.setAttribute("aria-hidden", "true");
    document.body.appendChild(progressBar);

    const backToTop = document.createElement("button");
    backToTop.className = "back-to-top";
    backToTop.type = "button";
    backToTop.setAttribute("aria-label", "Back to top");
    backToTop.innerHTML = "↑";
    document.body.appendChild(backToTop);

    let ticking = false;

    function update() {
      ticking = false;
      const scrollTop = window.scrollY || root.scrollTop;
      const maxScroll = root.scrollHeight - root.clientHeight;

      progressBar.style.width = (maxScroll > 0 ? (scrollTop / maxScroll) * 100 : 0) + "%";
      backToTop.classList.toggle("is-visible", scrollTop > 500);
    }

    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);

    backToTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    });

    update();
  }

  /* ==========================================================
     PAGE TRANSITIONS (only between the site's own HTML pages)
  ========================================================== */
  function setupPageTransitions() {
    if (prefersReducedMotion) return;

    /* Back/forward cache can restore the page in its faded-out state */
    window.addEventListener("pageshow", function () {
      document.body.classList.remove("page-exit");
    });

    document.addEventListener("click", function (event) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const link = event.target.closest("a[href]");
      if (!link || link.hasAttribute("download")) return;
      if (link.target && link.target !== "_self") return;

      let url;
      try {
        url = new URL(link.href, window.location.href);
      } catch (error) {
        return;
      }

      if (url.origin !== window.location.origin) return;
      if (!/(\.html?|\/)$/.test(url.pathname)) return;
      if (url.pathname === window.location.pathname) return;

      event.preventDefault();
      document.body.classList.add("page-exit");
      setTimeout(function () {
        window.location.href = url.href;
      }, 250);
    });
  }

  /* ==========================================================
     IMAGE LIGHTBOX (dashboards are unreadable at phone width)
  ========================================================== */
  function setupLightbox() {
    const images = $$(".case-study-image");
    if (!images.length) return;

    let overlay = null;
    let lastFocus = null;

    function onKey(event) {
      if (event.key === "Escape") close();
    }

    function close() {
      if (!overlay) return;
      overlay.remove();
      overlay = null;
      document.body.classList.remove("lightbox-open");
      document.removeEventListener("keydown", onKey);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    function open(source) {
      if (overlay) return;
      lastFocus = document.activeElement;

      overlay = document.createElement("div");
      overlay.className = "lightbox";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-label", source.alt || "Enlarged image");

      const full = document.createElement("img");
      full.src = source.currentSrc || source.src;
      full.alt = source.alt;

      const closeButton = document.createElement("button");
      closeButton.className = "lightbox-close";
      closeButton.type = "button";
      closeButton.setAttribute("aria-label", "Close image");
      closeButton.textContent = "×";

      overlay.appendChild(full);
      overlay.appendChild(closeButton);
      overlay.addEventListener("click", close);

      document.body.appendChild(overlay);
      document.body.classList.add("lightbox-open");
      document.addEventListener("keydown", onKey);
      closeButton.focus();
    }

    images.forEach(function (image) {
      image.tabIndex = 0;
      image.setAttribute("role", "button");
      image.setAttribute("aria-label", "Enlarge image: " + image.alt);

      image.addEventListener("click", function () {
        open(image);
      });

      image.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          open(image);
        }
      });
    });
  }

  /* ==========================================================
     INIT
  ========================================================== */
  function init() {
    setupLoader();
    setupNav();
    setupReveal();
    setupCounters();
    setupScrollUI();
    setupPageTransitions();
    setupLightbox();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
