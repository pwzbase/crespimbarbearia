/* Crespim Barbearia — menu */
(() => {
  'use strict';

  const body = document.body;

  /* ---------- Footer year ---------- */
  const footerYear = document.getElementById('footerYear');
  if (footerYear) footerYear.textContent = new Date().getFullYear();

  /* ---------- Hero video autoplay fallback ---------- */
  // Muted + playsinline videos normally autoplay, but iOS Safari in Low Power
  // Mode (and some data-saver browsers) block it and show a play button.
  // We can't override that policy, but we can resume on the first user gesture
  // so any tap/scroll/click anywhere starts the video — no need to aim at it.
  const heroVideo = document.querySelector('.hero__video');
  if (heroVideo) {
    const tryPlay = () => {
      heroVideo.muted = true; // some browsers require the property, not just the attribute
      const p = heroVideo.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    };

    const resumeOnGesture = () => {
      tryPlay();
      // If it's actually playing now, stop listening.
      if (!heroVideo.paused) removeGestureListeners();
    };
    const gestureEvents = ['pointerdown', 'touchstart', 'scroll', 'keydown'];
    const removeGestureListeners = () => {
      gestureEvents.forEach((ev) =>
        window.removeEventListener(ev, resumeOnGesture));
    };

    tryPlay();
    gestureEvents.forEach((ev) =>
      window.addEventListener(ev, resumeOnGesture, { passive: true }));
    // Stop trying once it begins playing on its own.
    heroVideo.addEventListener('playing', removeGestureListeners, { once: true });
  }

  /* ---------- Reveal on scroll ---------- */
  // Two opt-in behaviours on top of the default per-element reveal:
  //  • [data-reveal-group]  → every [data-reveal] inside reveals together,
  //    as soon as the group starts entering (no card-by-card lag). Used for
  //    the subscription cards.
  //  • [data-reveal-eager]  → reveals the moment its top edge enters, instead
  //    of waiting for 15% of a tall block to show. Used for the location card.
  const revealEls = document.querySelectorAll('[data-reveal]');
  if (revealEls.length) {
    if ('IntersectionObserver' in window) {
      const handledElsewhere = new Set();

      // Groups: reveal the whole group at once when it begins to enter.
      const groups = document.querySelectorAll('[data-reveal-group]');
      if (groups.length) {
        const revealGroup = (group) => {
          if (group.matches('[data-reveal]')) group.classList.add('is-visible');
          group.querySelectorAll('[data-reveal]')
            .forEach((el) => el.classList.add('is-visible'));
        };
        const groupIO = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            revealGroup(entry.target);
            groupIO.unobserve(entry.target);
          });
        }, { rootMargin: '0px 0px -10% 0px', threshold: 0 });
        groups.forEach((group) => {
          if (group.matches('[data-reveal]')) handledElsewhere.add(group);
          group.querySelectorAll('[data-reveal]')
            .forEach((el) => handledElsewhere.add(el));
          groupIO.observe(group);
        });
      }

      // Eager singles: trigger as soon as any part enters (threshold 0).
      const eagerIO = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          eagerIO.unobserve(entry.target);
        });
      }, { rootMargin: '0px 0px -10% 0px', threshold: 0 });

      // Default: reveal once ~15% of the element is in view.
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -10% 0px', threshold: 0.15 });

      revealEls.forEach((el) => {
        if (handledElsewhere.has(el)) return;       // a group owns it
        if (el.hasAttribute('data-reveal-eager')) { eagerIO.observe(el); return; }
        io.observe(el);
      });
    } else {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    }
  }

  /* ---------- Services photo slideshow ---------- */
  document.querySelectorAll('[data-slideshow]').forEach((show) => {
    const slides = Array.from(show.querySelectorAll('.pricelist__slide'));
    if (slides.length < 2) return;

    const interval = parseInt(show.dataset.interval, 10) || 5000;
    const FADE = 2400; // keep in sync with .pricelist__slide transition
    let current = 0;
    let z = 1;

    slides[current].style.zIndex = String(z);

    setInterval(() => {
      const prev = current;
      current = (current + 1) % slides.length;
      z += 1;

      // Bring the incoming slide on top and fade it in over the (still opaque) current one.
      const next = slides[current];
      next.style.zIndex = String(z);
      next.classList.add('is-active');

      // Once the new slide is fully visible, hide the previous one underneath (no visible flicker).
      window.setTimeout(() => {
        slides[prev].classList.remove('is-active');
      }, FADE);
    }, interval);
  });

  /* ---------- About: reveal phrase word-by-word, then count numbers ---------- */
  const statement = document.querySelector('.about__statement');
  const counters = Array.from(document.querySelectorAll('[data-count-to]'));

  if (statement || counters.length) {
    const reduceMotion = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const COUNT_DELAY = 150;  // small gap so the phrase leads, then numbers grow

    const setCountersFinal = () => {
      counters.forEach((el) => {
        el.textContent = `${el.dataset.countTo}${el.dataset.suffix || ''}`;
      });
    };

    const animateCount = (el) => {
      const target = parseInt(el.dataset.countTo, 10) || 0;
      const suffix = el.dataset.suffix || '';
      const duration = 1600;
      const start = performance.now();
      const ease = (t) => 1 - Math.pow(1 - t, 3); // easeOutCubic — smooth deceleration

      const tick = (now) => {
        const t = Math.min((now - start) / duration, 1);
        el.textContent = `${Math.round(ease(t) * target)}${suffix}`;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const startCounters = () => counters.forEach(animateCount);

    if (reduceMotion || !('IntersectionObserver' in window)) {
      if (statement) statement.classList.add('is-in');
      setCountersFinal();
    } else {
      const target = statement || counters[0];
      const io = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          obs.disconnect();
          // 1) Fade the whole phrase in at once.
          if (statement) statement.classList.add('is-in');
          // 2) Numbers start growing right after, almost together.
          setTimeout(startCounters, statement ? COUNT_DELAY : 0);
        });
      }, { threshold: 0.25, rootMargin: '0px 0px -10% 0px' });
      io.observe(target);
    }
  }

  /* ---------- Carousels: drag-to-scroll + edge-fade toggle ---------- */
  const initDragScroll = (track) => {
    const rail = track.parentElement;

    const updateEdgeFades = () => {
      if (!rail) return;
      const max = track.scrollWidth - track.clientWidth;
      const sl = track.scrollLeft;
      rail.classList.toggle('is-at-end', max > 0 && sl >= max - 1);
    };

    track.addEventListener('scroll', updateEdgeFades, { passive: true });
    window.addEventListener('resize', updateEdgeFades);
    updateEdgeFades();

    let isDown = false;
    let startX = 0;
    let startScroll = 0;
    let moved = 0;
    const DRAG_THRESHOLD = 6;

    const onPointerDown = (e) => {
      // ignore touch — let native momentum scrolling handle it
      if (e.pointerType === 'touch') return;
      // only main button (mouse) / pen
      if (e.button !== undefined && e.button !== 0) return;
      isDown = true;
      moved = 0;
      startX = e.clientX;
      startScroll = track.scrollLeft;
      track.classList.add('is-dragging');
      try { track.setPointerCapture(e.pointerId); } catch (_) {}
    };

    const onPointerMove = (e) => {
      if (!isDown) return;
      const dx = e.clientX - startX;
      moved = Math.max(moved, Math.abs(dx));
      track.scrollLeft = startScroll - dx;
    };

    const endDrag = (e) => {
      if (!isDown) return;
      isDown = false;
      track.classList.remove('is-dragging');
      try { track.releasePointerCapture(e.pointerId); } catch (_) {}
    };

    track.addEventListener('pointerdown', onPointerDown);
    track.addEventListener('pointermove', onPointerMove);
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
    track.addEventListener('pointerleave', endDrag);

    // Prevent click after a real drag
    track.addEventListener('click', (e) => {
      if (moved > DRAG_THRESHOLD) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    // Avoid native image drag-ghost interfering
    track.querySelectorAll('img').forEach((img) => {
      img.addEventListener('dragstart', (e) => e.preventDefault());
    });
  };

  document
    .querySelectorAll('[data-cuts-track], [data-team-track]')
    .forEach(initDragScroll);

  /* ---------- Menu overlay ---------- */
  const menuToggle = document.getElementById('menuToggle');
  const menuClose  = document.getElementById('menuClose');
  const menu       = document.getElementById('site-menu');

  let lastFocused = null;

  function openMenu(e) {
    if (!menu) return;
    lastFocused = document.activeElement;
    menu.classList.add('is-open');
    menu.setAttribute('aria-hidden', 'false');
    menuToggle.setAttribute('aria-expanded', 'true');
    body.classList.add('menu-open');
    const first = menu.querySelector('button, a');
    if (first) {
      if (e && e.detail > 0) {
        first.style.outline = 'none';
        first.addEventListener('blur', () => { first.style.outline = ''; }, { once: true });
      }
      first.focus({ preventScroll: true });
    }
  }

  function closeMenu() {
    if (!menu) return;
    menu.classList.remove('is-open');
    menu.setAttribute('aria-hidden', 'true');
    menuToggle.setAttribute('aria-expanded', 'false');
    body.classList.remove('menu-open');
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus({ preventScroll: true });
    }
  }

  if (menuToggle) menuToggle.addEventListener('click', openMenu);
  if (menuClose)  menuClose.addEventListener('click', closeMenu);

  // close on Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu && menu.classList.contains('is-open')) {
      closeMenu();
    }
  });

  // close when clicking a link inside the menu
  if (menu) {
    menu.addEventListener('click', (e) => {
      const a = e.target.closest('a');
      if (a) closeMenu();
    });
  }

  // simple focus trap
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || !menu || !menu.classList.contains('is-open')) return;
    const focusables = menu.querySelectorAll(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last  = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  /* ---------- Services page: accordion (ver mais) ---------- */
  const svcHeads = document.querySelectorAll('.svc-item__head');
  if (svcHeads.length) {
    svcHeads.forEach((head) => {
      const panel = document.getElementById(head.getAttribute('aria-controls'));
      const item = head.closest('.svc-item');
      if (!panel || !item) return;

      const openItem = () => {
        panel.hidden = false;
        // force reflow so the max-height transition starts from 0
        void panel.offsetHeight;
        item.classList.add('is-open');
        head.setAttribute('aria-expanded', 'true');
        panel.style.maxHeight = panel.scrollHeight + 'px';
      };

      const closeItem = () => {
        item.classList.remove('is-open');
        head.setAttribute('aria-expanded', 'false');
        panel.style.maxHeight = '0px';
        const onEnd = (e) => {
          if (e.propertyName !== 'max-height') return;
          panel.removeEventListener('transitionend', onEnd);
          if (!item.classList.contains('is-open')) panel.hidden = true;
        };
        panel.addEventListener('transitionend', onEnd);
      };

      head.addEventListener('click', () => {
        if (item.classList.contains('is-open')) closeItem();
        else openItem();
      });
    });
  }
})();
