import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const OUT = process.argv[2] || '/tmp/claude-0/-home-user-aeroform-surveys/7a8e2ce1-5f2d-5923-8e17-22416de6cd5a/scratchpad/screenshots';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });

async function freshPage(viewport, opts = {}) {
  const page = await browser.newPage({ viewport, ...opts });
  await page.goto('http://localhost:4173/');
  await page.waitForSelector('#loading-screen.hidden', { state: 'attached', timeout: 15000 });
  await page.waitForTimeout(400);
  return page;
}

// 1. Overworld
let page = await freshPage({ width: 1280, height: 800 });
await page.screenshot({ path: `${OUT}/01-overworld.png` });
await page.screenshot({ path: `${OUT}/03-minimap.png`, clip: { x: 1000, y: 560, width: 280, height: 240 } });
await page.close();

// 2. Mobile joystick
page = await freshPage({ width: 420, height: 900 }, { hasTouch: true });
await page.screenshot({ path: `${OUT}/02-mobile-joystick.png` });
await page.close();

// 3. Cutscenes + offices, one fresh page per company to avoid overlay state bleed.
const companies = ['mcg', 'ppg', 'solenis', 'celanese'];
for (const id of companies) {
  page = await freshPage({ width: 1280, height: 800 });
  await page.click('#btn-menu');
  await page.click('#menu-debug');
  await page.click(`#dbg-cutscene-${id}`);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/04-cutscene-${id}.png` });
  await page.click('#cutscene-continue');
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/05-office-${id}.png` });
  await page.close();
}

// 4. Department dialogue + evidence (PPG, representative sample).
page = await freshPage({ width: 1280, height: 800 });
await page.click('#btn-menu');
await page.click('#menu-debug');
await page.click('#dbg-office-ppg');
await page.waitForTimeout(300);
await page.keyboard.down('KeyW');
await page.waitForTimeout(900);
await page.keyboard.up('KeyW');
await page.waitForTimeout(200);
if (await page.locator('#interact-cta').count()) {
  await page.click('#interact-cta');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/06-department-dialogue.png` });
  for (let i = 0; i < 8; i++) {
    if (await page.locator('#dlg-next').count()) {
      await page.click('#dlg-next');
      await page.waitForTimeout(250);
    }
  }
  await page.screenshot({ path: `${OUT}/07-evidence.png` });
}
await page.close();

// 5. Final quiz / tribunal (Celanese).
page = await freshPage({ width: 1280, height: 800 });
await page.click('#btn-menu');
await page.click('#menu-debug');
await page.click('#dbg-quiz-celanese');
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/08-final-quiz-tribunal.png` });
await page.close();

await browser.close();
console.log('Screenshots written to', OUT);
