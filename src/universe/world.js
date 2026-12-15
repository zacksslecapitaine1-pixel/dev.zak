// Assemble la scène : plateforme, route, quartiers, cœur et objets en mouvement.

import {
  BoxGeometry, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, RingGeometry, Scene, Vector3,
} from 'three';
import { BUILDERS, tree } from './districts.js';
import { createHub } from './hub.js';
import { createKit } from './kit.js';
import { createMovers } from './movers.js';

export const RING = 17;
const ROAD = 11.1;
const NIGHT = '#07182B';
const GROUND = '#102A45';

function decor() {
  const kit = createKit();
  kit.add('cylinder', [0, -0.6, 0], [50, 1.2, 50], '#0C2139');
  kit.cylinder(0, -0.08, 0, 23.8, 0.08, GROUND);
  for (let i = 0; i < 48; i += 1) {
    const a = (i / 48) * Math.PI * 2;
    kit.add('box', [Math.sin(a) * ROAD, 0.05, Math.cos(a) * ROAD], [0.7, 0.04, 0.12], '#9FC3D8', {
      glow: true, rotation: [0, a, 0],
    });
  }
  for (let i = 0; i < 8; i += 1) {
    const a = (i + 0.5) * (Math.PI / 4);
    for (const [r, side] of [[19.5, 0], [17, 0.05], [15.5, -0.04]]) {
      const x = Math.sin(a + side) * r;
      const z = Math.cos(a + side) * r;
      tree(kit, x, z, 1 + side * 4);
    }
    const x = Math.sin(a) * 13;
    const z = Math.cos(a) * 13;
    kit.cylinder(x, 0, z, 0.09, 2.2, '#9FB4C8');
    kit.box(x, 2.2, z, 0.45, 0.3, 0.45, '#FFD27A', { glow: true });
  }
  const group = new Group();
  group.add(...kit.build());
  const road = new Mesh(new RingGeometry(ROAD - 0.95, ROAD + 0.95, 72), new MeshLambertMaterial({ color: '#1C3A5E' }));
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.02;
  road.receiveShadow = true;
  group.add(road);
  return group;
}

function district(place) {
  const kit = createKit();
  const soil = new Color(GROUND).lerp(new Color(place.color), 0.5);
  kit.box(0, 0, 0, 9, 0.5, 9, `#${soil.getHexString()}`);
  BUILDERS[place.id](kit, place.color);
  const group = new Group();
  group.add(...kit.build());
  group.position.copy(place.position);
  group.rotation.y = place.angle;
  return group;
}

export function createWorld(domains) {
  const scene = new Scene();
  scene.background = new Color(NIGHT);
  scene.add(new HemisphereLight('#CFE0FF', '#22344E', 1.5));
  const sun = new DirectionalLight('#FFF0D8', 1.9);
  sun.position.set(18, 32, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 4, far: 80 });
  scene.add(sun, decor());

  const places = domains.map((domain, i) => {
    const angle = i * (Math.PI / 4);
    return { ...domain, angle, position: new Vector3(Math.sin(angle) * RING, 0, Math.cos(angle) * RING) };
  });
  const districts = places.map(district);
  // Volumes invisibles servant à reconnaître le quartier touché.
  const targets = places.map((place, index) => {
    const volume = new Mesh(new BoxGeometry(9, 8, 9), new MeshBasicMaterial({ visible: false }));
    volume.position.copy(place.position).setY(4);
    volume.rotation.y = place.angle;
    volume.userData.index = index;
    volume.updateMatrixWorld();
    return volume;
  });

  const hub = createHub(places.map((place) => place.angle), RING - 4.5);
  const movers = createMovers(places, hub.core, ROAD);
  scene.add(...districts, ...targets, hub.group, movers.group);

  // Les bâtiments sortent de terre au chargement, les uns après les autres.
  function rise(seconds) {
    districts.forEach((group, i) => {
      const t = Math.min(1, Math.max(0, (seconds - i * 0.09) / 0.8));
      group.scale.y = Math.max(0.01, 1 - (1 - t) ** 3);
    });
    return seconds >= 0.8 + districts.length * 0.09;
  }

  function update(time, camera) {
    hub.update(time, camera);
    movers.update(time);
  }

  return { scene, places, targets, rise, update };
}
