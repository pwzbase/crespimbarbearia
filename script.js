(() => {
  'use strict';

  const body = document.body;

  const footerYear = document.getElementById('footerYear');
  if (footerYear) footerYear.textContent = new Date().getFullYear();

  const heroVideo = document.querySelector('.hero__video');
  if (heroVideo) {
    const tryPlay = () => {
      heroVideo.muted = true;
      const p = heroVideo.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    };

    const resumeOnGesture = () => {
      tryPlay();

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

    heroVideo.addEventListener('playing', removeGestureListeners, { once: true });
  }

  const revealEls = document.querySelectorAll('[data-reveal]');
  if (revealEls.length) {
    if ('IntersectionObserver' in window) {
      const handledElsewhere = new Set();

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

      const eagerIO = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          eagerIO.unobserve(entry.target);
        });
      }, { rootMargin: '0px 0px -10% 0px', threshold: 0 });

      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -10% 0px', threshold: 0.15 });

      revealEls.forEach((el) => {
        if (handledElsewhere.has(el)) return;
        if (el.hasAttribute('data-reveal-eager')) { eagerIO.observe(el); return; }
        io.observe(el);
      });
    } else {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    }
  }

  document.querySelectorAll('[data-slideshow]').forEach((show) => {
    const slides = Array.from(show.querySelectorAll('.pricelist__slide'));
    if (slides.length < 2) return;

    const interval = parseInt(show.dataset.interval, 10) || 5000;
    const FADE = 2400;
    let current = 0;
    let z = 1;

    slides[current].style.zIndex = String(z);

    setInterval(() => {
      const prev = current;
      current = (current + 1) % slides.length;
      z += 1;

      const next = slides[current];
      next.style.zIndex = String(z);
      next.classList.add('is-active');

      window.setTimeout(() => {
        slides[prev].classList.remove('is-active');
      }, FADE);
    }, interval);
  });

  const statement = document.querySelector('.about__statement');
  const counters = Array.from(document.querySelectorAll('[data-count-to]'));

  if (statement || counters.length) {
    const reduceMotion = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const COUNT_DELAY = 150;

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
      const ease = (t) => 1 - Math.pow(1 - t, 3);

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

          if (statement) statement.classList.add('is-in');

          setTimeout(startCounters, statement ? COUNT_DELAY : 0);
        });
      }, { threshold: 0.25, rootMargin: '0px 0px -10% 0px' });
      io.observe(target);
    }
  }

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

      if (e.pointerType === 'touch') return;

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

    track.addEventListener('click', (e) => {
      if (moved > DRAG_THRESHOLD) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    track.querySelectorAll('img').forEach((img) => {
      img.addEventListener('dragstart', (e) => e.preventDefault());
    });
  };

  document
    .querySelectorAll('[data-cuts-track], [data-team-track]')
    .forEach(initDragScroll);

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

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu && menu.classList.contains('is-open')) {
      closeMenu();
    }
  });

  if (menu) {
    menu.addEventListener('click', (e) => {
      const a = e.target.closest('a');
      if (a) closeMenu();
    });
  }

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

  const svcHeads = document.querySelectorAll('.svc-item__head');
  if (svcHeads.length) {
    svcHeads.forEach((head) => {
      const panel = document.getElementById(head.getAttribute('aria-controls'));
      const item = head.closest('.svc-item');
      if (!panel || !item) return;

      const openItem = () => {
        panel.hidden = false;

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
