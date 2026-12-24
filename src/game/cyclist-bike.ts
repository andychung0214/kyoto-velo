import * as T from 'three';
import { Parts, Point, V, sides, tau, Kit, Tint, finishes } from './cyclist-mesh';

const rubber = 0x151519,
  carbon = 0x22242a,
  steel = 0x949ca2,
  alloy = 0x41464b;
const accents = [0xf8f4e9, 0x89e4ff, 0xffc460];
export const pedalY = 0.272,
  pedalZ = 0.084,
  crank = 0.172;
const hub = 0.5;
const zero: Point = [0, 0, 0];

function wheel(root: T.Group, metal: T.Material, rear: boolean, tier: number, rival: boolean) {
  const p = new Parts(rival);
  const accent = [0xeceae7, 0x087add, 0xffd580][tier];
  const r = [0.276, 0.256, 0.233][tier];
  // 700C 無內胎外胎、胎唇和不同框高的碳纖輪圈
  p.lathe(
    zero,
    [
      [-0.011, 0.311],
      [-0.014, 0.321],
      [-0.013, 0.33],
      [-0.008, 0.337],
      [0, 0.34],
      [0.008, 0.337],
      [0.013, 0.33],
      [0.014, 0.321],
      [0.011, 0.311],
    ],
    rubber,
    80,
  );
  p.lathe(
    zero,
    [
      [0, r],
      [-0.007, r + 0.004],
      [-0.013, 0.295],
      [-0.013, 0.312],
      [0.013, 0.312],
      [0.013, 0.295],
      [0.007, r + 0.004],
      [0, r],
    ],
    carbon,
    80,
  );
  p.disc(zero, 0.112, 0.012, alloy);
  for (const side of sides) {
    const trim = (r1: number, r2: number, color: number, start = 0, span = tau, n = 80) => {
      const a: [number, number] = [0.0136 * side, r1],
        b: [number, number] = [0.0136 * side, r2];
      p.lathe(zero, side === 1 ? [b, a] : [a, b], color, n, start, span);
    };
    if (!rival) trim(0.311, 0.315, tier === 2 ? 0xb5814d : 0x585659);
    for (let i = 0; i < 3 && !rival; i++) {
      const base = (tau * i) / 3;
      trim(0.297, 0.302, 0x494d50, base, 1.5, 20);
      for (let j = 0; j < 3; j++) trim(0.291, 0.305, accent, base + 0.082 * j, 0.058 - j * 0.014, 2);
      trim(0.296, 0.3, accent, base + 0.25, 0.22, 4);
    }
    const flange = side * (rear ? 0.026 : 0.032);
    p.disc([flange, 0, 0], 0.008, 0.025, carbon);
    const count = rival ? 6 : rear ? 12 : 10;
    for (let i = 0; i < count; i++) {
      const a = (tau * (i + (side > 0 ? 0.5 : 0))) / count;
      const b = a + (i % 2 ? 0.63 : -0.63);
      p.rod(
        [flange, 0.022 * Math.cos(b), 0.022 * Math.sin(b)],
        [0, r * Math.cos(a), r * Math.sin(a)],
        0.0011,
        0x37383a,
        0.0011,
        1,
        4,
      );
    }
  }
  p.disc([-0.044, 0, 0], 0.002, 0.075, steel, 36, 0.062);
  for (let i = 0; i < 6 && !rival; i++) {
    const a = (i * tau) / 6;
    p.rod(
      [-0.044, 0.016 * Math.cos(a), 0.016 * Math.sin(a)],
      [-0.044, 0.066 * Math.cos(a + 0.46), 0.066 * Math.sin(a + 0.46)],
      0.004,
      alloy,
      0.005,
      1,
      5,
    );
  }
  if (rear && !rival) {
    for (let gear = 0; gear < 11; gear++) {
      p.disc(
        [0.028 + gear * 0.00365, 0, 0],
        0.002,
        0.063 - gear * 0.004,
        gear % 2 === 0 ? steel : alloy,
        20,
        0.012,
      );
    }
  }
  const mesh = p.mesh(root, metal);
  mesh.position.set(0, 0.34, rear ? hub : -hub);
  return mesh;
}

function drivetrain(root: T.Group, p: Parts, metal: T.Material, rival: boolean) {
  const ring = new Parts(rival);
  ring.disc([0.048, 0, 0], 0.004, 0.102, alloy, 56, 0.078);
  ring.disc([0.043, 0, 0], 0.004, 0.073, steel, 40, 0.06);
  ring.disc(zero, 0.146, 0.017, carbon);
  for (let i = 0; i < 5 && !rival; i++) {
    const a = (i * tau) / 5;
    ring.rod([0.048, 0, 0], [0.048, 0.088 * Math.cos(a), 0.088 * Math.sin(a)], 0.017, carbon, 0.01);
    ring.disc([0.056, 0.081 * Math.cos(a), 0.081 * Math.sin(a)], 0.005, 0.005, steel, 8);
  }
  for (const side of sides) {
    const x = 0.064 * side;
    ring.rod([x, 0, 0], [x, -crank * side, 0], 0.012, carbon, 0.009, 1.52);
    ring.disc([x, -crank * side, 0], 0.02, 0.014, carbon);
    ring.disc([0.075 * side, -crank * side, 0], 0.006, 0.007, steel);
  }
  const spider = ring.mesh(root, metal);
  spider.position.set(0, pedalY, pedalZ);
  p.disc([0, pedalY, pedalZ], 0.08, 0.035, carbon);
  if (rival) return spider;
  // 後變速器、導輪與張緊的鏈條
  p.disc([0.05, 0.274, 0.528], 0.012, 0.021, alloy);
  p.disc([0.05, 0.188, 0.498], 0.012, 0.021, alloy);
  p.rod([0.064, 0.342, 0.49], [0.067, 0.274, 0.528], 0.016, carbon, 0.017);
  p.rod([0.059, 0.274, 0.528], [0.059, 0.188, 0.498], 0.009, carbon);
  p.bend(
    [
      [0.048, 0.374, 0.083],
      [0.049, 0.377, 0.497],
      [0.05, 0.367, 0.526],
      [0.05, 0.342, 0.535],
      [0.05, 0.318, 0.526],
      [0.05, 0.288, 0.51],
      [0.05, 0.264, 0.509],
      [0.05, 0.197, 0.518],
      [0.05, 0.176, 0.515],
      [0.05, 0.167, 0.498],
      [0.048, 0.17, 0.083],
    ],
    0.0044,
    steel,
    36,
    5,
  );
  p.lathe(
    [0.048, pedalY, pedalZ],
    [
      [-0.003, 0.102],
      [0.003, 0.102],
    ],
    steel,
    32,
    Math.PI,
    Math.PI,
  );
  return spider;
}

function cockpit(p: Parts) {
  const bar: Point = [0, 0.857, -0.45];
  p.rod([0, 0.795, -0.353], [0, 0.856, -0.337], 0.018, carbon);
  p.rod([0, 0.845, -0.341], bar, 0.017, carbon, 0.019);
  p.oval([0, 0.856, -0.337], [0.018, 0.005, 0.018], alloy);
  p.disc(bar, 0.07, 0.019, carbon);
  for (const side of sides) {
    const x = 0.194 * side;
    p.bend(
      [
        bar,
        [0.126 * side, 0.856, -0.449],
        [0.171 * side, 0.853, -0.458],
        [x, 0.851, -0.488],
        [x, 0.844, -0.55],
        [x, 0.805, -0.575],
        [x, 0.75, -0.54],
        [x, 0.727, -0.474],
        [x, 0.721, -0.425],
      ],
      0.0155,
      rubber,
      24,
    );
    p.oval([x, 0.858, -0.563], [0.019, 0.049, 0.026], carbon, 12, V(0, 0.84, -0.65));
    p.bend(
      [
        [x, 0.867, -0.588],
        [x, 0.831, -0.596],
        [x, 0.771, -0.601],
        [x, 0.748, -0.59],
      ],
      0.006,
      alloy,
      8,
    );
    p.oval([x, 0.721, -0.424], [0.015, 0.015, 0.006], steel);
    p.bend(
      [
        [x, 0.825, -0.54],
        [0.11 * side, 0.821, -0.49],
        [0.032 * side, 0.77, -0.395],
        [0.027 * side, 0.68, -0.395],
      ],
      0.002,
      rubber,
      9,
      5,
    );
  }
  p.rod(bar, [0, 0.861, -0.516], 0.007, alloy);
  p.oval([0, 0.863, -0.511], [0.031, 0.01, 0.043], carbon);
  p.oval([0, 0.869, -0.511], [0.024, 0.006, 0.036], 0x789fa7);
}

function decal(p: Parts, side: number, color: Tint) {
  // 單線字標沿下管延伸
  const letters = [
    [
      [0, 0],
      [0.34, 1],
      [0.68, 0],
    ],
    [
      [1.54, 0],
      [0.96, 0],
      [0.96, 1],
      [1.54, 1],
    ],
    [
      [0.96, 0.5],
      [1.43, 0.5],
    ],
    [
      [1.85, 0],
      [1.85, 1],
      [2.39, 1],
    ],
    [
      [2.8, 0],
      [3.16, 0],
      [3.31, 0.16],
      [3.31, 0.84],
      [3.16, 1],
      [2.8, 1],
      [2.65, 0.84],
      [2.65, 0.16],
      [2.8, 0],
    ],
  ];
  const point = ([u, v]: number[]): Point => {
    const a = 0.33 + (u - 1.65 - v * 0.13) * 0.055 * side,
      b = (0.5 - v) * 0.055;
    return [side * 0.0265, 0.272 + a * 0.665 + b * 0.747, 0.084 - a * 0.747 + b * 0.665];
  };
  for (const glyph of letters) {
    for (let j = 1; j < glyph.length; j++)
      p.rod(point(glyph[j - 1]), point(glyph[j]), 0.0046, color, 0.0046, 1, 5);
  }
}

export function makeBike(root: T.Group, metal: T.Material, kit: Required<Kit>, rival: boolean) {
  const bb: Point = [0, pedalY, pedalZ];
  const steerer: Point = [0, 0.674, -0.398];
  const top: Point = [0, 0.807, -0.349];
  const seat: Point = [0, 0.753, 0.231];
  // 以前叉上管為軸，讓前輪、煞車、車把與雙手一起轉向。
  const column = new T.Group();
  column.position.set(...steerer);
  const axisOfSteering = V(...top)
    .sub(column.position)
    .normalize();
  const handlebars = new T.Group();
  handlebars.position.copy(column.position).negate();
  column.add(handlebars);
  root.add(column);
  const wheels = [
    wheel(handlebars, metal, false, kit.wheels, rival),
    wheel(root, metal, true, kit.wheels, rival),
  ];
  const p = new Parts(rival),
    fork = new Parts(rival);
  const paint = new Tint(finishes[kit.bikeColor]);
  const lettering = (index: number) => (index === 3 ? 0x18212d : accents[kit.bike]);
  const accent = new Tint(lettering(kit.bikeColor));
  const aero = kit.bike * 0.004;
  const crankset = drivetrain(root, p, metal, rival);
  p.shape(
    bb,
    [
      [0, 0.036, 0.044],
      [0.084, 0.028, 0.048 + aero],
      [0.515, 0.025, 0.043 + aero],
      [0.618, 0.029, 0.05],
      [0.635, 0.018, 0.018],
    ],
    paint,
    14,
    V(0, 0.428, -0.481),
  );
  p.rod(bb, seat, 0.019, paint, 0.018, 1.71 + kit.bike * 0.12, 12);
  p.rod(seat, top, 0.018, paint, 0.024, 0.88, 12);
  p.oval(seat, [0.018, 0.019, 0.029], paint, 12);
  p.rod(steerer, top, 0.021, paint, 0.027, 1.54, 12);
  p.oval(top, [0.027, 0.012, 0.04], paint, 12, V(0, 0.95, 0.32));
  p.oval(steerer, [0.023, 0.029, 0.034], paint, 12, V(0, 0.95, 0.32));
  p.rod([0, 0.657, -0.406], steerer, 0.023, accent, 0.024, 1.4, 12);
  p.rod([0, 0.745, 0.229], [0, 0.929, 0.284], 0.012, paint, 0.011, 1.9, 12);
  p.rod([0, 0.785, 0.241], [0, 0.794, 0.243], 0.013, accent, 0.013, 1.96);
  p.oval([0, 0.925, 0.285], [0.023, 0.016, 0.026], alloy);
  for (const side of sides) {
    const front: Point = [side * 0.051, 0.34, -0.5],
      rear: Point = [side * 0.07, 0.34, 0.5];
    const dropout: Point = [side * 0.034, 0.63, -0.415];
    fork.rod(front, dropout, 0.009, paint, 0.013, 1.73 + kit.bike * 0.16, 10);
    fork.rod(dropout, steerer, 0.015, paint, 0.021, 1.5, 10);
    for (let band = 0; band <= kit.bike; band++) {
      const y = 0.444 + band * 0.028;
      const pos = (h: number): Point => [side * (0.051 - (h - 0.34) * 0.059), h, -0.5 + (h - 0.34) * 0.293];
      fork.rod(pos(y), pos(y + 0.014), 0.012, accent, 0.012, 1.78 + kit.bike * 0.16);
    }
    p.rod(rear, [side * 0.016, 0.651, 0.2], 0.007, paint, 0.009, 1.6);
    p.rod(rear, [side * 0.025, pedalY, pedalZ], 0.009, paint, 0.014, 1.44);
    for (const [part, point] of [
      [fork, front],
      [p, rear],
    ] as const) {
      part.disc(point, 0.021, 0.016, carbon);
      part.disc(point, 0.023, 0.006, steel, 8);
    }
    p.bend(
      [
        [side * 0.019, 0.95, 0.167],
        [side * 0.019, 0.923, 0.249],
        [side * 0.019, 0.925, 0.31],
        [side * 0.024, 0.961, 0.361],
      ],
      0.004,
      steel,
      9,
      6,
    );
    if (!rival) decal(p, side, accent);
  }
  if (kit.bike > 0) {
    for (let i = 0; i <= kit.bike; i++) {
      const t = 0.055 + 0.053 * i;
      const along = (s: number): Point => [0, seat[1] + s * 0.054, seat[2] - s * 0.58];
      p.rod(along(t), along(t + 0.03), 0.021, accent, 0.021, 0.88, 12);
    }
  }
  fork.oval([-0.05, 0.409, -0.48], [0.017, 0.031, 0.018], alloy);
  p.oval([-0.057, 0.367, 0.436], [0.017, 0.019, 0.03], alloy);
  p.lengthwise(
    [0, 0.96, 0.268],
    [
      [-0.145, 0.004, 0.003],
      [-0.138, 0.021, 0.011],
      [-0.06, 0.025, 0.012],
      [0, 0.042, 0.013],
      [0.06, 0.071, 0.015, -0.005],
      [0.096, 0.073, 0.016, -0.012],
      [0.113, 0.059, 0.014, -0.016],
      [0.118, 0.001, 0.004, -0.015],
    ],
    rubber,
  );
  // 水壺架與水壺
  const axis = V(0, 0.96, 0.29).normalize(),
    base: Point = [0, 0.394, 0.052];
  p.shape(
    base,
    [
      [0, 0],
      [0, 0.033],
      [0.01, 0.036],
      [0.126, 0.036],
      [0.144, 0.031],
      [0.16, 0.033],
      [0.17, 0.035],
      [0.179, 0.032],
      [0.179, 0],
    ],
    0xd0cbc7,
    14,
    axis,
  );
  p.shape(
    base,
    [
      [0.18, 0.034],
      [0.195, 0.033],
      [0.201, 0.012],
      [0.211, 0.01],
      [0.212, 0],
    ],
    accent,
    14,
    axis,
  );
  p.shape(
    base,
    [
      [0.017, 0.037],
      [0.032, 0.037],
    ],
    accent,
    14,
    axis,
  );
  for (const side of sides) {
    p.bend(
      [
        [0, 0.398, 0.116],
        [side * 0.027, 0.393, 0.054],
        [side * 0.038, 0.494, 0.083],
        [side * 0.022, 0.53, 0.117],
        [0, 0.527, 0.161],
      ],
      0.005,
      carbon,
      13,
      5,
    );
  }
  cockpit(fork);
  fork.mesh(handlebars, metal);
  p.mesh(root, metal);
  return {
    wheels,
    crankset,
    handlebars,
    steer(angle: number) {
      column.quaternion.setFromAxisAngle(axisOfSteering, angle);
    },
    wristPosition(side: number, out: T.Vector3) {
      return out
        .set(side * 0.187, 0.89, -0.494)
        .sub(column.position)
        .applyQuaternion(column.quaternion)
        .add(column.position);
    },
    repaintFrame(index: number) {
      paint.set(finishes[index]);
      accent.set(lettering(index));
    },
  };
}
