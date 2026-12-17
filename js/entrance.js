// Entrée de l'accueil : le portrait et le grand nom s'effacent quand on descend dans la ville,
// et bougent légèrement avec le pointeur. Fonctionne aussi sans l'affichage en relief.

const root = document.querySelector('[data-universe]');
const layer = root && root.querySelector('.entrance');
const first = root && root.querySelector('[data-stop="entrance"]');

if (layer && first) {
  const stage = root.querySelector('.universe__stage');
  let waiting = false;

  const paint = () => {
    waiting = false;
    const height = first.offsetHeight || 1;
    const scrolled = stage.getBoundingClientRect().top - first.getBoundingClientRect().top;
    const gone = Math.min(1, Math.max(0, scrolled / (height * 0.8)));
    root.style.setProperty('--enter', (1 - gone).toFixed(3));
    layer.classList.toggle('is-gone', gone >= 1);
  };
  const schedule = () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(paint);
  };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  paint();

  const moving = matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)');
  if (moving.matches) {
    let pending = null;
    addEventListener('pointermove', (event) => {
      pending = event;
      if (waiting) return;
      requestAnimationFrame(() => {
        if (!pending) return;
        layer.style.setProperty('--mx', ((pending.clientX / innerWidth) * 2 - 1).toFixed(3));
        layer.style.setProperty('--my', ((pending.clientY / innerHeight) * 2 - 1).toFixed(3));
        pending = null;
      });
    }, { passive: true });
  }
}
