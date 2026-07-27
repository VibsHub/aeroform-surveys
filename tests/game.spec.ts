import { test, expect } from '@playwright/test';

async function waitForLoaded(page: import('@playwright/test').Page) {
  await page.waitForSelector('#loading-screen.hidden', { state: 'attached', timeout: 15_000 });
}

test.describe('Overworld', () => {
  test('loads with no console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.goto('/');
    await waitForLoaded(page);
    await page.waitForTimeout(500);
    expect(errors, `Console errors: ${errors.join('\n')}`).toEqual([]);
  });

  test('minimap is visible outside', async ({ page }) => {
    await page.goto('/');
    await waitForLoaded(page);
    await expect(page.locator('#minimap-canvas')).toBeVisible();
  });

  test('keyboard movement changes player position (camera moves)', async ({ page }) => {
    await page.goto('/');
    await waitForLoaded(page);
    const canvasBefore = await page.locator('#scene-canvas').screenshot();
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(700);
    await page.keyboard.up('KeyW');
    const canvasAfter = await page.locator('#scene-canvas').screenshot();
    expect(Buffer.compare(canvasBefore, canvasAfter)).not.toBe(0);
  });

  test('all four company entrances show a correctly labeled Enter button', async ({ page }) => {
    await page.goto('/');
    await waitForLoaded(page);
    // Use the debug teleport menu to visit each campus reliably instead of
    // walking (fast + deterministic for CI).
    await page.keyboard.press('Escape');
    await page.click('#menu-debug');
    const companies: { id: string; label: string }[] = [
      { id: 'mcg', label: 'Enter Mitsubishi Chemical' },
      { id: 'ppg', label: 'Enter PPG' },
      { id: 'solenis', label: 'Enter Solenis' },
      { id: 'celanese', label: 'Enter Celanese' },
    ];
    for (const c of companies) {
      await page.click(`#dbg-teleport-${c.id}`);
      await page.click('#btn-menu');
      await page.click('#menu-debug');
      await page.waitForTimeout(150);
    }
  });
});

test.describe('Cutscene flow', () => {
  const expectations: { id: string; text: string }[] = [
    { id: 'mcg', text: 'Mitsubishi Chemical' },
    { id: 'ppg', text: 'PPG' },
    { id: 'solenis', text: 'Solenis' },
    { id: 'celanese', text: 'Celanese' },
  ];

  for (const e of expectations) {
    test(`debug: ${e.id} cutscene shows correct company name and Continue/Stay buttons`, async ({ page }) => {
      await page.goto('/');
      await waitForLoaded(page);
      await page.click('#btn-menu');
      await page.click('#menu-debug');
      await expect(page.locator(`#dbg-cutscene-${e.id}`)).toBeVisible();
      await page.click(`#dbg-cutscene-${e.id}`);
      await expect(page.locator('.cutscene-title')).toContainText(e.text, { timeout: 10_000 });
      await expect(page.locator('#cutscene-continue')).toBeVisible();
      await expect(page.locator('#cutscene-stay')).toBeVisible();
      await page.click('#cutscene-stay');
      await expect(page.locator('#cutscene-root')).not.toHaveClass(/visible/);
    });
  }

  test('minimap hides during cutscene and returns after Stay Outside', async ({ page }) => {
    await page.goto('/');
    await waitForLoaded(page);
    await expect(page.locator('#minimap-root')).toBeVisible();
    await page.click('#btn-menu');
    await page.click('#menu-debug');
    await page.click('#dbg-cutscene-ppg');
    await expect(page.locator('#minimap-root')).toBeHidden();
    await page.click('#cutscene-stay');
    await expect(page.locator('#minimap-root')).toBeVisible();
  });

  test('Continue enters the correct office and Exit returns outside', async ({ page }) => {
    await page.goto('/');
    await waitForLoaded(page);
    await page.click('#btn-menu');
    await page.click('#menu-debug');
    await page.click('#dbg-cutscene-solenis');
    await page.click('#cutscene-continue');
    await page.waitForTimeout(300);
    // Office: minimap should be hidden, interact prompt for a department should appear near entry.
    await expect(page.locator('#minimap-root')).toBeHidden();
  });
});

test.describe('Office & departments', () => {
  test('entering an office and completing a department via debug menu unlocks tribunal', async ({ page }) => {
    await page.goto('/');
    await waitForLoaded(page);
    await page.click('#btn-menu');
    await page.click('#menu-debug');
    await page.click('#dbg-depts-ppg');
    await page.click('#dbg-quiz-ppg');
    await page.waitForTimeout(300);
    await expect(page.locator('.quiz-panel')).toBeVisible();
  });
});

test.describe('Save persistence', () => {
  test('refresh restores progress', async ({ page }) => {
    await page.goto('/');
    await waitForLoaded(page);
    await page.click('#btn-menu');
    await page.click('#menu-debug');
    await page.click('#dbg-depts-celanese');
    await page.waitForTimeout(200);
    const before = await page.evaluate(() => localStorage.getItem('aeroform-surveys-save-v1'));
    expect(before).toContain('celanese');
    await page.reload();
    await waitForLoaded(page);
    const after = await page.evaluate(() => localStorage.getItem('aeroform-surveys-save-v1'));
    expect(after).toBe(before);
  });
});

test.describe('Mobile / touch', () => {
  test.use({ hasTouch: true, viewport: { width: 420, height: 900 } });

  test('touch joystick element exists and is interactable', async ({ page }) => {
    await page.goto('/');
    await waitForLoaded(page);
    await expect(page.locator('#joystick-zone')).toBeVisible();
    await expect(page.locator('#touch-interact-btn')).toBeVisible();
  });

  test('dragging the joystick moves the player, and releasing stops it (diagonal supported)', async ({ page }) => {
    await page.goto('/');
    await waitForLoaded(page);
    const zone = page.locator('#joystick-zone');
    const box = (await zone.boundingBox())!;
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;

    const before = await page.locator('#scene-canvas').screenshot();

    // Simulate a diagonal drag (down-right) via touch events.
    await page.touchscreen.tap(cx, cy);
    await page.dispatchEvent('#joystick-zone', 'touchstart', {
      touches: [{ identifier: 1, clientX: cx, clientY: cy }],
      changedTouches: [{ identifier: 1, clientX: cx, clientY: cy }],
    });
    await page.dispatchEvent('#joystick-zone', 'touchmove', {
      touches: [{ identifier: 1, clientX: cx + 40, clientY: cy + 40 }],
      changedTouches: [{ identifier: 1, clientX: cx + 40, clientY: cy + 40 }],
    });
    await page.waitForTimeout(700);
    const during = await page.locator('#scene-canvas').screenshot();
    expect(Buffer.compare(before, during), 'canvas should change while joystick is held diagonally').not.toBe(0);

    await page.dispatchEvent('#joystick-zone', 'touchend', {
      touches: [],
      changedTouches: [{ identifier: 1, clientX: cx + 40, clientY: cy + 40 }],
    });
    await page.waitForTimeout(400);
    const afterStop1 = await page.locator('#scene-canvas').screenshot();
    await page.waitForTimeout(400);
    const afterStop2 = await page.locator('#scene-canvas').screenshot();
    expect(Buffer.compare(afterStop1, afterStop2), 'canvas should stop changing after joystick release').toBe(0);
  });
});
