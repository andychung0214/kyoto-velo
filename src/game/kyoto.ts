import * as THREE from 'three';
import { kyotoAtlas, randomSource, surface as s } from './kyoto-atlas';
import { Architecture, sides } from './kyoto-geometry';
import { pavilion } from './pavilion';
import { pagoda, torii, tower } from './kyoto-landmarks';

const ink = 0x272425,
  iron = 0x3a4140,
  wood = 0x66422d,
  lacquer = 0x412a22;
const cream = 0xffebc9,
  stone = 0x918b7d,
  slate = 0x777d81,
  vermilion = 0xe9431d;

function paperLantern(m: Architecture, x: number, y: number, z: number) {
  m.post(x, y - 0.39, z, 0.12, 0.78, ink);
  m.post(x, y - 0.35, z, 0.14, 0.11, 0xba321d, 12, 0.22);
  m.post(x, y - 0.24, z, 0.22, 0.48, 0xffffff, 16, 0.22, s.lantern);
  m.post(x, y + 0.24, z, 0.22, 0.11, 0xdb4023, 12, 0.14);
  for (const j of sides) {
    m.post(x, y + j * 0.29 - 0.008, z, 0.19, 0.016, 0x852214);
  }
  m.post(x, y + 0.39, z, 0.012, 0.35, ink, 6);
}

function garden(m: Architecture, seed: number, x: number, z: number) {
  const rng = randomSource(18300 + seed);
  const h = 0.33 + rng() * 0.28;
  const pot = [0x977355, 0x885342, 0x54584f, 0x575853, 0x696552][seed % 5];
  m.post(x, 0, z, h * 0.46, h, pot, 10, h * 0.67);
  m.post(x, h - 0.08, z, h * 0.73, 0.075, pot);
  m.post(x, h, z, h * 0.64, 0.01, 0x30261f);
  for (let i = 0; i < 45; i++) {
    const a = rng() * Math.PI * 2,
      r = rng() * 0.28 + 0.1;
    const px = x + Math.cos(a) * r,
      pz = z + Math.sin(a) * r;
    const py = h + (0.52 - r) * 1.75 + rng() * 0.2;
    const color = [0x4c672a, 0x63782d, 0x849137, 0x31502a, 0x32492d][i % 5];
    const dx = Math.sin(a) * 0.075,
      dz = -Math.cos(a) * 0.075;
    const ex = px + Math.cos(a) * 0.15,
      ez = pz + Math.sin(a) * 0.15;
    m.face(
      [x, h, z],
      [px - dx, py, pz - dz],
      [ex, py + rng() * 0.21, ez],
      [px + dx, py - 0.06, pz + dz],
      color,
    );
    m.face([px + dx, py - 0.06, pz + dz], [ex, py + 0.11, ez], [px - dx, py, pz - dz], [x, h, z], 0x496433);
  }
}

function serviceLines(m: Architecture, seed: number, pole: boolean) {
  const x = -3.63,
    z = 0.15;
  for (const [y, offset] of [
    [7.8, 0.53],
    [7.8, -0.53],
    [8.33, 0],
    [6.84, 0.05],
  ]) {
    const h = 0.025;
    const wire = z + offset;
    m.rod([-4.11, y, wire], [0, y - h, wire], 0.016, ink, 4, 0.016, 0, false);
    m.rod([0, y - h, wire], [4.11, y, wire], 0.016, ink, 4, 0.016, 0, false);
  }
  if (!pole) return;
  m.post(x, -0.1, z, 0.16, 8.46, 0x8b877c, 10, 0.102, s.stucco);
  m.box(x, 7.54, z, 0.092, 0.12, 1.28, iron);
  for (const j of sides) {
    m.post(x, 7.58, z + j * 0.53, 0.065, 0.23, 0xbbc1ae, 6);
    m.rod([x, 6.98, z], [x, 7.57, z + j * 0.57], 0.023, iron, 5);
  }
  for (const y of [1.8, 2.45, 5.8, 6.02, 6.9, 7.47, 7.63]) {
    m.post(x, y, z, 0.164 - 0.005 * y, 0.064, iron);
  }
  m.box(x + 0.26, 6.41, z - 0.1, 0.46, 0.79, 0.42, 0x6b6a60, s.stucco);
  m.box(x + 0.26, 6.84, z - 0.1, 0.53, 0.09, 0.47, 0x49453b);
  m.rod([x, 6.86, z], [0.2, 5.15, -1.5], 0.012, ink, 5);
  m.post(x, 0.17, z, 0.164, 1.32, 0x353631);
  for (let i = 0; i < 4; i++) m.post(x, 0.27 + 0.3 * i, z, 0.166, 0.126, 0xf0a327);
  m.box(x, 2.14, z + 0.154, 0.16, 0.56, 0.03, 0x27455a);
  m.panel(x, 2.14, z + 0.173, 0.14, 0.5, 0xffffff, s.shop + (seed % 9));
}

function eaves(
  m: Architecture,
  y: number,
  front: number,
  depth: number,
  width: number,
  angle: number,
  tileColor: number,
  beamColor: number,
  details = true,
) {
  const centerZ = front - depth / 2;
  const centerY = y + (depth / 2) * Math.tan(angle);
  const length = depth / Math.cos(angle);
  m.box(0, centerY - 0.152, centerZ, width - 0.015, 0.18, length, beamColor, s.cedar, angle);
  m.box(0, centerY, centerZ, width, 0.135, length + 0.045, tileColor, s.roof, angle);
  m.box(0, y - 0.168, front - 0.02, width, 0.145, 0.134, lacquer, s.cedar);
  m.rod([-width / 2, y - 0.106, front + 0.07], [width / 2, y - 0.106, front + 0.07], 0.056, iron, 7);
  const ribs = Math.round(width / 0.254);
  for (let i = 0; i < ribs; i++) {
    const x = ((i + 0.5) * width) / ribs - width / 2;
    m.rod(
      [x, y + 0.075, front + 0.086],
      [x, y + Math.tan(angle) * depth + 0.076, front - depth],
      0.048,
      tileColor,
      6,
      0.049,
    );
    if (details && i % 2 === 0) {
      m.box(x, y - 0.197 + 0.42 * Math.tan(angle), front - 0.49, 0.093, 0.125, 0.98, beamColor, s.cedar, angle);
    }
  }
}

function roof(m: Architecture, y: number, z: number, timber: number, tile: number) {
  const slope = 0.32,
    depth = 4.65;
  const height = Math.tan(slope) * depth;
  eaves(m, y, z, depth, 8.03, slope, tile, timber);
  m.box(0, y + height / 2, z - depth * 1.5, 8, 0.18, depth / Math.cos(slope), tile, s.roof, -slope);
  m.box(0, y + height + 0.09, z - depth, 8, 0.31, 0.36, slate, s.stucco);
  m.rod([-4.01, y + height + 0.28, z - depth], [4.01, y + height + 0.28, z - depth], 0.132, ink);
  for (const dir of sides) {
    const x = dir * 3.92;
    m.rod([x, y - 0.14, z], [x, y + height - 0.12, z - depth], 0.124, timber, 6);
    m.face(
      [x, y - 0.15, z - 0.4],
      [x, y - 0.15, z - depth * 2 + 0.4],
      [x, y + height, z - depth - 0.01],
      [x, y + height, z - depth + 0.01],
      cream,
      s.plaster,
    );
    m.face(
      [x, y - 0.15, z - depth * 2 + 0.4],
      [x, y - 0.15, z - 0.4],
      [x, y + height, z - depth + 0.01],
      [x, y + height, z - depth - 0.01],
      cream,
      s.plaster,
    );
  }
}

function shopFront(m: Architecture, seed: number, z: number, timber: number) {
  const rng = randomSource(seed + 901);
  const entry = [-1.9, 0, 1.9][seed % 3];
  m.box(0, 0.105, z - 0.025, 7.93, 0.21, 1.03, stone, s.stone);
  m.box(entry, 0.06, z + 0.66, 2.45, 0.12, 0.48, 0xa5998b, s.stone);
  for (let j = -2; j <= 2; j++) {
    const x = j * 1.53,
      door = Math.abs(x - entry) < 0.6;
    m.box(x, 1.4, z + 0.028, 1.49, 2.5, 0.046, 0xfff3df, door || rng() > 0.6 ? s.screen : s.glass);
    const rails = door ? 3 : 10;
    for (let i = 0; i < rails; i++) {
      const offset = ((i + 0.5) / rails - 0.5) * 1.47;
      m.box(x + offset, 1.38, z + 0.104, 0.044, 2.43, 0.063, timber, s.cedar);
    }
    for (const y of [0.29, 0.89, 2.26, 2.51]) m.box(x, y, z + 0.117, 1.5, 0.066, 0.107, timber, s.cedar);
    if (!door) m.box(x, 0.47, z + 0.099, 1.5, 0.54, 0.094, timber, s.board);
  }
  for (let j = 0; j <= 5; j++) m.box((j - 2.5) * 1.53, 1.39, z + 0.15, 0.148, 2.63, 0.194, timber, s.cedar);
  m.box(0, 2.68, z + 0.174, 7.95, 0.215, 0.204, timber, s.cedar);
  m.rod([entry - 1.28, 2.48, z + 0.394], [entry + 1.28, 2.48, z + 0.394], 0.029, 0xb68d59);
  for (let i = 0; i < 3; i++) {
    const x = entry + (i - 1) * 0.73;
    const height = 0.68 + rng() * 0.078;
    m.box(
      x,
      2.465 - height / 2,
      z + 0.405,
      0.704,
      height,
      0.031,
      0xffffff,
      s.drape + seed,
      -0.03 + rng() * 0.12,
    );
    for (const dx of sides) m.box(x + dx * 0.27, 2.47, z + 0.411, 0.059, 0.093, 0.042, ink);
  }
  const signX = entry > 0 ? -2.93 : 2.93;
  const signZ = z + 0.894;
  m.box(signX, 2.59, signZ - 0.22, 0.085, 0.092, 1.38, iron);
  m.box(signX, 1.89, signZ, 0.172, 1.35, 0.479, lacquer);
  for (const side of sides) {
    m.panel(signX + side * 0.088, 1.89, signZ, 0.424, 1.28, 0xffffff, s.shop + seed, (side * Math.PI) / 2);
  }
  m.box(-signX, 1.8, z + 0.25, 0.382, 1.397, 0.12, lacquer);
  m.panel(-signX, 1.8, z + 0.314, 0.32, 1.32, 0xffffff, s.shop + seed);
  paperLantern(m, entry + (entry <= 0 ? 1.35 : -1.35), 2.04, z + 0.86);
  if (seed % 2 === 0) paperLantern(m, entry + (entry <= 0 ? -1.35 : 1.35), 2.04, z + 1.1);
  const bench = signX * 0.69;
  m.box(bench, 0.49, z + 0.848, 1.64, 0.117, 0.43, timber, s.cedar);
  for (const i of sides) m.box(bench + 0.59 * i, 0.23, z + 0.848, 0.088, 0.46, 0.4, timber);
  if (seed % 3 !== 0) m.box(bench, 0.57, z + 0.848, 1.32, 0.064, 0.39, 0xab3122, s.paint);
  garden(m, seed, -3.25, z + 0.93);
  garden(m, seed + 1, 3.395, z + 0.8);
}

function machiya(m: Architecture, seed: number) {
  const rng = randomSource(968 + seed * 9);
  const z = -1.25 - rng() * 0.74 - (seed % 3) * 0.071;
  const timber = [0x66402f, 0x4c2f20, 0x885437, 0x624434, 0x3b302d][seed % 5];
  const tile = [0x6b707d, 0x898e95, 0x6a6968][seed % 3];
  const wall = [0xecd7b0, 0xf4ebd7, 0xddc7ab, 0xf7f6e5, 0xd1ae83][seed % 5];
  const h = seed === 4 || seed === 8 ? 3.73 : 5.59 + rng() * 1.48;
  m.box(0, h / 2 - 0.11, z - 3.7, 7.9, h, 7.4, wall, s.plaster);
  m.box(0, 0.064, z - 0.11, 7.999, 0.17, 2.63, 0x85786b, s.stone);
  shopFront(m, seed, z, timber);
  if (h > 4) {
    m.box(0, 3.36, z + 0.026, 7.911, 1.37, 0.092, timber, s.board);
    m.box(0, 4.03, z + 0.13, 7.88, 0.16, 0.18, timber, s.cedar);
    for (let i = -2; i <= 2; i++)
      m.box(i * 1.91, (h + 3.47) / 2, z + 0.089, 0.14, h - 3.47, 0.176, timber, s.cedar);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 1.91;
      if (seed % 3 === 2 && (i === 0 || i === 3)) continue;
      const height = Math.min(1.48, h - 4.61);
      m.box(
        x,
        4.17 + height / 2,
        z + 0.038,
        1.73,
        height,
        0.082,
        0xf4ece0,
        (seed + i) % 3 ? s.glass : s.screen,
      );
      for (const sign of sides) {
        m.box(x, 4.17 + height / 2 + (sign * height) / 2, z + 0.122, 1.8, 0.09, 0.167, timber, s.cedar);
      }
      for (let j = -5; j <= 5; j++)
        m.box(
          x + j * 0.147,
          4.17 + height / 2,
          z + 0.119,
          j === 0 ? 0.084 : 0.033,
          height,
          0.074,
          timber,
          s.cedar,
        );
      if (seed % 4 === 0)
        m.box(x, 4.17 + height * 0.79, z + 0.185, 1.69, height * 0.49, 0.04, 0xb59162, s.slats);
    }
    if (seed % 3 === 1) {
      m.box(0, 4, z + 0.369, 7.6, 0.086, 0.76, timber);
      for (let i = -19; i <= 19; i++) m.box(i * 0.19, 4.39, z + 0.678, 0.052, 0.73, 0.052, timber);
      m.box(0, 4.785, z + 0.677, 7.51, 0.082, 0.093, timber);
    }
    eaves(m, 2.993, z + 1.69, 1.759, 8.02, 0.364, tile, timber);
  }
  roof(m, h - (h < 4 ? 0.61 : 0), z + (h < 4 ? 1.79 : 0.97), timber, tile);
  m.post(3.71, 0.03, z + 0.29, 0.061, h - 0.87, iron);
  m.rod([3.71, 2.27, z + 0.29], [3.71, 2.9, z + 1.71], 0.061, iron);
  if (seed % 3 === 2) {
    m.post(-1.4, h, z - 3.43, 0.035, 3.29, iron);
    for (let i = 0; i < 4; i++) m.box(-1.4, h + 3.1, z - 3 - i * 0.2, 1.36, 0.029, 0.026, iron);
    m.box(-1.4, h + 3.1, z - 3.43, 0.03, 0.03, 1.32, iron);
  }
}

function apartment(m: Architecture, seed: number) {
  const floors = (seed % 4) + 3;
  const tone = [0xb8b4a1, 0x8c7964, 0xe0d7c7, 0xc7bbad][seed % 4];
  const z = -2.52,
    height = floors * 3.1;
  m.box(0, height / 2 - 0.14, z - 4.52, 7.89, height + 0.28, 9.04, tone, s.stucco);
  m.box(-1, height + 0.83, z - 5, 3.83, 1.67, 3.61, stone, s.plaster);
  for (let i = 0; i < floors; i++) {
    const y = i * 3.1;
    for (let j = -1; j <= 1; j++) {
      const x = j * 2.41;
      m.box(x, y + 1.375, z + 0.08, 2.15, 2.19, 0.166, iron);
      m.panel(x, y + 1.375, z + 0.17, 2.024, 2.07, 0xe2e5e6, s.glass);
      if (i > 0 && (seed + i + j) % 3 === 0) {
        m.box(x + 0.86, y + 0.674, z + 0.407, 0.69, 0.62, 0.41, cream, s.stucco);
        m.panel(x + 0.86, y + 0.674, z + 0.621, 0.5, 0.43, 0x7b7769, s.slats);
      }
    }
    m.box(0, y + 3.08, z + 0.644, 7.96, 0.234, 1.55, tone, s.stucco);
    for (const j of sides) {
      for (const offset of [-2.95, -6.29]) {
        m.panel(j * 3.969, y + 1.63, z + offset, 1.49, 1.247, 0xe4e2df, s.glass, (j * Math.PI) / 2);
        m.box(j * 3.989, y + 0.984, z + offset, 0.204, 0.081, 1.672, tone, s.stucco);
      }
    }
    if (i === 0) continue;
    m.box(0, y + 0.438, z + 1.325, 7.71, 0.607, 0.19, tone, s.stucco);
    for (let j = -15; j <= 15; j++) m.box(j * 0.238, y + 0.975, z + 1.33, 0.04, 0.49, 0.04, iron);
    m.box(0, y + 1.212, z + 1.331, 7.71, 0.074, 0.082, iron);
  }
  for (const j of sides) {
    m.box(j * 3.81, height / 2, z + 0.628, 0.28, height, 1.36, tone, s.stucco);
    m.post(j * 3.971, 0.02, z - 0.231, 0.061, height, 0x64635f, 6);
    garden(m, seed + j + 2, j * 2.949, z + 1.727);
  }
  m.box(0, 0.059, z + 1.056, 7.956, 0.16, 2.17, 0x887e70, s.stone);
  m.box(0, 2.597, z + 0.583, 6.535, 0.167, 1.27, iron, s.stucco);
}

function stoneLantern(m: Architecture, x: number, z: number) {
  const granite = 0xb0ac9e;
  m.box(x, 0.119, z, 0.84, 0.238, 0.84, stone, s.stucco);
  for (const [y, lower, upper, h] of [
    [0.231, 0.443, 0.22, 0.224],
    [0.441, 0.17, 0.135, 0.982],
    [1.404, 0.184, 0.394, 0.202],
    [1.599, 0.385, 0.389, 0.112],
    [2.164, 0.54, 0.187, 0.276],
    [2.437, 0.148, 0.035, 0.192],
  ])
    m.post(x, y, z, lower, h, granite, 8, upper, s.stucco);
  m.box(x, 1.954, z, 0.379, 0.499, 0.393, 0xffcd84);
  for (const a of sides)
    for (const b of sides) m.box(x + a * 0.215, 1.956, z + b * 0.215, 0.108, 0.487, 0.108, granite, s.stucco);
}

function wall(m: Architecture, shrine: boolean, seed: number) {
  const z = -1.38;
  m.box(0, 0.29, z - 1.85, 8.065, 0.63, 4.79, stone, s.stone);
  if (shrine && seed % 2 === 0) {
    for (let i = -9; i <= 9; i++) {
      const x = i * 0.421;
      m.box(x, 1.381, z, 0.22, 1.56, 0.173, vermilion, s.cedar);
      m.box(x, 2.174, z, 0.243, 0.078, 0.202, ink);
    }
    for (const y of [0.898, 1.79]) m.box(0, y, z + 0.109, 8.07, 0.137, 0.17, 0xaf3318);
    for (const j of sides) {
      m.box(j * 3.964, 1.472, z, 0.31, 1.99, 0.315, vermilion);
      m.box(j * 3.964, 2.466, z, 0.357, 0.155, 0.361, ink);
    }
  } else {
    m.box(0, 1.434, z - 0.264, 8.07, 1.721, 0.49, 0xe8d4b3, s.plaster);
    m.box(0, 0.64, z, 8.131, 0.127, 0.153, iron);
    for (const x of [-3.95, 3.95]) m.box(x, 1.433, z, 0.156, 1.709, 0.143, wood);
    eaves(m, 2.31, z + 0.394, 0.84, 8.13, 0.234, slate, wood, false);
    m.box(0, 2.48, z - 0.432, 8.108, 0.207, 0.247, iron, s.stucco);
  }
  if (shrine) stoneLantern(m, seed % 2 ? -1.9 : 1.8, -0.46);
  if (seed % 2 || !shrine) {
    garden(m, seed, 3.34, -0.409);
    garden(m, seed + 1, 2.64, -0.44);
  }
}

function shrineHall(m: Architecture, seed: number) {
  m.box(0, 0.26, -3.92, 7.956, 0.541, 6.149, stone, s.stone);
  m.box(0, 2.354, -4.546, 7.86, 3.769, 4.49, 0xe8d4af, s.plaster);
  for (const x of [-3.63, -1.235, 1.235, 3.63]) {
    m.post(x, 0.532, -1.164, 0.192, 0.328, iron);
    m.post(x, 0.852, -1.164, 0.167, 3.25, vermilion, 14);
    for (const y of [3.574, 3.989]) m.box(x, y, -1.164, 0.59, 0.167, 0.47, vermilion);
  }
  for (const x of [-2.443, 0, 2.443]) {
    m.box(x, 1.97, -2.167, 2.027, 2.847, 0.298, lacquer, s.board);
    m.panel(x, 2.267, -2.01, 1.845, 1.977, 0xffdca9, s.screen);
    for (let j = -5; j <= 5; j++) m.box(x + j * 0.177, 2.267, -1.958, 0.048, 2.082, 0.055, vermilion);
    paperLantern(m, x, 2.935, -1.091);
  }
  for (const y of [3.527, 3.841]) m.box(0, y, -1.164, 7.914, 0.181, 0.354, vermilion);
  m.box(0, 0.13, -0.493, 2.796, 0.26, 0.889, stone, s.stucco);
  m.box(0, 0.287, -0.722, 2.796, 0.291, 0.489, stone, s.stucco);
  roof(m, 4.21, 0.38, vermilion, 0x596064);
  stoneLantern(m, seed % 2 ? 3.18 : -3.18, -0.327);
}

export function createKyoto() {
  const material = new THREE.MeshLambertMaterial({
    map: kyotoAtlas(),
    vertexColors: true,
  });
  const templates = new Map<string, THREE.Mesh>();

  function copy(name: string, build: (m: Architecture) => void) {
    let model = templates.get(name);
    if (!model) {
      const m = new Architecture();
      build(m);
      model = m.build(material, name);
      templates.set(name, model);
    }
    return model.clone();
  }

  function block(kind: number, seed: number) {
    const variant = Math.abs(Math.trunc(seed)) % 10;
    return copy('kyoto-' + kind + '-' + variant, (m) => {
      if (variant === 9) {
        wall(m, kind === 2, variant);
      } else if (kind === 2) {
        if (variant === 0 || variant === 5) shrineHall(m, variant);
        else if (variant === 3 || variant === 7) machiya(m, variant);
        else wall(m, true, variant);
      } else {
        if (kind === 1 && [0, 2, 3, 5, 7].includes(variant)) apartment(m, variant);
        else machiya(m, variant);
        serviceLines(m, variant, variant % 3 === 0);
      }
    });
  }

  function landmark(kind: number) {
    return copy('landmark-' + kind, (m) => {
      if (kind === 0) pagoda(m);
      else if (kind === 1) tower(m);
      else if (kind === 4) pavilion(m);
      else torii(m, kind === 3);
    });
  }
  return { block, landmark };
}
