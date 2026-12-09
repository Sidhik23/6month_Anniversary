/* ==========================================================================
   js/transitions.js — Page Transitions, Navigation, Ambient Particles &
   Interactive Page Controllers (Home, Story, Celebration, Gallery, Promises)
   ========================================================================== */

(function () {
  const LIGHTS_KEY = 'celebration_lights_on';
  const WISHES_KEY = 'botsoo_khedu_6m_wishes_v1';
  const ANNIVERSARY_START = new Date('2026-06-12T00:00:00+05:30');

  /* ------------------------------------------------------------------------
     1. Smooth Page Transitions
     ------------------------------------------------------------------------ */
  function initPageTransitions() {
    requestAnimationFrame(() => {
      document.body.classList.add('is-ready');
      document.body.classList.remove('is-leaving');
    });

    window.addEventListener('pageshow', (event) => {
      if (event.persisted) {
        document.body.classList.remove('is-leaving');
        document.body.classList.add('is-ready');
      }
    });

    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]');
      if (!link) return;

      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        link.target === '_blank' ||
        link.hasAttribute('download')
      ) {
        return;
      }

      const rawHref = link.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
        return;
      }

      const targetUrl = new URL(link.href, window.location.href);
      if (targetUrl.origin !== window.location.origin) return;
      if (targetUrl.pathname === window.location.pathname && targetUrl.hash) return;
      if (!targetUrl.pathname.endsWith('.html') && targetUrl.pathname !== '/') return;

      event.preventDefault();

      if (window.AlfaazAudio && typeof window.AlfaazAudio.saveState === 'function') {
        window.AlfaazAudio.saveState();
      }

      document.body.classList.add('is-leaving');
      window.setTimeout(() => {
        window.location.href = targetUrl.href;
      }, 300);
    });
  }

  /* ------------------------------------------------------------------------
     2. Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  function initMobileDrawer() {
    const toggleBtn = document.querySelector('[data-menu-toggle]');
    const closeBtn = document.querySelector('[data-drawer-close]');
    const drawer = document.querySelector('[data-mobile-drawer]');
    const backdrop = document.querySelector('[data-drawer-backdrop]');

    if (!toggleBtn || !drawer || !backdrop) return;

    function setOpen(open) {
      drawer.classList.toggle('is-open', open);
      backdrop.classList.toggle('is-open', open);
      toggleBtn.setAttribute('aria-expanded', String(open));
      drawer.setAttribute('aria-hidden', String(!open));
      document.body.style.overflow = open ? 'hidden' : '';
    }

    toggleBtn.addEventListener('click', () => setOpen(true));
    if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));
    backdrop.addEventListener('click', () => setOpen(false));

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setOpen(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
        setOpen(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. Global Lights-On Ambient Mode
     ------------------------------------------------------------------------ */
  function syncLightsUI(isOn) {
    document.body.classList.toggle('lights-on', isOn);
    document.querySelectorAll('[data-lights-toggle]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(isOn));
      const label = btn.querySelector('[data-lights-text]');
      if (label) {
        label.textContent = isOn ? 'Lights Glowing ✨' : 'Lights On ✨';
      }
    });
  }

  function initLightsToggle() {
    const saved = sessionStorage.getItem(LIGHTS_KEY) === 'true';
    syncLightsUI(saved);

    document.querySelectorAll('[data-lights-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = !document.body.classList.contains('lights-on');
        sessionStorage.setItem(LIGHTS_KEY, String(next));
        syncLightsUI(next);

        if (next && window.AlfaazAudio) {
          window.AlfaazAudio.play();
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. Graceful Missing-Image Fallback
     ------------------------------------------------------------------------ */
  function initImageFallbacks() {
    document.querySelectorAll('.photo-frame img').forEach((img) => {
      const frame = img.closest('.photo-frame');
      if (!frame) return;

      const markMissing = () => frame.classList.add('is-missing');
      const markReady = () => frame.classList.remove('is-missing');

      img.addEventListener('error', markMissing);
      img.addEventListener('load', markReady);

      if (img.complete) {
        if (img.naturalWidth === 0) {
          markMissing();
        } else {
          markReady();
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. Ambient Floating Golden Particles Canvas
     ------------------------------------------------------------------------ */
  function initAmbientCanvas() {
    const canvas = document.getElementById('ambient-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const particles = [];
    const count = prefersReduced ? 12 : 34;

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }

    function createParticle() {
      return {
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 2 + 0.8,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -(Math.random() * 0.35 + 0.12),
        alpha: Math.random() * 0.55 + 0.2,
        phase: Math.random() * Math.PI * 2,
      };
    }

    resize();
    for (let i = 0; i < count; i += 1) {
      particles.push(createParticle());
    }

    window.addEventListener('resize', resize);

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const lightsOn = document.body.classList.contains('lights-on');

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.phase += 0.02;

        if (p.y < -10) {
          p.y = canvas.height + 10;
          p.x = Math.random() * canvas.width;
        }
        if (p.x < -10) p.x = canvas.width + 10;
        if (p.x > canvas.width + 10) p.x = -10;

        const twinkle = (Math.sin(p.phase) + 1) * 0.25;
        const alpha = Math.min(0.9, p.alpha + twinkle + (lightsOn ? 0.18 : 0));
        const radius = lightsOn ? p.r * 1.25 : p.r;

        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245, 208, 97, ${alpha.toFixed(2)})`;
        ctx.fill();
      }

      if (!prefersReduced) {
        requestAnimationFrame(draw);
      }
    }

    draw();
  }

  /* ------------------------------------------------------------------------
     6. Scroll Reveal Observer
     ------------------------------------------------------------------------ */
  function initScrollReveal() {
    const items = document.querySelectorAll('.reveal');
    if (!items.length) return;

    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    items.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------------------
     7. Home Page Live 6-Month Counter
     ------------------------------------------------------------------------ */
  function initCounter() {
    const root = document.querySelector('[data-counter-root]');
    if (!root) return;

    const monthsEl = root.querySelector('[data-count="months"]');
    const daysEl = root.querySelector('[data-count="days"]');
    const hoursEl = root.querySelector('[data-count="hours"]');
    const minsEl = root.querySelector('[data-count="minutes"]');
    const secsEl = root.querySelector('[data-count="seconds"]');

    function pad(n) {
      return String(Math.max(0, n)).padStart(2, '0');
    }

    function update() {
      const now = new Date();
      if (now <= ANNIVERSARY_START) {
        monthsEl.textContent = '06';
        daysEl.textContent = '00';
        hoursEl.textContent = '00';
        minsEl.textContent = '00';
        secsEl.textContent = '00';
        return;
      }

      let months =
        (now.getFullYear() - ANNIVERSARY_START.getFullYear()) * 12 +
        (now.getMonth() - ANNIVERSARY_START.getMonth());

      const anchor = new Date(ANNIVERSARY_START.getTime());
      anchor.setMonth(anchor.getMonth() + months);

      if (anchor > now) {
        months -= 1;
        anchor.setMonth(anchor.getMonth() - 1);
      }

      const diffMs = now - anchor;
      const totalSeconds = Math.floor(diffMs / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      monthsEl.textContent = pad(months);
      daysEl.textContent = pad(days);
      hoursEl.textContent = pad(hours);
      minsEl.textContent = pad(minutes);
      secsEl.textContent = pad(seconds);
    }

    update();
    window.setInterval(update, 1000);
  }

  /* ------------------------------------------------------------------------
     8. Story Page Envelope Unseal
     ------------------------------------------------------------------------ */
  function initStoryEnvelope() {
    const card = document.querySelector('[data-envelope-card]');
    const btn = document.querySelector('[data-envelope-toggle]');
    if (!card || !btn) return;

    btn.addEventListener('click', () => {
      const isOpen = card.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(isOpen));
      const label = document.querySelector('[data-envelope-hint]');
      if (label) {
        label.textContent = isOpen
          ? 'Sealed with love from June to forever'
          : 'Tap the wax seal to open Botsoo’s June letter';
      }
    });
  }

  /* ------------------------------------------------------------------------
     9. Celebration Page: Lights Dimmer, Candles, Cake Cutting & Sparks
     ------------------------------------------------------------------------ */
  function initCelebrationPage() {
    const stage = document.getElementById('celebration-stage');
    if (!stage) return;

    const arena = document.getElementById('cake-arena');
    const candles = Array.from(document.querySelectorAll('.candle'));
    const lightBtn = document.querySelector('[data-light-candles]');
    const cutBtn = document.querySelector('[data-cut-cake]');
    const resetBtn = document.querySelector('[data-reset-cake]');
    const hintEl = document.getElementById('cake-status-hint');
    const toastEl = document.getElementById('toast-reveal');
    const dimmer = document.querySelector('[data-dimmer]');
    const veil = document.querySelector('.ambient-warm-veil');
    const sparkCanvas = document.getElementById('celebration-canvas');

    let isCut = false;

    if (dimmer && veil) {
      dimmer.addEventListener('input', () => {
        const value = Number(dimmer.value) / 100;
        if (value > 0.25) {
          sessionStorage.setItem(LIGHTS_KEY, 'true');
          syncLightsUI(true);
        } else {
          sessionStorage.setItem(LIGHTS_KEY, 'false');
          syncLightsUI(false);
        }
        veil.style.opacity = String(value);
      });
    }

    function updateCandleStatus() {
      const litCount = candles.filter((c) => c.classList.contains('is-lit')).length;
      arena.classList.toggle('candles-lit', litCount > 0);

      if (isCut) return;

      if (litCount === 0) {
        hintEl.textContent = 'Step 1: Tap “Light All Candles” (or tap each candle) to begin.';
      } else if (litCount < candles.length) {
        hintEl.textContent = `${litCount} of ${candles.length} candles glowing — light the rest or cut the cake!`;
      } else {
        hintEl.textContent = 'All 6 candles are glowing! Make a wish and tap “Cut the Cake”.';
      }
    }

    function lightAllCandles() {
      candles.forEach((candle, idx) => {
        window.setTimeout(() => {
          candle.classList.add('is-lit');
          candle.setAttribute('aria-pressed', 'true');
          updateCandleStatus();
        }, idx * 110);
      });

      if (!document.body.classList.contains('lights-on')) {
        sessionStorage.setItem(LIGHTS_KEY, 'true');
        syncLightsUI(true);
      }
    }

    candles.forEach((candle) => {
      candle.addEventListener('click', (e) => {
        e.stopPropagation();
        candle.classList.toggle('is-lit');
        const lit = candle.classList.contains('is-lit');
        candle.setAttribute('aria-pressed', String(lit));
        updateCandleStatus();
      });
    });

    function launchSparks() {
      if (!sparkCanvas) return;
      const ctx = sparkCanvas.getContext('2d');
      if (!ctx) return;

      sparkCanvas.width = window.innerWidth;
      sparkCanvas.height = window.innerHeight;

      const colors = ['#F5D061', '#FBBF24', '#FEF3C7', '#D97706', '#991B1B'];
      const sparks = [];
      const originX = sparkCanvas.width / 2;
      const originY = sparkCanvas.height * 0.48;

      for (let i = 0; i < 110; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 8 + 2.5;
        sparks.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 3.5,
          size: Math.random() * 5 + 3,
          color: colors[i % colors.length],
          life: 1,
          decay: Math.random() * 0.012 + 0.008,
          rotation: Math.random() * Math.PI,
        });
      }

      function animate() {
        ctx.clearRect(0, 0, sparkCanvas.width, sparkCanvas.height);
        let alive = false;

        for (const s of sparks) {
          if (s.life <= 0) continue;
          alive = true;
          s.x += s.vx;
          s.y += s.vy;
          s.vy += 0.16;
          s.vx *= 0.99;
          s.life -= s.decay;
          s.rotation += 0.08;

          ctx.save();
          ctx.globalAlpha = Math.max(0, s.life);
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rotation);
          ctx.fillStyle = s.color;
          ctx.fillRect(-s.size / 2, -s.size / 2, s.size, s.size * 0.65);
          ctx.restore();
        }

        if (alive) {
          requestAnimationFrame(animate);
        } else {
          ctx.clearRect(0, 0, sparkCanvas.width, sparkCanvas.height);
        }
      }

      animate();
    }

    function cutCake() {
      if (isCut) return;

      // Ensure candles are lit first if user jumps straight to Cut Cake
      const litCount = candles.filter((c) => c.classList.contains('is-lit')).length;
      if (litCount === 0) {
        lightAllCandles();
      }

      isCut = true;
      arena.classList.add('is-cutting');
      hintEl.textContent = 'Slicing our 6-month celebration cake...';

      window.setTimeout(() => {
        arena.classList.add('is-cut');
        launchSparks();
        hintEl.textContent = 'Cheers to 6 beautiful months of Botsoo & Khedu! ✨';
        if (toastEl) {
          toastEl.classList.add('is-visible');
        }
        if (resetBtn) {
          resetBtn.hidden = false;
        }
      }, 450);
    }

    function resetCake() {
      isCut = false;
      arena.classList.remove('is-cutting', 'is-cut');
      candles.forEach((c) => {
        c.classList.remove('is-lit');
        c.setAttribute('aria-pressed', 'false');
      });
      if (toastEl) toastEl.classList.remove('is-visible');
      if (resetBtn) resetBtn.hidden = true;
      updateCandleStatus();
    }

    if (lightBtn) lightBtn.addEventListener('click', lightAllCandles);
    if (cutBtn) cutBtn.addEventListener('click', cutCake);
    if (resetBtn) resetBtn.addEventListener('click', resetCake);

    const cakeWrapper = document.getElementById('cake-wrapper');
    if (cakeWrapper) {
      cakeWrapper.addEventListener('click', () => {
        const litCount = candles.filter((c) => c.classList.contains('is-lit')).length;
        if (litCount === 0) {
          lightAllCandles();
        } else if (!isCut) {
          cutCake();
        }
      });
    }

    updateCandleStatus();
  }

  /* ------------------------------------------------------------------------
     10. Gallery Page: Category Filters & Lightbox Modal
     ------------------------------------------------------------------------ */
  function initGalleryPage() {
    const grid = document.querySelector('[data-gallery-grid]');
    const filterBtns = Array.from(document.querySelectorAll('[data-filter]'));
    const cards = Array.from(document.querySelectorAll('.gallery-card'));
    const lightbox = document.getElementById('lightbox');

    if (!grid || !cards.length) return;

    let activeFilter = 'all';
    let currentIndex = 0;

    function getVisibleCards() {
      return cards.filter((card) => !card.classList.contains('is-hidden'));
    }

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.getAttribute('data-filter') || 'all';
        filterBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });

        cards.forEach((card) => {
          const cats = (card.getAttribute('data-categories') || '').split(/\s+/);
          const match = activeFilter === 'all' || cats.includes(activeFilter);
          card.classList.toggle('is-hidden', !match);
        });
      });
    });

    if (!lightbox) return;

    const lbFrame = lightbox.querySelector('.lightbox-media');
    const lbImg = lightbox.querySelector('[data-lightbox-img]');
    const lbPlaceholderFile = lightbox.querySelector('[data-lightbox-file]');
    const lbPlaceholderTitle = lightbox.querySelector('[data-lightbox-placeholder-title]');
    const lbTag = lightbox.querySelector('[data-lightbox-tag]');
    const lbTitle = lightbox.querySelector('[data-lightbox-title]');
    const lbDesc = lightbox.querySelector('[data-lightbox-desc]');
    const lbCount = lightbox.querySelector('[data-lightbox-count]');
    const closeBtn = lightbox.querySelector('[data-lightbox-close]');
    const prevBtn = lightbox.querySelector('[data-lightbox-prev]');
    const nextBtn = lightbox.querySelector('[data-lightbox-next]');

    function renderLightbox(index) {
      const visible = getVisibleCards();
      if (!visible.length) return;

      currentIndex = (index + visible.length) % visible.length;
      const card = visible[currentIndex];
      const src = card.getAttribute('data-src') || '';
      const title = card.getAttribute('data-title') || '';
      const desc = card.getAttribute('data-desc') || '';
      const tag = card.getAttribute('data-tag') || '';

      lbFrame.classList.remove('is-missing');
      lbImg.src = src;
      lbImg.alt = title;
      if (lbPlaceholderFile) lbPlaceholderFile.textContent = src;
      if (lbPlaceholderTitle) lbPlaceholderTitle.textContent = title;
      if (lbTag) lbTag.textContent = tag;
      if (lbTitle) lbTitle.textContent = title;
      if (lbDesc) lbDesc.textContent = desc;
      if (lbCount) lbCount.textContent = `${currentIndex + 1} / ${visible.length}`;
    }

    function openLightbox(card) {
      const visible = getVisibleCards();
      const idx = visible.indexOf(card);
      renderLightbox(idx >= 0 ? idx : 0);
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    function closeLightbox() {
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    lbImg.addEventListener('error', () => lbFrame.classList.add('is-missing'));
    lbImg.addEventListener('load', () => lbFrame.classList.remove('is-missing'));

    cards.forEach((card) => {
      card.addEventListener('click', () => openLightbox(card));
    });

    if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
    if (prevBtn) prevBtn.addEventListener('click', () => renderLightbox(currentIndex - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => renderLightbox(currentIndex + 1));

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') renderLightbox(currentIndex - 1);
      if (e.key === 'ArrowRight') renderLightbox(currentIndex + 1);
    });

    // Touch swipe support on mobile
    let touchStartX = 0;
    lightbox.addEventListener(
      'touchstart',
      (e) => {
        touchStartX = e.changedTouches[0].clientX;
      },
      { passive: true }
    );
    lightbox.addEventListener(
      'touchend',
      (e) => {
        const deltaX = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(deltaX) > 45) {
          renderLightbox(deltaX > 0 ? currentIndex - 1 : currentIndex + 1);
        }
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     11. Promises Page: Wax-Seal Reveal & Interactive Wish Jar
     ------------------------------------------------------------------------ */
  function initPromisesPage() {
    const promiseCards = Array.from(document.querySelectorAll('.promise-card'));
    const revealAllBtn = document.querySelector('[data-reveal-all-promises]');

    if (promiseCards.length) {
      promiseCards.forEach((card) => {
        card.addEventListener('click', () => {
          const revealed = card.classList.toggle('is-revealed');
          card.setAttribute('aria-expanded', String(revealed));
          const seal = card.querySelector('.promise-seal');
          if (seal) seal.textContent = revealed ? 'Unsealed ♥' : 'Tap to Unseal';
        });
      });

      if (revealAllBtn) {
        revealAllBtn.addEventListener('click', () => {
          const allOpen = promiseCards.every((c) => c.classList.contains('is-revealed'));
          promiseCards.forEach((card) => {
            card.classList.toggle('is-revealed', !allOpen);
            card.setAttribute('aria-expanded', String(!allOpen));
            const seal = card.querySelector('.promise-seal');
            if (seal) seal.textContent = !allOpen ? 'Unsealed ♥' : 'Tap to Unseal';
          });
          revealAllBtn.textContent = !allOpen ? 'Seal Promises Back' : 'Unseal All Promises ✨';
        });
      }
    }

    const wishForm = document.querySelector('[data-wish-form]');
    const wishInput = document.querySelector('[data-wish-input]');
    const wishList = document.querySelector('[data-wish-list]');

    if (!wishForm || !wishInput || !wishList) return;

    const starterWishes = [
      {
        text: 'More temple mornings, quiet hand-holds, and unhurried evenings where time forgets to rush us.',
        author: 'From Botsoo • 6-Month Wish',
      },
      {
        text: 'That every 12th of the month finds us smiling even brighter than 12 June when we chose "us".',
        author: 'For Khedu • Always',
      },
    ];

    function loadWishes() {
      try {
        const raw = localStorage.getItem(WISHES_KEY);
        if (!raw) return starterWishes;
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) && parsed.length ? parsed : starterWishes;
      } catch (_err) {
        return starterWishes;
      }
    }

    function saveWishes(wishes) {
      try {
        localStorage.setItem(WISHES_KEY, JSON.stringify(wishes));
      } catch (_err) {
        // Ignore storage quota errors gracefully
      }
    }

    function renderWishes(wishes) {
      wishList.innerHTML = '';
      wishes.forEach((item) => {
        const note = document.createElement('div');
        note.className = 'wish-note';

        const icon = document.createElement('span');
        icon.className = 'wish-note-icon';
        icon.textContent = '✦';

        const body = document.createElement('div');
        const p = document.createElement('p');
        p.textContent = item.text;
        const small = document.createElement('small');
        small.textContent = item.author;

        body.appendChild(p);
        body.appendChild(small);
        note.appendChild(icon);
        note.appendChild(body);
        wishList.appendChild(note);
      });
    }

    let wishes = loadWishes();
    renderWishes(wishes);

    wishForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = wishInput.value.trim();
      if (!text) return;

      wishes = [
        {
          text,
          author: `Added on ${new Date().toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}`,
        },
        ...wishes,
      ];
      saveWishes(wishes);
      renderWishes(wishes);
      wishInput.value = '';
    });
  }

  /* ------------------------------------------------------------------------
     Boot All Modules
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    initPageTransitions();
    initMobileDrawer();
    initLightsToggle();
    initImageFallbacks();
    initAmbientCanvas();
    initScrollReveal();
    initCounter();
    initStoryEnvelope();
    initCelebrationPage();
    initGalleryPage();
    initPromisesPage();
  });
})();
