import * as T from 'three';
import { clamp, distance, elevation, grade, sights, zoneAt } from './ride';
import { createKyoto } from './kyoto';
import { createNature } from './nature';

const turn = (s: number) => 0.295 * Math.cos(s / 55) + 0.14 * Math.sin(s / 32) + 0.06 * Math.cos(s / 21);
const samples = Array.from({ length: distance + 450 }, () => new T.Vector3());
for (let i = 1; i < samples.length; i++) {
  const a = turn(i - 100.5);
  samples[i].copy(samples[i - 1]).add(new T.Vector3(Math.sin(a), 0, -Math.cos(a)));
}

export function point(s: number, x = 0, y = 0) {
  const c = clamp(s + 100, 0, samples.length - 2),
    i = Math.floor(c);
  const p = samples[i].clone().lerp(samples[i + 1], c - i);
  const a = turn(s);
  p.x += x * Math.cos(a);
  p.z += x * Math.sin(a);
  p.y = elevation(s) + y;
  return p;
}

export function place(o: T.Object3D, s: number, x = 0, y = 0, angle = 0, tilt = false) {
  o.position.copy(point(s, x, y));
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
  return new T.MeshStandardMaterial({ map, roughness: water ? 0.32 : 0.95 });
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
) {
  const points: number[] = [],
    uv: number[] = [],
    triangles: number[] = [];
  const steps = Math.ceil((end - start) / 2);
  for (let j = 0; j <= steps; j++) {
    const s = start + ((end - start) * j) / steps;
    points.push(...point(s, x1, h1).toArray(), ...point(s, x2, h2).toArray());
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
  const curb = new T.MeshStandardMaterial({ color: 0x8a8076, side: T.DoubleSide });
  const wall = new T.MeshStandardMaterial({ color: 0x6b6054, side: T.DoubleSide });
  const paintWhite = new T.MeshStandardMaterial({ color: 0xe5dfca });
  const rail = new T.MeshStandardMaterial({ color: 0x483f36, roughness: 0.6, side: T.DoubleSide });
  const post = new T.Mesh(new T.BoxGeometry(0.115, 1.04, 0.115), rail);
  post.castShadow = true;
  const deck = new T.Mesh(new T.BoxGeometry(57, 1, 6), curb);
  const pier = new T.Mesh(new T.BoxGeometry(1.6, 5, 4), wall);
  const prototypes = new Map<string, T.Object3D>();
  function clone(name: string, make: () => T.Object3D) {
    if (!prototypes.has(name)) prototypes.set(name, make());
    return prototypes.get(name)!.clone();
  }
  const chunks = new Map<number, T.Group>();
  const step = 80;
  function segment(start: number) {
    const group = new T.Group();
    const end = start + step,
      zone = zoneAt(start);
    ribbon(group, asphalt, start, end, -4.2, 4.2, 0);
    for (const side of [-1, 1]) {
      const left = side < 0,
        angle = (-side * Math.PI) / 2;
      const river = zone === 1 && left;
      const shoulder = side * 3.78;
      ribbon(group, paintWhite, start, end, shoulder - 0.058, shoulder + 0.058, 0.009);
      ribbon(group, curb, start, end, side * 4.2, side * 4.2, 0, 0.155);
      ribbon(group, stone, start, end, left ? -6.6 : 4.2, left ? -4.2 : 6.6, 0.155, 0.155, 4);
      if (!river) ribbon(group, grass, start, end, left ? -76 : 6.6, left ? -6.6 : 76, 0.137, 0.137, 6, 11);
      if (river) {
        ribbon(group, wall, start, end, -6.6, -6.6, -3.8, 0.155);
        ribbon(group, water, start, end, -58, -6.6, -3.5, -3.5, 10, 3);
        ribbon(group, grass, start, end, -64, -58, 0.11, -3.5, 4);
        ribbon(group, grass, start, end, -120, -64, 0.11, 0.11, 4, 11);
        for (const h of [0.52, 1.05]) {
          ribbon(group, rail, start, end, -6.03, -6.03, h, h + 0.087);
          ribbon(group, rail, start, end, -6.084, -5.978, h + 0.087);
        }
        for (let s = start; s < end; s += 3.2) group.add(place(post.clone(), s, -6.03, 0.64));
        if (start === 960 || start === 1360) {
          group.add(place(deck.clone(), start, -35, -0.58));
          for (const x of [-16, -32, -48]) group.add(place(pier.clone(), start, x, -3));
        }
      }
      for (let s = start + 4; s < end; s += 8) {
        if (river && Math.abs(s - 1290) < 15) continue;
        const forest = (s > 1800 && s < 2000) || s > 2080 || (s > 498 && s < 586);
        const nearPagoda = s < 158 && left === false;
        const houseX = river ? -70 : side * 6.58;
        const seed = nearPagoda || forest ? 9 : Math.floor(rand() * 9);
        const b = clone('b' + zone + seed, () => kyoto.block(zone, seed));
        b.scale.x = river ? 1.55 : 1.065;
        group.add(place(b, s, houseX, 0.135, angle, !river));
        if (
          (river && s % 24 === 4) ||
          (!river && (forest || nearPagoda || rand() < 0.39) && !(left && s >= 16 && s <= 42))
        ) {
          const choice = forest ? 2 : nearPagoda || river ? 0 : rand() < 0.6 ? 0 : 1;
          const treeSeed = Math.floor(rand() * 3);
          const t = clone('t' + choice + treeSeed, () => nature.tree(choice, treeSeed));
          t.scale.setScalar(0.76 + rand() * 0.44);
          if (!nearPagoda || s < 40 || s > 130)
            group.add(place(t, s + rand() * 2, side * (forest ? 8.1 : 4.97), 0.14, rand() * 6));
        }
        if (river || forest || nearPagoda || rand() < 0.22) {
          const id = Math.floor(rand() * 3);
          const shrubs = clone('s' + id, () => nature.shrubs(id));
          group.add(place(shrubs, s, side * (river ? 5.61 : 5.54), 0.155, angle, true));
        }
        if (river || forest || rand() < 0.33) {
          const choice = forest ? 2 : river ? 0 : 1;
          const seed = Math.floor(rand() * 3);
          const t = clone('t' + choice + seed, () => nature.tree(choice, seed));
          t.scale.setScalar(1.15 + rand() * 0.68);
          group.add(place(t, s + rand() * 2, river ? -62 : side * (16 + rand() * 4), 0.1, rand() * 6));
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
    return group;
  }
  const pagoda = place(kyoto.landmark(0), sights[0].at, 17, 0.4);
  const tower = place(kyoto.landmark(1), sights[1].at + 90, -73, 0.1);
  tower.scale.setScalar(0.52);
  const gate = place(kyoto.landmark(2), sights[2].at, 0, 0.13, 0, true);
  fixed.add(pagoda, tower, gate);
  const mini = kyoto.landmark(3);
  for (let s = 2144; s < 2370; s += 4) fixed.add(place(mini.clone(), s, 0, 0.115, 0, true));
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
    if (active === Math.floor(s / step) && low === wasLow) return;
    wasLow = low;
    fixed.visible = s < 230 || s > 1930 || (s > 930 && s < 1370);
    pagoda.visible = s < 230;
    tower.visible = s > 930 && s < 1370;
    for (const o of fixed.children.slice(2)) o.visible = s > 1930;
    active = Math.floor(s / step);
    for (const [k, chunk] of chunks) chunk.visible = k >= active - 1 && k <= active + (low ? 2 : 3);
    for (let k = active - 1; k <= active + (low ? 2 : 3); k++) {
      if (k > 31 || chunks.has(k)) continue;
      const chunk = segment(k * step);
      chunks.set(k, chunk);
      scene.add(chunk);
    }
  };
}
