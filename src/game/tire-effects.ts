import * as T from 'three';
import { point } from './course';

const strips = 160,
  grains = 48,
  lifetime = 1.35;
const buffer = (count: number, width: number) =>
  new T.BufferAttribute(new Float32Array(count * width), width).setUsage(T.DynamicDrawUsage);

// Narrow, broken rubber streaks with feathered shoulders. Only the opacity channel varies.
function rubber() {
  const pixels = new Uint8Array(64 * 128 * 4).fill(255);
  for (let x = 0; x < 64; x++) {
    const shoulder = Math.min(1, x / 13, (63 - x) / 13);
    const streak = shoulder * (0.46 + Math.random() * 0.54);
    for (let y = 0; y < 128; y++) {
      pixels[(64 * y + x) * 4 + 3] = streak * (110 + 145 * Math.random());
    }
  }
  const map = new T.DataTexture(pixels, 64, 128);
  map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

export class TireEffects {
  private readonly mark = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshBasicMaterial({
      color: 0x151314,
      map: rubber(),
      transparent: true,
      depthWrite: false,
      vertexColors: true,
      side: T.DoubleSide,
      forceSinglePass: true,
    }),
  );
  private readonly dust = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({
      transparent: true,
      depthWrite: false,
      vertexColors: true,
      size: 1,
    }),
  );
  private readonly edge = buffer(strips * 4, 3);
  private readonly uv = buffer(strips * 4, 2);
  private readonly tint = buffer(strips * 4, 4);
  private readonly born = new Float32Array(strips);
  private readonly opacity = new Float32Array(strips);
  private readonly centers = buffer(grains, 3);
  private readonly colors = buffer(grains, 4);
  private readonly diameter = buffer(grains, 1);
  private readonly pool = Array.from({ length: grains }, () => ({
    s: 0,
    x: 0,
    ds: 0,
    dx: 0,
    lift: 0,
    age: 0,
    life: 0,
    size: 0,
    shade: 0,
    alpha: 0,
  }));
  private readonly pos = new T.Vector3();
  private readonly left = new T.Vector3();
  private readonly right = new T.Vector3();
  private time = 0;
  private lastS = 0;
  private tracking = false;
  private landed = false;
  private trail = 0;
  private particle = 0;
  private emission = 0;

  constructor(scene: T.Scene) {
    const index = new Uint16Array(strips * 6);
    for (let i = 0; i < strips; i++) {
      const k = i * 4;
      index.set([k, k + 1, k + 2, k + 1, k + 3, k + 2], i * 6);
    }
    this.mark.geometry.setIndex(new T.BufferAttribute(index, 1));
    this.mark.geometry
      .setAttribute('position', this.edge)
      .setAttribute('uv', this.uv)
      .setAttribute('color', this.tint);
    this.dust.geometry
      .setAttribute('position', this.centers)
      .setAttribute('diameter', this.diameter)
      .setAttribute('color', this.colors);
    this.dust.material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'attribute float diameter;\n' +
        shader.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * diameter;');
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        vec2 q = 2.0 * gl_PointCoord - 1.0;
        float density = max(0.0, 1.0 - dot(q,q));
        diffuseColor.a *= density * (0.55 + 0.45 * density);
      `,
      );
    };
    this.mark.frustumCulled = this.dust.frustumCulled = false;
    this.mark.renderOrder = 1;
    this.dust.renderOrder = 2;
    scene.add(this.mark, this.dust);
    this.reset();
  }

  reset() {
    this.mark.visible = this.dust.visible = this.tracking = this.landed = false;
    this.time = this.trail = this.particle = this.emission = 0;
    this.born.fill(-lifetime);
    this.tint.array.fill(0);
    for (let i = 0; i < grains; i++) this.pool[i].life = 0;
  }

  private stamp(s: number, x: number, cos: number, sin: number, strength: number) {
    const d = s - this.lastS;
    if (this.tracking && d >= 0 && d < 0.09) return;
    const k = this.trail * 4;
    const join = this.tracking && d > 0 && d < 2.2;
    if (join) {
      this.edge.setXYZ(k, this.left.x, this.left.y, this.left.z);
      this.edge.setXYZ(k + 1, this.right.x, this.right.y, this.right.z);
    }
    const half = 0.023 + 0.021 * strength;
    point(s + sin * half, x - cos * half, 0.016, this.left);
    point(s - sin * half, x + cos * half, 0.016, this.right);
    if (join) {
      this.edge.setXYZ(k + 2, this.left.x, this.left.y, this.left.z);
      this.edge.setXYZ(k + 3, this.right.x, this.right.y, this.right.z);
      this.uv.setXY(k, 0, this.lastS).setXY(k + 1, 1, this.lastS);
      this.uv.setXY(k + 2, 0, s).setXY(k + 3, 1, s);
      this.edge.needsUpdate = this.uv.needsUpdate = true;
      this.opacity[this.trail] = strength * (0.69 + Math.random() * 0.17);
      this.born[this.trail] = this.time;
      this.trail = (this.trail + 1) % strips;
      this.mark.visible = true;
    }
    this.tracking = true;
    this.lastS = s;
  }

  private scatter(s: number, x: number, speed: number, slide: number, intensity: number) {
    const p = this.pool[this.particle];
    const grit = this.particle % 3 !== 0;
    this.particle = (this.particle + 1) % grains;
    p.s = s;
    p.x = x;
    p.ds = speed * (Math.random() * 0.16 - 0.04);
    p.dx = ((Math.random() - 0.5) * 2.2 - slide * 0.83) * (grit ? 1.45 : 1);
    p.age = 0;
    p.life = 0.18 + Math.random() * (grit ? 0.16 : 0.32);
    p.lift = grit ? 4.9 * p.life : 0.29 + Math.random() * 0.57;
    p.size = grit ? 0.017 + Math.random() * 0.03 : 0.2 + Math.random() * 0.17;
    p.shade = grit ? 0.05 + Math.random() * 0.63 : 0.66;
    p.alpha = intensity * (grit ? 0.94 : 0.23);
    this.dust.visible = true;
  }

  update(s: number, x: number, speed: number, yaw: number, slide: number, landing: number, dt: number) {
    if (dt <= 0) return;
    this.time += dt;
    const cos = Math.cos(yaw),
      sin = Math.sin(yaw);
    const rearS = s - cos * 0.5,
      rearX = x - sin * 0.5;
    const strength = Math.min(1, Math.abs(slide));
    if (strength > 0.035 && speed > 1.2) {
      this.stamp(rearS, rearX, cos, sin, strength);
      this.emission += (21 + speed * 3.4) * strength * Math.min(dt, 0.08);
      while (this.emission >= 1) {
        this.emission--;
        this.scatter(rearS, rearX, speed, slide, strength);
      }
    } else {
      this.tracking = false;
      this.emission = 0;
    }
    // One burst for both tires on the leading edge of the landing envelope.
    if (landing > 0 && !this.landed) {
      for (let i = 0; i < 18; i++) {
        const offset = i % 3 === 1 ? 0.5 : -0.5;
        this.scatter(s + cos * offset, x + sin * offset, speed, 0, Math.sqrt(landing));
      }
    }
    this.landed = landing > 0;
    if (this.mark.visible) {
      let active = false;
      for (let i = 0; i < strips; i++) {
        const age = this.time - this.born[i];
        if (age >= lifetime + dt) continue;
        const fade = Math.max(0, Math.min(1, (lifetime - age) * 1.3));
        if (fade > 0) active = true;
        for (let v = i * 4; v < i * 4 + 4; v++) this.tint.setXYZW(v, 1, 1, 1, fade * this.opacity[i]);
      }
      this.tint.needsUpdate = true;
      this.mark.visible = active;
    }
    if (!this.dust.visible) return;
    let count = 0;
    for (let i = 0; i < grains; i++) {
      const p = this.pool[i];
      if (p.age >= p.life) continue;
      const t = p.age;
      const age = t / p.life;
      const grit = p.size < 0.1;
      const h = 0.035 + t * (p.lift - (grit ? 4.9 : 0.31) * t);
      point(p.s + p.ds * t, p.x + p.dx * t, h, this.pos);
      this.centers.setXYZ(count, this.pos.x, this.pos.y, this.pos.z);
      this.diameter.setX(count, p.size * (grit ? 1 : 0.5 + 2.3 * age));
      this.colors.setXYZW(count, p.shade, p.shade * 0.85, p.shade * 0.71, p.alpha * (1 - age));
      count++;
      p.age += dt;
    }
    this.dust.visible = count > 0;
    this.dust.geometry.setDrawRange(0, count);
    this.centers.needsUpdate = this.diameter.needsUpdate = this.colors.needsUpdate = true;
  }
}
