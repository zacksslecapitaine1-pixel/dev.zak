// Écran de chargement de l'accueil : le logo, une barre dorée qui suit le vrai chargement,
// puis un rideau qui s'ouvre. Une seule fois par visite ; sans ce script, la page s'affiche normalement.

const html = document.documentElement;
const screen = document.querySelector('.boot');

const MIN_SHOWN = 1100; // l'écran reste au moins ce temps (ms) pour qu'on voie le logo
const GIVE_UP = 6000; // au-delà (ms depuis l'ouverture de la page), on ouvre quand même
const CURTAIN = 1500; // durée de l'ouverture du rideau (ms)

function cleanup() {
  html.classList.remove('booting', 'booting-open');
  if (screen) screen.remove();
}

function run() {
  const started = performance.now();
  const parts = [];
  const part = (weight) => {
    const item = { weight, done: false };
    parts.push(item);
    return () => { item.done = true; };
  };

  part(8)(); // la page est arrivée, le style est déjà dedans

  const fontsDone = part(17);
  const faces = document.fonts
    ? [document.fonts.load('800 1em Archivo'), document.fonts.load('400 1em Archivo')]
    : [];
  Promise.all(faces).catch(() => []).then(fontsDone);

  const pictures = [...document.querySelectorAll('.universe__poster, .entrance__photo img')];
  for (const picture of pictures) {
    const imageDone = part(20 / pictures.length);
    if (picture.complete) imageDone();
    else {
      picture.addEventListener('load', imageDone, { once: true });
      picture.addEventListener('error', imageDone, { once: true });
    }
  }

  const scriptDone = part(30);
  const frameDone = part(25);
  const downloaded = () => performance.getEntriesByType('resource').some((entry) => entry.name.includes('universe.min.js'));
  if (downloaded()) scriptDone();
  try {
    new PerformanceObserver((list) => {
      if (list.getEntries().some((entry) => entry.name.includes('universe.min.js'))) scriptDone();
    }).observe({ type: 'resource', buffered: true });
  } catch (error) {
    addEventListener('load', scriptDone, { once: true });
  }
  document.addEventListener('universe:ready', () => { scriptDone(); frameDone(); }, { once: true });
  document.addEventListener('universe:skip', () => { scriptDone(); frameDone(); }, { once: true });
  const live = document.querySelector('[data-universe]');
  if (live && live.classList.contains('is-live')) frameDone();

  let shown = 0;
  let finished = false;

  function open() {
    if (finished) return;
    finished = true;
    screen.style.setProperty('--load', '1');
    try { sessionStorage.setItem('dz-boot', '1'); } catch (error) { /* navigation privée : tant pis */ }
    setTimeout(() => {
      html.classList.add('booting-open');
      screen.classList.add('is-done');
      setTimeout(cleanup, CURTAIN);
    }, 250);
  }

  function frame(now) {
    if (finished) return;
    const target = parts.reduce((sum, item) => sum + (item.done ? item.weight : 0), 0);
    shown = Math.min(target, shown + Math.max((target - shown) * 0.1, 0.35));
    screen.style.setProperty('--load', (shown / 100).toFixed(4));
    if ((shown >= 99.5 && now - started >= MIN_SHOWN) || performance.now() >= GIVE_UP) open();
    else requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  setTimeout(open, Math.max(0, GIVE_UP - performance.now()));
}

if (screen && html.classList.contains('booting')) run();
else cleanup();
