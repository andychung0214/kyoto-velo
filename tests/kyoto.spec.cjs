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
    await expect(page.locator('.journal h3')).toHaveText(['八坂塔', '鴨川', '金閣寺', '伏見稻荷大社']);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  await button(page, '操作說明').click();
  await expect(page.getByRole('dialog')).toContainText('衝刺');
});

test('三個舊印章沿用原本的地標，金閣寺卡片能載入', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('velo-kyoto-v1', JSON.stringify({ stamps: 7, music: false, sound: false })),
  );
  await page.goto('./');
  await button(page, '路線資訊').click();
  await expect(page.locator('.journal .art span')).toHaveText(['已到訪', '已到訪', '03', '已到訪']);
  expect(
    await page.locator('.pavilion').evaluate(async (card) => {
      const image = new Image();
      image.src = getComputedStyle(card).backgroundImage.match(/url\("(.+?)"\)/)[1];
      await image.decode();
      return image.naturalWidth;
    }),
  ).toBeGreaterThanOrEqual(600);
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

test('桌機自動畫質首幀與高畫質使用原生 1920×1080，縮小視窗後符合 1280×720', async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('./');
  // 騎乘資訊首次出現時，第 1 幀已繪製完畢。立即記錄實際像素，避免輪詢時自動降階。
  const capture = await page.locator('canvas.scene').evaluateHandle((canvas) => {
    const read = () => {
      const gl = canvas.getContext('webgl2');
      return {
        canvas: [canvas.width, canvas.height],
        buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      };
    };
    const state = { first: null, read };
    const observer = new MutationObserver(() => {
      if (!document.querySelector('.hud')) return;
      observer.disconnect();
      state.first = read();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return state;
  });
  const fullHD = { canvas: [1920, 1080], buffer: [1920, 1080] };
  const currentSize = () => capture.evaluate((state) => state.read());
  await button(page, '開始騎乘').click();
  await expect(page.locator('.hud')).toBeVisible({ timeout: 90000 });
  await page.keyboard.press('p');
  expect(await capture.evaluate((state) => state.first)).toEqual(fullHD);
  await button(page, '設定').click();
  await expect(button(page, '自動')).toHaveClass(/\bchosen\b/);
  await button(page, '流暢').click();
  await expect(page.locator('.quality-info')).toContainText('1280 × 720');
  await button(page, '高畫質').click();
  await expect(button(page, '高畫質')).toHaveClass(/\bchosen\b/);
  await expect(page.locator('.quality-info')).toContainText('1920 × 1080');
  await page.keyboard.press('Escape');
  await button(page, '繼續騎乘').click();
  await expect(page.locator('.hud')).toBeVisible();
  // 先等高畫質生效，再暫停以減少軟體繪圖負擔。暫停期間視窗縮放仍會觸發重繪。
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
  await page.keyboard.press('p');
  await expect(button(page, '繼續騎乘')).toBeVisible();
  expect(await currentSize()).toEqual(fullHD);
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect.poll(currentSize).toEqual({ canvas: [1280, 720], buffer: [1280, 720] });
  await capture.dispose();
});

const technique = (page, key) => page.locator(`.techniques button[data-key="Key${key}"]`);
const pressed = (page, key, active) =>
  expect(technique(page, key)).toHaveAttribute('aria-pressed', String(active));
const speed = (page) =>
  expect.poll(async () => parseInt(await page.locator('.hud .speed').textContent(), 10), { timeout: 60000 });

// 先開始觀察短暫的兔跳狀態，以免軟體繪圖時兩次輪詢之間已經落地。
async function expectHop(page, trigger) {
  const hop = technique(page, 'K');
  await hop.evaluate((element) => {
    const observer = new MutationObserver(() => {
      if (element.getAttribute('aria-pressed') === 'true') {
        element.dataset.observedHop = 'true';
        observer.disconnect();
      }
    });
    observer.observe(element, { attributes: true, attributeFilter: ['aria-pressed'] });
  });
  await trigger();
  await expect(hop).toHaveAttribute('data-observed-hop', 'true');
  await pressed(page, 'K', false);
}

async function startTechniques(page, auto) {
  // 降低軟體繪圖負擔，仍透過實際騎乘達到各技巧的速度門檻。
  await page.addInitScript((auto) => {
    localStorage.setItem('velo-kyoto-v1', JSON.stringify({ auto, sound: false, music: false, quality: 1 }));
  }, auto);
  await page.goto('./');
  await button(page, '開始騎乘').click();
  await expect(page.locator('.hud')).toBeVisible({ timeout: 60000 });
  for (const key of ['J', 'K', 'L', 'F', 'V']) {
    await expect(technique(page, key)).toBeInViewport({ ratio: 0.99 });
    await pressed(page, key, false);
  }
}

test('鍵盤技巧需符合速度門檻，點按兔跳及按住其他技巧後能回正', async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1024, height: 576 });
  await startTechniques(page, false);
  for (const [key, hint] of [
    ['J', '甩尾需達 12 km/h'],
    ['L', '翹孤輪需達 4 km/h'],
  ]) {
    await page.keyboard.down('Key' + key);
    await expect(page.locator('.hud')).toContainText(hint);
    await pressed(page, key, false);
    await page.keyboard.up('Key' + key);
  }
  await expectHop(page, () => page.keyboard.press('KeyK'));
  await page.keyboard.down('KeyF');
  await pressed(page, 'F', true);
  await speed(page).toBeGreaterThanOrEqual(18);
  await page.keyboard.up('KeyF');
  await pressed(page, 'F', false);
  for (const key of ['J', 'L', 'V']) {
    await page.keyboard.down('Key' + key);
    await pressed(page, key, true);
    await page.keyboard.up('Key' + key);
    await pressed(page, key, false);
  }
});

test.describe('手機技巧操作', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('單指兔跳、長按技巧、雙指煞車與觸控取消', async ({ page, context }) => {
    test.setTimeout(180000);
    await startTechniques(page, true);
    const cdp = await context.newCDPSession(page);
    // 透過瀏覽器派送多點觸控，讓瀏覽器判斷落點、分配 pointerId 並處理指標捕捉。
    const finger = async (target, id = 1) => {
      const { x, y, width, height } = await target.boundingBox();
      return { id, x: x + width / 2, y: y + height / 2 };
    };
    const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    await expectHop(page, () => technique(page, 'K').tap());
    const stand = await finger(technique(page, 'F'));
    await touch('touchStart', stand);
    await pressed(page, 'F', true);
    await speed(page).toBeGreaterThanOrEqual(18);
    await touch('touchEnd');
    await pressed(page, 'F', false);
    const wheelie = await finger(technique(page, 'L'));
    await touch('touchStart', wheelie);
    await pressed(page, 'L', true);
    await touch('touchStart', wheelie, await finger(button(page, '煞車'), 2));
    await pressed(page, 'L', false);
    await speed(page).toBe(0);
    await touch('touchEnd');
    await speed(page).toBeGreaterThanOrEqual(16);
    await pressed(page, 'L', false);
    for (const key of ['J', 'V']) {
      await touch('touchStart', await finger(technique(page, key)));
      await pressed(page, key, true);
      await touch('touchCancel');
      await pressed(page, key, false);
    }
    await cdp.detach();
  });
});
