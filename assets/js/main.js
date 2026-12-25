/**
 * Umesh Kumar Komati — Portfolio Interactions
 * Zero dependencies, accessible native APIs, graceful fallbacks.
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var metaColorScheme = document.querySelector('meta[name="color-scheme"]');
  var header = document.getElementById('site-header');
  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. Color Scheme Toggle (meta + data-theme + localStorage + cross-tab sync)
     ------------------------------------------------------------------------ */
  function getResolvedTheme() {
    var attr = root.getAttribute('data-theme');
    if (attr === 'light' || attr === 'dark') return attr;
    if (metaColorScheme && (metaColorScheme.content === 'light' || metaColorScheme.content === 'dark')) {
      return metaColorScheme.content;
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function applyTheme(next) {
    if (metaColorScheme) metaColorScheme.content = next;
    if (next === 'light' || next === 'dark') {
      root.setAttribute('data-theme', next);
    } else {
      root.removeAttribute('data-theme');
    }
  }

  var themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = getResolvedTheme() === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try {
        localStorage.setItem('color-scheme', next);
      } catch (e) {}
    });
  }

  window.addEventListener('storage', function (e) {
    if (e.key === 'color-scheme') {
      applyTheme(e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'light dark');
    }
  });

  /* ------------------------------------------------------------------------
     2. Sticky Header Scroll State & Scroll Progress Fallback
     ------------------------------------------------------------------------ */
  function onScrollHeader() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 24);
  }
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  var progressBar = document.getElementById('scroll-progress');
  var supportsScrollTimeline = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('animation-timeline: scroll()');
  if (progressBar && !supportsScrollTimeline && !prefersReducedMotion) {
    window.addEventListener('scroll', function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progressBar.style.transform = 'scaleX(' + pct + ')';
    }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     3. Responsive Mobile Popover Navigation Sync
     ------------------------------------------------------------------------ */
  var navToggle = document.getElementById('nav-toggle');
  var navMenu = document.getElementById('nav-menu');
  var supportsPopover = Object.prototype.hasOwnProperty.call(HTMLElement.prototype, 'popover');
  var desktopMQ = window.matchMedia('(min-width: 860px)');

  function syncNavPopover() {
    if (!navMenu) return;
    if (desktopMQ.matches) {
      navMenu.removeAttribute('popover');
      navMenu.classList.remove('is-open');
    } else {
      navMenu.setAttribute('popover', 'auto');
    }
  }

  syncNavPopover();
  if (typeof desktopMQ.addEventListener === 'function') {
    desktopMQ.addEventListener('change', syncNavPopover);
  }

  // Manual toggle fallback only for browsers without native Popover API
  if (!supportsPopover && navToggle && navMenu) {
    navToggle.addEventListener('click', function () {
      navMenu.classList.toggle('is-open');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') navMenu.classList.remove('is-open');
    });
  }

  // Close mobile menu when clicking an anchor link
  if (navMenu) {
    navMenu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        if (!desktopMQ.matches) {
          if (supportsPopover && typeof navMenu.hidePopover === 'function') {
            try { navMenu.hidePopover(); } catch (e) {}
          }
          navMenu.classList.remove('is-open');
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. Scrollspy (native scroll-target-group + IntersectionObserver fallback)
     ------------------------------------------------------------------------ */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('#primary-nav .nav__link[href^="#"]'));
  var trackedSections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
  var supportsScrollTargetGroup = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('scroll-target-group: auto');

  if (supportsScrollTargetGroup && navLinks.length) {
    var syncAriaCurrent = function () {
      var current = document.querySelector('#primary-nav .nav__link:target-current');
      navLinks.forEach(function (link) {
        if (link === current) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    };
    syncAriaCurrent();
    document.addEventListener('scrollend', syncAriaCurrent, { passive: true });
  } else if (trackedSections.length && navLinks.length && 'IntersectionObserver' in window) {
    var spyObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = '#' + entry.target.id;
        navLinks.forEach(function (link) {
          var active = link.getAttribute('href') === id;
          link.classList.toggle('target-current', active);
          if (active) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });

    trackedSections.forEach(function (sec) {
      spyObserver.observe(sec);
    });
  }

  /* ------------------------------------------------------------------------
     5. Smooth Scroll Reveal (fails visible if JS or Observer unavailable)
     ------------------------------------------------------------------------ */
  var revealItems = document.querySelectorAll('.reveal-item');
  if (!prefersReducedMotion && revealItems.length && 'IntersectionObserver' in window) {
    root.classList.add('reveal-ready');
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -32px 0px' });

    revealItems.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  /* ------------------------------------------------------------------------
     6. Project Card Ambient Pointer Glow
     ------------------------------------------------------------------------ */
  if (!prefersReducedMotion) {
    document.querySelectorAll('.project-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty('--mouse-x', (e.clientX - rect.left) + 'px');
        card.style.setProperty('--mouse-y', (e.clientY - rect.top) + 'px');
      }, { passive: true });
    });
  }

  /* ------------------------------------------------------------------------
     7. Project Category Filter Tabs
     ------------------------------------------------------------------------ */
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll('.filter-btn'));
  var projectCards = Array.prototype.slice.call(document.querySelectorAll('.project-card'));

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var filter = btn.getAttribute('data-filter');
      filterBtns.forEach(function (b) {
        var active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });

      projectCards.forEach(function (card) {
        var match = filter === 'all' || card.getAttribute('data-category') === filter;
        card.hidden = !match;
        if (match) card.classList.add('is-visible');
      });
    });
  });

  /* ------------------------------------------------------------------------
     8. Native <dialog> Project Case Study Viewer (safe DOM hydration)
     ------------------------------------------------------------------------ */
  var dataEl = document.getElementById('projects-data');
  var modal = document.getElementById('project-modal');
  var modalClose = document.getElementById('modal-close');
  var modalContactLink = document.getElementById('modal-contact-link');
  var projectsById = {};

  if (dataEl) {
    try {
      var parsed = JSON.parse(dataEl.textContent);
      parsed.forEach(function (p) {
        projectsById[p.id] = p;
      });
    } catch (e) {}
  }

  function clearEl(el) {
    while (el && el.firstChild) el.removeChild(el.firstChild);
  }

  function openProjectModal(projectId) {
    var p = projectsById[projectId];
    if (!p || !modal || typeof modal.showModal !== 'function') return;

    document.getElementById('modal-category').textContent = p.category || '';
    document.getElementById('modal-title').textContent = p.title || '';
    document.getElementById('modal-subtitle').textContent = p.subtitle || '';
    document.getElementById('modal-problem').textContent = p.problem || '';
    document.getElementById('modal-solution').textContent = p.solution || '';

    var meta = document.getElementById('modal-meta');
    clearEl(meta);
    if (p.role) {
      var roleSpan = document.createElement('span');
      roleSpan.textContent = 'Role: ' + p.role;
      meta.appendChild(roleSpan);
    }
    if (p.year) {
      var yearSpan = document.createElement('span');
      yearSpan.textContent = 'Timeline: ' + p.year;
      meta.appendChild(yearSpan);
    }

    var arch = document.getElementById('modal-arch');
    clearEl(arch);
    (p.architecture || []).forEach(function (node) {
      var li = document.createElement('li');
      var step = document.createElement('div');
      step.className = 'case-arch__step';
      step.textContent = node.step;
      var label = document.createElement('strong');
      label.textContent = node.label;
      var detail = document.createElement('span');
      detail.textContent = node.detail;
      li.appendChild(step);
      li.appendChild(label);
      li.appendChild(detail);
      arch.appendChild(li);
    });

    var highlights = document.getElementById('modal-highlights');
    clearEl(highlights);
    (p.highlights || []).forEach(function (item) {
      var li = document.createElement('li');
      li.textContent = item;
      highlights.appendChild(li);
    });

    var tech = document.getElementById('modal-tech');
    clearEl(tech);
    (p.tech || []).forEach(function (item) {
      var li = document.createElement('li');
      li.className = 'tag';
      li.textContent = item;
      tech.appendChild(li);
    });

    var waBtn = document.getElementById('modal-whatsapp');
    if (waBtn) {
      var msg = 'Hi Umesh, I saw your "' + p.title + '" case study on your portfolio and would love to discuss it.';
      waBtn.href = 'https://wa.me/917674062202?text=' + encodeURIComponent(msg);
    }

    var body = document.getElementById('modal-body');
    if (body) body.scrollTop = 0;

    modal.showModal();
  }

  document.querySelectorAll('[data-open-project]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openProjectModal(btn.getAttribute('data-open-project'));
    });
  });

  if (modal) {
    if (modalClose) {
      modalClose.addEventListener('click', function () {
        modal.close();
      });
    }

    if (modalContactLink) {
      modalContactLink.addEventListener('click', function () {
        modal.close();
      });
    }

    // Light-dismiss fallback for browsers without closedBy support (e.g. Safari)
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      var pressedOutside = false;
      var isOutside = function (e) {
        var r = modal.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      modal.addEventListener('pointerdown', function (e) {
        pressedOutside = isOutside(e);
      });
      modal.addEventListener('pointerup', function (e) {
        if (pressedOutside && isOutside(e)) modal.close();
      });
    }
  }

  /* ------------------------------------------------------------------------
     9. Copy-to-Clipboard with Live Toast Feedback
     ------------------------------------------------------------------------ */
  var toast = document.getElementById('toast');
  var toastTimer;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove('is-shown');
    }, 2400);
  }

  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var value = btn.getAttribute('data-copy');
      var label = btn.getAttribute('data-copy-label') || 'Value';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(function () {
          showToast(label + ' copied: ' + value);
        }).catch(function () {
          showToast('Copy manually: ' + value);
        });
      } else {
        showToast('Copy manually: ' + value);
      }
    });
  });
})();
