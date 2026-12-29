(() => {
  document.documentElement.classList.add('js-anim-ready');
  const canHover = window.matchMedia('(hover: hover)').matches;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function animateTitle() {
    const h1 = document.querySelector('main h1');
    if (!h1 || h1.dataset.titleAnimated) return;
    h1.dataset.titleAnimated = '1';
    h1.classList.add('title-reveal');
  }

  function resetBentoInline(el) {
    if (!el.classList || !el.classList.contains('bento-seq')) return;
    el.querySelectorAll('.bento-card-1, .bento-card-2, .bento-card-3, .bento-card-4').forEach((card) => {
      card.style.animation = '';
      card.style.opacity = '';
      card.style.transform = '';
      card.style.willChange = '';
    });
  }

  function ensureVisibleInView() {
    const els = document.querySelectorAll('.title-reveal-on-scroll, .bento-seq');
    els.forEach((el) => {
      if (el.classList.contains('is-visible')) return;
      const r = el.getBoundingClientRect();
      const inView = r.bottom > 0 && r.top < window.innerHeight;
      if (inView) {
        resetBentoInline(el);
        el.classList.add('is-visible');
      }
    });
  }

  function initScrollReveal() {
    const titles = document.querySelectorAll('.title-reveal-on-scroll');
    const items = document.querySelectorAll('.reveal, .bento-seq');
    if (!titles.length && !items.length) return;
    if (reduceMotion) {
      document.querySelectorAll('.title-reveal-on-scroll, .reveal, .bento-seq').forEach((el) => el.classList.add('is-visible'));
      return;
    }
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.title-reveal-on-scroll, .reveal, .bento-seq').forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const itemIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          resetBentoInline(entry.target);
          entry.target.classList.add('is-visible');
        } else {
          entry.target.classList.remove('is-visible');
          resetBentoInline(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    const titleIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
        } else {
          entry.target.classList.remove('is-visible');
        }
      });
    }, { threshold: 0.05, rootMargin: '0px' });

    items.forEach((el) => itemIO.observe(el));
    titles.forEach((el) => titleIO.observe(el));

    ensureVisibleInView();
    window.addEventListener('load', ensureVisibleInView, { once: true });
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ensureVisibleInView();
        ticking = false;
      });
    }, { passive: true });
  }

  animateTitle();
  function initGiantWheel() {
    const wheel = document.getElementById('giantWheel');
    const prev = document.getElementById('wheelPrev');
    const next = document.getElementById('wheelNext');
    const dots = Array.from(document.querySelectorAll('.wheel-dot[data-step]'));
    const items = Array.from(document.querySelectorAll('.wheel-item[data-step]'));
    if (!wheel || !prev || !next || !dots.length || !items.length) return;

    let index = 0;
    const total = items.length;

    function render() {
      const wheelRot = -index * 90;
      wheel.style.transform = 'translateX(-50%) rotate(' + wheelRot + 'deg)';
      items.forEach((item, i) => {
        const pos = Number(item.dataset.pos || item.style.getPropertyValue('--pos').replace('deg','') || 0);
        const card = item.querySelector('.wheel-card');
        item.classList.toggle('is-active', i === index);
        if (card) card.style.transform = 'translate(-50%, -100%) rotate(' + (-(pos + wheelRot)) + 'deg)';
      });
      dots.forEach((dot, i) => {
        const active = i === index;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-current', active ? 'true' : 'false');
      });
    }

    function goTo(i) {
      index = (i % total + total) % total;
      render();
    }

    prev.addEventListener('click', () => goTo(index - 1));
    next.addEventListener('click', () => goTo(index + 1));
    dots.forEach((dot) => dot.addEventListener('click', () => goTo(Number(dot.dataset.step) || 0)));
    items.forEach((item) => item.addEventListener('click', () => goTo(Number(item.dataset.step) || 0)));

    render();
  }

  function initBentoUnfold() {
    const grid = document.querySelector('.bento-seq');
    if (!grid) return;
    const cards = Array.from(grid.querySelectorAll('.bento-card-1, .bento-card-2, .bento-card-3, .bento-card-4'));
    cards.forEach((card) => {
      card.addEventListener('animationend', () => {
        if (!grid.classList.contains('is-visible')) return;
        card.style.animation = 'none';
        card.style.opacity = '1';
        card.style.transform = 'none';
        card.style.willChange = 'auto';
      });
    });
  }

  function initBentoSpotlight() {
    if (reduceMotion) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    document.querySelectorAll('.bento-spotlight').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--spot-x', (e.clientX - r.left) + 'px');
        card.style.setProperty('--spot-y', (e.clientY - r.top) + 'px');
      });
      card.addEventListener('pointerleave', () => {
        card.style.removeProperty('--spot-x');
        card.style.removeProperty('--spot-y');
      });
    });
  }

  function initSmoothAnchors() {
    if (reduceMotion) return;
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        if (!id || id === '#') return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        history.pushState(null, '', id);
      });
    });
  }

  initScrollReveal();
  initBentoUnfold();
  initBentoSpotlight();
  initSmoothAnchors();
  initGiantWheel();

  let active = null;

  function setVars(card, e) {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mouse-x', (e.clientX - r.left) + 'px');
    card.style.setProperty('--mouse-y', (e.clientY - r.top) + 'px');
  }

  function clearVars(card) {
    card.style.removeProperty('--mouse-x');
    card.style.removeProperty('--mouse-y');
  }

  function spawnWave(card, e) {
    const waves = card.querySelectorAll('.wave-sweep');
    if (waves.length >= 4) waves[0].remove();
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const maxDist = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y));
    const size = maxDist * 2.2;
    const wave = document.createElement('span');
    wave.className = 'wave-sweep';
    wave.style.left = x + 'px';
    wave.style.top = y + 'px';
    wave.style.width = size + 'px';
    wave.style.height = size + 'px';
    card.appendChild(wave);
    wave.addEventListener('animationend', () => wave.remove(), { once: true });
  }

  if (!reduceMotion) {
    const cards = document.querySelectorAll('.surface');

    cards.forEach((card) => {
      card.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
        setVars(card, e);
        spawnWave(card, e);
      });
    });

    if (canHover) {
      cards.forEach((card) => {
        card.addEventListener('mouseenter', (e) => {
          if (active && active !== card) clearVars(active);
          active = card;
          setVars(card, e);
          spawnWave(card, e);
        });
      });

      document.addEventListener('pointermove', (e) => {
        const card = e.target.closest('.surface');
        if (active && active !== card) {
          clearVars(active);
          active = null;
        }
        if (!card) {
          if (active) {
            clearVars(active);
            active = null;
          }
          return;
        }
        active = card;
        setVars(card, e);
      }, { passive: true });

      document.addEventListener('pointerleave', () => {
        if (!active) return;
        clearVars(active);
        active = null;
      });
    }
  }
})();
