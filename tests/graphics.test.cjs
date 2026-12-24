const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const ts = require('typescript');

const filename = require.resolve('../src/game/graphics.ts');
const code = ts.transpileModule(readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const graphics = {};
runInNewContext(code.outputText, { exports: graphics }, { filename });
const { graphicsPlan, FrameBudget } = graphics;
const desktop = (level, quality = 0) => graphicsPlan(1920, 1080, 1, quality, level);

describe('桌機和手機的繪圖解析度', () => {
  test('桌機在原生和系統放大 125% 時都可使用完整 1080p', () => {
    expect(desktop(0).ratio).toBe(1);
    expect(graphicsPlan(1536, 864, 1.25, 0, 0).ratio).toBe(1.25);
    expect(graphicsPlan(2560, 1440, 1, 0, 0).ratio).toBe(0.75);
    expect(graphicsPlan(1280, 720, 1, 0, 0).ratio).toBe(1);
    expect(graphicsPlan(1280, 720, 2, 0, 0).ratio).toBe(1.5);
  });
  test('先降低陰影與遠景，解析度保持不變，負荷過重時才降低像素數', () => {
    expect(desktop(0).shadows).toBe(true);
    expect(desktop(1).shadows).toBe(false);
    expect(desktop(1).low).toBe(false);
    expect(desktop(2).low).toBe(true);
    for (let i = 0; i < 3; i++) expect(desktop(i).ratio).toBe(1);
    expect(desktop(3).ratio * 1920).toBeCloseTo(1600);
    expect(desktop(4).ratio * 1920).toBeCloseTo(1280);
    expect(desktop(4, 2)).toEqual(desktop(0, 2));
    expect(desktop(4, 2).ratio).toBe(1);
    expect(desktop(0, 1).low).toBe(true);
  });
  test.each([
    [390, 844],
    [844, 390],
  ])('手機 %i × %i 保留原本的像素上限與細節設定', (w, h) => {
    const normal = graphicsPlan(w, h, 3, 0, 0);
    expect(normal.ratio ** 2 * w * h).toBeCloseTo(640000);
    expect(normal.low).toBe(true);
    expect(graphicsPlan(w, h, 3, 0, 4).ratio ** 2 * w * h).toBeCloseTo(365000);
    expect(graphicsPlan(w, h, 3, 2, 4).ratio).toBe(3);
  });
  test('一次短暫延遲不改變畫質，持續高負載才調降，效能恢復後可逐級調回', () => {
    const budget = new FrameBudget();
    budget.sample(0.25, false);
    for (let i = 0; i < 90; i++) budget.sample(1 / 60, false);
    expect(budget.level).toBe(0);
    for (let i = 0; i < 64; i++) budget.sample(1 / 30, false);
    expect(budget.level).toBe(1);
    for (let i = 0; i < 240; i++) budget.sample(1 / 15, false);
    expect(budget.level).toBe(4);
    for (let i = 0; i < 180; i++) budget.sample(1 / 60, false);
    expect(budget.level).toBe(4);
    for (let i = 0; i < 1600; i++) budget.sample(1 / 60, false);
    expect(budget.level).toBe(0);
    for (let i = 0; i < 60; i++) budget.sample(1 / 12, true);
    expect(budget.level).toBe(4);
    budget.reset();
    expect(budget.level).toBe(0);
  });
});
