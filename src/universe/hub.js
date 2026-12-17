// Le cœur de l'univers : le logiciel relié à chaque quartier.

import {
  BoxGeometry, CanvasTexture, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, Vector3,
} from 'three';
import { createKit } from './kit.js';

const CORE = new Vector3(0, 4.4, 0);

function monogram() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const draw = canvas.getContext('2d');
  draw.fillStyle = '#FFFFFF';
  draw.font = '800 132px Archivo, sans-serif';
  draw.textAlign = 'center';
  draw.textBaseline = 'middle';
  draw.fillText('DZ', 128, 136);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function createHub(angles, linkEnd) {
  const group = new Group();
  const kit = createKit();
  kit.cylinder(0, 0, 0, 3.9, 0.3, '#C9A86A', { glow: true });
  kit.cylinder(0, 0.3, 0, 3.6, 0.3, '#0B6E78');
  kit.cylinder(0, 0.6, 0, 2.5, 0.5, '#E6EEF5');
  kit.cylinder(0, 1.1, 0, 0.45, 1.6, '#9FB4C8');
  for (let i = 0; i < 4; i += 1) {
    const a = (i + 0.5) * (Math.PI / 2);
    const x = Math.sin(a) * 2;
    const z = Math.cos(a) * 2;
    kit.box(x, 1.1, z, 0.8, 1.4, 0.8, '#1F3552');
    kit.box(x * 1.21, 1.4, z * 1.21, 0.18, 0.18, 0.18, '#4ADE80', { glow: true });
    kit.box(x * 1.21, 1.9, z * 1.21, 0.18, 0.18, 0.18, '#E8C77A', { glow: true });
  }
  group.add(...kit.build({ shadows: false }));

  const sphere = new Mesh(new SphereGeometry(1.9, 32, 24), new MeshLambertMaterial({ color: '#0E9AA7' }));
  sphere.position.copy(CORE);
  const letters = new Sprite(new SpriteMaterial({ map: monogram(), transparent: true }));
  letters.scale.set(3.2, 3.2, 1);
  group.add(sphere, letters);

  const rings = ['#F6E9C6', '#C9A86A', '#7FE3EC'].map((color, i) => {
    const ring = new Group();
    ring.position.copy(CORE);
    ring.rotation.set(1.1 + i * 0.5, i * 1.05, 0);
    const spin = new Group();
    const node = new Mesh(new SphereGeometry(0.28, 16, 12), new MeshBasicMaterial({ color }));
    node.position.x = 3 + i * 0.35;
    spin.add(node);
    ring.add(new Mesh(new TorusGeometry(3 + i * 0.35, 0.05, 8, 72), new MeshBasicMaterial({ color })), spin);
    group.add(ring);
    return spin;
  });

  const links = createKit();
  const length = linkEnd - 3.4;
  for (const a of angles) {
    const middle = 3.4 + length / 2;
    links.add('box', [Math.sin(a) * middle, 0.06, Math.cos(a) * middle], [0.22, 0.1, length], '#14B8C8', {
      glow: true, rotation: [0, a, 0],
    });
  }
  group.add(...links.build());

  // Les commandes circulent des quartiers vers le logiciel.
  const perLink = 3;
  const packets = new InstancedMesh(new BoxGeometry(0.42, 0.42, 0.42), new MeshBasicMaterial({ color: '#EBD9AC' }), angles.length * perLink);
  packets.frustumCulled = false;
  group.add(packets);
  const matrix = new Matrix4();
  const toCamera = new Vector3();

  function update(time, camera) {
    angles.forEach((a, i) => {
      for (let n = 0; n < perLink; n += 1) {
        const travel = (time * 0.16 + n / perLink + i * 0.11) % 1;
        const r = linkEnd - travel * length;
        matrix.makeTranslation(Math.sin(a) * r, 0.35, Math.cos(a) * r);
        packets.setMatrixAt(i * perLink + n, matrix);
      }
    });
    packets.instanceMatrix.needsUpdate = true;
    rings.forEach((spin, i) => { spin.rotation.z = time * (0.5 + i * 0.17); });
    toCamera.subVectors(camera.position, CORE).normalize().multiplyScalar(2.1);
    letters.position.copy(CORE).add(toCamera);
  }

  return { group, update, core: CORE };
}
