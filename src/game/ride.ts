export const distance = 2400;
export const sights = [
  { name: '八坂塔', section: '東山', at: 128, caption: '暖光穿過木格窗，五重塔從町家屋頂間探出。' },
  { name: '鴨川', section: '鴨川河畔', at: 1200, caption: '沿著櫻花堤岸滑行，隔著水面尋找京都塔。' },
  { name: '伏見稻荷大社', section: '伏見稻荷', at: 2112, caption: '保留最後一段體力，在朱紅鳥居下全力衝線。' },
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
export type Input = { steer: number; pedal: boolean; brake: boolean; sprint: boolean };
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
  crank = 0;
  items = markers();
  rivals = Array.from({ length: 10 }, (_, i) => ({
    s: 34 + i * 131,
    x: i % 2 ? -1.65 : 1.65,
    speed: 6.3 + (i % 3) * 0.81,
  }));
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
  advance(dt: number, keys: Input) {
    if (this.finished) return;
    const kit = this.p.kit;
    const previous = this.s;
    this.elapsed += dt;
    this.hurt = Math.max(0, this.hurt - dt);
    this.pedaling = !keys.brake && (keys.pedal || keys.sprint || this.p.auto);
    if (!keys.sprint && this.stamina > 12) this.exhausted = false;
    this.sprinting = this.pedaling && keys.sprint && !this.exhausted;
    this.stamina = clamp(
      this.stamina +
        dt *
          (this.sprinting
            ? -13 / (1 + 0.12 * kit.jersey)
            : (this.pedaling ? 4.2 : 7) * (1 + 0.15 * kit.helmet)),
      0,
      100,
    );
    if (!this.stamina && !this.exhausted) {
      this.exhausted = true;
      this.notify('放開衝刺，恢復體力');
    }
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
    const power = this.pedaling
      ? 310 * (1 + 0.06 * kit.bike) + (this.sprinting ? 670 * (1 + 0.1 * kit.shoes) : 0)
      : 0;
    const aero = 0.196 * (1 - 0.06 * kit.wheels) * (this.draft ? 0.58 : 1) * this.speed * this.speed;
    const acceleration =
      (power / Math.max(this.speed, 2.3) - aero - 3.4) / 78 - 9.81 * this.slope - (keys.brake ? 6.5 : 0);
    this.speed = clamp(this.speed + dt * acceleration, 0, 23);
    this.vx += (keys.steer * Math.min(3.85, this.speed * 0.54) - this.vx) * (1 - Math.exp(-dt * 9));
    this.x = clamp(this.x + this.vx * dt, -3.35, 3.35);
    if (Math.abs(this.x) >= 3.35) this.vx = 0;
    this.s = Math.min(distance, this.s + this.speed * dt);
    this.p.meters += this.s - previous;
    this.top = Math.max(this.top, this.kph);
    this.p.maxSpeed = Math.max(this.top, this.p.maxSpeed);
    this.wheel += (this.s - previous) / 0.337;
    if (this.pedaling) this.crank += dt * Math.min(this.sprinting ? 11.8 : 9.2, 3 + this.speed * 0.64);
    for (const item of this.items) {
      if (item.taken || item.s < previous || item.s > this.s) continue;
      if (item.type === 'cone') {
        if (!this.hurt && Math.abs(item.x - this.x) < 0.5) {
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
      this.p.stamps |= 1 << this.gates++;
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
