const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');

// 單獨載入騎乘模型，讓每個案例都能控制瀏覽器的儲存空間。
const filename = require.resolve('../src/game/ride.ts');
const compiled = ts.transpileModule(readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const storage = { getItem: jest.fn(), setItem: jest.fn() };
const model = {};
runInNewContext(compiled.outputText, { exports: model, localStorage: storage }, { filename });
const { Ride, slots, equip, newProfile, restore, save, clock, sights, distance } = model;
const neutral = { pedal: false, sprint: false, brake: false, steer: 0 };
const sprint = { ...neutral, sprint: true };
const dt = 1 / 60;

function emptyRoad(onEvent = () => {}) {
  const ride = new Ride(newProfile(), onEvent);
  ride.rivals = [];
  ride.items = [];
  return ride;
}

describe('操控與騎乘物理', () => {
  test('手動模式放開踏板後滑行，煞車優先於踩踏與衝刺', () => {
    const r = emptyRoad();
    r.p.auto = false;
    r.speed = 9;
    r.advance(dt, neutral);
    expect(r.speed).toBeLessThan(9);
    expect(r.wheel).toBeGreaterThan(0);
    expect(r.crank).toBe(0);
    for (let i = 0; i < 120; i++) r.advance(dt, { ...sprint, brake: true, pedal: true });
    expect(r.speed).toBe(0);
    expect(r.sprinting).toBe(false);
    expect(r.pedaling).toBe(false);
  });

  test('耗盡體力後必須放開衝刺才能再加速，恢復上限是 100', () => {
    const r = emptyRoad();
    r.stamina = 0.1;
    r.advance(dt, sprint);
    expect(r.stamina).toBe(0);
    expect(r.exhausted).toBe(true);
    for (let i = 0; i < 240; i++) r.advance(dt, sprint);
    expect(r.stamina).toBeGreaterThan(12);
    expect(r.sprinting).toBe(false);
    r.advance(dt, neutral);
    r.advance(dt, sprint);
    expect(r.sprinting).toBe(true);
    r.stamina = 99.99;
    r.advance(dt, neutral);
    expect(r.stamina).toBe(100);
  });

  test('極端速度會修正到上限，持續轉向不會離開道路', () => {
    const r = emptyRoad();
    r.speed = 26;
    r.advance(dt, sprint);
    expect(r.speed).toBe(23);
    expect(r.kph).toBeCloseTo(82.8);
    for (const direction of [1, -1]) {
      for (let i = 0; i < 150; i++) r.advance(dt, { ...neutral, steer: direction });
      expect(r.x).toBeCloseTo(direction * 3.35);
      expect(r.vx).toBe(0);
    }
  });

  test('跟在前車後方可降低風阻，並排、太遠與偏離車道都無效', () => {
    function behind(gap, x) {
      const r = emptyRoad();
      r.speed = 12;
      r.rivals = [{ s: gap, x, speed: 8 }];
      r.advance(dt, neutral);
      return r;
    }
    const drafting = behind(6, 0);
    expect(drafting.draft).toBe(true);
    for (const r of [behind(0, 0), behind(14, 0), behind(6, 1.8)]) {
      expect(r.draft).toBe(false);
      expect(r.speed).toBeLessThan(drafting.speed);
    }
  });

  test('一次撞到相鄰路錐只扣速一次，擦身而過不中斷連擊', () => {
    const events = jest.fn();
    const clearEvents = jest.fn();
    const r = emptyRoad(events);
    const clear = emptyRoad(clearEvents);
    r.speed = clear.speed = 10;
    r.chain = clear.chain = 4;
    r.items = [-0.29, 0.29, 0.87].map((x) => ({ type: 'cone', x, s: 0.1, taken: false }));
    clear.items = r.items;
    clear.x = -2;
    r.advance(dt, neutral);
    clear.advance(dt, neutral);
    expect(r.speed).toBeCloseTo(clear.speed * 0.52);
    expect(events.mock.calls).toEqual([['hit']]);
    expect(r.chain).toBe(0);
    expect(clear.chain).toBe(4);
    expect(clearEvents).not.toHaveBeenCalled();
  });
});

describe('代幣、裝備與進度', () => {
  test('六連擊獲得額外代幣，漏掉一枚後重算，已領取的代幣不會重複計入', () => {
    const events = jest.fn();
    const r = emptyRoad(events);
    r.speed = 10;
    r.items = Array.from({ length: 7 }, (_, i) => ({
      type: 'coin',
      x: i === 6 ? 2 : 0,
      s: i + 1,
      taken: false,
    }));
    while (r.s < 6 && r.elapsed < 2) r.advance(dt, neutral);
    expect(r.chain).toBe(6);
    expect(r.earned).toBe(5 * 3 + 10);
    r.s = 6;
    for (let i = 0; i < 15; i++) r.advance(dt, neutral);
    expect(r.chain).toBe(0);
    expect(r.p.earned).toBe(25);
    expect(r.p.coins).toBe(25);
    expect(events).toHaveBeenCalledTimes(6);
  });

  test.each(slots)('$name 價格逐級增加，不能跳級或透支，已擁有的裝備可免費換回', (slot) => {
    const p = newProfile();
    const [base, second, third] = slot.cost;
    expect(base).toBe(0);
    expect(second).toBeGreaterThan(base);
    expect(third).toBeGreaterThan(second);
    p.coins = second + third;
    for (const level of [-1, 1.5, 2, 3, NaN]) expect(equip(p, slot, level)).toBe(false);
    expect(p.coins).toBe(second + third);
    expect(equip(p, slot, 1)).toBe(true);
    expect(p.coins).toBe(third);
    p.coins--;
    expect(equip(p, slot, 2)).toBe(false);
    expect(p.coins).toBe(third - 1);
    expect(p.kit[slot.key]).toBe(1);
    p.coins++;
    expect(equip(p, slot, 2)).toBe(true);
    for (const level of [0, 1, 2]) {
      expect(equip(p, slot, level)).toBe(true);
      expect(p.kit[slot.key]).toBe(level);
      expect(p.owned[slot.key]).toBe(2);
      expect(p.coins).toBe(0);
    }
  });

  test.each(slots)('$name 的升級會實際改善速度或體力', (slot) => {
    const r = emptyRoad();
    const upgraded = emptyRoad();
    upgraded.p.coins = slot.cost[1];
    equip(upgraded.p, slot, 1);
    for (const rider of [r, upgraded]) {
      rider.speed = 10;
      rider.stamina = 50;
      rider.advance(dt, slot.key === 'helmet' ? neutral : sprint);
    }
    const stat = ['helmet', 'jersey'].includes(slot.key) ? 'stamina' : 'speed';
    expect(upgraded[stat]).toBeGreaterThan(r[stat]);
  });

  test('舊存檔保留裝備與靜音偏好，預設車架和車衣為森林綠', () => {
    storage.getItem.mockReturnValueOnce(
      JSON.stringify({
        sound: false,
        coins: 128,
        kit: { bike: 1, jersey: 1 },
        owned: { bike: 1, jersey: 2 },
      }),
    );
    const p = restore();
    expect(p.music).toBe(false);
    expect(p.kit).toMatchObject({ bikeColor: 0, jerseyColor: 0, bike: 1, jersey: 1 });
    expect(p.coins).toBe(128);
  });

  test('車架和車衣可分色且不隨等級改變，無效顏色會還原', () => {
    const p = newProfile();
    p.coins = 900;
    p.kit.bikeColor = 1;
    p.kit.jerseyColor = 3;
    p.music = false;
    equip(p, slots[0], 1);
    equip(p, slots[3], 1);
    storage.getItem.mockReturnValueOnce(JSON.stringify(p));
    expect(restore()).toEqual(p);
    storage.getItem.mockReturnValueOnce(JSON.stringify({ kit: { bikeColor: -1, jerseyColor: 4.1 } }));
    expect(restore().kit).toMatchObject({ bikeColor: 0, jerseyColor: 0 });
  });

  test('存檔可復原已購裝備、剩餘代幣與個人設定', () => {
    const p = newProfile();
    p.coins = 223;
    p.sound = false;
    p.auto = false;
    equip(p, slots[0], 1);
    expect(save(p)).toBe(true);
    const [key, value] = storage.setItem.mock.calls[0];
    storage.getItem.mockReturnValue(value);
    expect(restore()).toEqual(p);
    expect(storage.getItem).toHaveBeenCalledWith(key);
  });

  test('格式錯誤、讀取受阻與空間不足都不會使遊戲中斷', () => {
    storage.getItem.mockReturnValueOnce('{');
    expect(restore()).toEqual(newProfile());
    const unavailable = () => {
      throw new Error('無法存取');
    };
    storage.getItem.mockImplementation(unavailable);
    storage.setItem.mockImplementation(unavailable);
    expect(restore()).toEqual(newProfile());
    expect(save(newProfile())).toBe(false);
  });

  test('只還原有效欄位，拒絕負數、錯誤型別與尚未解鎖的裝備', () => {
    storage.getItem.mockReturnValue(
      JSON.stringify({
        coins: -8,
        sound: 'off',
        auto: false,
        best: '80',
        earned: 64,
        owned: { bike: 1, helmet: -1 },
        kit: { bike: 2, helmet: 9, shoes: 1 },
      }),
    );
    const expected = newProfile();
    expected.owned.bike = 1;
    expected.auto = false;
    expected.earned = 64;
    expect(restore()).toEqual(expected);
  });
});

describe('完整路線與完騎紀錄', () => {
  test('一路自動踩踏可通過所有地標，獎勵、總里程與完騎時間只結算一次', () => {
    const events = [];
    const p = newProfile();
    const r = new Ride(p, (type) => events.push(type));
    for (let i = 0; i < 60 * 480 && !r.finished; i++) r.advance(dt, neutral);
    expect(r.finished).toBe(true);
    expect(r.elapsed).toBeGreaterThan(distance / 23);
    expect(r.elapsed).toBeLessThan(480);
    expect(p.meters).toBeCloseTo(distance);
    expect(r.gates).toBe(sights.length);
    expect(p.stamps).toBe((1 << sights.length) - 1);
    expect(events.filter((e) => e === 'gate')).toHaveLength(sights.length);
    expect(r.earned).toBeGreaterThan(30 * sights.length + 80);
    expect(r.record).toBe(true);
    expect(p.best).toBe(r.elapsed);
    const finished = JSON.stringify(p);
    r.advance(dt, sprint);
    expect(JSON.stringify(p)).toBe(finished);
    expect(events.filter((e) => e === 'finish')).toHaveLength(1);
    expect(p.rides).toBe(1);
  });

  test.each([
    [185, true],
    [162, false],
  ])('歷史最佳為 %i 秒時正確比較新成績', (prior, record) => {
    const r = emptyRoad();
    r.s = distance - 0.01;
    r.gates = sights.length;
    r.speed = 10;
    r.elapsed = 179.99;
    r.p.best = prior;
    r.advance(dt, neutral);
    expect(r.record).toBe(record);
    expect(r.p.best).toBe(Math.min(prior, r.elapsed));
    expect(clock(r.elapsed)).toBe('03:00');
    expect(r.earned).toBe(80);
  });
});
