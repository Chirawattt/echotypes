import { expect, type Page } from '@playwright/test';

export const INPUT = 'input[placeholder="Type your answer here..."]';

const fastPages = new WeakSet<Page>();

/** Opens a run and jumps over the 3-2-1, so tests do not sit through it. The page's clock runs at normal speed after that. */
export const openRun = async (page: Page, path: string) => {
  if (!fastPages.has(page)) {
    fastPages.add(page);
    await page.clock.install();
    // No other players unless a test sets some (a page route wins over this one): a rank board would cover the results
    await page.context().route('**/api/rivals**', (route) => route.fulfill({ json: { rivals: [] } }));
  }
  await page.goto(path);
  await skipCountdown(page);
};

export const skipCountdown = async (page: Page) => {
  const countdown = page.getByRole('heading', { name: 'รถไฟจะออกใน' });
  // On a busy machine the page can take so long to load that the run has already begun
  await expect(countdown.or(page.locator(INPUT)).first()).toBeVisible({ timeout: 25000 });
  while (await countdown.isVisible()) await page.clock.fastForward(1000);
};

export const startRun = async (page: Page, path: string) => {
  await openRun(page, path);
  const input = page.locator(INPUT);
  await expect(input).toBeEnabled({ timeout: 25000 });
  return input;
};
