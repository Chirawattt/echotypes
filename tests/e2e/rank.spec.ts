import { test, expect, type Page } from '@playwright/test';
import { startRun } from './run';

/** Plays two words against the given players and ends the run on the results. */
const finishAgainst = async (page: Page, scores: number[]) => {
  await page.route('**/api/words**', (route) =>
    route.fulfill({ json: { words: Array.from({ length: 30 }, (_, id) => ({ id, word: 'kitchen', type: 'noun', meaning: 'ห้องครัว', level: 'a1' })), count: 30, level: 'a1' } })
  );
  await page.route('**/api/auth/session', (route) => route.fulfill({ json: {} }));
  await page.route('**/api/rivals**', (route) => route.fulfill({ json: { rivals: scores.map((score, i) => ({ name: `คนที่${i + 1}`, score })) } }));
  const input = await startRun(page, '/play/typing/dda/play?style=challenge');
  for (let i = 0; i < 2; i++) {
    await input.fill('kitchen');
    await input.press('Enter');
    await expect(input).toHaveValue('');
  }
  await page.getByRole('button', { name: 'จบเกม' }).click();
  await expect(page.getByTestId('rank-board')).toBeVisible({ timeout: 20000 });
};

test.describe('The rank board after a run', () => {
  test.describe.configure({ timeout: 90000 });

  test('climbs to the new rank, then closes onto a line under the ticket', async ({ page }) => {
    // Two players out of reach, three the run is sure to pass
    await finishAgainst(page, [999999, 888888, 3, 2, 1]);
    const board = page.getByTestId('rank-board');
    await expect(board).toHaveAttribute('data-phase', 'done', { timeout: 20000 });
    await expect(board).toContainText('#3');
    await expect(board).toContainText('แซง คนที่3 และอีก 2 คน');
    await expect(board).toContainText('กดที่ไหนก็ได้เพื่อปิด');

    await expect(async () => {
      await page.keyboard.press('Escape');
      await expect(board).toHaveCount(0, { timeout: 1000 });
    }).toPass();
    await expect(page.getByTestId('rank-line')).toContainText('ถ้าบันทึก จะได้อันดับ 3');
    await expect(page.getByTestId('rank-crown')).toHaveCount(0);
    await page.getByTestId('restart-game').click();
    await expect(page.getByRole('heading', { name: 'รถไฟจะออกใน' })).toBeVisible({ timeout: 20000 });
  });

  test('a press skips the climb, and first place gets its crown on the line', async ({ page }) => {
    await finishAgainst(page, [3, 2, 1]);
    const board = page.getByTestId('rank-board');
    await board.click({ position: { x: 5, y: 5 } });
    await expect(board).toHaveAttribute('data-phase', 'done');
    await expect(board).toContainText('คุณขึ้นที่ 1!');

    await expect(async () => {
      await board.click({ position: { x: 5, y: 5 }, timeout: 1000 });
      await expect(board).toHaveCount(0, { timeout: 1000 });
    }).toPass();
    await expect(page.getByTestId('rank-crown')).toBeVisible();
  });
});

test('a save the server refuses gets no celebration', async ({ page }) => {
  test.setTimeout(90000);
  await page.route('**/api/scores**', (route) =>
    route.request().method() === 'POST' ? route.fulfill({ status: 400, json: { error: 'refused' } }) : route.fulfill({ json: { scores: [] } })
  );
  await page.route('**/api/words**', (route) =>
    route.fulfill({ json: { words: Array.from({ length: 30 }, (_, id) => ({ id, word: 'kitchen', type: 'noun', meaning: 'ห้องครัว', level: 'a1' })), count: 30, level: 'a1' } })
  );
  await page.route('**/api/auth/session', (route) => route.fulfill({ json: { user: { id: 'u1', name: 'Tester' }, expires: '2999-01-01' } }));
  await page.route('**/api/rivals**', (route) => route.fulfill({ json: { rivals: [{ name: 'ต้นกล้า', score: 1 }] } }));
  const input = await startRun(page, '/play/typing/dda/play?style=challenge');
  await input.fill('kitchen');
  await input.press('Enter');
  await expect(input).toHaveValue('');
  await page.getByRole('button', { name: 'จบเกม' }).click();
  await expect(page.getByText('บันทึกคะแนนไม่สำเร็จ')).toBeVisible({ timeout: 20000 });
  // Past the moment the board would have come up
  await page.waitForTimeout(2500);
  await expect(page.getByTestId('rank-board')).toHaveCount(0);
  await expect(page.getByTestId('rank-line')).toHaveCount(0);
});
