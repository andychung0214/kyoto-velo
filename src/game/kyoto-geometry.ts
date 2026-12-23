import * as THREE from 'three';

export type Point = [number, number, number];
export const sides = [-1, 1];
const colors = new Map<number, THREE.Color>();

/** Batch static opaque surfaces straight into indexed buffers. All coordinates are meters. */
export class Architecture {
  private positions: number[] = [];
  private indices: number[] = [];
  private normals: number[] = [];
  private colors: number[] = [];
  private uvs: number[] = [];

  private vertex(p: Point, n: THREE.Vector3, tint: number, tile: number, u: number, v: number, ao = 1) {
    const c = colors.get(tint) ?? new THREE.Color(tint);
    colors.set(tint, c);
    this.positions.push(...p);
    this.normals.push(n.x, n.y, n.z);
    this.colors.push(c.r * ao, c.g * ao, c.b * ao);
    // Inset UVs so mipmaps are isolated at grazing angles.
    this.uvs.push(((tile % 8) + 0.035 + 0.93 * u) / 8, 1 - (Math.floor(tile / 8) + 0.965 - 0.93 * v) / 5);
  }

  face(
    a: Point,
    b: Point,
    c: Point,
    d: Point,
    color: number,
    tile = 0,
    ao = 1,
    u1 = 0,
    u2 = 1,
    v1 = 0,
    v2 = 1,
  ) {
    const n = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      .cross(new THREE.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2]))
      .normalize();
    const i = this.positions.length / 3;
    this.vertex(a, n, color, tile, u1, v1, ao);
    this.vertex(b, n, color, tile, u2, v1, ao);
    this.vertex(c, n, color, tile, u2, v2, ao);
    this.vertex(d, n, color, tile, u1, v2, ao);
    this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }

  panel(x: number, y: number, z: number, w: number, h: number, color: number, tile = 0, turn = 0) {
    const dx = (w / 2) * Math.cos(turn),
      dz = (w / 2) * Math.sin(turn);
    this.face(
      [x - dx, y - h / 2, z + dz],
      [x + dx, y - h / 2, z - dz],
      [x + dx, y + h / 2, z - dz],
      [x - dx, y + h / 2, z + dz],
      color,
      tile,
    );
  }

  box(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    color: number,
    tile = 0,
    tilt = 0,
  ) {
    const w = width / 2,
      h = height / 2,
      d = depth / 2;
    const co = Math.cos(tilt),
      si = Math.sin(tilt);
    const p = (dx: number, dy: number, dz: number): Point => [
      x + dx,
      y + dy * co - dz * si,
      z + dz * co + dy * si,
    ];
    const a = p(-w, -h, d),
      b = p(w, -h, d),
      c = p(w, h, d),
      e = p(-w, h, d);
    const f = p(-w, -h, -d),
      g = p(w, -h, -d),
      j = p(w, h, -d),
      k = p(-w, h, -d);
    this.face(a, b, c, e, color, tile);
    this.face(g, f, k, j, color, tile);
    this.face(b, g, j, c, color, tile, 0.88);
    this.face(f, a, e, k, color, tile, 0.88);
    this.face(e, c, j, k, color, tile);
    this.face(f, g, b, a, color, tile, 0.53);
  }

  rod(start: Point, end: Point, r: number, color: number, segments = 8, rEnd = r, tile = 0, caps = true) {
    const axis = new THREE.Vector3(end[0] - start[0], end[1] - start[1], end[2] - start[2]);
    const length = axis.length();
    axis.normalize();
    const normal = new THREE.Vector3();
    const right = Math.abs(axis.z) < 0.98 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
    right.crossVectors(axis, right).normalize();
    const front = new THREE.Vector3().crossVectors(right, axis);
    const ring = this.positions.length / 3;
    const ends: Point[][] = [[], []];
    for (let j = 0; j <= segments; j++) {
      const theta = (j / segments - 0.5) * 2 * Math.PI;
      normal.copy(right).multiplyScalar(Math.sin(theta)).addScaledVector(front, Math.cos(theta));
      const a: Point = [start[0] + normal.x * r, start[1] + normal.y * r, start[2] + normal.z * r];
      const b: Point = [end[0] + normal.x * rEnd, end[1] + normal.y * rEnd, end[2] + normal.z * rEnd];
      normal.addScaledVector(axis, (r - rEnd) / length).normalize();
      this.vertex(a, normal, color, tile, j / segments, 0, 0.85);
      this.vertex(b, normal, color, tile, j / segments, 1);
      if (j) {
        const i = ring + 2 * j - 2;
        this.indices.push(i, i + 2, i + 3, i, i + 3, i + 1);
      }
      if (caps && j < segments) {
        ends[0].push(a);
        ends[1].push(b);
      }
    }
    if (caps) {
      for (let k = 0; k < 2; k++) {
        const base = this.positions.length / 3;
        normal.copy(axis).multiplyScalar(k === 0 ? -1 : 1);
        if (k === 0) ends[k].reverse();
        ends[k].forEach((p) => this.vertex(p, normal, color, 0, 0.5, 0.5));
        for (let j = 2; j < segments; j++) this.indices.push(base, base + j - 1, base + j);
      }
    }
  }

  post(
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
    color: number,
    segments = 10,
    topRadius = radius,
    tile = 0,
  ) {
    this.rod([x, y, z], [x, y + height, z], radius, color, segments, topRadius, tile);
  }

  build(material: THREE.Material, name: string) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geo.setIndex(this.indices);
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}
