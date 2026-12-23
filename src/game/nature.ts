import * as THREE from 'three';

const tau = 2 * Math.PI;
const up = new THREE.Vector3(0, 1, 0);
const polar = (yaw: number, radius: number, height: number) =>
  new THREE.Vector3(radius * Math.cos(yaw), height, radius * Math.sin(yaw));

function sequence(seed: number) {
  let state = Math.imul(seed + 187, 2246822519);
  return (low = 0, high = 1) => {
    state = (Math.imul(1664525, state) + 1013904223) | 0;
    return low + (high - low) * ((state >>> 0) / 4294967296);
  };
}

// Each layer is a single indexed mesh. Copies of a tree share its buffers and materials.
class Layer {
  private sprig = 0;
  constructor(private readonly reduced = false) {}

  private readonly vertices: number[] = [];
  private readonly normals: number[] = [];
  private readonly colors: number[] = [];
  private readonly uv: number[] = [];
  private readonly indices: number[] = [];

  private point(p: THREE.Vector3, n: THREE.Vector3, u: number, v: number, value: number) {
    this.vertices.push(p.x, p.y, p.z);
    this.normals.push(n.x, n.y, n.z);
    this.colors.push(value, value, value);
    this.uv.push(u, v);
  }

  // Parallel transport along the limb keeps each ring connected at the bends.
  wood(path: THREE.Vector3[], radii: number[], sides: number) {
    if (this.reduced) {
      if (radii[0] < 0.06) return;
      sides = 4;
      const keep = (_: unknown, i: number) => i % 2 === 0 || i === path.length - 1;
      radii = radii.filter(keep);
      path = path.filter(keep);
    }
    const axis = new THREE.Vector3(1, 0, 1);
    let length = 0;
    path.forEach((p, k) => {
      if (k > 0) length += p.distanceTo(path[k - 1]);
      const tangent = (path[k + 1] ?? p)
        .clone()
        .sub(path[k - 1] ?? p)
        .normalize();
      axis.addScaledVector(tangent, -axis.dot(tangent)).normalize();
      const second = new THREE.Vector3().crossVectors(tangent, axis);
      for (let i = 0; i <= sides; i++) {
        const angle = ((i % sides) * tau) / sides;
        const n = axis.clone().multiplyScalar(Math.cos(angle)).addScaledVector(second, Math.sin(angle));
        const q = p.clone().addScaledVector(n, radii[k] * (1 + 0.057 * Math.sin((i % sides) * 13.94 + k)));
        const cursor = this.vertices.length / 3;
        this.point(q, n, (i / sides) * (sides > 7 ? 2 : 1), length * 1.29, 0.58 + Math.min(0.42, p.y));
        if (k && i) {
          const prev = cursor - sides - 1;
          this.indices.push(prev - 1, prev, cursor, prev - 1, cursor, cursor - 1);
        }
      }
    });
  }

  // Atlas cells contain individual sprigs. Their axes follow the growing tips.
  spray(
    cell: number,
    base: THREE.Vector3,
    yaw: number,
    pitch: number,
    roll: number,
    width: number,
    length: number,
    shade: number,
  ) {
    // Reuse a subset of the same growing tips at distance. Keep their projected canopy area.
    if (this.reduced) {
      if (this.sprig++ % 4 !== 0) return;
      width *= 1.43;
      length *= 1.18;
    }
    const direction = polar(yaw, Math.cos(pitch), Math.sin(pitch));
    const axis = polar(yaw + Math.PI * 0.5, 1, 0).applyAxisAngle(direction, roll);
    const index = this.vertices.length / 3;
    for (let i = 0; i < 4; i++) {
      const side = (i % 2) - 0.5;
      const end = i >> 1;
      const bend = axis.clone().applyAxisAngle(direction, (end - 0.5) * 0.94);
      const p = base
        .clone()
        .addScaledVector(direction, (end - 0.11) * length)
        .addScaledVector(bend, side * width);
      const n = direction
        .clone()
        .multiplyScalar(0.42)
        .addScaledVector(axis, side)
        .addScaledVector(up, 0.85)
        .normalize();
      this.point(p, n, ((cell % 4) + (i % 2)) / 4, (1 - (cell >> 2) + end) / 2, shade * (end ? 1.2 : 0.63));
    }
    this.indices.push(index, index + 1, index + 2, index + 2, index + 1, index + 3);
  }

  mesh(material: THREE.Material) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.vertices, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geometry.setIndex(this.indices);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

function hardwood(kind: number, seed: number, trunk: Layer, crown: Layer) {
  const rnd = sequence(seed + 13 * kind);
  const maple = kind === 1;
  const height = maple ? rnd(6.1, 7.8) : rnd(5.0, 5.9);
  const drift = rnd(0, tau);
  const stem = [
    polar(0, 0, -0.17),
    polar(0, 0, 0.29),
    polar(drift, 0.09, 1.12),
    polar(drift - 0.4, 0.26, 1.76),
    polar(drift + 0.3, 0.37, height * 0.5),
    polar(drift - 0.2, 0.66, height * 0.68),
    polar(drift, 0.44, height * 0.83),
    polar(drift + 0.5, 0.83, height),
  ];
  trunk.wood(stem, [0.44, 0.28, 0.25, 0.22, 0.17, 0.11, 0.087, 0.028], 12);
  for (let i = 0; i < 5; i++) {
    const yaw = drift + (tau * i) / 5;
    trunk.wood([stem[1], polar(yaw, 0.28, 0.1), polar(yaw, rnd(0.47, 0.75), -0.06)], [0.17, 0.14, 0.04], 6);
  }

  const cluster = (p: THREE.Vector3, yaw: number, size: number, count: number) => {
    const shade = rnd(0.82, 1.36) * (0.68 + (0.37 * p.y) / height);
    for (let j = 0; j < count; j++) {
      const angle = yaw + 2.4 * j;
      const cell = kind + (rnd() > 0.52 ? 6 : 0);
      const span = rnd(0.69, 1.21) * size;
      crown.spray(cell, p, angle, rnd(-0.21, 1.31), rnd(-1.46, 1.46), span, size * rnd(0.62, 1.27), shade);
    }
  };
  for (let i = 0; i < 9; i++) {
    const origin = stem[3 + Math.floor((i + 1) / 2.5)];
    const yaw = drift + 2.4 * i + rnd(-0.31, 0.31);
    const reach = rnd(2.44, 3.55) * (1 - (i * i) / 113);
    const rise = height * rnd(0.52, 0.72) + i * 0.185 - origin.y;
    const tip = polar(yaw, reach, rise).add(origin);
    const path = [origin];
    for (let j = 1; j < 5; j++) {
      path.push(
        origin
          .clone()
          .lerp(tip, j / 5)
          .add(polar(yaw + Math.PI / 2, rnd(-0.25, 0.25), rnd(0.03, 0.45))),
      );
    }
    path.push(tip);
    trunk.wood(path, [0.131, 0.116, 0.085, 0.066, 0.043, 0.019], 7);
    cluster(tip, yaw, 1.2, 6);
    for (let j = 0; j < 4; j++) {
      const p = path[j + 1];
      const angle = yaw + (j % 2 ? 1 : -1) * rnd(0.53, 1.74);
      const joint = p.clone().add(polar(angle, rnd(0.42, 0.71), rnd(0.28, 0.78)));
      const end = joint.clone().add(polar(angle + rnd(-0.48, 0.48), rnd(0.46, 0.79), rnd(-0.17, 0.61)));
      trunk.wood([p, joint, end], [0.051, 0.029, 0.009], 5);
      cluster(end, angle, 1.09, 5);
      cluster(joint, angle, 0.9, 3);
      for (let k = -1; k <= 1; k += 2) {
        const twig = joint.clone().add(polar(angle + k * 1.12, rnd(0.45, 0.91), rnd(0.05, 0.73)));
        trunk.wood([joint, twig], [0.023, 0.006], 4);
        cluster(twig, angle, 0.93, 3);
      }
    }
  }
  cluster(stem[7], drift, 1.16, 7);
}

function cedar(seed: number, trunk: Layer, crown: Layer) {
  const rnd = sequence(seed);
  const height = rnd(10.8, 15.3);
  const start = rnd(0, tau);
  const stem = (t: number) => polar(start, t * t * 0.49, height * t);
  trunk.wood([-0.01, 0.024, 0.28, 0.57, 0.82, 1].map(stem), [0.42, 0.28, 0.23, 0.176, 0.093, 0.018], 11);
  for (let i = 0; i < 89; i++) {
    const t = 0.22 + (0.76 * i) / 89;
    const yaw = start + 2.4 * i + rnd(-0.21, 0.21);
    const p = stem(t);
    const radius = (1 - t) ** 0.65 * rnd(1.86, 2.75);
    const q = p.clone().add(polar(yaw, radius * 0.52, -0.18));
    const tip = p.clone().add(polar(yaw + rnd(-0.12, 0.12), radius, rnd(-0.44, 0.46)));
    trunk.wood([p, q, tip], [0.052, 0.03, 0.01], 4);
    const shade = rnd(0.86, 1.44);
    for (let j = 0; j < 5; j++) {
      const base = p.clone().lerp(tip, j / 5);
      const angle = yaw + rnd(-0.85, 0.85);
      const size = rnd(0.86, 1.51) * (1.11 - 0.51 * t);
      crown.spray(2, base, angle, rnd(-0.35, 0.65) + t * t, rnd(-1.15, 1.15), size, size * 1.18, shade);
    }
  }
}

function bank(seed: number, reduced: boolean) {
  const flowers = new Layer(reduced);
  const rnd = sequence(seed);
  for (let j = 0; j < 15; j++) {
    const base = new THREE.Vector3(-3.68 + j * 0.52, -0.035, rnd(-0.26, 0.26));
    const size = rnd(0.42, 1.02);
    for (let i = 0; i < 9; i++) {
      const yaw = 2.4 * i;
      flowers.spray(3, base, yaw, rnd(0.51, 1.48), rnd(-0.97, 0.97), size * 0.92, size, rnd(0.77, 1.17));
    }
  }
  for (let i = 0; i < 98; i++) {
    const p = new THREE.Vector3(rnd(-3.86, 3.86), -0.03, (i % 2 ? 1 : -1) * rnd(0.27, 0.62));
    const kind = rnd() < 0.14 ? 5 : 4;
    const length = kind === 5 ? rnd(0.36, 0.69) : rnd(0.16, 0.43);
    const yaw = rnd(0, tau);
    for (let j = 0; j < 2; j++) {
      flowers.spray(kind, p, yaw + 1.57 * j, 1.51, 0, 0.45, length, rnd(0.88, 1.27));
    }
  }
  return flowers;
}

export function createNature(manager: THREE.LoadingManager) {
  const loader = new THREE.TextureLoader(manager);
  function map(name: string, loaded?: () => void) {
    const texture = loader.load(new URL(name + '.webp', document.baseURI).href, loaded);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    return texture;
  }
  const bark = map('bark');
  bark.wrapT = THREE.RepeatWrapping;
  const timber = new THREE.MeshLambertMaterial({ map: bark, vertexColors: true });
  const leaves = map('foliage');
  leaves.anisotropy = 2;
  const foliage = new THREE.MeshLambertMaterial({
    map: leaves,
    vertexColors: true,
    side: THREE.DoubleSide,
    alphaTest: 0.48,
    emissiveMap: leaves,
    emissive: 0xffffff,
    emissiveIntensity: 0.195,
  });

  // Sprigs transmit light through their backs. Soften their edges at grazing angles.
  foliage.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <alphatest_fragment>',
        `
        vec3 sprig = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
        float angle = abs(dot(sprig, normalize(vViewPosition)));
        diffuseColor.a *= smoothstep(0.0, 0.54, angle);
        #include <alphatest_fragment>`,
      )
      .replace(
        '#include <normal_fragment_begin>',
        `
        #include <normal_fragment_begin>
        normal *= faceDirection;`,
      );
  };

  // The panorama spans the zenith to 11.25 degrees below the horizon.
  const sky = new THREE.SphereGeometry(85, 64, 24, Math.PI / 2);
  sky.scale(-1, 1, 1);
  const uv = sky.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (1 - uv.getY(i)) / 0.5625);
  const panorama = map('higashiyama', () => {
    backdrop.visible = true;
  });
  const backdrop = new THREE.Mesh(
    sky,
    new THREE.MeshBasicMaterial({
      map: panorama,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  // Always draw at the far depth, independent of the camera's quality-dependent clipping plane.
  backdrop.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n gl_Position.z = gl_Position.w;',
    );
  };
  backdrop.visible = false;
  backdrop.renderOrder = 50;

  return {
    backdrop,
    tree(kind: number, seed: number, reduced = false) {
      const trunk = new Layer(reduced);
      const crown = new Layer(reduced);
      if (kind === 2) cedar(seed, trunk, crown);
      else hardwood(kind, seed, trunk, crown);
      const group = new THREE.Group();
      group.add(trunk.mesh(timber), crown.mesh(foliage));
      return group;
    },
    shrubs(seed: number, reduced = false) {
      return bank(seed, reduced).mesh(foliage);
    },
  };
}
