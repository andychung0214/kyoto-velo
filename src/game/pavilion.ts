import { Architecture, Point, sides } from './kyoto-geometry';
import { surface, randomSource } from './kyoto-atlas';

const gold = 0xffc838,
  glint = 0xffe58a,
  ochre = 0xbf6913,
  cedar = 0x674537,
  ink = 0x2c211a;

// 鏡湖池畔的金閣，三層各有不同的開間、欄杆與屋頂曲線。
function eaves(m: Architecture, y: number, width: number, depth: number, rise: number, cap: number) {
  for (let side = 0; side < 4; side++) {
    const c = Math.round(Math.cos((side * Math.PI) / 2)),
      s = Math.round(Math.sin((side * Math.PI) / 2));
    const point = (u: number, t: number, dy = 0): Point => {
      const x = u * ((side % 2 ? depth : width) * (1 - t) + cap * t);
      const z = (side % 2 ? width : depth) * (1 - t) + cap * t;
      return [x * c + z * s, y + dy + rise * t * (0.59 + 0.41 * t) + 0.55 * (1 - t) * u ** 4, z * c - x * s];
    };
    for (let i = 0; i < 18; i++) {
      const a = i / 9 - 1,
        b = (i + 1) / 9 - 1;
      for (let j = 0; j < 4; j++) {
        const t = j / 4,
          next = (j + 1) / 4;
        m.face(
          point(a, t),
          point(b, t),
          point(b, next),
          point(a, next),
          j % 2 ? 0x5a4536 : 0x564334,
          surface.roof,
          1,
          i / 18,
          (i + 1) / 18,
          t,
          next,
        );
        m.face(
          point(b, t, -0.28),
          point(a, t, -0.28),
          point(a, next, -0.28),
          point(b, next, -0.28),
          0x8e4f12,
          surface.cedar,
          0.64,
        );
      }
      m.face(point(a, 0, -0.28), point(b, 0, -0.28), point(b, 0), point(a, 0), 0x37271e);
      m.rod(point(a, 0, -0.2), point(b, 0, -0.2), 0.044, glint, 5, 0.044, 0, false);
      m.rod(point(a, 0, -0.31), point(a, 0.43, -0.32), 0.058, ochre, 4, 0.06, 0, false);
    }
    for (let i = 0; i < 6; i++)
      m.rod(point(1, i / 6, 0.04), point(1, (i + 1) / 6, 0.04), 0.08, 0x352820, 6, 0.08, 0, false);
  }
}

function story(m: Architecture, floor: number, y: number, w: number, d: number, height: number) {
  const base = floor === 0,
    top = floor === 2;
  const frame = base ? cedar : gold;
  m.box(0, y, 0, 2 * w + 2.16, 0.28, 2 * d + 2.16, frame, surface.cedar);
  m.box(0, y + 0.17, 0, 2 * w + 2.29, 0.09, 2 * d + 2.29, base ? 0xb69775 : glint);
  m.box(0, y + height * 0.51, 0, w * 2, height, d * 2, base ? 0xffedd1 : 0xffce45, surface.stucco);
  for (let side = 0; side < 4; side++) {
    const c = Math.round(Math.cos((side * Math.PI) / 2)),
      s = Math.round(Math.sin((side * Math.PI) / 2));
    const width = side % 2 ? d : w,
      depth = side % 2 ? w : d;
    const part = (
      x: number,
      dy: number,
      z: number,
      sx: number,
      sy: number,
      sz: number,
      col: number,
      tile = 0,
    ) => m.box(x * c + z * s, y + dy, z * c - x * s, side % 2 ? sz : sx, sy, side % 2 ? sx : sz, col, tile);
    const count = top ? 3 : side % 2 ? 4 : 5,
      bay = (width * 2) / count;
    for (let i = 0; i <= count; i++) {
      const x = -width + i * bay;
      part(x, height * 0.5, depth + 0.09, 0.2, height, 0.23, frame, surface.cedar);
      part(x, height - 0.44, depth + 0.43, 0.34, 0.22, 0.96, frame);
      part(x, height - 0.24, depth + 0.67, 0.55, 0.18, 1.46, base ? ink : glint);
      if (i === count) continue;
      const center = x + bay / 2;
      const doorway = base || i === Math.floor(count / 2);
      const sill = doorway ? 0.23 : 0.69;
      const opening = height - 0.77 - sill;
      part(
        center,
        sill + opening / 2,
        depth + 0.04,
        bay * 0.82,
        opening,
        0.07,
        base || doorway ? ink : 0xc17915,
        surface.board,
      );
      for (let j = -3; j <= 3; j++) {
        part(
          center + j * bay * 0.106,
          sill + opening / 2,
          depth + 0.105,
          0.046,
          opening,
          0.063,
          base ? 0x93603b : glint,
        );
      }
      for (const dy of [sill, sill + opening * 0.67, sill + opening])
        part(center, dy, depth + 0.12, bay * 0.91, 0.065, 0.082, frame);
    }
    for (const dy of [0.33, height - 0.69, height - 0.35])
      part(0, dy, depth + 0.13, width * 2 + 0.44, 0.14, 0.22, frame);
    // 張出式迴廊與金色擬寶珠。
    const edge = depth + 0.97;
    if (!base) {
      for (const dy of [0.34, 0.7, 0.99])
        part(0, dy, edge, width * 2 + 2.24, 0.073, 0.086, dy === 0.99 ? glint : gold);
      for (let i = 0; i <= count * 4; i++) {
        const x = (i / (2 * count) - 1) * (width + 0.97);
        const size = i % 4 === 0 ? 0.115 : 0.051;
        part(x, 0.62, edge, size, 0.91, size, gold);
        if (i % 4 === 0) part(x, 1.12, edge, 0.138, 0.148, 0.138, glint);
      }
    } else {
      for (let i = 0; i <= count; i++)
        part(((2 * i) / count - 1) * (width + 0.88), -0.48, edge - 0.13, 0.24, 1.09, 0.24, cedar);
    }
  }
}

export function pavilion(m: Architecture) {
  story(m, 0, 0.96, 5.25, 4.48, 3.42);
  eaves(m, 4.51, 7.95, 7.23, 1.22, 3.68);
  story(m, 1, 5.26, 5.02, 4.36, 3.3);
  eaves(m, 8.69, 7.86, 7.1, 1.86, 2.84);
  story(m, 2, 10.42, 3.14, 3.14, 2.92);
  eaves(m, 13.55, 5.64, 5.64, 2.76, 0.18);
  m.post(0, 16.27, 0, 0.4, 0.38, gold, 10, 0.2);
  m.rod([0, 16.63, -0.42], [0, 16.89, 0.43], 0.24, gold, 9, 0.14);
  m.rod([0, 16.84, 0.35], [0, 17.38, 0.46], 0.135, gold, 8, 0.09);
  m.rod([0, 17.36, 0.43], [0, 17.38, 0.9], 0.14, glint, 7, 0.012);
  for (const side of sides) {
    for (let i = 0; i < 6; i++) {
      m.rod(
        [0, 16.75, -0.09],
        [side * (1.25 - i * 0.07), 17.21 + i * 0.12, 0.31 - i * 0.19],
        0.162,
        gold,
        5,
        0.008,
      );
      m.rod([0, 16.69, -0.24], [side * i * 0.083, 16.42 + 0.038 * i, -1.63 + i * 0.12], 0.096, glint, 5, 0.009);
    }
  }
  // 水邊的釣殿與支柱。
  m.box(-7.25, 0.91, 0, 4, 0.27, 5.12, cedar, surface.cedar);
  for (const dx of [-8.93, -6.21]) for (const z of [-2.2, 0, 2.2]) m.post(dx, -0.2, z, 0.11, 4.23, cedar, 8);
  for (const z of sides) m.box(-7.43, 4, z * 1.42, 4.64, 0.27, 3.18, 0x4d3626, surface.roof, z * 0.32);

  const rng = randomSource(316);
  for (const [cx, cz, radius] of [
    [-8, -8, 6],
    [8, -6, 6],
    [12, 6, 3],
    [-12, 11, 3.4],
    [2, -10, 9],
  ]) {
    for (let i = 0; i < 30; i++) {
      const a = i * 2.4,
        r = radius * Math.sqrt(rng());
      const x = cx + Math.sin(a) * r,
        z = cz + Math.cos(a) * r;
      const size = 0.68 + rng() * 1.44;
      const height = 0.26 + (1 - r / radius) * 1.43 + rng() * 0.33;
      m.post(x, -0.38, z, size, height + 0.38, i % 3 ? 0x61605a : 0x858173, 6, size * 0.68, surface.stone);
      if (i % 4) m.post(x, height - 0.2, z, size * 0.71, 0.27, i % 2 ? 0x748734 : 0x636e30, 7, size * 0.57);
    }
  }
}
