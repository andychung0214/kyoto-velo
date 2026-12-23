import * as T from 'three';

export const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
export const tau = Math.PI * 2;
export type Point = [number, number, number];
export type Profile = [distance: number, width: number, depth?: number, sweep?: number, side?: number][];
export const sides = [-1, 1];

export interface Kit {
  bike: number;
  wheels: number;
  helmet: number;
  jersey: number;
  shoes: number;
}

const up = V(0, 1, 0);
const longitudinal = V(0, 0, 1);
const rotationTo = (axis: T.Vector3) => new T.Quaternion().setFromUnitVectors(up, axis.normalize());

/** 共用同一套材質，將每一個剛體上的零件合併為一個網格。 */
export class Parts {
  constructor(private readonly coarse = false) {}

  private readonly pos: number[] = [];
  private readonly rgb: number[] = [];
  private readonly uv: number[] = [];
  private readonly index: number[] = [];
  private readonly seams: number[] = [];

  grid(
    cols: number,
    rows: number,
    color: number | number[],
    get: (u: number, row: number) => T.Vector3,
    loop = true,
    v?: (row: number) => number,
  ) {
    if (this.coarse && loop) cols = Math.max(4, Math.ceil(cols * 0.4));
    const tint = new T.Color();
    const base = this.pos.length / 3;
    for (let j = 0; j < rows; j++) {
      tint.setHex(typeof color === 'number' ? color : color[j]);
      for (let i = 0; i <= cols; i++) {
        const p = get(i / cols, j);
        this.pos.push(p.x, p.y, p.z);
        this.rgb.push(tint.r, tint.g, tint.b);
        this.uv.push(i / cols, v ? v(j) : j / (rows - 1));
        if (j && i) {
          const b = base + j * (cols + 1) + i - 1;
          const a = b - cols - 1;
          this.index.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
      if (loop) {
        const last = this.pos.length / 3 - 1;
        this.seams.push(last - cols, last);
      }
    }
  }

  /** 橢圓截面沿局部 Y 軸排列，sweep 與 side 控制每圈的偏移。 */
  shape(origin: Point, rings: Profile, color: number, n = 16, axis = up) {
    const q = rotationTo(axis.clone());
    const center = V(...origin);
    const y0 = rings[0][0],
      height = rings[rings.length - 1][0] - y0;
    this.grid(
      n,
      rings.length,
      color,
      (u, j) => {
        const [y, x, z = x, rear = 0, side = 0] = rings[j];
        return V(side - x * Math.sin(tau * u), y, rear - z * Math.cos(tau * u))
          .applyQuaternion(q)
          .add(center);
      },
      true,
      (j) => (rings[j][0] - y0) / (height || 1),
    );
  }

  oval(origin: Point, radii: Point, color: number, n = 10, axis = up) {
    const rings: Profile = [];
    const steps = this.coarse ? 4 : Math.max(5, Math.ceil(n / 2));
    for (let j = 0; j <= steps; j++) {
      const a = Math.PI * (j / steps - 0.5);
      rings.push([radii[1] * Math.sin(a), radii[0] * Math.cos(a), radii[2] * Math.cos(a)]);
    }
    this.shape(origin, rings, color, n, axis);
  }

  rod(a: Point, b: Point, radius: number, color: number, end = radius, depth = 1, n = 8) {
    const delta = V(...b).sub(V(...a));
    this.shape(
      a,
      [
        [0, radius, radius * depth],
        [delta.length(), end, end * depth],
      ],
      color,
      n,
      delta,
    );
  }

  /** 沿三維曲線平行移動截面的兩個基底方向，避免彎把與導線扭轉。 */
  bend(points: Point[], radius: number, color: number, steps = 14, n = 8) {
    if (this.coarse) steps = Math.ceil(steps * 0.5);
    const curve = new T.CatmullRomCurve3(points.map((p) => V(...p)));
    const frame = curve.computeFrenetFrames(steps, false);
    const path = curve.getSpacedPoints(steps);
    this.grid(n, path.length, color, (u, j) =>
      path[j]
        .clone()
        .addScaledVector(frame.normals[j], radius * Math.cos(tau * u))
        .addScaledVector(frame.binormals[j], radius * Math.sin(tau * u)),
    );
  }

  /** 繞 X 軸旋轉的輪圈剖面，支援輪圈上的弧形標線。 */
  lathe(origin: Point, profile: [number, number][], color: number, n = 40, start = 0, span = tau) {
    const [x, y, z] = origin;
    this.grid(
      n,
      profile.length,
      color,
      (u, j) => {
        const [offset, radius] = profile[j];
        const a = start + u * span;
        return V(x + offset, y + radius * Math.cos(a), z + radius * Math.sin(a));
      },
      span === tau,
    );
  }

  disc(origin: Point, width: number, radius: number, color: number, n = 16, hole = 0) {
    const h = width / 2;
    this.lathe(
      origin,
      [
        [-h, hole],
        [-h, radius],
        [h, radius],
        [h, hole],
        [-h, hole],
      ],
      color,
      n,
    );
  }

  lengthwise(origin: Point, rings: Profile, color: number, n = 14) {
    this.shape(origin, rings, color, n, longitudinal);
  }

  mesh(parent: T.Object3D, material: T.Material) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.index);
    g.computeVertexNormals();
    const normals = g.getAttribute('normal');
    for (let i = 0; i < this.seams.length; i += 2) {
      const a = this.seams[i],
        b = this.seams[i + 1];
      const avg = new T.Vector3()
        .fromBufferAttribute(normals, a)
        .add(new T.Vector3().fromBufferAttribute(normals, b))
        .normalize();
      normals.setXYZ(a, avg.x, avg.y, avg.z);
      normals.setXYZ(b, avg.x, avg.y, avg.z);
    }
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
}
