import { test, expect, type Locator, type Page } from '@playwright/test';
import { openRun, skipCountdown, startRun } from './run';

const loseAllLives = async (page: Page, input: Locator) => {
  for (const livesLeft of [2, 1, 0]) {
    await expect(input).toBeEnabled({ timeout: 15000 });
    await input.fill('wrong');
    await input.press('Enter');
    if (livesLeft) await expect(page.getByLabel(`เหลือหัวใจ ${livesLeft} จาก 3`)).toBeVisible();
    await page.clock.fastForward(1200); // the answer stays up this long
    if (livesLeft) await expect(input).toHaveValue('');
  }
  await expect(page.getByText('Game Complete!')).toBeVisible({ timeout: 15000 });
};

test.describe('Gameplay Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Mark E2E context so mobile inputs are editable in tests
    await page.addInitScript(() => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).__PLAYWRIGHT_E2E__ = true;
  // Reset speech flag for each test run
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (window as any).__ECHO_SPOKEN__ = false;
    });

    // Mock authentication
    await page.route('**/api/auth/session', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: {
            id: 'test-user-id',
            name: 'Test User',
            email: 'test@example.com'
          },
          expires: new Date(Date.now() + 60 * 60 * 1000).toISOString()
        })
      });
    });

    await page.route('**/api/auth/register', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ registered: true })
      });
    });
    // Mock scores API for stability across runs
    await page.route('**/api/scores', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            scores: [{ score: 100, highest_streak: 5, wpm: 60 }]
          })
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            isNewHighScore: false
          })
        });
      }
    });
  });

  test('should complete Echo Mode practice game flow', async ({ page }) => {
    const input = await startRun(page, '/play/echo/dda/play?style=practice');
    await loseAllLives(page, input);
    await expect(page.getByText('บันทึกคะแนนแล้ว')).toBeVisible();
  });

  test('should complete Typing Mode challenge game flow', async ({ page }) => {
    const input = await startRun(page, '/play/typing/dda/play?style=challenge');
    await expect(page.getByText('พิมพ์ต่อเนื่อง อย่าให้ไฟดับ')).toBeVisible();
    // Challenge shows score + WPM, no seconds timer
    await expect(page.getByText('WPM')).toBeVisible();
    // Wrong answers put the fire out
    const gameOver = page.getByText('Game Complete!');
    for (let i = 0; i < 15 && !(await gameOver.isVisible()); i++) {
      await input.fill('xxx', { timeout: 2000 }).catch(() => {});
      await input.press('Enter', { timeout: 2000 }).catch(() => {});
    }
    await expect(gameOver).toBeVisible();
  });

  test('should complete Memory Mode practice game flow', async ({ page }) => {
    const input = await startRun(page, '/play/memory/dda/play?style=practice');
    await loseAllLives(page, input);
  });

  test('should handle game restart correctly', async ({ page }) => {
    const input = await startRun(page, '/play/echo/dda/play');
    await loseAllLives(page, input);
    await page.getByTestId('restart-game').click({ timeout: 10000 });
    await skipCountdown(page);
    await expect(page).toHaveURL(/\/play\/echo\/dda\/play/);
    await expect(input).toBeEnabled({ timeout: 15000 });
    await expect(page.getByLabel('เหลือหัวใจ 3 จาก 3')).toBeVisible();
  });

  test('should handle navigation to home during game', async ({ page }) => {
    await startRun(page, '/play/typing/dda/play?style=challenge');
    await page.getByRole('button', { name: 'Go home' }).click();
    await expect(page).toHaveURL(/\/(|play)$/i, { timeout: 15000 });
    await expect(page.locator('h1')).toContainText('EchoTypes');
  });

  test('should show different difficulty levels in DDA mode', async ({ page }) => {
    await startRun(page, '/play/echo/dda/play');
    await expect(page.getByText(/Level\s+/i)).toBeVisible();
  });

  test('should handle audio and speech functionality', async ({ page }) => {
  test.slow();
    // Mock Web Speech API
    await page.addInitScript(() => {
  // Basic SpeechSynthesisUtterance stub to avoid reference errors in WebKit
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (window as any).SpeechSynthesisUtterance = function(this: any, text: string) { this.text = text; } as any;
      (window as Window & { speechSynthesis: unknown }).speechSynthesis = {
        speak: () => {},
        cancel: () => {},
        pause: () => {},
        resume: () => {},
        getVoices: () => [],
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
        onvoiceschanged: null,
        paused: false,
        pending: false,
        speaking: false
      };
    });

  await openRun(page, '/play/echo/dda/play');
  // Echo mode auto-invokes speak(); assert E2E flag is flipped instead of relying on UI clicks
  await expect.poll(async () =>
    await page.evaluate(() =>
      Boolean((window as unknown as { __ECHO_SPOKEN__?: boolean }).__ECHO_SPOKEN__)
    )
  ).toBeTruthy();
  });

  test('should display game statistics correctly', async ({ page }) => {
    const input = await startRun(page, '/play/typing/dda/play?style=challenge');
    await expect(page.getByText('WPM')).toBeVisible();
    await input.fill('hello');
    await input.press('Enter');
    await expect(input).toHaveValue('');
    // We can't easily test exact values, but UI should remain consistent
    await expect(page.getByText('WPM')).toBeVisible();
  });

  test('should handle mobile virtual keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const input = await startRun(page, '/play/typing/dda/play');
    const keyboard = page.getByTestId('virtual-keyboard');
    if (await keyboard.isVisible()) {
      for (const key of 'hello') await keyboard.getByRole('button', { name: key, exact: true }).click();
      await expect(input).toHaveValue('hello');
    }
  });
});
