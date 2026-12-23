import { type Point, Architecture, sides } from './kyoto-geometry';
import { surface as s } from './kyoto-atlas';

const ink = 0x211f20,
  wood = 0x70412a,
  dark = 0x442920,
  plaster = 0xf1d4b3;
const slate = 0x6a6b70,
  cap = 0x47494a,
  bronze = 0x686248;
const red = 0xeb421e,
  gold = 0xe6ad4b;

export function torii(m: Architecture, small: boolean) {
  const radius = small ? 0.341 : 0.557;
  const x = small ? 5.415 : 6.06;
  const y = small ? 7.1 : 10.62;
  const width = x * 2 + (small ? 2.1 : 4.27);
  const under = y - (small ? 1.281 : 2.09);
  const thickness = small ? 0.436 : 0.66;
  for (const j of sides) {
    const a = j * x,
      b = j * (x - (small ? 0.08 : 0.196));
    m.post(a, -0.25, 0, radius * 1.28, 0.41, 0x706b62, 16, radius * 1.25, s.stucco);
    m.rod([a, 0.047, 0], [b, y + 0.048, 0], radius, 0xff4620, small ? 12 : 20, radius * 0.943, s.paint, false);
    const base = small ? 0.92 : 1.53;
    m.rod(
      [a, 0.105, 0],
      [a, base + 0.105, 0],
      radius * 1.132,
      ink,
      small ? 12 : 20,
      radius * 1.1,
      s.paint,
      false,
    );
    m.post(a, base + 0.105, 0, radius * 1.142, 0.062, 0x45403c, small ? 12 : 20);
    m.post(b, y - 0.417, 0, radius * 1.113, 0.2, 0x922612, 16);
    m.post(b, y - 0.301, 0, radius * 1.336, 0.198, red, 16, radius * 1.477);
    m.box(b + j * radius, under + thickness / 2 + 0.063, 0, 0.416, 0.166, 0.246, 0x8d2412);
    if (small) {
      m.panel(a - j * 0.02, 2.576, -radius * 1.005, 0.267, 0.808, 0xffffff, s.offering, Math.PI);
    }
  }
  m.box(0, under, 0, width - 1.36, thickness, radius, red);
  m.box(0, (under + y) / 2, 0, radius * 1.43, y - under, radius * 0.95, 0xbe3016);
  if (small) {
    m.box(0, y, 0, width - 0.252, 0.44, 0.74, red);
    m.box(0, y + 0.329, 0, width, 0.272, 0.831, ink);
  } else {
    const layers = [
      [-0.174, 0.312, 1.023, 0xc43415],
      [0.127, 0.396, 1.173, red],
      [0.514, 0.454, 1.315, ink],
    ];
    layers.forEach(([y0, h, depth, color], k) => {
      const beam = (t: number, offset: number, side: number): Point => [
        (width * 0.5 - (2 - k) * 0.248 + offset * 0.41) * t,
        y + y0 + offset + 0.67 * t ** 4,
        side * depth * 0.5,
      ];
      const steps = 16;
      for (let i = 0; i < steps; i++) {
        const u = (i * 2) / steps - 1,
          v = u + 2 / steps;
        m.face(beam(u, 0, 1), beam(v, 0, 1), beam(v, h, 1), beam(u, h, 1), color);
        m.face(beam(v, 0, -1), beam(u, 0, -1), beam(u, h, -1), beam(v, h, -1), color);
        m.face(beam(u, h, 1), beam(v, h, 1), beam(v, h, -1), beam(u, h, -1), color);
        m.face(beam(v, 0, 1), beam(u, 0, 1), beam(u, 0, -1), beam(v, 0, -1), color, 0, 0.56);
      }
      for (const i of sides) m.face(beam(i, 0, i), beam(i, 0, -i), beam(i, h, -i), beam(i, h, i), color);
    });
    for (const side of sides) {
      m.box(0, under + 1.04, 0.41 * side, 1.163, 1.938, 0.207, ink);
      m.box(0, under + 1.04, 0.517 * side, 1.076, 1.846, 0.057, gold);
      m.panel(0, under + 1.04, 0.556 * side, 0.98, 1.755, 0xffffff, s.plaque, side > 0 ? 0 : Math.PI);
    }
  }
}

/** One hipped roof. Its corners lift and the rafters follow the curve of the eaves. */
function pagodaRoof(m: Architecture, radius: number, y: number, top: boolean) {
  const inner = top ? 0.336 : radius * 0.393;
  const rise = top ? 3.718 : 2.855;
  for (let side = 0; side < 4; side++) {
    const c = Math.round(Math.cos((side * Math.PI) / 2)),
      s1 = Math.round(Math.sin((side * Math.PI) / 2));
    const p = (u: number, t: number, dy = 0): Point => {
      const z = radius + (inner - radius) * t;
      const x = u * z;
      const lift = 0.092 * radius * u ** 4 * (1 - t) + t * rise * (0.58 + 0.42 * t);
      return [x * c + z * s1, y + dy + lift, z * c - x * s1];
    };
    const n = 16;
    for (let i = 0; i < n; i++) {
      const u = (i * 2) / n - 1,
        v = u + 2 / n;
      for (let j = 0; j < 3; j++) {
        const a = j / 3,
          b = (j + 1) / 3;
        m.face(p(u, a), p(v, a), p(v, b), p(u, b), 0x8d8c8d, s.roof, 1, i / n, (i + 1) / n, a, b);
        m.face(p(v, a, -0.39), p(u, a, -0.39), p(u, b, -0.39), p(v, b, -0.39), dark, s.board, 0.8 - a * 0.54);
      }
      m.face(p(u, 0, -0.388), p(v, 0, -0.388), p(v, 0, -0.167), p(u, 0, -0.167), wood);
      m.face(p(u, 0, -0.168), p(v, 0, -0.168), p(v, 0), p(u, 0), cap);
      m.rod(p(u, 0, 0.016), p(v, 0, 0.016), 0.087, slate, 5, 0.087, 0, false);
      m.rod(p(u, 0.011, -0.4), p(u, 0.763, -0.4), 0.094, wood, 4);
    }
    for (let j = 0; j < 5; j++) m.rod(p(1, j / 5, 0.127), p(1, (j + 1) / 5, 0.127), 0.173, cap, 6);
    m.rod(p(1, 0, 0.023), p(1, 0, 0.485), 0.248, cap, 7, 0.154);
    m.rod(p(1, 0.03, -0.21), p(1, 0.03, -1.164), 0.031, bronze, 4);
    m.rod(p(1, 0.03, -1.139), p(1, 0.03, -0.741), 0.147, bronze, 6, 0.06);
  }
}

export function pagoda(m: Architecture) {
  for (let i = 0; i < 4; i++) {
    const w = 14 - i * 0.6;
    m.box(0, 0.123 + i * 0.242, 0, w, 0.244, w, 0x93928f, s.stone);
  }
  for (let level = 0; level < 5; level++) {
    const y = 7 + level * 5.5;
    const r = 8 - level * 0.572;
    const width = r * 1.016;
    const floor = level === 0 ? 0.968 : y - 5.51;
    const h = y - floor - 0.713;
    m.box(0, floor + h * 0.5, 0, width, h, width, plaster, s.plaster);
    m.box(0, y - 1.14, 0, width + 0.559, 0.62, width + 0.559, dark, s.board);
    m.box(0, y + 0.43, 0, width + 0.343, 2.777, width + 0.343, dark, s.board);
    for (let side = 0; side < 4; side++) {
      const a = (side * Math.PI) / 2,
        c = Math.round(Math.cos(a)),
        sn = Math.round(Math.sin(a));
      const section = (
        x: number,
        py: number,
        z: number,
        w: number,
        h: number,
        d: number,
        color: number,
        tile = 0,
      ) => {
        m.box(x * c + z * sn, py, z * c - x * sn, side % 2 ? d : w, h, side % 2 ? w : d, color, tile);
      };
      const z = width / 2;
      for (const j of [-1.5, -0.5, 0.5, 1.5]) {
        const x = (j * width) / 3;
        section(x, floor + h / 2, z + 0.02, 0.314, h, 0.315, wood, s.cedar);
        section(x, y - 0.257, z + 0.803, 0.422, 1.2, 0.491, wood, s.cedar);
        section(x, y + 0.107, z + 1.426, 0.478, 0.37, 1.929, dark, s.cedar);
        for (let k = 0; k < 3; k++) {
          section(
            x,
            y - 1.803 + k * 0.444,
            z + 0.197 * (k + 1),
            0.628 + 0.42 * k,
            0.237,
            0.59 + 0.29 * k,
            k === 1 ? dark : wood,
            s.cedar,
          );
          section(x, y - 1.592 + k * 0.434, z + 0.271 * (k + 1), 0.285, 0.3, 0.548 + 0.492 * k, 0x946243);
        }
      }
      for (const j of [-1, 0, 1]) {
        const x = (j * width) / 3;
        section(x, y - 2.915, z + 0.039, width * 0.259, 1.494, 0.142, wood, s.slats);
        if (!level) section(x, 2.354, z + 0.031, width * 0.26, 2.788, 0.106, wood, s.board);
      }
      for (const t of [-1.96, -3.651]) section(0, y + t, z + 0.132, width + 0.5, 0.247, 0.222, wood, s.cedar);
      if (level) {
        section(0, y - 3.866, z + 0.536, width + 2.222, 0.233, 1.275, dark);
        section(0, y - 3.012, z + 0.974, width + 2.222, 0.122, 0.13, wood);
        section(0, y - 3.562, z + 0.974, width + 2.222, 0.108, 0.13, wood);
        for (let j = -5; j <= 5; j++)
          section((j * (width + 1.984)) / 10, y - 3.355, z + 0.974, 0.113, 0.908, 0.127, wood);
      }
    }
    pagodaRoof(m, r, y, level === 4);
  }
  m.post(0, 32.531, 0, 0.681, 0.835, bronze, 10, 0.344);
  m.post(0, 33.286, 0, 0.172, 11.689, bronze, 10, 0.054);
  for (let i = 0; i < 9; i++) {
    const r = 1.215 - 0.067 * i;
    m.post(0, 33.834 + i * 0.935, 0, r, 0.225, bronze, 14, r * 0.709);
  }
  for (const i of sides) {
    m.rod([i * 1.047, 33.821, 0], [i * 0.591, 41.366, 0], 0.036, bronze, 5);
    m.rod([0, 33.821, i * 1.047], [0, 41.366, i * 0.591], 0.036, bronze, 5);
  }
  m.post(0, 41.824, 0, 0.456, 2.107, 0x877654, 10, 0.185);
  m.post(0, 43.89, 0, 0.346, 0.66, 0x907954, 10, 0.076);
}

export function tower(m: Architecture) {
  const concrete = 0xecdfc5;
  m.box(0, 11.92, 0, 32.71, 24.175, 32.71, concrete, s.stucco);
  for (let i = 0; i < 7; i++) {
    m.box(0, 2.1 + 3.2 * i, 0, 32.93, 1.983, 32.93, 0xe1eaed, s.tower);
    m.box(0, 3.37 + 3.2 * i, 0, 33.16, 0.246, 33.16, 0xe3d7c2);
  }
  m.post(0, 23.991, 0, 13.851, 3.009, 0x928675, 32, 12.921);
  for (const [y, r, h, end, color] of [
    [27, 9.6, 11, 5.9, 0xf1eee4],
    [38, 5.9, 17, 3.8, 0xf5f3ed],
    [55, 3.8, 14, 3.24, 0xf4f3ee],
    [69, 3.24, 3, 4, 0xf3f3ee],
    [72, 4, 1.7, 6.71, 0xe8e4df],
    [73.7, 6.71, 0.65, 6.82, red],
    [74.35, 6.54, 3.1, 6.29, 0x555c63],
    [77.45, 6.94, 0.72, 6.84, 0xe8e4df],
    [78.17, 6.32, 2.34, 6.15, 0x52616a],
    [80.51, 6.61, 1.47, 5.73, red],
    [81.98, 4.14, 3.5, 3.5, 0xf1eee4],
    [85.48, 3.64, 1.83, 2.65, red],
    [87.31, 1.5, 4.91, 1.29, red],
    [92.22, 1.31, 3.18, 0.517, 0xf1eee4],
    [95.4, 0.517, 3.23, 0.332, red],
    [98.63, 0.18, 1.37, 0.104, ink],
  ])
    m.post(0, y, 0, r, h, color, 32, end);
  for (let j = 0; j < 24; j++) {
    const a = (j * Math.PI) / 12;
    const p = (r: number, y: number): Point => [Math.cos(a) * r, y, Math.sin(a) * r];
    m.rod(p(6.52, 74), p(6.21, 80.647), 0.089, 0xeee6d5, 6);
    if (j % 3 === 0) m.rod(p(6.37, 81.23), p(1.105, 92.08), 0.136, red, 6);
  }
  for (const y of [84.5, 88.3, 91.99]) m.post(0, y, 0, y > 87 ? 2.73 : 4.79, 0.302, red, 18);
}
