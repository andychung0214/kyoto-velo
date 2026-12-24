import { bootstrapApplication } from '@angular/platform-browser';
import { ChangeDetectorRef, Component, ElementRef, HostListener, ViewChild, inject } from '@angular/core';
import { MatRipple } from '@angular/material/core';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { Icon } from './icons';
import { RideSound } from './game/sound';
import {
  Ride,
  slots,
  Slot,
  restore,
  save,
  equip,
  sights,
  clock,
  climb,
  distance,
  profileKey,
  medal,
  medals,
  paintColors,
  techniques,
} from './game/ride';
import type { World } from './game/world';

type Page = 'menu' | 'garage' | 'loading' | 'ride' | 'pause' | 'finish';
type Panel = 'settings' | 'guide' | 'records' | 'route' | 'error' | '';
@Component({
  selector: 'velo-app',
  imports: [Icon, MatRipple, MatSlideToggle],
  templateUrl: './main.html',
})
export class App {
  @ViewChild('stage', { static: true }) stage!: ElementRef<HTMLCanvasElement>;
  private change = inject(ChangeDetectorRef);
  p = restore();
  page: Page = 'menu';
  panel: Panel = '';
  slots = slots;
  techniques = techniques;
  private hopQueued = false;
  paintColors = paintColors;
  sights = sights;
  medals = medals;
  medal = medal;
  distance = distance;
  climb = climb;
  clock = clock;
  colors = ['#ff5029', '#18815f', '#bd3256', '#277bb6'];
  themes = ['朱橙', '森林綠', '酒紅色', '倫敦藍'];
  cameras = ['追蹤', '遠景', '第一人稱'];
  qualities = ['自動', '流暢', '高畫質'];
  sound = new RideSound();
  fullscreen = !!document.fullscreenElement;
  canExpand = document.fullscreenEnabled;
  stored = true;
  slot: Slot = slots[0];
  level = 0;
  loadingGarage = false;
  keys = new Set<string>();
  touches = new Map<number, string>();
  dragging?: number;
  world?: World;
  ride = new Ride(this.p, () => {});
  private last = 0;
  private lastSave = 0;
  private lastHud = 0;
  private pendingRedraw = false;
  private animation = 0;
  private loadId = 0;
  get inGame() {
    return this.page === 'ride' || this.page === 'pause' || this.page === 'finish';
  }
  get kit() {
    return { ...this.p.kit, [this.slot.key]: this.level };
  }
  get owned() {
    return this.p.owned[this.slot.key];
  }
  get equipped() {
    return this.p.kit[this.slot.key];
  }
  get price() {
    return this.slot.cost[this.level];
  }
  get stampCount() {
    return sights.filter((_, i) => this.visited(i)).length;
  }
  visited(i: number) {
    return !!(this.p.stamps & sights[i].stamp);
  }
  constructor() {
    this.sound.enable(this.p.sound);
    this.sound.music(this.p.music, this.page);
  }
  store() {
    this.stored = save(this.p);
  }
  setQuality(quality: number) {
    this.p.quality = quality;
    this.store();
    this.redraw();
  }
  audio(setting?: 'music' | 'sound') {
    if (setting) this.p[setting] = !this.p[setting];
    else this.p.music = this.p.sound = !(this.p.music || this.p.sound);
    this.sound.enable(this.p.sound);
    this.sound.music(this.p.music, this.page);
    this.sound.unlock();
    this.store();
  }
  open(panel: Panel) {
    this.panel = panel;
  }
  close() {
    this.panel = '';
  }
  @HostListener('document:click') clickSound() {
    this.sound.unlock();
    this.sound.play('click');
  }
  async expand() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      this.canExpand = false;
      this.change.markForCheck();
    }
  }
  @HostListener('document:fullscreenchange') resizeScreen() {
    this.fullscreen = !!document.fullscreenElement;
  }
  @HostListener('window:resize') resized() {
    requestAnimationFrame(() => this.redraw());
  }
  @HostListener('window:pagehide') onExit() {
    if (this.page === 'ride') this.store();
  }
  @HostListener('window:storage', ['$event']) sync(e: StorageEvent) {
    if (e.key !== profileKey) return;
    Object.assign(this.p, restore());
    this.sound.enable(this.p.sound);
    this.sound.music(this.p.music, this.page);
    if (this.page === 'garage') this.select(this.slot);
  }
  @HostListener('document:visibilitychange') visibility() {
    if (document.hidden) this.blur();
    this.sound.music(this.p.music, this.page);
  }
  @HostListener('window:blur') blur() {
    this.clearInput();
    if (this.page === 'ride') this.pause();
  }
  @HostListener('window:keydown', ['$event']) down(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.code;
    if (k === 'Escape' && !e.repeat) {
      if (this.panel) this.close();
      else if (this.page === 'ride') this.pause();
      else if (this.page === 'pause') this.resume();
      else if (this.page !== 'menu') this.menu();
      return;
    }
    if (this.panel) return;
    if (this.page === 'menu' && k === 'Enter' && !e.repeat && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      this.start();
      return;
    }
    if (this.page !== 'ride') return;
    if (
      [
        'Space',
        'ArrowRight',
        'ArrowLeft',
        'ArrowUp',
        'ArrowDown',
        'KeyW',
        'KeyA',
        'KeyD',
        'KeyS',
        'KeyC',
        'KeyP',
        'ShiftLeft',
        'ShiftRight',
      ].includes(k) ||
      techniques.some((action) => action.code === k)
    ) {
      e.preventDefault();
      this.keys.add(k);
      if (!e.repeat && k === 'KeyK') this.hopQueued = true;
      if (!e.repeat && k === 'KeyC') this.camera();
      if (!e.repeat && k === 'KeyP') this.pause();
    }
  }
  @HostListener('window:keyup', ['$event']) up(e: KeyboardEvent) {
    this.keys.delete(e.code);
  }
  press(e: PointerEvent, key: string) {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    this.touches.set(e.pointerId, key);
    if (key === 'KeyK') this.hopQueued = true;
  }
  @HostListener('window:pointerup', ['$event'])
  @HostListener('window:pointercancel', ['$event'])
  release(e: PointerEvent) {
    this.touches.delete(e.pointerId);
    this.dragging = undefined;
  }
  active(...keys: string[]) {
    if (keys.some((k) => this.keys.has(k))) return true;
    for (const key of this.touches.values()) if (keys.includes(key)) return true;
    return false;
  }
  clearInput() {
    this.hopQueued = false;
    this.keys.clear();
    this.touches.clear();
    this.dragging = undefined;
  }
  camera() {
    this.p.camera = (this.p.camera + 1) % 3;
    this.ride.notify(this.cameras[this.p.camera], 1.2);
    this.store();
  }
  menu() {
    this.loadId++;
    cancelAnimationFrame(this.animation);
    this.close();
    this.page = 'menu';
    this.sound.music(this.p.music, this.page);
    this.clearInput();
    this.sound.idle();
    this.store();
  }
  async start(garage = false) {
    this.close();
    this.clearInput();
    this.sound.unlock();
    cancelAnimationFrame(this.animation);
    this.loadingGarage = garage;
    this.page = 'loading';
    const id = ++this.loadId;
    try {
      const { World } = await import('./game/world');
      if (id !== this.loadId) return;
      this.world ??= new World(this.stage.nativeElement);
      if (garage) {
        this.page = 'garage';
        this.sound.music(this.p.music, this.page);
        this.level = this.equipped;
        this.world.angle = 0.45;
        this.change.detectChanges();
        this.redraw();
      } else {
        this.ride = new Ride(this.p, (event) => {
          this.sound.play(event);
          if (event === 'gate' || event === 'finish' || event === 'coin') this.store();
        });
        this.change.detectChanges();
        this.world.render(this.ride, 0);
        await this.world.ready();
        if (id !== this.loadId) return;
        this.lastSave = 0;
        this.resume();
        this.sound.play('start');
        if (document.hidden) this.pause();
      }
    } catch (error) {
      if (id !== this.loadId) return;
      console.error(error);
      this.menu();
      this.open('error');
    }
    this.change.markForCheck();
  }
  get paintKey() {
    return this.slot.key === 'bike' ? 'bikeColor' : 'jerseyColor';
  }
  recolor(index: number) {
    this.p.kit[this.paintKey] = index;
    this.store();
    this.redraw();
  }
  select(item: Slot) {
    this.slot = item;
    this.preview(this.equipped);
  }
  preview(n: number) {
    this.level = n;
    this.redraw();
  }
  purchase() {
    if (equip(this.p, this.slot, this.level)) {
      this.store();
      this.sound.play('buy');
      this.redraw();
    }
  }
  drag(e: PointerEvent) {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    this.dragging = e.clientX;
  }
  move(e: PointerEvent) {
    if (this.dragging === undefined || !this.world || this.page !== 'garage') return;
    this.world.angle += (e.clientX - this.dragging) * 0.013;
    this.dragging = e.clientX;
    if (!this.pendingRedraw) {
      this.pendingRedraw = true;
      requestAnimationFrame(() => {
        this.pendingRedraw = false;
        this.redraw();
      });
    }
  }
  rotate() {
    if (this.world) {
      this.world.angle += Math.PI / 4;
      this.redraw();
    }
  }
  redraw() {
    if (this.page === 'garage') this.world?.display(this.kit, this.p.quality);
    if (this.page === 'pause') {
      this.world?.render(this.ride, 0);
      this.change.markForCheck();
    }
  }
  pause() {
    if (this.page !== 'ride') return;
    this.page = 'pause';
    this.sound.music(this.p.music, this.page);
    cancelAnimationFrame(this.animation);
    this.clearInput();
    this.sound.idle();
    this.store();
  }
  resume() {
    this.close();
    this.page = 'ride';
    this.sound.music(this.p.music, this.page);
    this.change.detectChanges();
    this.last = performance.now();
    this.animation = requestAnimationFrame(this.frame);
  }
  frame = (now: number) => {
    if (this.page !== 'ride') return;
    const dt = Math.min(0.25, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    const keys = {
      steer: Number(this.active('KeyD', 'ArrowRight')) - Number(this.active('KeyA', 'ArrowLeft')),
      brake: this.active('KeyS', 'ArrowDown'),
      pedal: this.active('KeyW', 'ArrowUp'),
      sprint: this.active('Space', 'ShiftLeft', 'ShiftRight'),
      drift: this.active('KeyJ'),
      hop: this.hopQueued || this.active('KeyK'),
      wheelie: this.active('KeyL'),
      stand: this.active('KeyF'),
      tuck: this.active('KeyV'),
    };
    const ride = this.ride;
    for (let t = dt; t > 0; t -= 1 / 90) ride.advance(Math.min(t, 1 / 90), keys);
    if (dt > 0) this.hopQueued = false;
    this.world?.render(ride, dt);
    this.sound.ride(ride.speed, ride.pedaling, ride.sprinting, ride.zone);
    if (ride.elapsed - this.lastSave > 5) {
      this.lastSave = ride.elapsed;
      this.store();
    }
    if (ride.finished) {
      this.page = 'finish';
      this.sound.music(this.p.music, this.page);
      this.sound.idle();
      this.clearInput();
    } else this.animation = requestAnimationFrame(this.frame);
    // 3D 場景跟隨螢幕更新，數字儀表以每秒 20 次更新。
    if (ride.finished || now - this.lastHud >= 50) {
      this.change.detectChanges();
      this.lastHud = now;
    }
  };
}
bootstrapApplication(App).catch(console.error);
