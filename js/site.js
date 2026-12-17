// Menu des petits écrans.

const toggle = document.querySelector('.menu-button');
const menu = document.getElementById('menu');

function setMenu(open) {
  menu.classList.toggle('is-open', open);
  document.documentElement.classList.toggle('menu-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? toggle.dataset.close : toggle.dataset.open;
}

if (toggle && menu) {
  toggle.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  menu.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.classList.contains('is-open')) {
      setMenu(false);
      toggle.focus();
    }
  });
  window.matchMedia('(min-width: 1100px)').addEventListener('change', () => setMenu(false));
}

// Filet doré de progression en haut de page.
const bar = document.querySelector('.progress');
const top = document.querySelector('.topbar');
if (bar) {
  let waiting = false;
  const paint = () => {
    waiting = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty('--p', max > 0 ? Math.min(1, scrollY / max).toFixed(4) : '0');
    if (top) top.classList.toggle('is-glass', scrollY > 8);
  };
  addEventListener('scroll', () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(paint);
  }, { passive: true });
  addEventListener('resize', paint);
  paint();
}

// Apparition douce des blocs quand ils entrent à l'écran (le contenu reste visible sans ce script).
const SHOWN = [
  '.band .heading', '.band .grid-two > div', '.band .split > div', '.band .index > div', '.band .stack > div',
  '.domains li', '.rows a', '.category > h2', '.faq details', '.path li', '.compare', '.portrait-card',
  '.domain-hero > *', '.contact-layout > *', '.stop:not(.stop--entrance) .stop__panel',
].join(',');

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const watcher = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const element = entry.target;
      element.classList.add('is-in');
      watcher.unobserve(element);
      // Une fois apparu, l'élément retrouve son comportement normal (survol, etc.).
      setTimeout(() => element.classList.remove('rv', 'is-in'), 1600);
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  const counts = new Map();
  for (const element of document.querySelectorAll(SHOWN)) {
    const rank = counts.get(element.parentElement) || 0;
    counts.set(element.parentElement, rank + 1);
    element.style.setProperty('--i', Math.min(rank, 5));
    element.classList.add('rv');
    watcher.observe(element);
  }
}
