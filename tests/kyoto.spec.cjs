const { test, expect } = require('@playwright/test');
const button = (page, name) => page.getByRole('button', { name, exact: true });
const progress = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('velo-kyoto-v1')));

test('桌機、平板、手機與橫向窄螢幕能瀏覽選單和路線', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'KYOTO' })).toBeVisible();
  for (const [width, height] of [
    [1440, 900],
    [768, 1024],
    [375, 812],
    [667, 375],
  ]) {
    await page.setViewportSize({ width, height });
    const cover = await page.locator('main').evaluate(async (main) => {
      const url = getComputedStyle(main).backgroundImage.match(/url\("(.+?)"\)/)[1];
      const image = new Image();
      image.src = url;
      await image.decode();
      return image.naturalWidth > image.naturalHeight;
    });
    expect(cover).toBe(width / height > 0.8);
    const start = button(page, '開始騎乘');
    const box = await start.boundingBox();
    expect(box.y).toBeGreaterThan(40);
    expect(box.y + box.height).toBeLessThan((await page.locator('nav').boundingBox()).y);
    expect(await page.locator('nav').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await button(page, '路線資訊').click();
    await expect(page.locator('.journal h3')).toHaveText(['八坂塔', '鴨川', '伏見稻荷大社']);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  await button(page, '操作說明').click();
  await expect(page.getByRole('dialog')).toContainText('衝刺');
});

test('切換音效和配色不會被舊分頁覆寫', async ({ page, context }) => {
  await page.goto('./');
  const tab = await context.newPage();
  await tab.goto('./');
  await button(tab, '全部靜音').waitFor();
  await button(page, '全部靜音').click();
  await expect(button(tab, '開啟聲音')).toBeVisible();
  await tab.goto('about:blank');
  await button(page, '設定').click();
  await button(page, '倫敦藍').click();
  await page.reload();
  await expect(button(page, '開啟聲音')).toBeVisible();
  expect((await progress(page)).color).toBe(3);
});

test('旋轉車手、預覽、解鎖、換回原裝及重新載入', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  // 專用測試存檔，驗證消費、裝備和重新載入。
  await page.evaluate(() => localStorage.setItem('velo-kyoto-v1', JSON.stringify({ coins: 300, earned: 300 })));
  await page.reload();
  await button(page, '裝備車庫').click();
  await button(page, '旋轉車手').click();
  await expect(button(page, '森林綠')).toHaveAttribute('aria-pressed', 'true');
  await button(page, '倫敦藍').click();
  await page.locator('.slots button').filter({ hasText: '車衣' }).click();
  await expect(button(page, '森林綠')).toHaveAttribute('aria-pressed', 'true');
  await button(page, '酒紅色').click();
  await button(page, '聰穎黃').click();
  await expect(page.locator('.wallet')).toContainText('300');
  await page.locator('.slots button').filter({ hasText: '公路車' }).click();
  await expect(button(page, '倫敦藍')).toHaveAttribute('aria-pressed', 'true');
  await page.getByText('競速碳纖', { exact: false }).click();
  await expect(page.locator('.primary')).toBeDisabled();
  await page.getByText('破風碳纖', { exact: false }).click();
  await page.locator('.primary').click();
  await expect(page.locator('.wallet')).toContainText('120');
  expect((await progress(page)).kit.bike).toBe(1);
  await page.reload();
  await button(page, '裝備車庫').click();
  await expect(page.locator('.levels .chosen')).toContainText('破風碳纖');
  await page.getByText('耐力碳纖', { exact: false }).click();
  await button(page, '套用裝備').click();
  expect((await progress(page)).coins).toBe(120);
  expect((await progress(page)).kit).toMatchObject({ bike: 0, bikeColor: 2, jerseyColor: 3 });
});

test('配樂在操作後循環播放，音效與音樂能獨立控制', async ({ page }) => {
  await page.addInitScript(() => {
    const AudioElement = window.Audio;
    window.Audio = class extends AudioElement {
      constructor(...args) {
        super(...args);
        window.player = this;
      }
    };
  });
  await page.goto('./');
  expect(await page.evaluate(() => !!window.player)).toBe(false);
  await button(page, '設定').click();
  await page.waitForFunction(() => window.player?.currentTime > 0.1);
  expect(await page.evaluate(() => window.player.loop)).toBe(true);
  await page.getByRole('switch', { name: '背景音樂' }).click();
  await page.waitForFunction(() => window.player.paused);
  expect(await progress(page)).toMatchObject({ music: false, sound: true });
  await page.getByRole('switch', { name: '音效', exact: true }).click();
  await page.getByRole('switch', { name: '背景音樂' }).click();
  await page.waitForFunction(() => !window.player.paused);
  expect(await progress(page)).toMatchObject({ music: true, sound: false });
  await page.reload();
  await button(page, '設定').click();
  await expect(page.getByRole('switch', { name: '背景音樂' })).toBeChecked();
  await expect(page.getByRole('switch', { name: '音效', exact: true })).not.toBeChecked();
});

test('實際進入 3D 賽道、收幣、切換視角、暫停、繼續與結算', async ({ page }) => {
  test.setTimeout(180000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.setViewportSize({ width: 640, height: 380 });
  await page.goto('./');
  await button(page, '開始騎乘').click();
  await expect(page.locator('.hud')).toBeVisible({ timeout: 60000 });
  await page.keyboard.down('Space');
  await expect(page.locator('.wallet')).not.toHaveText('V0', { timeout: 80000 });
  await page.keyboard.up('Space');
  await page.keyboard.press('c');
  await page.keyboard.press('p');
  await expect(button(page, '繼續騎乘')).toBeVisible();
  const saved = await progress(page);
  expect(saved.coins).toBeGreaterThan(0);
  expect(saved.camera).toBe(1);
  await button(page, '繼續騎乘').click();
  await button(page, '暫停').click();
  await button(page, '結束騎乘，保留代幣').click();
  await page.reload();
  await expect(page.locator('.wallet')).not.toHaveText('V0');
  await button(page, '騎乘紀錄').click();
  await expect(page.getByRole('dialog')).toContainText('累積里程');
  expect(errors).toEqual([]);
});
