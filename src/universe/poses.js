// Points de vue de la caméra et passage de l'un à l'autre.

import { MathUtils, Vector3 } from 'three';

// Vue d'entrée : la ville vue de loin et de bas, sous le grand nom.
export function entrance(portrait) {
  return { target: new Vector3(0, 3.2, 0), azimuth: -Math.PI / 5, elevation: 0.2, radius: portrait ? 30 : 27 };
}

export function overview(portrait) {
  return { target: new Vector3(0, 1, 0), azimuth: Math.PI / 8, elevation: portrait ? 0.74 : 0.6, radius: portrait ? 22.5 : 23.5 };
}

export function districtPose(place) {
  const target = new Vector3(Math.sin(place.angle) * 16.6, 3, Math.cos(place.angle) * 16.6);
  return { target, azimuth: place.angle + 0.4, elevation: 0.42, radius: 6.6 };
}

export function linked() {
  return { target: new Vector3(0, 0, 0), azimuth: -Math.PI / 8, elevation: 1, radius: 22 };
}

export function blend(from, to, t, out) {
  out.target.lerpVectors(from.target, to.target, t);
  const turn = MathUtils.euclideanModulo(to.azimuth - from.azimuth + Math.PI, Math.PI * 2) - Math.PI;
  // Entre deux points de vue, la caméra prend un peu de hauteur.
  const lift = Math.sin(Math.PI * t);
  out.azimuth = from.azimuth + turn * t;
  out.elevation = MathUtils.lerp(from.elevation, to.elevation, t) + lift * 0.14;
  out.radius = MathUtils.lerp(from.radius, to.radius, t) + lift * 2.5;
  return out;
}

// Distance à laquelle une sphère de ce rayon tient dans la part libre de l'écran.
export function place(camera, pose, partWidth, partHeight) {
  const half = Math.tan(MathUtils.degToRad(camera.fov / 2));
  const angle = Math.min(Math.atan(half * partHeight), Math.atan(half * camera.aspect * partWidth));
  const distance = pose.radius / Math.sin(angle);
  const flat = Math.cos(pose.elevation) * distance;
  camera.position.set(
    pose.target.x + Math.sin(pose.azimuth) * flat,
    pose.target.y + Math.sin(pose.elevation) * distance,
    pose.target.z + Math.cos(pose.azimuth) * flat,
  );
  camera.lookAt(pose.target);
}
