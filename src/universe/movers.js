// Ce qui bouge : voitures sur la route, drone de livraison, fumée.

import { Group, Vector3 } from 'three';
import { car } from './districts.js';
import { createKit } from './kit.js';

function model(draw) {
  const kit = createKit();
  draw(kit);
  const group = new Group();
  group.add(...kit.build({ shadows: false }));
  return group;
}

export function createMovers(places, core, roadRadius) {
  const group = new Group();
  const cars = ['#FFB020', '#F4F7FA', '#F2643D', '#7FE3EC'].map((color, i) => {
    const mesh = model((kit) => car(kit, 0, 0, color));
    group.add(mesh);
    return { mesh, offset: i * (Math.PI / 2) + i * 0.3 };
  });

  const drone = model((kit) => {
    kit.box(0, 0, 0, 0.9, 0.35, 0.9, '#FFFFFF');
    kit.box(0, -0.55, 0, 0.6, 0.55, 0.6, '#B9855A');
    for (const x of [-0.75, 0.75]) {
      for (const z of [-0.75, 0.75]) kit.cylinder(x, 0.3, z, 0.42, 0.06, '#FFB020', { glow: true });
    }
  });
  group.add(drone);

  const restaurant = places.find((place) => place.id === 'restaurant');
  const chimney = new Vector3(-2.3, 6, -2.3).applyAxisAngle(new Vector3(0, 1, 0), restaurant.angle).add(restaurant.position);
  const puffs = [0, 1, 2].map(() => {
    const puff = model((kit) => kit.box(0, 0, 0, 0.5, 0.5, 0.5, '#C5D0DC'));
    group.add(puff);
    return puff;
  });

  const start = new Vector3();
  const end = new Vector3();

  function update(time) {
    cars.forEach(({ mesh, offset }) => {
      const a = time * 0.22 + offset;
      mesh.position.set(Math.sin(a) * roadRadius, -0.42, Math.cos(a) * roadRadius);
      mesh.rotation.y = a;
    });

    const trip = time / 5;
    const leg = Math.floor(trip);
    const t = trip - leg;
    const place = places[(leg * 3) % places.length];
    const outward = leg % 2 === 0;
    start.copy(core).setY(7);
    end.copy(place.position).setY(7.5);
    drone.position.lerpVectors(outward ? start : end, outward ? end : start, t);
    drone.position.y += Math.sin(Math.PI * t) * 4;
    if (!outward) {
      // Retour depuis le quartier précédent.
      const previous = places[((leg - 1) * 3 + places.length) % places.length];
      end.copy(previous.position).setY(7.5);
      drone.position.lerpVectors(end, start, t);
      drone.position.y += Math.sin(Math.PI * t) * 4;
    }

    puffs.forEach((puff, i) => {
      const age = (time * 0.35 + i / puffs.length) % 1;
      puff.position.set(chimney.x, chimney.y + age * 2.4, chimney.z);
      puff.scale.setScalar(0.5 + age * 0.9);
      puff.visible = age < 0.92;
    });
  }

  return { group, update };
}
