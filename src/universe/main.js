// Démarre l'univers en relief de l'accueil. Sans lui, l'image fixe reste affichée.

import { PCFShadowMap, PerspectiveCamera, Timer, WebGLRenderer } from 'three';
import { createJourney } from './journey.js';
import { createWorld } from './world.js';

function readDomains(root) {
  return [...root.querySelectorAll('[data-color]')].map((stop) => ({ id: stop.dataset.stop, color: stop.dataset.color }));
}

function createRenderer(canvas) {
  try {
    return new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (error) {
    console.warn('Affichage en relief indisponible, image fixe conservée.', error);
    return null;
  }
}

function listen(canvas, journey) {
  let start = null;
  let last = 0;
  canvas.addEventListener('pointerdown', (event) => {
    start = { x: event.clientX, y: event.clientY };
    last = event.clientX;
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!start) return;
    journey.turn(event.clientX - last);
    last = event.clientX;
  });
  canvas.addEventListener('pointerup', (event) => {
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 8) {
      const box = canvas.getBoundingClientRect();
      journey.tap(event.clientX - box.left, event.clientY - box.top);
    }
    start = null;
  });
  canvas.addEventListener('pointercancel', () => { start = null; });
}

// Signale à l'écran de chargement que l'affichage en relief est prêt, ou qu'il n'aura pas lieu.
function announce(name) {
  document.dispatchEvent(new Event(`universe:${name}`));
}

async function start(root) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return announce('skip');
  const stage = root.querySelector('.universe__stage');
  const canvas = root.querySelector('.universe__canvas');
  const renderer = createRenderer(canvas);
  if (!renderer) return announce('skip');
  await document.fonts.load('800 132px Archivo').catch(() => []);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const world = createWorld(readDomains(root));
  const camera = new PerspectiveCamera(34, 1, 1, 500);
  const journey = createJourney({ root, stage, camera, world });

  function resize() {
    const { clientWidth: width, clientHeight: height } = stage;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    journey.resize(width, height);
  }
  new ResizeObserver(resize).observe(stage);
  resize();
  listen(canvas, journey);

  const timer = new Timer();
  let elapsed = 0;
  let risen = false;

  function render(timestamp) {
    timer.update(timestamp);
    // La première image peut dater d'avant la création du chronomètre : pas de durée négative.
    const delta = Math.min(Math.max(timer.getDelta(), 0), 0.05);
    elapsed += delta;
    if (!risen) {
      risen = world.rise(elapsed);
      renderer.shadowMap.needsUpdate = true;
    }
    journey.update(delta, elapsed);
    world.update(elapsed, camera);
    renderer.render(world.scene, camera);
    if (!root.classList.contains('is-live')) {
      root.classList.add('is-live');
      announce('ready');
    }
  }

  let onScreen = true;
  const run = () => renderer.setAnimationLoop(onScreen && !document.hidden ? render : null);
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    run();
  }).observe(root);
  document.addEventListener('visibilitychange', run);
  canvas.addEventListener('webglcontextlost', () => root.classList.remove('is-live'));
  run();
}

const universe = document.querySelector('[data-universe]');
if (universe) start(universe).catch(() => announce('skip'));
