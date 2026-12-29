(() => {
  const canHover = window.matchMedia('(hover: hover)').matches;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function animateTitle() {
    const h1 = document.querySelector('main h1');
    if (!h1 || h1.dataset.titleAnimated) return;
    h1.dataset.titleAnimated = '1';
    h1.classList.add('title-reveal');
  }

  animateTitle();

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
