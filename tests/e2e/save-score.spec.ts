import { test, expect, type Page } from '@playwright/test';
import { startRun } from './run';

const member = { user: { id: 'u1', name: 'Tester', email: 't@example.com' }, expires: '2999-01-01' };

/** A guest until the sign-in button is used; Google is skipped and sends them straight back. */
const stubAccount = async (page: Page, { registered = true, failFirstSave = false } = {}) => {
  const account = { signedIn: false, registered, failFirstSave, saved: [] as { score: number; wordsCorrect: number }[] };
  await page.route('**/api/words**', (route) =>
    route.fulfill({ json: { words: Array.from({ length: 30 }, (_, id) => ({ id, word: 'kitchen', type: 'noun', meaning: 'ห้องครัว', level: 'a1' })), count: 30, level: 'a1' } })
  );
  await page.route('**/api/auth/session', (route) => route.fulfill({ json: account.signedIn ? member : {} }));
  await page.route('**/api/auth/providers', (route) => route.fulfill({ json: { google: { id: 'google', type: 'oauth', signinUrl: '/api/auth/signin/google' } } }));
  await page.route('**/api/auth/csrf', (route) => route.fulfill({ json: { csrfToken: 'x' } }));
  await page.route('**/api/auth/signin/google**', (route) => {
    account.signedIn = true;
    const back = new URLSearchParams(route.request().postData() ?? '').get('callbackUrl')!;
    return route.fulfill({ json: { url: new URL(back, route.request().url()).href } });
  });
  await page.route('**/api/auth/register', (route) => {
    if (route.request().method() === 'POST') account.registered = true;
    return route.fulfill({ json: { registered: account.registered, success: true } });
  });
  await page.route('**/api/scores**', (route) => {
    if (route.request().method() !== 'POST') return route.fulfill({ json: { scores: [] } });
    if (account.failFirstSave) {
      account.failFirstSave = false;
      return route.fulfill({ status: 500, json: { error: 'down' } });
    }
    account.saved.push(route.request().postDataJSON());
    return route.fulfill({ json: { message: 'ok' } });
  });
  return account;
};

/** Plays two words and ends the run on the results. */
const finishRun = async (page: Page) => {
  const input = await startRun(page, '/play/typing/dda/play?style=challenge');
  for (let i = 0; i < 2; i++) {
    await input.fill('kitchen');
    await input.press('Enter');
    await expect(input).toHaveValue('');
  }
  await page.getByRole('button', { name: 'จบเกม' }).click();
  await expect(page.getByTestId('restart-game')).toBeVisible({ timeout: 20000 });
  await expect(page.getByText('คะแนนนี้ยังไม่ได้บันทึก')).toBeVisible();
};
const signIn = (page: Page) => page.getByRole('button', { name: 'เข้าสู่ระบบเพื่อบันทึก' }).click();

test.describe('Saving a guest run', () => {
  // A whole run, a sign-in and a reload of the page: slow on a server that has just started
  test.describe.configure({ timeout: 90000 });

  test('signing in comes back to the same results and saves them once', async ({ page }) => {
    const account = await stubAccount(page);
    await finishRun(page);
    await signIn(page);

    await expect(page.getByText('บันทึกคะแนนแล้ว')).toBeVisible({ timeout: 20000 });
    expect(account.saved).toHaveLength(1);
    expect(account.saved[0].wordsCorrect).toBe(2);
    expect(account.saved[0].score).toBeGreaterThan(0);
    // The same ticket, not a new run
    await expect(page.getByText('Game Complete!')).toBeVisible();
    await expect(page.locator('#page-main section').first()).toContainText(String(account.saved[0].score));

    await page.reload();
    await expect(page.getByText('บันทึกคะแนนแล้ว')).toBeVisible({ timeout: 20000 });
    expect(account.saved).toHaveLength(1);

    await page.getByTestId('restart-game').click();
    await expect(page).not.toHaveURL(/resume/);
    await expect(page.getByRole('heading', { name: 'รถไฟจะออกใน' })).toBeVisible({ timeout: 20000 });
  });

  test('the sign-in button at the top keeps the run too', async ({ page }) => {
    const account = await stubAccount(page);
    await finishRun(page);
    await page.getByRole('banner').getByRole('button', { name: /เข้าสู่ระบบ|Sign in/ }).click();

    await expect(page.getByText('บันทึกคะแนนแล้ว')).toBeVisible({ timeout: 20000 });
    expect(account.saved).toHaveLength(1);
  });

  test('a new account names itself first, then gets its run back', async ({ page }) => {
    const account = await stubAccount(page, { registered: false });
    await finishRun(page);
    await signIn(page);

    await expect(page).toHaveURL(/\/auth\/signup/, { timeout: 20000 });
    expect(account.saved).toHaveLength(0);
    await page.getByRole('textbox').fill('มะลิ');
    await page.locator('form button[type="submit"]').click();

    await expect(page.getByText('บันทึกคะแนนแล้ว')).toBeVisible({ timeout: 20000 });
    expect(account.saved).toHaveLength(1);
  });

  test('a failed save can be tried again', async ({ page }) => {
    const account = await stubAccount(page, { failFirstSave: true });
    await finishRun(page);
    await signIn(page);

    await page.getByRole('button', { name: 'ลองอีกครั้ง' }).click({ timeout: 20000 });
    await expect(page.getByText('บันทึกคะแนนแล้ว')).toBeVisible();
    expect(account.saved).toHaveLength(1);
  });

  test('going back from Google shows the results and the offer again', async ({ page }) => {
    await stubAccount(page);
    await page.route('**/api/auth/signin/google**', (route) => route.fulfill({ json: { url: new URL('/leaderboard', route.request().url()).href } }));
    await finishRun(page);
    await signIn(page);
    await expect(page).toHaveURL(/leaderboard/, { timeout: 20000 });
    await page.goBack();
    await expect(page.getByText('คะแนนนี้ยังไม่ได้บันทึก')).toBeVisible({ timeout: 20000 });
  });
});
