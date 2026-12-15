// Un quartier par domaine. Chaque façade regarde vers +z, sur une parcelle de 9 × 9.

const WALL = '#EEF2F7';
const DARK = '#1F3552';
const GLASS = '#8FD3E8';
const WOOD = '#B9855A';
const LEAF = '#2F9E6E';
const METAL = '#C5D0DC';

function tree(kit, x, z, scale = 1) {
  kit.cylinder(x, 0.5, z, 0.14 * scale, 0.7 * scale, WOOD);
  kit.cone(x, 0.5 + 0.6 * scale, z, 0.65 * scale, 1.4 * scale, LEAF);
}

function person(kit, x, z, shirt) {
  kit.box(x, 0.5, z, 0.3, 0.55, 0.22, shirt);
  kit.box(x, 1.08, z, 0.22, 0.22, 0.22, '#8A5A3C');
}

function car(kit, x, z, color, turned = false) {
  const [w, d] = turned ? [1, 2] : [2, 1];
  kit.box(x, 0.65, z, w, 0.45, d, color);
  kit.box(x, 1.1, z, turned ? 0.9 : 1.05, 0.4, turned ? 1.05 : 0.9, GLASS);
  for (const dx of [-0.35, 0.35]) {
    for (const dz of [-0.35, 0.35]) kit.box(x + dx * w, 0.5, z + dz * d, 0.32, 0.32, 0.32, '#14202F');
  }
}

function awning(kit, x, y, z, width, color) {
  const stripes = 7;
  const step = width / stripes;
  for (let i = 0; i < stripes; i += 1) {
    const tone = i % 2 ? '#FFFFFF' : color;
    kit.add('box', [x - width / 2 + step * (i + 0.5), y, z], [step, 0.12, 1.1], tone, { rotation: [0.35, 0, 0] });
  }
}

function shop(kit, color) {
  kit.box(0, 0.5, -1.2, 6, 3.4, 3.6, WALL);
  kit.box(0, 3.9, -1.2, 6.3, 0.35, 3.9, color);
  kit.box(-1.3, 0.8, 0.62, 2.6, 1.9, 0.1, GLASS, { glow: true });
  kit.box(1.7, 0.5, 0.62, 1.2, 2.3, 0.1, DARK);
  awning(kit, 0, 3.05, 1.05, 6, color);
  kit.box(0, 4.25, -0.2, 3.4, 1.1, 0.3, DARK);
  kit.box(0, 4.55, -0.02, 2.4, 0.5, 0.06, '#FFD27A', { glow: true });
  kit.box(-2.9, 0.5, 2.4, 1, 0.8, 1, WOOD);
  kit.box(-2.7, 1.3, 2.3, 0.7, 0.6, 0.7, '#D9A876');
  kit.box(2.5, 0.5, 2.6, 1.2, 1.5, 0.8, color);
  kit.box(2.2, 2, 2.6, 0.1, 0.55, 0.1, DARK);
  kit.box(2.8, 2, 2.6, 0.1, 0.55, 0.1, DARK);
  kit.box(2.5, 2.5, 2.6, 0.7, 0.1, 0.1, DARK);
  person(kit, -0.6, 2.2, '#1677D2');
  person(kit, 0.6, 3, '#FFB020');
}

function restaurant(kit, color) {
  kit.box(-0.6, 0.5, -1.6, 5.4, 3, 3.2, '#F6E7D8');
  kit.gable(-0.6, 3.5, -1.6, 5.9, 1.6, 3.8, color);
  kit.box(-2.3, 4.2, -2.3, 0.7, 1.7, 0.7, DARK);
  kit.windows(-0.6, 1.3, 0.04, { cols: 4, rows: 1, w: 0.8, h: 1.2, gapX: 0.45 });
  awning(kit, -0.6, 2.95, 0.55, 5.4, color);
  for (const [x, z, shade] of [[-2.6, 2.2, color], [0.4, 2.8, '#FFB020'], [3, 1.4, '#FFFFFF']]) {
    kit.cylinder(x, 0.5, z, 0.08, 0.75, DARK);
    kit.cylinder(x, 1.25, z, 0.65, 0.1, WALL);
    kit.cylinder(x, 1.3, z, 0.05, 1.3, DARK);
    kit.cone(x, 2.4, z, 1.05, 0.6, shade);
    kit.box(x - 0.95, 0.5, z, 0.4, 0.5, 0.4, WOOD);
    kit.box(x + 0.95, 0.5, z, 0.4, 0.5, 0.4, WOOD);
  }
  person(kit, -1.7, 3.3, '#21925A');
  tree(kit, 3.2, -2.4, 1.2);
}

function hotel(kit, color) {
  kit.box(-0.8, 0.5, -1.4, 4, 8, 3.4, WALL);
  kit.windows(-0.8, 2.6, 0.34, { cols: 4, rows: 5 });
  kit.windows(1.24, 2.6, -1.4, { cols: 3, rows: 5, side: true });
  kit.box(-0.8, 8.5, -1.4, 4.3, 0.4, 3.7, color);
  kit.box(-0.8, 8.9, -1.4, 2.6, 0.7, 0.25, '#FFD27A', { glow: true });
  kit.box(-0.8, 0.5, 0.36, 1.6, 1.7, 0.1, DARK);
  kit.box(-0.8, 2.2, 1.1, 2.6, 0.22, 1.6, color);
  kit.cylinder(-1.9, 0.5, 1.75, 0.07, 1.7, METAL);
  kit.cylinder(0.3, 0.5, 1.75, 0.07, 1.7, METAL);
  kit.box(2.8, 0.5, 0.8, 2.6, 0.18, 3.8, WALL);
  kit.box(2.8, 0.68, 0.8, 2.1, 0.06, 3.3, '#3FC1E0', { glow: true });
  for (const z of [-0.3, 1.1, 2.3]) kit.box(1.1, 0.5, z, 0.7, 0.25, 0.4, '#FFB020');
  tree(kit, -3.6, 1.8, 1.3);
  tree(kit, 3.5, -2.6, 1.1);
}

function beauty(kit, color) {
  kit.box(0, 0.5, -1.4, 5.6, 3.6, 3.2, '#FBE9F1');
  kit.box(0, 4.1, -1.4, 5.9, 0.5, 3.5, color);
  kit.add('cylinder', [-1.1, 2.4, 0.24], [2.3, 0.1, 2.3], '#B9EAF5', { glow: true, rotation: [Math.PI / 2, 0, 0] });
  kit.add('cylinder', [-1.1, 2.4, 0.21], [2.6, 0.08, 2.6], color, { rotation: [Math.PI / 2, 0, 0] });
  kit.box(1.6, 0.5, 0.24, 1.3, 2.4, 0.1, DARK);
  kit.cylinder(3.3, 0.5, 0.6, 0.3, 0.4, DARK);
  for (let i = 0; i < 6; i += 1) kit.cylinder(3.3, 0.9 + i * 0.35, 0.6, 0.22, 0.35, i % 2 ? '#FFFFFF' : color);
  kit.cylinder(3.3, 3, 0.6, 0.3, 0.3, DARK);
  kit.box(-2.2, 0.5, 2.3, 1, 0.5, 0.9, color);
  kit.box(-2.2, 1, 1.95, 1, 0.9, 0.2, color);
  kit.cylinder(0.4, 0.5, 2.9, 0.12, 0.9, METAL);
  kit.cylinder(0.4, 1.4, 2.9, 0.55, 0.12, WALL);
  person(kit, 1.5, 2, color);
  tree(kit, -3.6, -0.4, 0.9);
}

function school(kit, color) {
  kit.box(0, 0.5, -1.6, 7, 2.8, 3, WALL);
  kit.gable(0, 3.3, -1.6, 7.4, 1.4, 3.4, color);
  kit.box(0, 0.5, -0.5, 2.2, 4.6, 1.4, WALL);
  kit.gable(0, 5.1, -0.5, 2.5, 1.1, 1.7, color);
  kit.add('cylinder', [0, 4.2, 0.24], [1.1, 0.1, 1.1], '#FFFFFF', { glow: true, rotation: [Math.PI / 2, 0, 0] });
  kit.box(0, 4.2, 0.32, 0.08, 0.4, 0.04, DARK);
  kit.box(0.14, 4.16, 0.32, 0.34, 0.08, 0.04, DARK);
  kit.box(0, 0.5, 0.24, 1.1, 1.8, 0.1, DARK);
  kit.windows(-2.3, 1.5, -0.06, { cols: 2, rows: 1, w: 0.8, h: 0.9, gapX: 0.5 });
  kit.windows(2.3, 1.5, -0.06, { cols: 2, rows: 1, w: 0.8, h: 0.9, gapX: 0.5 });
  kit.cylinder(3.3, 0.5, 2.6, 0.06, 4, METAL);
  kit.box(3.85, 3.8, 2.6, 1.05, 0.65, 0.06, color);
  ['#E89A00', '#1677D2', '#D9304C'].forEach((shade, i) => kit.box(-2.8, 0.5 + i * 0.36, 2.4, 1.5 - i * 0.2, 0.34, 1, shade));
  person(kit, -0.8, 2, '#FFB020');
  person(kit, 0.2, 2.6, '#1677D2');
  person(kit, 1.2, 1.7, '#D6468F');
}

function driving(kit, color) {
  kit.box(-0.8, 0.5, -1.8, 5.6, 3, 2.8, WALL);
  kit.box(-0.8, 3.5, -1.8, 5.9, 0.4, 3.1, color);
  kit.box(-2.1, 0.5, -0.36, 2.2, 2.3, 0.1, DARK);
  kit.windows(0.7, 1.4, -0.36, { cols: 2, rows: 1, w: 0.7, h: 1, gapX: 0.3 });
  kit.box(0, 0.5, 2, 8.4, 0.06, 3.4, '#3A4A60');
  for (let x = -3.4; x <= 3.4; x += 1.7) kit.box(x, 0.57, 2, 0.8, 0.02, 0.12, '#FFFFFF', { glow: true });
  car(kit, -1.7, 1.2, color);
  car(kit, 1.7, 2.8, '#FFFFFF');
  for (const x of [-3.6, -0.2, 0.9, 3.5]) {
    kit.cone(x, 0.56, x > 0 ? 1 : 3.2, 0.24, 0.6, '#FF7A1A');
  }
  kit.cylinder(3.1, 0.5, -1.4, 0.08, 2.4, METAL);
  kit.box(3.1, 2.9, -1.4, 0.45, 1.1, 0.3, DARK);
  ['#FF5A5A', '#FFC93D', '#4ADE80'].forEach((shade, i) => kit.box(3.1, 3.65 - i * 0.34, -1.22, 0.22, 0.22, 0.06, shade, { glow: true }));
}

function clinic(kit, color) {
  kit.box(-0.6, 0.5, -1.5, 5.4, 3.8, 3.2, '#F4FBFA');
  kit.box(-0.6, 4.3, -1.5, 5.7, 0.35, 3.5, color);
  kit.box(-0.6, 2.75, 0.16, 0.55, 1.4, 0.1, color, { glow: true });
  kit.box(-0.6, 3.17, 0.16, 1.4, 0.55, 0.1, color, { glow: true });
  kit.box(-0.6, 0.5, 0.16, 1.7, 1.7, 0.1, GLASS, { glow: true });
  kit.windows(-2.6, 1, 0.14, { cols: 1, rows: 3, w: 0.7 });
  kit.windows(1.4, 1, 0.14, { cols: 1, rows: 3, w: 0.7 });
  kit.box(2.1, 0.85, 2.3, 2.2, 1.1, 1.2, '#FFFFFF');
  kit.box(3.45, 0.85, 2.3, 0.55, 0.75, 1.2, '#FFFFFF');
  kit.box(2.1, 1.3, 2.92, 2.2, 0.22, 0.05, color, { glow: true });
  kit.box(2.1, 1.95, 2.3, 0.4, 0.2, 0.7, '#FF5A5A', { glow: true });
  for (const x of [1.4, 3.2]) kit.box(x, 0.5, 2.3, 0.45, 0.4, 1.35, '#14202F');
  person(kit, -1.8, 2.2, color);
  tree(kit, -3.5, 2.6, 1);
}

function offices(kit, color) {
  kit.box(-1.2, 0.5, -1.4, 3.6, 7, 3.2, color);
  kit.windows(-1.2, 1.2, 0.24, { cols: 4, rows: 6, w: 0.55, h: 0.7, gapX: 0.22, color: '#CDEBFF' });
  kit.windows(0.64, 1.2, -1.4, { cols: 3, rows: 6, h: 0.7, color: '#CDEBFF', side: true });
  kit.box(2.3, 0.5, -1.2, 2.6, 4.4, 2.8, WALL);
  kit.windows(2.3, 1.2, 0.24, { cols: 3, rows: 3, w: 0.45, gapX: 0.3 });
  kit.box(-1.2, 7.5, -1.4, 2, 0.5, 1.8, DARK);
  kit.cylinder(-1.2, 8, -1.4, 0.06, 1.8, METAL);
  kit.box(-1.2, 9.8, -1.4, 0.2, 0.2, 0.2, '#FF5A5A', { glow: true });
  car(kit, 2.6, 2.4, '#FFFFFF');
  car(kit, 0, 3, '#FFB020');
  person(kit, -2.4, 2, '#0C1C2E');
  person(kit, -1.6, 2.6, '#FFFFFF');
  tree(kit, -3.6, 1.2, 1.1);
}

export const BUILDERS = {
  commerce: shop,
  restaurant,
  hotel,
  beaute: beauty,
  ecole: school,
  auto: driving,
  sante: clinic,
  entreprise: offices,
};

export { tree, car };
