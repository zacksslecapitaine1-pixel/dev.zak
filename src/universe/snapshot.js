// Photos des quartiers, utilisées par tools/snapshots.py pour les pages domaine.

import { PCFShadowMap, PerspectiveCamera, WebGLRenderer } from 'three';
import { districtPose, place } from './poses.js';
import { createWorld } from './world.js';

export function districtImages(domains, width, height) {
  const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const world = createWorld(domains);
  world.rise(10);
  const camera = new PerspectiveCamera(34, width / height, 1, 500);
  return world.places.map((spot) => {
    place(camera, { ...districtPose(spot), radius: 6 }, 1, 1);
    world.update(3, camera);
    renderer.render(world.scene, camera);
    return { id: spot.id, data: renderer.domElement.toDataURL('image/png') };
  });
}
