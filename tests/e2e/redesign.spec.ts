import { test, expect, type Page } from '@playwright/test';

const INPUT = 'input[placeholder="Type your answer here..."]';

const serveWord = (page: Page, word: string) =>
  page.route('**/api/words**', (route) =>
    route.fulfill({
      json: { words: Array.from({ length: 30 }, (_, id) => ({ id, word, type: 'noun', meaning: 'ความหมาย', level: 'a1' })), count: 30, level: 'a1' },
    })
  );

const startRun = async (page: Page, path: string) => {
  await page.goto(path);
  const input = page.locator(INPUT);
  await expect(input).toBeEnabled({ timeout: 25000 });
  return input;
};

test.describe('Night train redesign', () => {
  test('a run is playable without WebGL', async ({ page }) => {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await serveWord(page, 'kitchen');
    const input = await startRun(page, '/play/typing/dda/play?style=challenge');
    await expect(page.locator('canvas')).toHaveCount(0);
    await input.fill('kitchen');
    await input.press('Enter');
    await expect(page.locator('footer')).toContainText(/[1-9]\d* ?คะแนน/);
  });

  test('typing keeps focus after a wrong answer and shows extra letters', async ({ page }) => {
    await serveWord(page, 'cat');
    await startRun(page, '/play/typing/dda/play?style=practice&time=60');
    await page.keyboard.type('dog');
    await page.keyboard.press('Enter');
    await page.keyboard.type('cats');
    await expect(page.locator(INPUT)).toHaveValue('cats');
    await expect(page.locator('p.word')).toHaveText('cats');
  });

  test('Echo and Memory never put the answer on the page before it is submitted', async ({ page }) => {
    await serveWord(page, 'zebra');
    for (const mode of ['echo', 'memory']) {
      const input = await startRun(page, `/play/${mode}/dda/play?style=practice`);
      expect(await page.locator('#page-main').innerHTML()).not.toContain('zebra');
      await input.fill('wrong');
      await input.press('Enter');
      await expect(page.getByText('คำนี้คือ zebra')).toBeVisible();
    }
  });

  test('Echo plays the recording and only then starts the clock', async ({ page }) => {
    await serveWord(page, 'kitchen');
    const recording = page.waitForResponse('**/words/kitchen.mp3');
    await page.goto('/play');
    await page.mouse.click(5, 5);
    const input = await startRun(page, '/play/echo/dda/play?style=challenge');
    expect((await recording).status()).toBe(200);
    await expect(page.locator('#page-main').getByText('ตอบได้เลย')).toBeVisible();
    await input.fill('kitchen');
    await input.press('Enter');
    await expect(page.getByText('ถูกต้อง', { exact: true })).toBeVisible();
  });

  test('Echo challenge still opens the input when no voice works at all', async ({ page }) => {
    await page.addInitScript(() => {
      window.speechSynthesis.speak = () => {}; // never starts, never ends
    });
    await serveWord(page, 'kitchen');
    await page.route('**/words/**', (route) => route.abort());
    await startRun(page, '/play/echo/dda/play?style=challenge');
  });

  // The last two are what is left of the screen under real browser toolbars.
  for (const [width, height] of [[375, 812], [375, 635], [360, 640]]) {
    for (const word of ['kitchen', 'take responsibility for']) {
      test(`fits a ${width}x${height} phone without scrolling: ${word}`, async ({ browser }) => {
        const context = await browser.newContext({ viewport: { width, height }, hasTouch: true });
        const page = await context.newPage();
        await serveWord(page, word);
        const expectFit = async (label: string) => {
          const box = (await page.getByRole('button', { name: 'ส่งคำตอบ' }).boundingBox())!;
          expect(box.y + box.height, label).toBeLessThanOrEqual(height);
          const size = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight }));
          expect(size.w, label).toBeLessThanOrEqual(width);
          expect(size.h, label).toBeLessThanOrEqual(height);
          const shown = page.locator('p.word');
          if (await shown.count()) {
            const w = (await shown.boundingBox())!;
            expect(w.x, label).toBeGreaterThanOrEqual(0);
            expect(w.x + w.width, label).toBeLessThanOrEqual(width);
          }
        };
        for (const mode of ['typing', 'memory', 'echo']) {
          await page.goto(`/play/${mode}/dda/play?style=challenge`);
          await expect(page.getByRole('button', { name: 'ส่งคำตอบ' })).toBeVisible({ timeout: 25000 });
          await expectFit(mode);
        }
        // Replaying the sound adds the meaning, the tallest Echo state.
        await page.getByTestId('speak-button').click();
        await expect(page.getByTestId('speak-button')).toBeDisabled(); // one replay per word
        await expect(page.locator('#page-main').getByText('ความหมาย')).toBeVisible();
        await expectFit('echo after replay');
        await context.close();
      });
    }
  }
});
