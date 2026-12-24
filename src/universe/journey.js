// Relie le défilement de la page au trajet de la caméra.

import { MathUtils, Raycaster, Vector2, Vector3 } from 'three';
import { blend, districtPose, entrance, linked, overview, place } from './poses.js';

const ease = (t) => t * t * (3 - 2 * t);

export function createJourney({ root, stage, camera, world }) {
  const stops = [...root.querySelectorAll('[data-stop]')];
  const panels = stops.map((stop) => stop.querySelector('.stop__panel'));
  const overviewAt = Math.max(0, stops.findIndex((stop) => stop.dataset.stop === 'overview'));
  const layer = root.querySelector('.universe__labels');
  const size = { width: 1, height: 1, portrait: true };
  const current = { target: new Vector3(), azimuth: 0, elevation: 0, radius: 30 };
  const goal = { target: new Vector3(), azimuth: 0, elevation: 0, radius: 30 };
  const view = { x: 0, y: 0, width: 1, height: 1 };
  const spot = new Vector3();
  const ray = new Raycaster();
  let poses = [];
  let drag = 0;
  let progress = 0;
  let started = false;

  const scrollToStop = (index) => {
    const top = stops[index].getBoundingClientRect().top - stage.getBoundingClientRect().top;
    window.scrollBy({ top, behavior: 'smooth' });
  };

  const labels = stops.flatMap((stop, index) => {
    const text = stop.dataset.label;
    if (!text) return [];
    const element = document.createElement('span');
    element.className = 'universe__label';
    element.textContent = text;
    const spotIndex = world.places.findIndex((item) => item.id === stop.dataset.stop);
    if (spotIndex >= 0) element.style.setProperty('--domain', stop.dataset.color);
    else element.classList.add('universe__label--core');
    element.addEventListener('click', () => scrollToStop(index));
    layer.append(element);
    const anchor = spotIndex >= 0
      ? world.places[spotIndex].position.clone().setY(7.5)
      : new Vector3(0, 10.4, 0);
    return [{ element, anchor }];
  });

  function resize(width, height) {
    Object.assign(size, { width, height, portrait: width < 900 });
    poses = stops.map((stop) => {
      if (stop.dataset.stop === 'entrance') return entrance(size.portrait);
      const found = world.places.find((item) => item.id === stop.dataset.stop);
      if (found) return districtPose(found);
      return stop.dataset.stop === 'linked' ? linked() : overview(size.portrait);
    });
  }

  // Position dans le parcours : 0 pour le premier arrêt, 1 pour le deuxième, etc.
  function readScroll() {
    const origin = stage.getBoundingClientRect().top;
    const tops = stops.map((stop) => stop.getBoundingClientRect().top - origin);
    let index = 0;
    while (index < tops.length - 1 && tops[index + 1] <= 0) index += 1;
    if (index === tops.length - 1) return index;
    const raw = MathUtils.clamp(-tops[index] / (tops[index + 1] - tops[index]), 0, 1);
    return index + ease(MathUtils.clamp((raw - 0.12) / 0.76, 0, 1));
  }

  // Part de l'écran cachée par le texte d'un arrêt, et décalage pour s'en écarter.
  function frame(index) {
    const { width, height, portrait } = size;
    // À l'entrée, le texte flotte sur la ville : on la cadre en plein écran.
    if (stops[index].dataset.stop === 'entrance') return { x: 0, y: 0, partWidth: 1, partHeight: 1 };
    const panel = panels[index];
    if (portrait) {
      const covered = Math.min(panel.offsetHeight + 16, height * 0.62);
      // Sur les vues d'ensemble, on garde de la place en haut pour l'aide et les noms des quartiers.
      const room = stops[index].dataset.stop === 'overview' || stops[index].dataset.stop === 'linked' ? 44 : 0;
      return { x: 0, y: (covered - room) / 2, partWidth: 0.98, partHeight: Math.max(0.36, (height - covered) / height) };
    }
    const covered = panel.offsetLeft + panel.offsetWidth;
    return { x: -covered / 2, y: 0, partWidth: Math.max(0.45, (width - covered) / width) * 0.96, partHeight: 0.9 };
  }

  function update(delta, time) {
    const next = readScroll();
    if (Math.abs(next - progress) > 0.001) drag *= 0.86;
    progress = next;
    const from = Math.floor(progress);
    const to = Math.min(from + 1, stops.length - 1);
    const t = progress - from;
    blend(poses[from], poses[to], t, goal);
    const wide = Math.max(0, 1.6 - progress) / 1.6;
    goal.azimuth += drag + Math.sin(time * 0.12) * 0.2 * wide + Math.sin(time * 0.07) * 0.28 * Math.max(0, 1 - progress);

    const k = started ? 1 - Math.exp(-delta * 7) : 1;
    current.target.lerp(goal.target, k);
    const turn = MathUtils.euclideanModulo(goal.azimuth - current.azimuth + Math.PI, Math.PI * 2) - Math.PI;
    current.azimuth += turn * k;
    current.elevation += (goal.elevation - current.elevation) * k;
    current.radius += (goal.radius - current.radius) * k;

    const a = frame(from);
    const b = frame(to);
    const wanted = {
      x: MathUtils.lerp(a.x, b.x, t),
      y: MathUtils.lerp(a.y, b.y, t),
      width: MathUtils.lerp(a.partWidth, b.partWidth, t),
      height: MathUtils.lerp(a.partHeight, b.partHeight, t),
    };
    for (const key of Object.keys(view)) view[key] += (wanted[key] - view[key]) * k;
    camera.setViewOffset(size.width, size.height, view.x, view.y, size.width, size.height);
    place(camera, current, view.width, view.height);
    started = true;
    paintLabels();
  }

  function paintLabels() {
    const visible = Math.abs(progress - overviewAt) < 0.35 || progress > stops.length - 1.35;
    layer.classList.toggle('is-on', visible);
    if (!visible) return;
    const placed = [];
    const items = labels.map(({ element, anchor }) => {
      spot.copy(anchor).project(camera);
      return { element, x: (spot.x + 1) * size.width / 2, y: (1 - spot.y) * size.height / 2 };
    }).sort((a, b) => b.y - a.y);
    for (const item of items) {
      const half = item.element.offsetWidth / 2;
      const tall = item.element.offsetHeight + 3;
      item.x = MathUtils.clamp(item.x, half + 6, size.width - half - 6);
      for (const other of placed) {
        if (Math.abs(other.x - item.x) < other.half + half + 4 && Math.abs(other.y - item.y) < tall) item.y = other.y - tall;
      }
      item.y = Math.max(item.y, tall + 34); // jamais sur l'aide ni sous la barre du haut
      placed.push({ x: item.x, y: item.y, half });
      item.element.style.transform = `translate(${Math.round(item.x - half)}px, ${Math.round(item.y - tall)}px)`;
    }
  }

  function turn(pixels) {
    drag -= pixels * 0.007;
  }

  // Toucher un quartier amène à sa présentation.
  function tap(x, y) {
    ray.setFromCamera(new Vector2((x / size.width) * 2 - 1, 1 - (y / size.height) * 2), camera);
    const [hit] = ray.intersectObjects(world.targets);
    if (!hit) return;
    const { id } = world.places[hit.object.userData.index];
    scrollToStop(stops.findIndex((stop) => stop.dataset.stop === id));
  }

  return { resize, update, turn, tap };
}
