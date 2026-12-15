import {
  BoxGeometry, Color, ConeGeometry, CylinderGeometry, Euler, InstancedMesh, Matrix4,
  MeshBasicMaterial, MeshLambertMaterial, Quaternion, Vector3,
} from 'three';

const SHAPES = {
  box: new BoxGeometry(1, 1, 1),
  cylinder: new CylinderGeometry(0.5, 0.5, 1, 20),
  cone: new ConeGeometry(0.5, 1, 16),
  roof: new CylinderGeometry(0.5, 0.5, 1, 3),
};
const LIT = new MeshLambertMaterial({ color: 0xffffff });
const GLOW = new MeshBasicMaterial({ color: 0xffffff });

// Accumule des volumes puis les regroupe par forme, pour limiter les appels de dessin.
export function createKit() {
  const parts = new Map();

  function add(shape, position, size, color, { glow = false, rotation = [0, 0, 0] } = {}) {
    const key = `${shape}:${glow}`;
    if (!parts.has(key)) parts.set(key, { shape, glow, list: [] });
    const matrix = new Matrix4().compose(
      new Vector3(...position),
      new Quaternion().setFromEuler(new Euler(...rotation)),
      new Vector3(...size),
    );
    parts.get(key).list.push({ matrix, color });
  }

  // Pour box, cylinder et cone, y désigne la base du volume.
  const box = (x, y, z, w, h, d, color, options) => add('box', [x, y + h / 2, z], [w, h, d], color, options);
  const cylinder = (x, y, z, radius, height, color, options) =>
    add('cylinder', [x, y + height / 2, z], [radius * 2, height, radius * 2], color, options);
  const cone = (x, y, z, radius, height, color, options) =>
    add('cone', [x, y + height / 2, z], [radius * 2, height, radius * 2], color, options);

  // Toit à deux pentes : un prisme couché dont le faîtage suit l'axe x.
  const gable = (x, y, z, width, height, depth, color) =>
    add('roof', [x, y + height / 3, z], [height / 0.75, width, depth / 0.866], color, {
      rotation: [0, 0, Math.PI / 2],
    });

  // Grille de fenêtres sur une façade tournée vers +z (ou vers +x quand side vaut true).
  function windows(x, y, z, { cols, rows, w = 0.5, h = 0.6, gapX = 0.35, gapY = 0.45, color = '#FFD27A', side = false }) {
    const span = cols * w + (cols - 1) * gapX;
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const offset = -span / 2 + w / 2 + col * (w + gapX);
        const bottom = y + row * (h + gapY);
        if (side) box(x, bottom, z - offset, 0.08, h, w, color, { glow: true });
        else box(x + offset, bottom, z, w, h, 0.08, color, { glow: true });
      }
    }
  }

  function build({ shadows = true } = {}) {
    return [...parts.values()].map(({ shape, glow, list }) => {
      const mesh = new InstancedMesh(SHAPES[shape], glow ? GLOW : LIT, list.length);
      list.forEach((part, index) => {
        mesh.setMatrixAt(index, part.matrix);
        mesh.setColorAt(index, new Color(part.color));
      });
      mesh.castShadow = shadows && !glow;
      mesh.receiveShadow = shadows && !glow;
      mesh.frustumCulled = false;
      return mesh;
    });
  }

  return { add, box, cylinder, cone, gable, windows, build };
}
