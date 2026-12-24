import * as T from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { TireEffects } from './tire-effects';
import { FrameBudget, compactScreen, graphicsPlan } from './graphics';
import { createCyclist } from './cyclist';
import { contact, course, paint, place, point } from './course';
import { Ride, Kit, clamp } from './ride';

function token() {
  const g = new T.Group();
  const art = paint(128, 128, (c) => {
    const gradient = c.createLinearGradient(10, 0, 90, 128);
    gradient.addColorStop(0, '#fff4ac');
    gradient.addColorStop(0.5, '#ffc337');
    gradient.addColorStop(1, '#f0870f');
    c.fillStyle = gradient;
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = '#fff5a9';
    c.lineWidth = 7;
    c.beginPath();
    c.arc(64, 64, 58, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#973c00';
    c.font = 'italic 1000 82px Arial';
    c.textAlign = 'center';
    c.fillText('V', 63, 94);
  });
  const face = new T.MeshBasicMaterial({ map: art });
  const coin = new T.Mesh(
    new T.CylinderGeometry(0.3, 0.3, 0.09, 32),
    new T.MeshBasicMaterial({ color: 0xffaf17 }),
  );
  coin.rotation.x = Math.PI / 2;
  const decal = new T.Mesh(new T.CircleGeometry(0.3, 32), face);
  decal.position.z = 0.046;
  g.add(coin, decal);
  const halo = paint(128, 128, (c) => {
    const gr = c.createRadialGradient(64, 64, 14, 64, 64, 63);
    gr.addColorStop(0, 'rgba(255,197,32,.57)');
    gr.addColorStop(1, 'rgba(255,182,23,0)');
    c.fillStyle = gr;
    c.fillRect(0, 0, 128, 128);
  });
  const glow = new T.Sprite(
    new T.SpriteMaterial({ map: halo, transparent: true, blending: T.AdditiveBlending, depthWrite: false }),
  );
  glow.scale.setScalar(1.35);
  g.add(glow);
  return g;
}
function cone() {
  const g = new T.Group();
  const orange = new T.MeshStandardMaterial({ color: 0xff4810 });
  const white = new T.MeshStandardMaterial({ color: 0xffffff });
  const base = new T.Mesh(
    new T.BoxGeometry(0.44, 0.058, 0.44),
    new T.MeshStandardMaterial({ color: 0x312526 }),
  );
  base.position.y = 0.03;
  g.add(base);
  for (const [y, r1, r2, h, m] of [
    [0.17, 0.126, 0.185, 0.24, orange],
    [0.36, 0.09, 0.126, 0.14, white],
    [0.55, 0.035, 0.09, 0.24, orange],
  ] as const) {
    const body = new T.Mesh(new T.CylinderGeometry(r1, r2, h, 12), m);
    body.position.y = y;
    body.castShadow = true;
    g.add(body);
  }
  return g;
}
export class World {
  private renderer: T.WebGLRenderer;
  private readonly hardwareAA = compactScreen(innerWidth, innerHeight);
  private readonly frame = new T.WebGLRenderTarget(1, 1, { colorSpace: T.SRGBColorSpace });
  private readonly smoothing = new T.ShaderMaterial({
    ...FXAAShader,
    uniforms: T.UniformsUtils.clone(FXAAShader.uniforms),
    fragmentShader: FXAAShader.fragmentShader.replace(
      'gl_FragColor = ApplyFXAA( tDiffuse, resolution.xy, vUv );',
      'gl_FragColor = ApplyFXAA( tDiffuse, resolution.xy, vUv );\n#include <colorspace_fragment>',
    ),
    depthTest: false,
    depthWrite: false,
  });
  private readonly screen = new FullScreenQuad(this.smoothing);
  private camera = new T.PerspectiveCamera(54, 1, 0.08, 1400);
  private track = new T.Scene();
  private tires = new TireEffects(this.track);
  private studio = new T.Scene();
  private player = createCyclist();
  private sun = new T.DirectionalLight(0xffe5bf, 3.28);
  private updateCourse?: ReturnType<typeof course>;
  private objects = new T.Group();
  private rivals: ReturnType<typeof createCyclist>[] = [];
  private shadow = new T.Group();
  private footprint = contact(0.83, 2.3);
  private lastRide?: Ride;
  private effort = 0;
  private side = 0;
  private quality = -1;
  private low = false;
  private w = 0;
  private h = 0;
  private budget = new FrameBudget();
  private dpr = 0;
  private scratch = new T.Vector3();
  private lightOffset = new T.Vector3(-30, 28, -36);
  private coins: T.Group[] = [];
  private cones: T.Group[] = [];
  private particles = new T.BufferGeometry();
  private petals = new Float32Array(220 * 3);
  private center = new T.Vector3();
  private pivot = new T.Group();
  private loaded = Promise.resolve();
  private prepared?: Promise<void>;
  async ready() {
    await this.loaded;
    if (this.hardwareAA || this.quality !== 0) return;
    this.prepared ??= this.prepareFallbacks();
    await this.prepared;
  }
  // 讓顯示卡在起跑前完成兩種低負載材質的編譯，避免首次關閉陰影時停頓。
  private async prepareFallbacks() {
    for (const target of [this.frame, null]) {
      const renderer = this.renderer;
      const shadows = this.sun.castShadow;
      const previous = renderer.getRenderTarget();
      let compiled;
      try {
        this.sun.castShadow = renderer.shadowMap.enabled = false;
        renderer.setRenderTarget(target);
        compiled = renderer.compileAsync(this.track, this.camera);
      } finally {
        this.sun.castShadow = renderer.shadowMap.enabled = shadows;
        renderer.setRenderTarget(previous);
      }
      await compiled;
    }
  }
  angle = 0.45;
  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: this.hardwareAA,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFShadowMap;
    this.renderer.setClearColor(0, 0);
    this.track.background = new T.Color(0xf5ddc1);
    const hemi = new T.HemisphereLight(0xeff5ff, 0xcac3d0, 1.61);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(1536);
    Object.assign(this.sun.shadow.camera, { near: 0.5, far: 110, left: -19, bottom: -19, right: 19, top: 19 });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.bias = -0.00028;
    this.sun.shadow.normalBias = 0.034;
    this.track.add(hemi, this.sun, this.sun.target, this.objects, this.shadow);
    const rim = new T.DirectionalLight(0xffcca0, 2.25);
    rim.position.set(-2, 2, 2);
    this.track.add(new T.DirectionalLight(0xc7e5ff, 0.54));
    const key = new T.DirectionalLight(0xfff4ed, 2.4);
    key.position.set(3, 4, -1);
    this.studio.add(new T.HemisphereLight(0xf8faff, 0x9098a0, 1.78), key, rim, this.pivot, contact(1.35, 2.65));
    this.shadow.add(this.footprint);
    for (let i = 0; i < 220; i++)
      this.petals.set([Math.random() * 20 - 10, Math.random() * 10, Math.random() * 44 - 8], i * 3);
    this.particles.setAttribute('position', new T.BufferAttribute(new Float32Array(this.petals.length), 3));
    const specks = new T.Points(
      this.particles,
      new T.PointsMaterial({
        color: 0xffdfd9,
        transparent: true,
        opacity: 0.88,
        size: 0.043,
        depthWrite: false,
      }),
    );
    specks.frustumCulled = false;
    this.track.add(specks);
  }
  private size(quality: number, dt = 0) {
    const w = this.canvas.clientWidth || innerWidth,
      h = this.canvas.clientHeight || innerHeight;
    const changed = w !== this.w || h !== this.h || quality !== this.quality || this.dpr !== devicePixelRatio;
    if (changed) this.budget.reset();
    if (!changed && (quality !== 0 || !this.budget.sample(dt, compactScreen(w, h)))) return;
    this.w = w;
    this.h = h;
    this.dpr = devicePixelRatio;
    this.quality = quality;
    const plan = graphicsPlan(w, h, this.dpr, quality, this.budget.level);
    this.low = plan.low;
    this.canvas.classList.toggle('efficient', !plan.shadows);
    this.camera.aspect = w / h;
    if (changed || this.renderer.getPixelRatio() !== plan.ratio)
      this.renderer.setDrawingBufferSize(w, h, plan.ratio);
    this.track.fog = new T.Fog(0xe9dfd8, this.low ? 48 : 70, this.low ? 177 : 212);
    this.camera.far = this.low ? 180 : 218;
    this.sun.castShadow = this.renderer.shadowMap.enabled = plan.shadows;
    this.particles.setDrawRange(0, plan.particles);
  }
  // 桌機的邊緣平滑只需一次全螢幕處理，避免在每個像素上進行四次取樣。
  private draw(scene: T.Scene) {
    if (this.hardwareAA || (this.low && scene === this.track)) {
      this.renderer.render(scene, this.camera);
      return;
    }
    const { width, height } = this.canvas;
    this.frame.setSize(width, height);
    this.renderer.setRenderTarget(this.frame);
    this.renderer.render(scene, this.camera);
    this.renderer.setRenderTarget(null);
    this.smoothing.uniforms['tDiffuse'].value = this.frame.texture;
    this.smoothing.uniforms['resolution'].value.set(1 / width, 1 / height);
    this.screen.render(this.renderer);
  }
  display(kit: Kit, quality: number) {
    this.size(quality);
    const player = this.player;
    if (player.root.parent !== this.pivot) this.pivot.add(player.root);
    player.root.visible = true;
    player.root.position.set(0, 0, 0);
    player.root.rotation.set(0, 0, 0);
    player.setKit(kit);
    player.animate(1.28, 0.52, 0);
    this.pivot.rotation.y = this.angle;
    this.camera.fov = 34;
    this.camera.position.set(Math.max(3.42, 4.3 / this.camera.aspect), 1.22, 0);
    this.camera.lookAt(0, 0.79, 0);
    this.camera.updateProjectionMatrix();
    this.draw(this.studio);
  }
  private setup(ride: Ride) {
    this.lastRide = ride;
    this.tires.reset();
    this.side = 0;
    this.effort = 0;
    if (!this.updateCourse) {
      const manager = new T.LoadingManager();
      this.loaded = new Promise<void>((resolve) => {
        manager.onLoad = resolve;
      });
      this.updateCourse = course(this.track, manager);
      const tokenModel = token(),
        coneModel = cone();
      // 畫面中最多同時出現三組代幣和兩排路錐，沿途重用相同模型。
      for (let i = 0; i < 9; i++) this.coins.push(tokenModel.clone());
      for (let i = 0; i < 6; i++) this.cones.push(coneModel.clone());
      this.objects.add(...this.coins, ...this.cones);
      for (let i = 0; i < 2; i++) {
        const rival = createCyclist({
          rival: true,
          kit: { bike: 1 + i, wheels: i, jersey: 1 + i, helmet: 1 + i, shoes: 0 },
        });
        this.rivals.push(rival);
        this.track.add(rival.root);
      }
    }
    this.track.add(this.player.root);
    this.player.setKit(ride.p.kit);
  }
  render(r: Ride, dt: number) {
    if (r !== this.lastRide) this.setup(r);
    this.size(r.p.quality, dt);
    const s = r.s,
      x = r.x,
      time = r.elapsed,
      mode = r.p.camera;
    this.effort += ((r.sprinting ? 1 : 0) - this.effort) * (1 - Math.exp(-dt * 6));
    this.side += (r.vx - this.side) * (1 - Math.exp(-dt * 8));
    this.player.animate(r.crank, r.wheel, this.effort, r);
    const yaw = this.side * 0.041 + r.slide * 0.55;
    const body = place(this.player.root, s, x, 0.008 + r.airHeight, -yaw, true);
    body.visible = mode !== 2;
    body.rotateZ(-r.lean * 0.43 + Math.cos(r.crank) * 0.085 * r.stand);
    // 以後軸為支點抬起前輪，維持後輪接地。
    const lift = r.wheelie * r.wheelie * (3 - 2 * r.wheelie);
    const pitch = lift * (0.54 + 0.023 * Math.sin(time * 5.2));
    body.translateY(0.34 * (1 - Math.cos(pitch)) + 0.5 * Math.sin(pitch));
    body.translateZ(0.5 * (1 - Math.cos(pitch)) - 0.34 * Math.sin(pitch));
    body.rotateX(pitch + r.jumpPitch);
    place(this.shadow, s, x, 0, -yaw, true);
    this.shadow.scale.set(1 + r.air * 0.3, 1, 1 - lift * 0.38);
    this.footprint.position.z = 0.52 * lift;
    this.footprint.material.opacity = 1 - 0.72 * r.air;
    this.tires.update(s, x, r.speed, yaw, r.slide, r.landing, dt);
    const cam = this.camera;
    const portrait = cam.aspect < 1;
    // 直向觸控介面有兩排按鈕，保留後輪下方的空間。
    const clearance = portrait && mode !== 2 ? clamp((940 - this.h) / 360, 0, 1) : 0;
    cam.fov = (mode === 2 ? 70 : mode === 1 ? 51 : 55) + this.effort * 6 + (portrait ? 9 : 0);
    const back = mode === 2 ? -0.39 : (mode === 1 ? 6.25 : 4.05) + (portrait ? 0.46 + 0.52 * clearance : 0);
    const h = mode === 2 ? 1.47 : mode === 1 ? 2.74 : 1.89;
    const offset = mode === 0 && !portrait ? 0.38 : 0;
    const swing = mode === 2 ? 0 : (portrait ? 0.78 : 1.18) * lift;
    const height =
      mode === 2
        ? r.airHeight + 0.33 * lift - 0.22 * r.tuck - 0.12 * r.crouch + 0.045 * r.stand
        : 0.18 * r.airHeight + 0.16 * lift;
    cam.position.copy(
      point(
        s - back,
        clamp(x + offset + swing - this.side * (mode === 2 ? 0 : 0.17), -4, 4),
        h + height + (Math.sin(r.crank * 2) * 0.013 * r.speed) / 10,
      ),
    );
    cam.lookAt(
      point(
        s + (mode === 2 ? 16 : 7),
        x * 0.89 + this.side * 0.05 - swing * 0.96,
        mode === 2 ? 1.1 + height + lift * 1.2 : (mode === 1 ? 0.98 : 1.19) + height,
      ),
    );
    if (portrait && mode !== 2) cam.rotateX(-0.027 - 0.069 * clearance);
    cam.rotateZ(this.side * 0.007 - r.lean * (mode === 2 ? 0.14 : 0.026));
    cam.updateProjectionMatrix();
    point(s + 8, 0, 0, this.center);
    this.sun.position.copy(this.center).add(this.lightOffset);
    this.sun.target.position.copy(this.center);
    this.updateCourse!(s, cam, time, this.low);
    let visible = 0;
    for (const rider of r.rivals) {
      if (rider.s < s - 4 || rider.s > s + (this.low ? 52 : 88) || visible >= 2) continue;
      const other = this.rivals[visible++];
      other.root.visible = true;
      place(other.root, rider.s, rider.x, 0.012, 0, true);
      other.animate(time * 7.1, rider.s / 0.337, 0);
    }
    for (; visible < 2; visible++) this.rivals[visible].root.visible = false;
    let coins = 0,
      cones = 0;
    for (let i = 0; i < r.items.length; i++) {
      const item = r.items[i];
      if (item.s > s + 92) break;
      if (item.taken || item.s < s - 3) continue;
      if (item.type === 'coin')
        place(
          this.coins[coins++],
          item.s,
          item.x,
          0.91 + 0.085 * Math.sin(time * 3 + i),
          0.68 * Math.sin(time * 3 + i * 0.2),
        ).visible = true;
      else place(this.cones[cones++], item.s, item.x, 0.014, 0, true).visible = true;
    }
    for (; coins < this.coins.length; coins++) this.coins[coins].visible = false;
    for (; cones < this.cones.length; cones++) this.cones[cones].visible = false;
    const pos = this.particles.getAttribute('position');
    for (let i = 0; i < this.particles.drawRange.count; i++) {
      const j = i * 3,
        d = ((this.petals[j + 2] + 88 - (s % 44)) % 44) - 5;
      const p = point(
        s + d,
        this.petals[j] + 1.7 * Math.sin(time * 0.71 + i),
        (this.petals[j + 1] + 10 - ((time * 0.85) % 10)) % 10,
        this.scratch,
      );
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    pos.needsUpdate = true;
    this.draw(this.track);
  }
}
