export const distance = 2400;
// 集章使用固定的位元值，新增途經地標時保留原有紀錄。
export const sights = [
  {
    name: '八坂塔',
    section: '東山',
    start: 0,
    at: 128,
    stamp: 1,
    art: 0,
    caption: '暖光穿過木格窗，五重塔從町家屋頂間探出。',
  },
  {
    name: '鴨川',
    section: '鴨川河畔',
    start: 800,
    at: 1200,
    stamp: 2,
    art: 50,
    caption: '沿著櫻花堤岸滑行，隔著水面尋找京都塔。',
  },
  {
    name: '金閣寺',
    section: '金閣寺',
    start: 1550,
    at: 1640,
    stamp: 8,
    art: null,
    caption: '沿著鏡湖池轉彎，金色樓閣與屋頂的鳳凰映入眼簾。',
  },
  {
    name: '伏見稻荷大社',
    section: '伏見稻荷',
    start: 1760,
    at: 2112,
    stamp: 4,
    art: 100,
    caption: '保留最後一段體力，在朱紅鳥居下全力衝線。',
  },
];
export const slots = [
  {
    key: 'bike',
    name: '公路車',
    icon: 'bike',
    names: ['耐力碳纖', '破風碳纖', '競速碳纖'],
    cost: [0, 180, 450],
    bonus: '踩踏功率',
    unit: '%',
    value: 6,
  },
  {
    key: 'wheels',
    name: '輪組',
    icon: 'wheel',
    names: ['輕量 35', '破風 55', '競速 78'],
    cost: [0, 150, 360],
    bonus: '風阻降低',
    unit: '%',
    value: 6,
  },
  {
    key: 'helmet',
    name: '安全帽',
    icon: 'helmet',
    names: ['霧白', '深海藍', '曜黑金'],
    cost: [0, 100, 250],
    bonus: '體力恢復',
    unit: '%',
    value: 15,
  },
  {
    key: 'jersey',
    name: '車衣',
    icon: 'shirt',
    names: ['經典剪裁', '透氣輕量', '競賽貼合'],
    cost: [0, 120, 300],
    bonus: '衝刺續航',
    unit: '%',
    value: 12,
  },
  {
    key: 'shoes',
    name: '車鞋',
    icon: 'shoe',
    names: ['雪白', '靛藍', '黑金'],
    cost: [0, 90, 220],
    bonus: '衝刺功率',
    unit: '%',
    value: 10,
  },
] as const;
export type Slot = (typeof slots)[number];
export const paintColors = [
  { name: '森林綠', hex: '#146044' },
  { name: '酒紅色', hex: '#9b2341' },
  { name: '倫敦藍', hex: '#275782' },
  { name: '聰穎黃', hex: '#ffcf22' },
] as const;
export type Kit = Record<Slot['key'] | 'bikeColor' | 'jerseyColor', number>;
export const newKit = (): Kit => ({
  bike: 0,
  wheels: 0,
  helmet: 0,
  jersey: 0,
  shoes: 0,
  bikeColor: 0,
  jerseyColor: 0,
});
export type Profile = ReturnType<typeof newProfile>;
export const newProfile = () => ({
  coins: 0,
  kit: newKit(),
  owned: newKit(),
  best: 0,
  rides: 0,
  meters: 0,
  maxSpeed: 0,
  earned: 0,
  stamps: 0,
  sound: true,
  music: true,
  auto: true,
  camera: 0,
  color: 0,
  quality: 0,
});
export const profileKey = 'velo-kyoto-v1';
export function restore(): Profile {
  const p = newProfile();
  try {
    const saved = JSON.parse(localStorage.getItem(profileKey) ?? 'null');
    if (!saved) return p;
    for (const k of [
      'rides',
      'meters',
      'best',
      'maxSpeed',
      'earned',
      'coins',
      'stamps',
      'camera',
      'color',
      'quality',
    ] as const) {
      if (Number.isFinite(saved[k]) && saved[k] >= 0) p[k] = saved[k];
    }
    p.camera = Math.floor(p.camera % 3);
    p.color = Math.floor(p.color % 4);
    p.quality = Math.floor(p.quality % 3);
    for (const k of ['sound', 'music', 'auto'] as const) if (typeof saved[k] === 'boolean') p[k] = saved[k];
    if (saved.music === undefined && !p.sound) p.music = false;
    for (const k of ['bikeColor', 'jerseyColor'] as const) {
      const selected = saved.kit?.[k];
      if (Number.isInteger(selected) && selected >= 0 && selected < paintColors.length) p.kit[k] = selected;
    }
    for (const { key: k } of slots) {
      if ([0, 1, 2].includes(saved.owned?.[k])) p.owned[k] = saved.owned[k];
      if ([0, 1, 2].includes(saved.kit?.[k]) && saved.kit[k] <= p.owned[k]) p.kit[k] = saved.kit[k];
    }
  } catch {
    /* 無法讀取本機進度時仍可遊玩。 */
  }
  return p;
}
export function save(p: Profile) {
  try {
    localStorage.setItem(profileKey, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}
export function equip(p: Profile, slot: Slot, level: number) {
  if (!Number.isInteger(level) || level < 0 || level > 2 || level > p.owned[slot.key] + 1) return false;
  if (p.owned[slot.key] < level) {
    const price = slot.cost[level];
    if (p.coins < price) return false;
    p.coins -= price;
    p.owned[slot.key] = level;
  }
  p.kit[slot.key] = level;
  return true;
}
export const clock = (t: number) =>
  String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t % 60)).padStart(2, '0');
export const medals = [
  { name: '金牌', seconds: 195 },
  { name: '銀牌', seconds: 220 },
  { name: '銅牌', seconds: 255 },
];
export const medal = (t: number) =>
  t > 0 ? (medals.find((m) => Math.floor(t) <= m.seconds)?.name ?? '完騎') : '';
export const zoneAt = (s: number) => (s < 800 ? 0 : s < 1600 ? 1 : 2);
export const elevation = (s: number) =>
  5 * (1 - Math.cos((s * Math.PI) / 400)) + 1.05 * Math.sin((s * Math.PI) / 120);
export const grade = (s: number) =>
  ((5 * Math.PI) / 400) * Math.sin((s * Math.PI) / 400) +
  ((1.05 * Math.PI) / 120) * Math.cos((s * Math.PI) / 120);
export const climb = Math.round(
  Array.from({ length: distance }, (_, i) => Math.max(0, elevation(i + 1) - elevation(i))).reduce(
    (a, b) => a + b,
    0,
  ),
);
export const clamp = (x: number, low: number, high: number) => Math.min(high, Math.max(low, x));
export type Input = {
  steer: number;
  pedal: boolean;
  brake: boolean;
  sprint: boolean;
  drift?: boolean;
  hop?: boolean;
  wheelie?: boolean;
  stand?: boolean;
  tuck?: boolean;
};
export const techniques = [
  {
    code: 'KeyJ',
    key: 'J',
    label: '甩尾',
    icon: 'drift',
    help: '時速達 12 公里後按住滑移減速。可搭配方向鍵，鬆開回正。',
  },
  {
    code: 'KeyK',
    key: 'K',
    label: '兔跳',
    icon: 'hop',
    help: '提前約半秒點按，消耗 14 點體力。跳過一排路錐可得 5 枚代幣。',
  },
  {
    code: 'KeyL',
    key: 'L',
    label: '翹孤輪',
    icon: 'wheelie',
    help: '時速達 4 公里後按住抬起前輪。持續消耗體力，放開或煞車落地。',
  },
  { code: 'KeyF', key: 'F', label: '抽車', icon: 'stand', help: '按住離座踩踏，增加上坡和起步的推力。' },
  { code: 'KeyV', key: 'V', label: '低趴', icon: 'tuck', help: '按住收身滑行，降低風阻、恢復體力，適合下坡。' },
] as const;
export const roadHeading = (s: number) =>
  0.295 * Math.cos(s / 55) + 0.14 * Math.sin(s / 32) + 0.06 * Math.cos(s / 21);
const approach = (value: number, target: number, step: number) => value + clamp(target - value, -step, step);
const preload = 0.12;
const flight = 0.82;
const hopCost = 14;
export type EventName = 'coin' | 'gate' | 'finish' | 'hit';
export interface Marker {
  s: number;
  x: number;
  type: 'coin' | 'cone';
  taken: boolean;
}
export function markers() {
  const items: Marker[] = [];
  const lanes = [0, -1.9, 1.9, 0, 1.9, -1.9, -1.9, 0, 1.9, 0, -1.9, 1.9, 1.9, -1.9, 0, 0, -1.9, 1.9];
  for (let i = 0; i < 46; i++) {
    const s = 18 + i * 52;
    const x = lanes[i % lanes.length];
    for (let j = 0; j < 3; j++) items.push({ s: s + j * 7, x, type: 'coin', taken: false });
    if (i > 1 && i % 3 !== 0) {
      const lane = lanes[(i + 1) % lanes.length];
      const side = lane === 0 ? (i % 2 ? -1 : 1) : -Math.sign(lane);
      const offset = i % 4 === 0 ? 0 : 2.3 * side;
      for (let j = -1; j <= 1; j++) items.push({ s: s + 34, x: offset + j * 0.58, type: 'cone', taken: false });
    }
  }
  return items;
}
export class Ride {
  s = 0;
  speed = 0;
  elapsed = 0;
  x = 0;
  vx = 0;
  stamina = 100;
  sprinting = false;
  pedaling = false;
  exhausted = false;
  draft = false;
  top = 0;
  earned = 0;
  chain = 0;
  gates = 0;
  finished = false;
  record = false;
  notice = '';
  until = 0;
  hurt = 0;
  wheel = 0;
  rearWheel = 0;
  crank = 0;
  slide = 0;
  lean = 0;
  wheelie = 0;
  stand = 0;
  tuck = 0;
  crouch = 0;
  air = 0;
  airHeight = 0;
  jumpPitch = 0;
  landing = 0;
  hopCooldown = 0;
  clears = 0;
  private jumpTime = -1;
  private lastClear = -1;
  private hopHeld = false;
  private driftHeld = false;
  private wheelieHeld = false;
  private skidDirection = 0;
  private skidTime = 0;
  private balanceTime = 0;
  private spent = false;
  get jumping() {
    return this.jumpTime >= 0;
  }
  get hopCue() {
    if (this.speed < 3 || this.hopCooldown || this.stamina < hopCost || this.wheelie || this.slide || this.hurt)
      return '';
    for (const item of this.items) {
      const time = (item.s - this.s) / this.speed;
      if (time > 1.35) break;
      if (item.type === 'cone' && time >= 0.41 && Math.abs(item.x - this.x) < 0.5) {
        return time > 0.645 ? '準備兔跳' : '現在起跳';
      }
    }
    return '';
  }
  get technique() {
    if (this.jumping) return '兔跳';
    if (Math.abs(this.slide) > 0.06) return '甩尾';
    if (this.wheelie > 0.06) return '翹孤輪';
    if (this.stand > 0.1) return '抽車';
    if (this.tuck > 0.1) return '低趴';
    if (Math.abs(this.lean) > 0.39) return '壓車過彎';
    return '';
  }
  items = markers();
  rivals = Array.from({ length: 10 }, (_, i) => ({
    s: 34 + i * 131,
    x: i % 2 ? -1.65 : 1.65,
    speed: 6.3 + (i % 3) * 0.81,
  }));
  get section() {
    for (let i = sights.length - 1; i > 0; i--) if (this.s >= sights[i].start) return sights[i].section;
    return sights[0].section;
  }
  get zone() {
    return zoneAt(this.s);
  }
  get slope() {
    return grade(this.s);
  }
  get kph() {
    return this.speed * 3.6;
  }
  get message() {
    return this.elapsed < this.until ? this.notice : '';
  }
  constructor(
    public p: Profile,
    private event: (type: EventName) => void,
  ) {}
  notify(text: string, t = 1.65) {
    this.notice = text;
    this.until = this.elapsed + t;
  }
  reward(n: number) {
    this.earned += n;
    this.p.coins += n;
    this.p.earned += n;
  }
  private move(dt: number, keys: Input) {
    const ready = !this.hurt && !keys.brake;
    const wantHop = keys.hop && !this.hopHeld;
    const wantDrift = keys.drift && !this.driftHeld;
    const wantLift = keys.wheelie && !this.wheelieHeld;
    this.hopHeld = !!keys.hop;
    this.driftHeld = !!keys.drift;
    this.wheelieHeld = !!keys.wheelie;
    this.hopCooldown = Math.max(0, this.hopCooldown - dt);
    this.landing = Math.max(0, this.landing - dt * 5);
    if (!keys.stand && !keys.drift && !keys.wheelie && this.stamina > 12) this.spent = false;
    if (wantHop && !this.jumping && !this.hopCooldown) {
      if (!ready || this.wheelie > 0 || this.slide !== 0) this.notify('雙輪回正後再兔跳', 1);
      else if (this.stamina < hopCost) this.notify('兔跳需要 14 點體力', 1);
      else {
        this.jumpTime = 0;
        this.hopCooldown = preload + flight + 0.48;
        this.stamina -= hopCost;
      }
    }
    // 先預壓，再以拋物線離地。前輪先抬，接著提起後輪，落地時屈膝。
    if (this.jumping) {
      this.jumpTime += dt;
      const t = clamp((this.jumpTime - preload) / flight, 0, 1);
      this.air = Math.sin(t * Math.PI);
      this.airHeight = 4.905 * flight * flight * t * (1 - t);
      this.jumpPitch = 0.2 * Math.sin(t * 2 * Math.PI) + 0.055 * this.air;
      if (t >= 1) {
        this.jumpTime = -1;
        this.air = this.airHeight = this.jumpPitch = 0;
        this.landing = 1;
      }
    }
    this.crouch = this.jumping
      ? clamp(1 - Math.abs(this.jumpTime - preload) / preload, 0, 1)
      : 0.72 * Math.sin(this.landing * Math.PI);
    const free = ready && !this.jumping && this.landing < 0.45;
    const canWork = free && !this.spent && this.stamina > 0;
    if (wantDrift && this.kph < 12) this.notify('甩尾需達 12 km/h', 1.1);
    if (wantLift && this.kph < 4) this.notify('翹孤輪需達 4 km/h', 1.1);
    if ((wantLift || wantDrift) && this.spent) this.notify('鬆開技巧鍵，恢復體力', 1.1);
    const sliding = canWork && keys.drift && !this.wheelie && this.kph >= (this.skidTime ? 6 : 12);
    if (sliding) {
      if (!this.skidTime) this.skidDirection = keys.steer || (this.x > 0 ? -1 : 1);
      if (keys.steer) this.skidDirection = keys.steer;
      this.skidTime += dt;
    } else this.skidTime = 0;
    this.slide = approach(this.slide, sliding ? this.skidDirection : 0, dt * (sliding ? 4.7 : 4));
    const lifting = canWork && keys.wheelie && !this.slide && this.kph >= 4;
    this.balanceTime = lifting ? this.balanceTime + dt : 0;
    this.wheelie = approach(this.wheelie, lifting ? 1 : 0, dt * (lifting ? 2.55 : keys.brake ? 5.6 : 3.12));
    const normal = free && !this.slide && !this.wheelie;
    const rising = canWork && normal && keys.stand;
    const coasting = normal && !rising && keys.tuck && !keys.sprint;
    this.stand = approach(this.stand, rising ? 1 : 0, dt * 4.5);
    this.tuck = approach(this.tuck, coasting ? 1 : 0, dt * 4);
    this.pedaling =
      !keys.brake &&
      !this.jumping &&
      !this.slide &&
      !coasting &&
      !!(keys.pedal || keys.sprint || keys.stand || lifting || this.p.auto);
    if (!keys.sprint && this.stamina > 12) this.exhausted = false;
    this.sprinting = this.pedaling && !!normal && keys.sprint && !this.exhausted;
    const effort =
      (this.sprinting ? 13 / (1 + 0.12 * this.p.kit.jersey) : 0) +
      (rising ? 6 : 0) +
      (lifting ? 10 + Math.min(12, this.balanceTime * 2) : 0) +
      (sliding ? 5 : 0);
    const recovery = (this.pedaling ? 4.2 : 7) * (1 + 0.15 * this.p.kit.helmet);
    this.stamina = clamp(this.stamina + dt * (effort ? -effort : this.jumping ? 0 : recovery), 0, 100);
    if (!this.stamina && effort > 0) {
      this.spent = true;
      this.exhausted = true;
      this.notify('鬆開按鍵，恢復體力', 1.4);
    }
    // 根據路線曲率與側向移動調整傾角，離地時沿用起跳方向。
    const bend = (roadHeading(this.s + 1) - roadHeading(this.s - 1)) * 0.5;
    const leanTarget = clamp(
      (Math.atan((bend * this.speed * this.speed) / 9.81) / 0.55 + this.vx * 0.15 + this.slide * 0.43) *
        (1 - this.wheelie * 0.85),
      -1,
      1,
    );
    this.lean = approach(this.lean, leanTarget, dt * (this.jumping ? 0.45 : 3.9));
  }
  advance(dt: number, keys: Input) {
    if (this.finished) return;
    const kit = this.p.kit;
    const previous = this.s;
    this.elapsed += dt;
    this.hurt = Math.max(0, this.hurt - dt);
    this.move(dt, keys);
    this.draft = false;
    for (const rider of this.rivals) {
      rider.s += rider.speed * dt;
      const gap = rider.s - this.s;
      if (gap > 1.8 && gap < 12 && Math.abs(rider.x - this.x) < 1.05) this.draft = true;
      if (Math.abs(gap) < 4.8 && Math.abs(rider.x - this.x) < 1) {
        rider.x += ((rider.x > this.x ? 1 : -1) * 1.07 + this.x - rider.x) * Math.min(1, dt * 6);
        rider.x = clamp(rider.x, -3.5, 3.5);
      }
    }
    // 以瓦特換算驅動力，計入坡度、滾阻、風阻與跟車效益。
    const climbing = this.stand * (145 + 1800 * Math.max(0, this.slope));
    const power = this.pedaling
      ? (310 + climbing) * (1 + 0.06 * kit.bike) + (this.sprinting ? 670 * (1 + 0.1 * kit.shoes) : 0)
      : 0;
    const drag = 1 - 0.39 * this.tuck + 0.12 * this.stand + 0.52 * this.wheelie + 0.44 * Math.abs(this.slide);
    const aero = 0.196 * drag * (1 - 0.06 * kit.wheels) * (this.draft ? 0.58 : 1) * this.speed * this.speed;
    const resistance = this.airHeight > 0 ? 0 : 3.4 / 78 + (keys.brake ? 6.5 : 2.85 * Math.abs(this.slide));
    const acceleration = (power / Math.max(this.speed, 2.3) - aero) / 78 - 9.81 * this.slope - resistance;
    this.speed = clamp(this.speed + dt * acceleration, 0, 23);
    const steer = keys.steer * (1 - 0.72 * this.wheelie) + this.slide * (keys.steer ? 0.39 : 0.54);
    const response = this.airHeight > 0 ? 0 : this.slide ? 5 : 9;
    this.vx += (steer * Math.min(3.85, this.speed * 0.54) - this.vx) * (1 - Math.exp(-dt * response));
    this.x = clamp(this.x + this.vx * dt, -3.35, 3.35);
    if (Math.abs(this.x) >= 3.35) this.vx = 0;
    this.s = Math.min(distance, this.s + this.speed * dt);
    this.p.meters += this.s - previous;
    this.top = Math.max(this.top, this.kph);
    this.p.maxSpeed = Math.max(this.top, this.p.maxSpeed);
    const roll = (this.s - previous) / 0.337;
    this.wheel += roll;
    this.rearWheel += roll * (1 - Math.abs(this.slide));
    if (this.pedaling) this.crank += dt * Math.min(this.sprinting ? 11.8 : 9.2, 3 + this.speed * 0.64);
    for (const item of this.items) {
      if (item.taken || item.s < previous || item.s > this.s) continue;
      if (item.type === 'cone') {
        if (Math.abs(item.x - this.x) >= 0.5) continue;
        if (this.airHeight - 0.5 * Math.abs(Math.sin(this.jumpPitch)) >= 0.67) {
          if (this.lastClear !== item.s) {
            this.lastClear = item.s;
            this.clears++;
            this.reward(5);
            this.notify('兔跳越障  ＋5', 1.4);
            this.event('coin');
          }
        } else if (!this.hurt) {
          this.hurt = 1.1;
          this.speed *= 0.52;
          this.chain = 0;
          this.notify('碰到路錐，速度下降', 1.1);
          this.event('hit');
        }
      } else if (Math.abs(item.x - this.x) < 0.91) {
        item.taken = true;
        this.chain++;
        const bonus = this.chain % 6 === 0;
        this.reward(bonus ? 10 : 3);
        if (bonus) this.notify(this.chain + ' 連擊  ＋10', 1.1);
        this.event('coin');
      } else this.chain = 0;
    }
    if (this.gates < sights.length && this.s >= sights[this.gates].at) {
      this.reward(30);
      this.notify(sights[this.gates].name + '  ＋30', 2.8);
      this.p.stamps |= sights[this.gates++].stamp;
      this.event('gate');
    }
    if (this.s >= distance) {
      this.finished = true;
      this.p.rides++;
      this.record = !this.p.best || this.elapsed < this.p.best;
      if (this.record) this.p.best = this.elapsed;
      this.reward(80);
      this.event('finish');
    }
  }
}
