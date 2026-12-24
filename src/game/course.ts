import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, distance, elevation, grade, sights, zoneAt, roadHeading as turn } from './ride';
import { createKyoto } from './kyoto';
import { createNature } from './nature';

const samples = Array.from({ length: distance + 450 }, () => new T.Vector3());
for (let i = 1; i < samples.length; i++) {
  const a = turn(i - 100.5);
  samples[i].copy(samples[i - 1]).add(new T.Vector3(Math.sin(a), 0, -Math.cos(a)));
}

export function point(s: number, x = 0, y = 0, target = new T.Vector3()) {
  const c = clamp(s + 100, 0, samples.length - 2),
    i = Math.floor(c);
  const p = target.lerpVectors(samples[i], samples[i + 1], c - i);
  const a = turn(s);
  p.x += x * Math.cos(a);
  p.z += x * Math.sin(a);
  p.y = elevation(s) + y;
  return p;
}

export function place<O extends T.Object3D>(o: O, s: number, x = 0, y = 0, angle = 0, tilt = false) {
  point(s, x, y, o.position);
  o.rotation.set(tilt ? Math.atan(grade(s)) : 0, -turn(s), 0, 'YXZ');
  if (angle) o.rotateY(angle);
  return o;
}

function randomStream(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!);
  const m = new T.CanvasTexture(canvas);
  m.colorSpace = T.SRGBColorSpace;
  m.anisotropy = 4;
  m.wrapS = m.wrapT = T.RepeatWrapping;
  return m;
}
function paving(kind: 'asphalt' | 'stone' | 'river' | 'soil') {
  const rand = randomStream(126);
  const road = kind === 'asphalt',
    water = kind === 'river';
  const w = road ? 1024 : 512;
  const map = paint(w, w, (c) => {
    const image = c.createImageData(w, w);
    const d = image.data;
    const base = road
      ? [83, 82, 82]
      : water
        ? [98, 155, 157]
        : kind === 'soil'
          ? [117, 130, 73]
          : [162, 157, 146];
    for (let i = 0; i < w * w; i++) {
      const x = i % w,
        y = Math.floor(i / w),
        u = x / w;
      const edge = road ? 31 * Math.pow(Math.abs(u - 0.5) * 2, 8) + 6 * Math.cos(u * 31) : 0;
      const grain = (rand() + rand() + rand() - 1.5) * (water ? 8 : 28);
      const n =
        grain - edge + 3 * Math.cos(x * 0.035 + Math.cos(y * 0.03)) + 2 * Math.sin(x * 0.028 + y * 0.039);
      for (let k = 0; k < 3; k++) d[i * 4 + k] = base[k] + n;
      d[i * 4 + 3] = 255;
    }
    c.putImageData(image, 0, 0);
    if (road) {
      for (let i = 0; i < 12; i++) {
        c.strokeStyle = 'rgba(25,18,12,.19)';
        let x = rand() * w,
          y = rand() * w;
        c.beginPath();
        c.moveTo(x, y);
        for (let j = 0; j < 38; j++) {
          x += rand() * 8 - 3;
          y += rand() * 7 - 2;
          c.lineTo(x, y);
        }
        c.stroke();
      }
      for (let i = 0; i < 290; i++) {
        const x = rand() ** 5 * 0.33;
        c.fillStyle = rand() > 0.65 ? '#f8c5b798' : '#ece6d068';
        c.fillRect((rand() > 0.5 ? 1 - x : x) * w, rand() * w, 1 + rand() * 5, 1 + rand() * 3);
      }
      for (const x of [39, w - 66]) {
        c.fillStyle = '#353232';
        c.fillRect(x, 140, 27, 69);
        c.fillStyle = '#676566';
        for (let j = 144; j < 209; j += 6) c.fillRect(x, j, 27, 2);
      }
    } else if (kind === 'stone') {
      for (let y = 0; y < w; y += 64)
        for (let x = y % 128 ? -64 : 0; x < w; x += 128) {
          c.fillStyle = 'rgba(63,46,31,' + rand() * 0.16 + ')';
          c.fillRect(x, y, 128, 64);
          c.strokeStyle = '#615e556e';
          c.strokeRect(x, y, 128, 64);
          c.strokeStyle = '#dcd5cb';
          c.strokeRect(x + 2, y + 2, 124, 60);
        }
    } else if (water) {
      for (let i = 0; i < 5200; i++) {
        c.fillStyle = rand() > 0.5 ? '#fff8db55' : '#2a656951';
        c.fillRect(rand() * w, rand() * w, rand() * 22 + 1, rand() * 2 + 1);
      }
    }
  });
  if (road) map.anisotropy = 8;
  return water ? new T.MeshStandardMaterial({ map, roughness: 0.32 }) : new T.MeshLambertMaterial({ map });
}

function ribbon(
  root: T.Group,
  material: T.Material,
  start: number,
  end: number,
  x1: number,
  x2: number,
  h1: number,
  h2 = h1,
  repeat = 8,
  across = 1,
  levelWater?: number,
) {
  const points: number[] = [],
    uv: number[] = [],
    triangles: number[] = [];
  const steps = Math.ceil((end - start) / 2);
  for (let j = 0; j <= steps; j++) {
    const s = start + ((end - start) * j) / steps;
    const left = point(s, x1, h1),
      right = point(s, x2, h2);
    if (levelWater !== undefined) left.y = right.y = levelWater;
    points.push(...left.toArray(), ...right.toArray());
    uv.push(0, s / repeat, across, s / repeat);
    const k = j * 2;
    if (j > 0) triangles.push(k - 2, k - 1, k, k - 1, k + 1, k);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  const o = new T.Mesh(geometry, material);
  o.receiveShadow = true;
  root.add(o);
}

export function contact(size: number, length: number) {
  const map = paint(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(20,9,3,.68)');
    g.addColorStop(1, 'rgba(35,24,16,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  const shadow = new T.Mesh(
    new T.PlaneGeometry(size, length),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.022;
  return shadow;
}

// Keep the same atlas, rooflines, shop fronts and large beams. Skip fine trim that resolves
// to a few pixels at distance, sharing all vertex buffers with the full model.
function distantArchitecture(model: T.Mesh) {
  const source = model.geometry;
  const points = source.getAttribute('position');
  const index = source.getIndex()!;
  const a = new T.Vector3(),
    ab = new T.Vector3(),
    ac = new T.Vector3();
  const triangles: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const x = index.getX(i),
      y = index.getX(i + 1),
      z = index.getX(i + 2);
    a.fromBufferAttribute(points, x);
    ab.fromBufferAttribute(points, y).sub(a);
    ac.fromBufferAttribute(points, z).sub(a);
    const wire = a.y > 6.7 && a.z > -0.65 && Math.max(Math.abs(ab.x), Math.abs(ac.x)) > 3.5;
    if (wire || ab.cross(ac).lengthSq() >= 0.031) triangles.push(x, y, z);
  }
  const geometry = new T.BufferGeometry();
  for (const [name, attr] of Object.entries(source.attributes)) geometry.setAttribute(name, attr);
  geometry.setIndex(triangles);
  geometry.boundingSphere = source.boundingSphere;
  return new T.Mesh(geometry, model.material);
}

function mergeRoadSurfaces(group: T.Group) {
  const bySurface = new Map<T.Material, T.Mesh[]>();
  for (const object of group.children) {
    if (!(object instanceof T.Mesh) || !object.receiveShadow) continue;
    if (!bySurface.has(object.material)) bySurface.set(object.material, []);
    bySurface.get(object.material)!.push(object);
  }
  for (const [material, parts] of bySurface) {
    if (parts.length <= 1) continue;
    const merged = new T.Mesh(mergeGeometries(parts.map((part) => part.geometry)), material);
    merged.receiveShadow = true;
    group.remove(...parts);
    group.add(merged);
  }
  group.updateMatrixWorld(true);
  group.traverse((o) => (o.matrixAutoUpdate = false));
}

interface Prop {
  s: number;
  matrix: T.Matrix4;
  center: T.Vector3;
  near: T.InstancedMesh[];
  distant: T.InstancedMesh[];
}

const pondLevel = -1.48;
export function course(scene: T.Scene, manager: T.LoadingManager) {
  const kyoto = createKyoto(),
    nature = createNature(manager),
    rand = randomStream(37);
  const far = nature.backdrop;
  const fixed = new T.Group();
  scene.add(far, fixed);
  const asphalt = paving('asphalt'),
    stone = paving('stone'),
    water = paving('river'),
    grass = paving('soil');
  const pond = new T.MeshBasicMaterial({
    map: water.map,
    color: 0x99c8b1,
    transparent: true,
    opacity: 0.57,
    depthWrite: false,
  });
  const curb = new T.MeshLambertMaterial({ color: 0x8a8076, side: T.DoubleSide });
  const wall = new T.MeshLambertMaterial({ color: 0x6b6054, side: T.DoubleSide });
  const paintWhite = new T.MeshLambertMaterial({ color: 0xe5dfca });
  const rail = new T.MeshStandardMaterial({ color: 0x483f36, roughness: 0.6, side: T.DoubleSide });
  const post = new T.Mesh(new T.BoxGeometry(0.115, 1.04, 0.115), rail);
  post.castShadow = true;
  const deck = new T.Mesh(new T.BoxGeometry(57, 1, 6), curb);
  const pier = new T.Mesh(new T.BoxGeometry(1.6, 5, 4), wall);
  const batches = new Map<string, Pick<Prop, 'near' | 'distant'>>();
  const draws: T.InstancedMesh[] = [];
  function batch(model: T.Object3D, shadows: boolean) {
    const parts: T.InstancedMesh[] = [];
    model.traverse((part) => {
      if (!(part instanceof T.Mesh)) return;
      // The most frequent prop is a railing post every 3.2 m, over a window of at most 260 m.
      const draw = new T.InstancedMesh(part.geometry, part.material, 96);
      // 先繪製不透明建築，再處理有透明裁切的葉片。
      if (part.material.alphaTest > 0) draw.renderOrder = shadows ? 2 : 3;
      draw.castShadow = shadows && part.castShadow;
      draw.receiveShadow = shadows && part.receiveShadow;
      draw.instanceMatrix.setUsage(T.DynamicDrawUsage);
      draw.matrixAutoUpdate = false;
      draw.visible = false;
      draw.count = 0;
      draws.push(draw);
      parts.push(draw);
      scene.add(draw);
    });
    return parts;
  }
  // Spread creation of new forest and district templates across the approach, well before a
  // chunk needs them. The seeded factories never advance the route's placement random stream.
  function templateFor(id: string, build: (reduced: boolean) => T.Object3D) {
    let template = batches.get(id);
    if (!template) {
      template = { near: batch(build(false), true), distant: batch(build(true), false) };
      batches.set(id, template);
    }
    return template;
  }
  function block(zone: number, seed: number, reduced: boolean) {
    const original = kyoto.block(zone, seed);
    return reduced ? distantArchitecture(original) : original;
  }
  const warm: (() => void)[] = [];
  for (const kind of [2, 1, 0]) {
    for (let seed = 0; seed < 3; seed++) {
      warm.push(() => templateFor('t' + kind + seed, (reduced) => nature.tree(kind, seed, reduced)));
    }
  }
  for (const zone of [0, 1, 2]) {
    for (let seed = 0; seed < 10; seed++) {
      warm.push(() => templateFor('b' + zone + seed, (reduced) => block(zone, seed, reduced)));
    }
  }
  let prepared = 0;
  const pose = new T.Object3D();
  function addProp(
    props: Prop[],
    id: string,
    build: (reduced: boolean) => T.Object3D,
    s: number,
    x: number,
    y: number,
    angle = 0,
    tilt = false,
    scale = 1,
    stretch = 1,
  ) {
    const template = templateFor(id, build);
    place(pose, s, x, y, angle, tilt);
    pose.scale.set(scale * stretch, scale, scale);
    pose.updateMatrix();
    props.push({ ...template, s, center: pose.position.clone(), matrix: pose.matrix.clone() });
  }
  const chunks = new Map<number, { group: T.Group; props: Prop[] }>();
  const step = 80;
  function segment(start: number) {
    const group = new T.Group();
    const props: Prop[] = [];
    const end = start + step,
      zone = zoneAt(start);
    ribbon(group, asphalt, start, end, -4.2, 4.2, 0);
    for (const side of [-1, 1]) {
      const left = side < 0,
        angle = (-side * Math.PI) / 2;
      const river = zone === 1 && left;
      const lake = left && start === 1600;
      const shoulder = side * 3.78;
      ribbon(group, paintWhite, start, end, shoulder - 0.058, shoulder + 0.058, 0.009);
      ribbon(group, curb, start, end, side * 4.2, side * 4.2, 0, 0.155);
      ribbon(group, stone, start, end, left ? -6.6 : 4.2, left ? -4.2 : 6.6, 0.155, 0.155, 4);
      if (lake) {
        ribbon(group, wall, start, end, -6.6, -6.6, -7, 0.155);
        ribbon(group, pond, start, end, -55, -6.6, 0, 0, 8, 4, pondLevel);
        ribbon(group, rail, start, end, -6.08, -6.08, 0.54, 0.62);
        ribbon(group, rail, start, end, -6.135, -6.025, 0.62);
        for (let pos = start; pos < end; pos += 3.2)
          addProp(props, 'post', () => post, pos, -6.08, 0.38, 0, false, 0.53);
        // 湖畔兩側的斜坡銜接池水，避免看見懸空的地形截面。
        for (const sign of [-1, 1]) {
          const bank = sign > 0 ? end : start;
          const lip = bank - sign * (sign > 0 ? 8 : 2);
          const edge = [
            point(bank, -55, 0.156),
            point(bank, -6.6, 0.15),
            point(lip, -6.6, 0),
            point(lip, -55, 0),
          ];
          edge[2].y = edge[3].y = pondLevel - 0.22;
          const bankGeo = new T.BufferGeometry();
          bankGeo.setAttribute(
            'position',
            new T.Float32BufferAttribute(
              edge.flatMap((v) => v.toArray()),
              3,
            ),
          );
          bankGeo.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 10, 1, 10, 0, 0, 0], 2));
          bankGeo.setIndex(sign > 0 ? [0, 3, 1, 1, 3, 2] : [0, 1, 3, 1, 2, 3]);
          bankGeo.computeVertexNormals();
          const bankMesh = new T.Mesh(bankGeo, grass);
          bankMesh.receiveShadow = true;
          group.add(bankMesh);
        }
        ribbon(group, grass, start, end, -92, -55, 0.16, 0.16, 7, 6);
        ribbon(group, wall, start, end, -55, -55, 0.16, -7);
        for (let pos = start + 3; pos < end; pos += 6) {
          addProp(
            props,
            't21',
            (reduced) => nature.tree(2, 1, reduced),
            pos,
            -57,
            0.1,
            pos,
            false,
            1.4 + 0.4 * Math.sin(pos),
          );
          addProp(
            props,
            't12',
            (reduced) => nature.tree(1, 2, reduced),
            pos + 3,
            -62,
            0.1,
            pos * 3,
            false,
            1.84,
          );
        }
      } else if (!river)
        ribbon(group, grass, start, end, left ? -76 : 6.6, left ? -6.6 : 76, 0.137, 0.137, 6, 11);
      if (river) {
        ribbon(group, wall, start, end, -6.6, -6.6, -3.8, 0.155);
        ribbon(group, water, start, end, -58, -6.6, -3.5, -3.5, 10, 3);
        ribbon(group, grass, start, end, -64, -58, 0.11, -3.5, 4);
        ribbon(group, grass, start, end, -120, -64, 0.11, 0.11, 4, 11);
        for (const h of [0.52, 1.05]) {
          ribbon(group, rail, start, end, -6.03, -6.03, h, h + 0.087);
          ribbon(group, rail, start, end, -6.084, -5.978, h + 0.087);
        }
        for (let s = start; s < end; s += 3.2) addProp(props, 'post', () => post, s, -6.03, 0.64);
        if (start === 960 || start === 1360) {
          group.add(place(deck.clone(), start, -35, -0.58));
          for (const x of [-16, -32, -48]) group.add(place(pier.clone(), start, x, -3));
        }
      }
      for (let s = start + 4; s < end; s += 8) {
        if (lake) {
          if (s < 1610 || s > 1650)
            addProp(props, 's1', (reduced) => nature.shrubs(1, reduced), s, -5.74, 0.155, angle, true);
          const bankX = -8.4 - (s - start) * 0.58;
          addProp(
            props,
            't20',
            (reduced) => nature.tree(2, 0, reduced),
            1681,
            bankX,
            0.08,
            s,
            false,
            1.2 + 0.18 * Math.sin(s),
          );
          addProp(props, 't12', (reduced) => nature.tree(1, 2, reduced), 1686, bankX - 2, 0.08, s, false, 1.32);
          addProp(props, 's0', (reduced) => nature.shrubs(0, reduced), 1679.84, bankX, 0.05, 0, false, 1.28);
          continue;
        }
        if (left && start === 1680 && s < 1696) continue;
        if (river && Math.abs(s - 1290) < 15) continue;
        const forest = (s > 1800 && s < 2000) || s > 2080 || (s > 498 && s < 586);
        const nearPagoda = s < 158 && left === false;
        const houseX = river ? -70 : side * 6.58;
        const seed = nearPagoda || forest ? 9 : Math.floor(rand() * 9);
        addProp(
          props,
          'b' + zone + seed,
          (reduced) => block(zone, seed, reduced),
          s,
          houseX,
          0.135,
          angle,
          !river,
          1,
          river ? 1.55 : 1.065,
        );
        if (
          (river && s % 24 === 4) ||
          (!river && (forest || nearPagoda || rand() < 0.39) && !(left && s >= 16 && s <= 42))
        ) {
          const choice = forest ? 2 : nearPagoda || river ? 0 : rand() < 0.6 ? 0 : 1;
          const treeSeed = Math.floor(rand() * 3);
          const scale = 0.76 + rand() * 0.44;
          if (!nearPagoda || s < 40 || s > 130)
            addProp(
              props,
              't' + choice + treeSeed,
              (reduced) => nature.tree(choice, treeSeed, reduced),
              s + rand() * 2,
              side * (forest ? 8.1 : 4.97),
              0.14,
              rand() * 6,
              false,
              scale,
            );
        }
        if (river || forest || nearPagoda || rand() < 0.22) {
          const id = Math.floor(rand() * 3);
          addProp(
            props,
            's' + id,
            (reduced) => nature.shrubs(id, reduced),
            s,
            side * (river ? 5.61 : 5.54),
            0.155,
            angle,
            true,
          );
        }
        if (river || forest || rand() < 0.33) {
          const choice = forest ? 2 : river ? 0 : 1;
          const seed = Math.floor(rand() * 3);
          const scale = 1.15 + rand() * 0.68;
          addProp(
            props,
            't' + choice + seed,
            (reduced) => nature.tree(choice, seed, reduced),
            s + rand() * 2,
            river ? -62 : side * (16 + rand() * 4),
            0.1,
            rand() * 6,
            false,
            scale,
          );
        }
      }
    }
    if (zone === 0 || zone === 1) {
      for (let s = start; s < end; s += 10) ribbon(group, paintWhite, s, s + 3.3, -0.06, 0.06, 0.01);
    }
    for (const pos of [320, 640, 800, 1200, 1600, 1760]) {
      if (pos !== start) continue;
      for (let j = 0; j < 11; j++)
        ribbon(group, paintWhite, pos + 3, pos + 6, -3.7 + j * 0.68, -3.31 + j * 0.68, 0.012);
    }
    mergeRoadSurfaces(group);
    return { group, props };
  }
  const pagoda = place(kyoto.landmark(0), sights[0].at, 17, 0.4);
  const tower = place(kyoto.landmark(1), sights[1].at + 90, -73, 0.1);
  tower.scale.setScalar(0.52);
  const shrine = sights[3].at;
  const gate = place(kyoto.landmark(2), shrine, 0, 0.13, 0, true);
  const golden = place(kyoto.landmark(4), sights[2].at + 24, -23, 0, 1.14);
  golden.position.y = pondLevel;
  // 以金箔的暖反光提亮背光面，保留木造一樓的深色。
  if (golden.material instanceof T.MeshLambertMaterial) {
    const gilded = golden.material.clone();
    gilded.emissive.setHex(0x442300);
    gilded.emissiveIntensity = 0.42;
    golden.material = gilded;
  }
  // 倒影共用同一份幾何資料，以半透明池面混合，不需第二次繪製整個場景。
  const reflection = new T.Mesh(
    golden.geometry,
    new T.MeshBasicMaterial({ vertexColors: true, color: 0xd5bb82 }),
  );
  reflection.position.copy(golden.position);
  reflection.quaternion.copy(golden.quaternion);
  reflection.scale.y = -1;
  fixed.add(pagoda, tower, golden, reflection, gate);
  const mini = kyoto.landmark(3);
  const gates: Prop[] = [];
  for (let s = 2144; s < 2370; s += 4) {
    addProp(gates, 'gate', (reduced) => (reduced ? distantArchitecture(mini) : mini), s, 0, 0.115, 0, true);
  }
  const finish = new T.Group();
  const banner = paint(1024, 128, (c) => {
    c.fillStyle = '#14171b';
    c.fillRect(0, 0, 1024, 128);
    c.fillStyle = '#fff';
    c.font = 'italic 900 90px Arial';
    c.textAlign = 'center';
    c.fillText('F I N I S H', 512, 95);
    for (let n = 0; n < 6; n++)
      for (let k = 0; k < 4; k++)
        if ((n + k) % 2 === 0) {
          c.fillRect(n * 32, k * 32, 32, 32);
          c.fillRect(1024 - (n + 1) * 32, k * 32, 32, 32);
        }
  });
  const beam = new T.Mesh(new T.BoxGeometry(9.6, 1.2, 0.4), new T.MeshBasicMaterial({ map: banner }));
  beam.position.y = 5.4;
  finish.add(beam);
  for (const x of [-4.55, 4.55]) {
    const post = new T.Mesh(new T.BoxGeometry(0.5, 5, 0.4), new T.MeshStandardMaterial({ color: 0xff4f23 }));
    post.position.set(x, 2.5, 0);
    finish.add(post);
  }
  fixed.add(place(finish, distance, 0, 0, 0, true));
  ribbon(fixed, paintWhite, distance - 0.4, distance, -4.2, 4.2, 0.011);
  let active = -999,
    wasLow = false;
  return (s: number, camera: T.Camera, time: number, low: boolean) => {
    far.position.copy(camera.position);
    water.map!.offset.x = time * 0.008;
    // Layout and distance bands only change at whole metres, independently of display frame rate.
    if (active === Math.floor(s) && low === wasLow) return;
    active = Math.floor(s);
    wasLow = low;
    const behind = 10;
    const ahead = low ? 196 : 236;
    const nearDistance = low ? 25 : 35;
    const farDistance = low ? 190 : 228;
    const first = Math.floor(s / step) - 1;
    const last = Math.min(31, Math.floor((s + ahead) / step));
    if (prepared < warm.length && active >= (prepared + 1) * 6) warm[prepared++]();
    golden.visible = reflection.visible = s + ahead >= sights[2].at && s < sights[2].at + 74;
    fixed.visible = s < 230 || s + ahead >= shrine || (s > 930 && s < 1370) || golden.visible;
    pagoda.visible = s < 230;
    tower.visible = s > 930 && s < 1370;
    gate.visible = s + ahead >= shrine && s < shrine + 30;
    for (const draw of draws) draw.count = 0;
    function collect(props: Prop[]) {
      for (const prop of props) {
        if (prop.s < s - behind || prop.s > s + ahead) continue;
        const d2 = prop.center.distanceToSquared(camera.position);
        if (d2 > farDistance * farDistance) continue;
        const close = d2 < nearDistance * nearDistance;
        const parts = close ? prop.near : prop.distant;
        for (const draw of parts) draw.setMatrixAt(draw.count++, prop.matrix);
      }
    }
    if (s + ahead >= 2144) collect(gates);
    for (const [k, chunk] of chunks) chunk.group.visible = k >= first && k <= last;
    for (let k = first; k <= last; k++) {
      let chunk = chunks.get(k);
      if (!chunk) {
        chunk = segment(k * step);
        chunks.set(k, chunk);
        scene.add(chunk.group);
      }
      collect(chunk.props);
    }
    for (const draw of draws) {
      draw.visible = draw.count > 0;
      if (draw.visible) {
        draw.instanceMatrix.clearUpdateRanges();
        draw.instanceMatrix.addUpdateRange(0, draw.count * 16);
        draw.instanceMatrix.needsUpdate = true;
        draw.computeBoundingSphere();
      }
    }
  };
}
