import * as T from 'three';
import { Kit, Parts, Point, sides, V, Tint, finishes } from './cyclist-mesh';
import { crank, makeBike, pedalY, pedalZ } from './cyclist-bike';
import { paintColors } from './ride';

const skin = 0xc48562,
  skinShade = 0xa76747,
  graphite = 0x20232b,
  black = 0x14161c;
const gear = [0xf6f5ec, 0x1984db, 0x292b32];
const stripes = [0xfdf9ea, 0x89e4ff, 0xffcc6a];
const group = (parent: T.Group) => {
  const node = new T.Group();
  parent.add(node);
  return node;
};

function drawJersey(canvas: HTMLCanvasElement, tier: number, index: number) {
  const scale = canvas.width / 1024;
  const g = canvas.getContext('2d')!;
  g.setTransform(scale, 0, 0, scale, 0, 0);
  const primary = paintColors[index].hex;
  const shadow = ['#072f27', '#530d25', '#10294b', '#d99009'][index];
  const accent = index === 3 ? '#18212d' : ['#fffaf2', '#beefff', '#ffcf7a'][tier];
  const base = g.createLinearGradient(0, 0, 0, 512);
  base.addColorStop(0, primary);
  base.addColorStop(0.53, primary);
  base.addColorStop(1, shadow);
  g.fillStyle = base;
  g.fillRect(0, 0, 1024, 512);
  // 側邊透氣片、反光滾邊與背袋
  for (const side of sides) {
    g.save();
    g.translate(512, 0);
    g.scale(side, 1);
    g.fillStyle = shadow;
    g.beginPath();
    g.moveTo(327, 123);
    g.lineTo(226, 139);
    g.lineTo(161, 512);
    g.lineTo(313, 512);
    g.fill();
    g.fillStyle = accent;
    g.globalAlpha = 0.35;
    for (let y = 190; y < 512; y += 9) {
      for (let x = 239; x < 320; x += 8) g.fillRect(x - y * 0.08, y, 2, 3);
    }
    g.globalAlpha = 0.8;
    g.fillRect(306, 189, 3, 298);
    g.fillRect(500, 0, 4, 512);
    g.fillStyle = '#090b13';
    g.fillRect(507, 0, 5, 512);
    g.restore();
  }
  g.fillStyle = 'rgba(14,10,20,.2)';
  g.fillRect(350, 351, 324, 139);
  g.fillRect(350, 343, 324, 8);
  for (let x = 350; x < 684; x += 108) g.fillRect(x, 343, 4, 147);
  // 弧形車縫與口袋旁受張力的布面褶痕
  for (const side of sides) {
    g.save();
    g.translate(512, 0);
    g.scale(side, 1);
    for (const [dy, stroke] of [
      [0, 'rgba(0,0,0,.2)'],
      [2, 'rgba(255,255,255,.22)'],
    ] as const) {
      g.translate(0, dy);
      g.strokeStyle = stroke;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(100, 0);
      g.bezierCurveTo(121, 38, 127, 78, 240, 137);
      g.stroke();
      g.beginPath();
      g.moveTo(162, 493);
      g.bezierCurveTo(167, 404, 143, 334, 240, 137);
      g.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const y = 265 + i * 37;
      const x = 35 + (i % 3) * 32;
      const grad = g.createLinearGradient(0, y - 24, 0, y + 12);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.54, 'rgba(0,0,0,.15)');
      grad.addColorStop(0.72, 'rgba(255,255,255,.09)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(x, y - 14);
      g.quadraticCurveTo(134, y - 15, 170, y - 4);
      g.lineTo(167, y + 13);
      g.fill();
    }
    g.restore();
  }
  g.fillStyle = accent;
  g.fillRect(353, 350, 318, 3);
  g.fillRect(465, 458, 94, 6);
  g.fillRect(0, 492, 1024, 6);
  if (tier > 0) {
    for (const side of sides) {
      g.save();
      g.translate(512, 0);
      g.scale(side, 1);
      for (let strip = 0; strip <= tier; strip++) {
        g.beginPath();
        g.moveTo(108 + strip * 16, 22);
        g.lineTo(122 + strip * 16, 22);
        g.lineTo(205, 115 - strip * 11);
        g.lineTo(205, 128 - strip * 11);
        g.fill();
      }
      g.restore();
    }
    g.fillRect(0, 479, 1024, 4);
  }
  if (tier === 2) {
    g.fillStyle = '#171b22';
    g.fillRect(350, 358, 324, 65);
    g.fillStyle = '#ffcf7a';
    g.font = 'italic bold 28px Arial, sans-serif';
    g.textAlign = 'center';
    g.fillText('R A C I N G', 512, 401);
    g.fillStyle = accent;
  }
  g.textAlign = 'center';
  g.font = 'italic 1000 78px Arial, sans-serif';
  g.lineWidth = 3;
  g.strokeStyle = accent;
  g.strokeText('VÉLO', 506, 191);
  g.fillText('VÉLO', 506, 191);
  g.font = 'bold 18px Arial, sans-serif';
  g.fillText('K  Y  O  T  O', 510, 221);
  g.fillStyle = '#f8f4ed';
  g.fillRect(490, 56, 44, 29);
  g.fillStyle = '#d62827';
  g.beginPath();
  g.arc(512, 70, 9, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = accent;
  g.font = 'italic 1000 37px Arial, sans-serif';
  g.fillText('VÉLO', 921, 166);
  g.fillStyle = 'rgba(0,0,0,.07)';
  for (let y = 0; y < 512; y += 4) g.fillRect(0, y, 1024, 1);
}

function torso(body: T.Group, cloth: T.Material, kit: Required<Kit>, rival: boolean) {
  const tier = kit.jersey;
  const canvas = document.createElement('canvas');
  canvas.width = rival ? 256 : 1024;
  canvas.height = canvas.width / 2;
  drawJersey(canvas, tier, kit.jerseyColor);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const jersey = new Parts(rival),
    p = new Parts(rival);
  jersey.shape(
    [0, 0, 0],
    [
      [0.091, 0.148, 0.106, 0.004],
      [0.098, 0.151, 0.112, 0.004],
      [0.107, 0.149, 0.112, 0.004],
      [0.117, 0.151, 0.109, 0.007],
      [0.151, 0.146, 0.109, 0.012],
      [0.181, 0.144, 0.11, 0.018],
      [0.203, 0.143, 0.112, 0.018],
      [0.219, 0.144, 0.11, 0.019],
      [0.25, 0.142, 0.105, 0.025],
      [0.302, 0.145, 0.109, 0.029],
      [0.371, 0.157, 0.113, 0.03],
      [0.442, 0.173, 0.119, 0.018],
      [0.489, 0.187, 0.12, 0.009],
      [0.535, 0.197, 0.114, 0.002],
      [0.561, 0.19, 0.111],
      [0.588, 0.167, 0.098],
      [0.613, 0.124, 0.085],
      [0.631, 0.077, 0.075],
      [0.644, 0.066, 0.067],
    ],
    0xffffff,
    32,
  );
  jersey.mesh(body, new T.MeshStandardMaterial({ map, roughness: 0.84 }));
  p.shape(
    [0, 0, 0],
    [
      [-0.107, 0],
      [-0.102, 0.079, 0.048],
      [-0.09, 0.112, 0.075],
      [-0.074, 0.132, 0.091, 0.004],
      [-0.048, 0.151, 0.105, 0.008],
      [-0.023, 0.161, 0.116, 0.01],
      [0.004, 0.165, 0.121, 0.011],
      [0.033, 0.166, 0.122, 0.011],
      [0.067, 0.157, 0.116, 0.007],
      [0.122, 0.142, 0.099, 0.002],
      [0.132, 0.135, 0.095],
    ],
    graphite,
    24,
  );
  p.shape(
    [0, 0, 0],
    [
      [0.63, 0.079, 0.077],
      [0.65, 0.073, 0.071],
      [0.652, 0.064, 0.063],
    ],
    graphite,
  );
  p.shape(
    [0, 0, 0],
    [
      [0.65, 0.074, 0.072],
      [0.655, 0.073, 0.071],
    ],
    stripes[tier],
  );
  p.rod([0, 0.635, 0], [0, 0.758, 0.018], 0.066, skin, 0.06, 1, 20);
  p.mesh(body, cloth);
  return (index: number) => {
    drawJersey(canvas, tier, index);
    map.needsUpdate = true;
  };
}

/** 關節附近逐圈平滑分配轉角，使膝、肘彎曲時仍有連續的皮膚表面。 */
function flexJoint(mesh: T.Mesh, center: number, span: number) {
  const pos = mesh.geometry.getAttribute('position') as T.BufferAttribute;
  const normal = mesh.geometry.getAttribute('normal') as T.BufferAttribute;
  const rows = new Map<number, { i: number; z: number; ny: number; nz: number }[]>();
  let end = 0;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) - center;
    if (y <= -span) continue;
    if (!rows.has(y)) rows.set(y, []);
    rows.get(y)!.push({ i, z: pos.getZ(i), ny: normal.getY(i), nz: normal.getZ(i) });
    end = i + 1;
  }
  pos.setUsage(T.DynamicDrawUsage);
  normal.setUsage(T.DynamicDrawUsage);
  let previous = Infinity;
  return (angle: number) => {
    if (Math.abs(angle - previous) < 0.0001) return;
    previous = angle;
    for (const [y, row] of rows) {
      const t = angle * T.MathUtils.smoothstep(y, -span, span);
      const c = Math.cos(t),
        s = Math.sin(t);
      const fold = angle * span * 0.14 * (1 - T.MathUtils.smoothstep(Math.abs(y), 0, span));
      for (const { i, z, ny, nz } of row) {
        const depth = z + fold * T.MathUtils.smoothstep(z * Math.sign(angle), -0.018, 0.036);
        pos.setY(i, center + y * c - depth * s);
        pos.setZ(i, y * s + depth * c);
        normal.setY(i, ny * c - nz * s);
        normal.setZ(i, ny * s + nz * c);
      }
    }
    for (const attribute of [pos, normal]) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, end * 3);
      attribute.needsUpdate = true;
    }
  };
}

function arm(
  root: T.Group,
  handlebars: T.Group,
  side: number,
  cloth: T.Material,
  tier: number,
  rival: boolean,
  fabric: Tint,
) {
  const upper = new Parts(rival),
    lower = new Parts(rival),
    hand = new Parts(rival);
  // 從肘部往上延伸至三角肌
  upper.shape(
    [0, 0, 0],
    [
      [0.067, 0.041, 0.052, -0.004],
      [0.08, 0.045, 0.056, -0.003],
      [0.119, 0.05, 0.063, -0.001],
      [0.155, 0.052, 0.069],
      [0.195, 0.055, 0.069, 0.004],
      [0.226, 0.056, 0.069, 0.004],
      [0.267, 0.065, 0.074],
      [0.298, 0.067, 0.076],
      [0.325, 0.059, 0.063, -0.002, -side * 0.006],
      [0.341, 0.047, 0.051, -0.003, -side * 0.013],
      [0.35, 0.028, 0.035, -0.005, -side * 0.024],
      [0.355, 0, 0, -0.006, -side * 0.031],
    ],
    fabric,
    18,
  );
  upper.shape(
    [0, 0, 0],
    [
      [0.065, 0.042, 0.053, -0.004],
      [0.084, 0.047, 0.058, -0.003],
    ],
    graphite,
  );
  upper.shape(
    [0, 0, 0],
    [
      [0.089, 0.047, 0.059, -0.003],
      [0.096, 0.049, 0.061, -0.002],
    ],
    stripes[tier],
  );
  for (let band = 0; band < tier; band++) {
    const y = 0.104 + band * 0.016;
    upper.shape(
      [0, 0, 0],
      [
        [y, 0.052, 0.066, -0.001],
        [y + 0.007, 0.052, 0.066, -0.001],
      ],
      stripes[tier],
    );
  }
  lower.shape(
    [0, 0, 0],
    [
      [-0.01, 0.021, 0.026],
      [0.045, 0.023, 0.028],
      [0.1, 0.026, 0.031],
      [0.15, 0.034, 0.038],
      [0.19, 0.04, 0.042, 0.002],
      [0.22, 0.041, 0.043, 0.004],
      [0.24, 0.038, 0.042, 0.005],
      [0.254, 0.036, 0.04, 0.005],
      [0.265, 0.035, 0.039, 0.005],
      [0.274, 0.035, 0.039, 0.005],
      [0.284, 0.036, 0.04, 0.004],
      [0.298, 0.037, 0.041, 0.002],
      [0.312, 0.037, 0.043],
      [0.326, 0.038, 0.046, -0.002],
      [0.342, 0.04, 0.05, -0.004],
      [0.36, 0.042, 0.053, -0.003],
    ],
    skin,
  );
  lower.shape(
    [0, 0, 0],
    [
      [-0.016, 0.024, 0.029],
      [0.023, 0.025, 0.03],
    ],
    black,
  );
  lower.shape(
    [0, 0, 0],
    [
      [0.016, 0.026, 0.031],
      [0.021, 0.026, 0.031],
    ],
    stripes[tier],
  );
  const x = side * 0.194;
  hand.oval([x, 0.871, -0.535], [0.031, 0.032, 0.057], graphite, 12, V(0, 1, 0.3));
  hand.oval([x - side * 0.023, 0.854, -0.544], [0.013, 0.021, 0.026], black);
  for (let j = 0; j < 4 && !rival; j++) {
    hand.oval([x + side * 0.016, 0.844 + j * 0.007, -0.523 - j * 0.015], [0.013, 0.022, 0.011], black, 8);
    hand.oval([x + side * 0.01, 0.825 + j * 0.007, -0.525 - j * 0.015], [0.012, 0.012, 0.009], skin, 8);
  }
  hand.mesh(handlebars, cloth);
  const forearm = lower.mesh(root, cloth);
  return { side, upper: upper.mesh(root, cloth), lower: forearm, flex: flexJoint(forearm, 0.274, 0.064) };
}

function headAndHelmet(body: T.Group, cloth: T.Material, shell: T.Material, tier: number, rival: boolean) {
  const head = group(body);
  head.position.set(0, 0.768, 0.032);
  const p = new Parts(rival),
    cap = new Parts(rival);
  if (rival) {
    p.oval([0, 0, 0], [0.078, 0.115, 0.098], skin, 20);
    p.oval([0, 0.025, 0.044], [0.08, 0.09, 0.07], black, 18);
    p.oval([0, 0.005, -0.075], [0.08, 0.033, 0.034], graphite, 16);
    p.oval([0, 0.082, 0.02], [0.108, 0.072, 0.144], gear[tier], 24);
    p.mesh(head, cloth);
    return head;
  }
  p.shape(
    [0, 0, 0],
    [
      [-0.113, 0.011, 0.012, -0.065],
      [-0.105, 0.032, 0.041, -0.049],
      [-0.092, 0.043, 0.057, -0.036],
      [-0.071, 0.059, 0.075, -0.02],
      [-0.05, 0.065, 0.083, -0.012],
      [-0.025, 0.073, 0.092, -0.005],
      [0.012, 0.078, 0.098, 0.001],
      [0.049, 0.079, 0.094, 0.002],
      [0.069, 0.074, 0.085, 0.002],
      [0.097, 0.065, 0.075],
      [0.113, 0],
    ],
    skin,
    24,
  );
  p.shape(
    [0, 0, -0.092],
    [
      [-0.043, 0.01, 0.008, -0.002],
      [-0.033, 0.015, 0.016, -0.006],
      [-0.024, 0.012, 0.016, -0.006],
      [0.012, 0.009, 0.007],
    ],
    skin,
    12,
  );
  p.oval([0, -0.062, -0.094], [0.021, 0.003, 0.003], 0x794439);
  p.oval([0, -0.067, -0.093], [0.017, 0.004, 0.003], skinShade);
  p.oval([0, 0.025, 0.044], [0.08, 0.091, 0.067], 0x26201f, 18);
  for (const side of sides) {
    p.oval([side * 0.074, -0.012, -0.001], [0.012, 0.031, 0.015], skin, 12);
    p.oval([side * 0.083, -0.012, 0.002], [0.004, 0.016, 0.008], skinShade);
    p.bend(
      [
        [side * 0.085, 0.047, -0.043],
        [side * 0.074, -0.034, -0.029],
        [side * 0.068, -0.059, -0.018],
        [side * 0.077, -0.022, 0.037],
        [side * 0.089, 0.045, 0.08],
      ],
      0.005,
      black,
    );
    p.bend(
      [
        [side * 0.069, -0.057, -0.018],
        [side * 0.048, -0.098, -0.036],
        [0, -0.111, -0.042],
      ],
      0.006,
      graphite,
      8,
    );
    cap.rod([side * 0.079, 0.013, -0.045], [side * 0.084, 0.018, 0.026], 0.004, black);
  }
  // 一體式曲面風鏡，海藍色鏡片朝天空的一側較亮
  const visor = (u: number, t: number) => {
    const a = (1 - u * 2) * 1.185;
    const bridge = Math.max(0, 1 - Math.abs(a) * 3.4);
    return V(
      0.091 * Math.sin(a),
      0.019 - (1 - t) * (0.052 - 0.026 * Math.pow(a / 1.185, 6) - 0.027 * bridge),
      -0.112 * Math.cos(a) + 0.005 * (1 - t),
    );
  };
  cap.grid(
    36,
    6,
    [0x151c2f, 0x1e3759, 0x202b40, 0x3274a2, 0x60a4c4, 0x266197],
    (u, j) => visor(u, j / 5),
    false,
  );
  cap.bend(
    Array.from({ length: 9 }, (_, i) => visor(i / 8, 1).toArray() as Point),
    0.004,
    black,
  );
  p.mesh(head, cloth);

  // 以橢球面為基準讓每道安全帽肋條順著頭型包覆，兩端收窄形成通風口。
  const contour = (a: number, b: number, scale: number) => {
    const z = -Math.cos(a) * Math.cos(b);
    return V(
      scale * 0.106 * Math.sin(b),
      0.023 - 0.01 * z + scale * 0.126 * Math.sin(a) * Math.cos(b),
      0.013 + scale * (0.138 + z * 0.011) * z,
    );
  };
  const halfPi = Math.PI / 2;
  cap.grid(40, 24, black, (u, j) => contour((j / 24) * Math.PI, (0.5 - u) * Math.PI, 0.944), false);
  const edge = (a: number, k: number) => {
    if (Math.abs(k) > 3) return Math.sign(k) * halfPi;
    return k * (0.326 - 0.032 * Math.cos(a * 2)) + Math.sign(k) * 0.075 * Math.max(0, Math.abs(k) - 1);
  };
  const vent = (a: number, k: number) => {
    if (Math.abs(k) > 3) return 0;
    const fraction = Math.max(0, Math.sin(1.21 * a - 0.18 - Math.abs(k) * 0.07));
    return 0.051 * Math.pow(fraction, 0.4);
  };
  for (let i = -3; i <= 3; i++) {
    cap.grid(
      10,
      28,
      gear[tier],
      (u, j) => {
        const a = (j / 27) * Math.PI;
        const left = edge(a, i - 0.5) + vent(a, i - 0.5);
        const right = edge(a, i + 0.5) - vent(a, i + 0.5);
        const b = T.MathUtils.lerp(right, left, Math.min(1, Math.max(0, (u - 0.1) / 0.8)));
        return contour(a, b, u === 0 || u === 1 ? 0.925 : 0.998 + 0.015 * Math.sin(Math.PI * u));
      },
      false,
    );
  }
  cap.shape(
    [0, 0, 0.024],
    [
      [0.015, 0.094, 0.131],
      [0.024, 0.105, 0.139],
      [0.035, 0.106, 0.139],
      [0.047, 0.105, 0.137],
    ],
    gear[tier],
    36,
  );
  if (tier > 0) {
    cap.grid(4, 28, stripes[tier], (u, j) => contour(0.21 + (j / 27) * 2.7, (0.5 - u) * 0.062, 1.02), false);
  }
  cap.oval([0, 0.022, 0.161], [0.036, 0.013, 0.008], graphite, 12);
  cap.oval([0, 0.021, 0.168], [0.022, 0.006, 0.004], tier === 2 ? stripes[2] : 0xe02a13);
  cap.mesh(head, shell);
  return head;
}

function leg(
  root: T.Group,
  side: number,
  cloth: T.Material,
  shell: T.Material,
  kit: Kit,
  rival: boolean,
  fabric: Tint,
) {
  const upper = new Parts(rival),
    lower = new Parts(rival),
    shoe = new Parts(rival);
  const trim = stripes[kit.jersey];
  upper.shape(
    [0, 0, 0],
    [
      [0.099, 0.063, 0.071, -0.002],
      [0.135, 0.067, 0.077, -0.005],
      [0.174, 0.074, 0.086, -0.008],
      [0.216, 0.08, 0.093, -0.009],
      [0.25, 0.081, 0.094, -0.009],
      [0.317, 0.083, 0.095, -0.004],
      [0.375, 0.084, 0.099, 0.003],
      [0.42, 0.084, 0.101, 0.004],
      [0.458, 0.08, 0.092],
      [0.496, 0.067, 0.07],
      [0.522, 0.037, 0.044],
      [0.534, 0],
    ],
    graphite,
    20,
  );
  upper.shape(
    [0, 0, 0],
    [
      [0.098, 0.064, 0.072, -0.002],
      [0.13, 0.068, 0.078, -0.005],
    ],
    black,
    20,
  );
  upper.shape(
    [0, 0, 0],
    [
      [0.109, 0.066, 0.076, -0.003],
      [0.114, 0.067, 0.077, -0.003],
    ],
    trim,
    20,
  );
  upper.bend(
    [
      [side * 0.071, 0.149, -0.005],
      [side * 0.082, 0.226, -0.008],
      [side * 0.085, 0.355, 0],
      [side * 0.084, 0.425, 0.004],
    ],
    0.0018,
    0x38383e,
    12,
    4,
  );
  upper.rod([side * 0.082, 0.235, -0.021], [side * 0.082, 0.259, 0.002], 0.004, trim);
  upper.rod([side * 0.082, 0.259, 0.002], [side * 0.082, 0.235, 0.015], 0.004, trim);
  lower.shape(
    [0, 0, 0],
    [
      [0.145, 0.036, 0.04, 0.005],
      [0.169, 0.039, 0.047, 0.006],
      [0.208, 0.046, 0.057, 0.012],
      [0.249, 0.05, 0.063, 0.016],
      [0.278, 0.051, 0.062, 0.016],
      [0.301, 0.051, 0.06, 0.015],
      [0.339, 0.046, 0.051, 0.008],
      [0.367, 0.044, 0.047, 0.003],
      [0.385, 0.045, 0.046],
      [0.401, 0.046, 0.047, -0.003],
      [0.415, 0.047, 0.048, -0.005],
      [0.43, 0.048, 0.05, -0.006],
      [0.443, 0.05, 0.052, -0.005],
      [0.457, 0.052, 0.055, -0.002],
      [0.476, 0.054, 0.058],
      [0.493, 0.056, 0.06],
      [0.51, 0.058, 0.063, -0.001],
      [0.533, 0.062, 0.069, -0.002],
      [0.553, 0.064, 0.072, -0.003],
    ],
    skin,
    18,
  );
  lower.shape(
    [0, 0, 0],
    [
      [-0.04, 0.034, 0.041],
      [-0.006, 0.035, 0.044],
      [0.017, 0.034, 0.04],
      [0.044, 0.031, 0.038, 0.003],
      [0.082, 0.031, 0.037, 0.004],
      [0.123, 0.035, 0.041, 0.005],
      [0.145, 0.04, 0.047, 0.006],
      [0.168, 0.041, 0.05, 0.006],
      [0.171, 0.041, 0.05, 0.006],
      [0.173, 0.038, 0.047, 0.006],
    ],
    0xe8e6df,
  );
  lower.shape(
    [0, 0, 0],
    [
      [0.138, 0.041, 0.047, 0.006],
      [0.144, 0.042, 0.049, 0.006],
    ],
    graphite,
  );
  lower.shape(
    [0, 0, 0],
    [
      [0.151, 0.042, 0.05, 0.006],
      [0.165, 0.043, 0.052, 0.006],
    ],
    fabric,
  );
  // 鎖鞋、旋鈕、鞋底、扣片與踏板
  shoe.disc([-side * 0.018, 0, 0], 0.076, 0.009, graphite, 10);
  shoe.oval([0, 0, 0], [0.042, 0.012, 0.035], black);
  shoe.oval([0, 0.015, 0], [0.029, 0.008, 0.03], 0xab3717);
  shoe.lengthwise(
    [0, 0, 0],
    [
      [-0.097, 0, 0, -0.039],
      [-0.091, 0.029, 0.013, -0.039],
      [-0.058, 0.045, 0.025, -0.045],
      [-0.008, 0.049, 0.028, -0.049],
      [0.029, 0.049, 0.035, -0.055],
      [0.069, 0.044, 0.044, -0.064],
      [0.094, 0.043, 0.047, -0.065],
      [0.133, 0.042, 0.042, -0.063],
      [0.153, 0.04, 0.045, -0.067],
      [0.17, 0.029, 0.041, -0.068],
      [0.177, 0, 0.015, -0.069],
    ],
    gear[kit.shoes],
    16,
  );
  shoe.lengthwise(
    [0, 0, 0],
    [
      [-0.094, 0.01, 0.003, -0.027],
      [-0.073, 0.04, 0.006, -0.023],
      [-0.011, 0.049, 0.006, -0.019],
      [0.05, 0.045, 0.006, -0.018],
      [0.13, 0.038, 0.008, -0.02],
      [0.158, 0.037, 0.008, -0.019],
      [0.172, 0.021, 0.006, -0.024],
    ],
    black,
  );
  for (let j = 0; j < 2 && !rival; j++) {
    const z = 0.016 + 0.037 * j;
    shoe.bend(
      [
        [-0.037, 0.059 + 0.01 * j, z],
        [0, 0.086 + 0.015 * j, z],
        [0.037, 0.059 + 0.01 * j, z],
      ],
      0.004,
      0x757980,
      7,
      5,
    );
    shoe.disc([side * 0.033, 0.075 + j * 0.013, z], 0.015, 0.011, black, 10);
  }
  shoe.oval([0, 0.064, 0.174], [0.027, 0.013, 0.006], kit.shoes === 2 ? stripes[2] : graphite);
  if (kit.shoes > 0) {
    shoe.bend(
      [
        [side * 0.049, 0.041, -0.025],
        [side * 0.046, 0.036, 0.024],
        [side * 0.043, 0.052, 0.09],
        [side * 0.039, 0.066, 0.154],
      ],
      0.004,
      stripes[kit.shoes],
      11,
    );
  }
  const shin = lower.mesh(root, cloth);
  return {
    side,
    upper: upper.mesh(root, cloth),
    lower: shin,
    foot: shoe.mesh(root, shell),
    flex: flexJoint(shin, 0.43, 0.084),
  };
}

type Posture = Pick<
  import('./ride').Ride,
  'wheelie' | 'slide' | 'crouch' | 'stand' | 'tuck' | 'lean' | 'air' | 'rearWheel'
>;

/** 由手腕或腳踝解雙連桿，讓轉把和重心側移時的手肘與膝蓋維持自然彎曲。 */
function articulate(
  lower: T.Mesh,
  upper: T.Mesh,
  x: number,
  y: number,
  z: number,
  endX: number,
  endY: number,
  endZ: number,
  a: number,
  b: number,
  direction: number,
) {
  const dx = endX - x,
    dy = endY - y,
    dz = endZ - z;
  const plane = Math.hypot(dy, dz);
  const distance = Math.hypot(dx, plane);
  const along = (distance * distance + a * a - b * b) / (2 * distance);
  const offset = Math.sqrt(Math.max(0, a * a - along * along)) * direction;
  const jointX = x + (along * dx) / distance;
  const jointY = y + (along * dy) / distance + (offset * dz) / plane;
  const jointZ = z + (along * dz) / distance - (offset * dy) / plane;
  lower.position.set(x, y, z);
  lower.rotation.set(
    Math.atan2(jointZ - z, jointY - y),
    0,
    -Math.atan2(jointX - x, Math.hypot(jointY - y, jointZ - z)),
  );
  upper.position.set(jointX, jointY, jointZ);
  upper.rotation.set(
    Math.atan2(endZ - jointZ, endY - jointY),
    0,
    -Math.atan2(endX - jointX, Math.hypot(endY - jointY, endZ - jointZ)),
  );
  lower.scale.y = upper.scale.y = Math.max(1, distance / (a + b));
}

function assemble(root: T.Group, kit: Required<Kit>, rival: boolean) {
  const shell = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.23 });
  const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  const { wheels, crankset, repaintFrame, handlebars, steer, wristPosition } = makeBike(
    root,
    shell,
    kit,
    rival,
  );
  const body = group(root);
  const fabric = new Tint(finishes[kit.jerseyColor]);
  const repaintTorso = torso(body, cloth, kit, rival);
  const head = headAndHelmet(body, cloth, shell, kit.helmet, rival);
  const arms = sides.map((side) => arm(root, handlebars, side, cloth, kit.jersey, rival, fabric));
  const legs = sides.map((side) => leg(root, side, cloth, shell, kit, rival, fabric));

  const shoulder = new T.Vector3(),
    wrist = new T.Vector3();
  const pose = (angle: number, roll: number, sprint: number, posture?: Posture) => {
    const { wheelie = 0, slide = 0, crouch = 0, stand = 0, tuck = 0, lean: bank = 0, air = 0 } = posture ?? {};
    steer(0.23 * slide - 0.06 * bank);
    wheels[0].rotation.x = -roll;
    wheels[1].rotation.x = -(posture?.rearWheel ?? roll);
    crankset.rotation.x = -angle;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const hipX = 0.025 * bank + 0.028 * slide + stand * 0.031 * c;
    const hipY =
      1.045 + 0.033 * sprint + (0.003 + sprint * 0.006) * c * c + 0.065 * stand - 0.055 * crouch + 0.05 * air;
    const hipZ = 0.237 - 0.048 * sprint - 0.092 * stand + 0.035 * wheelie - 0.045 * crouch - 0.044 * air;
    const lean =
      -0.975 - 0.135 * sprint - 0.1 * stand - 0.32 * tuck - 0.2 * crouch - 0.24 * air + 0.05 * wheelie;
    body.position.set(hipX, hipY, hipZ);
    body.rotation.set(
      lean,
      -0.035 * s - 0.1 * slide,
      (0.016 + sprint * 0.067 + stand * 0.063) * c + slide * 0.12,
      'XZY',
    );
    head.rotation.set(-lean - 0.16 - sprint * 0.06 - wheelie * 0.42 - tuck * 0.17, 0.029 * s - 0.12 * slide, 0);
    for (const { side, upper, lower, flex } of arms) {
      shoulder
        .set(side * 0.187, 0.544, 0)
        .applyQuaternion(body.quaternion)
        .add(body.position);
      wristPosition(side, wrist);
      articulate(lower, upper, wrist.x, wrist.y, wrist.z, shoulder.x, shoulder.y, shoulder.z, 0.274, 0.304, -1);
      flex(upper.rotation.x - lower.rotation.x);
    }
    for (const { side, upper, lower, foot, flex } of legs) {
      const y = pedalY - crank * side * c,
        z = pedalZ + crank * side * s;
      const pitch = -0.16 - side * 0.115 * c - side * 0.09 * s;
      foot.position.set(side * 0.103, y, z);
      foot.rotation.x = pitch;
      const ankleY = y + 0.099 * Math.cos(pitch) - 0.12 * Math.sin(pitch);
      const ankleZ = z + 0.099 * Math.sin(pitch) + 0.12 * Math.cos(pitch);
      articulate(lower, upper, side * 0.098, ankleY, ankleZ, hipX + side * 0.098, hipY, hipZ, 0.43, 0.45, 1);
      flex(upper.rotation.x - lower.rotation.x);
    }
  };
  return {
    pose,
    repaintFrame,
    repaintJersey(index: number) {
      fabric.set(finishes[index]);
      repaintTorso(index);
    },
  };
}

function clearModel(root: T.Group) {
  const materials = new Set<T.MeshStandardMaterial>();
  root.traverse((child) => {
    if (child instanceof T.Mesh) {
      child.geometry.dispose();
      materials.add(child.material);
    }
  });
  for (const material of materials) {
    material.map?.dispose();
    material.dispose();
  }
  root.clear();
}

export function createCyclist({ rival = false, kit }: { rival?: boolean; kit?: Kit } = {}) {
  const root = new T.Group();
  const normalize = (k: Kit): Required<Kit> => {
    const fallback = rival ? (k.jersey === 1 ? 2 : 1) : 0;
    const finish = (n?: number) => (n !== undefined && finishes[n] !== undefined ? n : fallback);
    return { ...k, bikeColor: finish(k.bikeColor), jerseyColor: finish(k.jerseyColor) };
  };
  let equipped = normalize(kit ?? { bike: 0, wheels: 0, jersey: 0, helmet: 0, shoes: 0 });
  let model = assemble(root, equipped, rival);
  let angle = 0.8,
    roll = 0,
    effort = 0;
  model.pose(angle, roll, effort);
  return {
    root,
    setKit(kit: Kit) {
      const changed =
        equipped.bike !== kit.bike ||
        equipped.wheels !== kit.wheels ||
        equipped.helmet !== kit.helmet ||
        equipped.shoes !== kit.shoes ||
        equipped.jersey !== kit.jersey;
      if (!changed && equipped.bikeColor === kit.bikeColor && equipped.jerseyColor === kit.jerseyColor) return;
      const next = normalize(kit);
      if (changed) {
        clearModel(root);
        model = assemble(root, next, rival);
        model.pose(angle, roll, effort);
      } else {
        if (equipped.bikeColor !== next.bikeColor) model.repaintFrame(next.bikeColor);
        if (equipped.jerseyColor !== next.jerseyColor) model.repaintJersey(next.jerseyColor);
      }
      equipped = next;
    },
    animate(crankRadians: number, wheelRadians: number, sprint: number, posture?: Posture) {
      angle = crankRadians;
      roll = wheelRadians;
      effort = sprint;
      model.pose(angle, roll, effort, posture);
    },
    dispose() {
      clearModel(root);
      root.removeFromParent();
    },
  };
}
