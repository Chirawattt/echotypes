import { test, expect, type Page } from '@playwright/test';
import { INPUT, openRun, startRun } from './run';

const serveWord = (page: Page, word: string) =>
  page.route('**/api/words**', (route) =>
    route.fulfill({
      json: { words: Array.from({ length: 30 }, (_, id) => ({ id, word, type: 'noun', meaning: 'ความหมาย', level: 'a1' })), count: 30, level: 'a1' },
    })
  );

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
      await input.fill('zeba');
      await input.press('Enter');
      await expect(page.getByText('คำนี้คือ zebra')).toBeVisible();
      await expect(page.locator('strong u')).toHaveText(['r']); // the letter left out
    }
  });

  test('a line under the memory word runs for as long as the word shows', async ({ page }) => {
    await serveWord(page, 'kitchen');
    await page.emulateMedia({ reducedMotion: 'reduce' }); // the line is the clock, so it still runs
    for (const [style, seconds] of [['practice', '2s'], ['challenge', '1.4s']]) {
      await openRun(page, `/play/memory/dda/play?style=${style}`);
      const line = page.getByTestId('view-timer');
      await expect(line).toHaveCSS('animation-name', 'view-shrink, view-colour');
      await expect(line).toHaveCSS('animation-duration', `${seconds}, ${seconds}`);
      await expect(page.locator(INPUT)).toBeEnabled();
      await expect(line).toHaveCount(0);
    }
  });

  for (const button of ['Go home', 'Back']) {
    test(`leaving with "${button}" during the 3-2-1 stops the voice`, async ({ page }) => {
      await page.addInitScript(() => {
        const w = window as unknown as { voice?: 'playing' | 'stopped' };
        const { play, pause } = HTMLMediaElement.prototype;
        HTMLMediaElement.prototype.play = function () {
          if (this.src.includes('countdown')) w.voice = 'playing';
          return play.call(this).catch(() => {}); // autoplay may be refused, the call to stop is what counts
        };
        HTMLMediaElement.prototype.pause = function () {
          if (this.src.includes('countdown') && w.voice) w.voice = 'stopped';
          pause.call(this);
        };
        // A browser that refused to play still reports paused, which would skip the stop
        Object.defineProperty(HTMLMediaElement.prototype, 'paused', { get: () => false });
      });
      await serveWord(page, 'kitchen');
      await page.clock.install();
      await page.goto('/play/typing/dda/play?style=challenge');
      await expect(page.getByRole('heading', { name: 'รถไฟจะออกใน' })).toBeVisible({ timeout: 25000 });
      await page.getByRole('button', { name: button, exact: true }).click();
      await expect(page).not.toHaveURL(/dda\/play/, { timeout: 15000 });
      await expect.poll(() => page.evaluate(() => (window as unknown as { voice?: string }).voice)).toBe('stopped');
    });
  }

  test('the next player to beat is shown, and passing everyone crowns the run', async ({ page }) => {
    await serveWord(page, 'kitchen');
    await page.route('**/api/rivals**', (route) =>
      route.fulfill({ json: { rivals: [{ name: 'ต้นกล้า', score: 1 }, { name: 'มะลิ', score: 0.5 }] } })
    );
    const input = await startRun(page, '/play/typing/dda/play?style=practice&time=60');
    const card = page.locator('[data-rival-card]');
    await expect(card).toContainText('#2');
    await expect(card).toContainText('มะลิ');
    for (const word of [1, 2]) {
      await input.fill('kitchen');
      await input.press('Enter');
      if (word === 1) await expect(card).toContainText(/แซงแล้ว\s*มะลิ/);
    }
    await expect(page.getByTestId('leader-banner')).toBeVisible();
    await expect(page.getByTestId('leader-banner')).toHaveCount(0, { timeout: 15000 });
    await expect(card).toContainText('นำอยู่!');
  });

  test('on a phone the rival card never covers the run numbers', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await serveWord(page, 'kitchen');
    await page.route('**/api/rivals**', (route) => route.fulfill({ json: { rivals: [{ name: 'ต้นกล้า', score: 999999 }] } }));
    await startRun(page, '/play/typing/dda/play?style=practice&time=60');
    const card = (await page.locator('[data-rival-card]').boundingBox())!;
    const header = (await page.locator('#page-main > section').first().boundingBox())!;
    expect(card.y).toBeGreaterThanOrEqual(header.y + header.height);
  });

  test('passing and taking first place make their own sounds', async ({ page }) => {
    await serveWord(page, 'kitchen');
    await page.route('**/api/rivals**', (route) =>
      route.fulfill({ json: { rivals: [{ name: 'ต้นกล้า', score: 1, image: null }, { name: 'มะลิ', score: 0.5, image: null }] } })
    );
    // Count the synthesised notes: 3 for a pass, 10 for first place
    await page.addInitScript(() => {
      const counted = window as unknown as { notes: number };
      counted.notes = 0;
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (when?: number) {
        counted.notes++;
        start.call(this, when);
      };
    });
    const notes = () => page.evaluate(() => (window as unknown as { notes: number }).notes);
    const input = await startRun(page, '/play/typing/dda/play?style=practice&time=60');
    await expect(page.locator('[data-rival-card]')).toBeVisible();
    await input.fill('kitchen');
    await input.press('Enter');
    await expect.poll(notes).toBe(3);
    await input.fill('kitchen');
    await input.press('Enter');
    await expect.poll(notes).toBe(13);
  });

  test('Echo plays the recording and only then starts the clock', async ({ page }) => {
    await serveWord(page, 'kitchen');
    const recording = page.waitForResponse('**/words/kitchen.mp3');
    await page.goto('/play');
    await page.mouse.click(5, 5);
    const input = await startRun(page, '/play/echo/dda/play?style=challenge');
    expect((await recording).status()).toBe(200);
    await expect(page.getByText('พิมพ์คำที่ได้ยิน')).toBeVisible();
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

  test('a missed word comes back, and getting it right returns the heart', async ({ page }) => {
    test.setTimeout(60000);
    await page.route('**/api/words**', (route) => {
      const words = Array.from({ length: 30 }, (_, id) => ({ id, word: ['garden', 'window', 'people', 'summer', 'market', 'bridge'][id % 6] + 'abcde'[Math.floor(id / 6)], type: 'n.', meaning: 'ความหมาย', level: 'a1' }));
      return route.fulfill({ json: { words, count: 30, level: 'a1' } });
    });
    const input = await startRun(page, '/play/memory/dda/play?style=practice&level=1');
    await input.fill('wrong');
    await input.press('Enter');
    await expect(page.getByRole('img', { name: 'เหลือหัวใจ 2 จาก 3' })).toBeVisible();
    const missed = (await page.getByText(/คำนี้คือ/).innerText()).replace('คำนี้คือ ', '');
    for (let i = 0; i < 5; i++) {
      const shown = page.locator('p.word:not([aria-hidden])'); // not the drawn answer
      await expect(input).toBeDisabled();
      await expect(shown).toBeVisible();
      const word = (await shown.innerText()).trim();
      await page.clock.fastForward(2000); // the time to memorise it
      await expect(input).toBeEnabled({ timeout: 5000 });
      if (word === missed) await expect(page.getByText('เคยพลาดคำนี้ ตอบถูกได้หัวใจคืน')).toBeVisible();
      await input.fill(word);
      await input.press('Enter');
      await expect(page.getByText('ถูกต้อง', { exact: true })).toBeVisible();
      if (word === missed) {
        await expect(page.getByRole('img', { name: 'เหลือหัวใจ 3 จาก 3' })).toBeVisible();
        return;
      }
      await page.clock.fastForward(1200);
      await expect(page.getByText('ถูกต้อง', { exact: true })).toBeHidden();
    }
    throw new Error(`${missed} never came back`);
  });

  test('a signed-in player gets stations from the account, not from this browser', async ({ page }) => {
    await page.route('**/api/auth/session', (route) => route.fulfill({ json: { user: { id: 'u1', name: 'Tester', email: 't@example.com' }, expires: '2999-01-01' } }));
    let answer = () => {};
    const held = new Promise<void>((resolve) => { answer = resolve; });
    await page.route('**/api/progress?*', async (route) => {
      await held;
      await route.fulfill({ json: { level: route.request().url().includes('style=practice') ? 4 : 1 } });
    });
    await page.addInitScript(() => localStorage.setItem('echotypes-reached-echo-practice', '6'));
    await page.goto('/play/echo/dda');
    // A challenge run has no station to pick, so it never waits for the account
    await expect(page.getByRole('button', { name: 'เริ่มเล่น' })).toBeEnabled();
    await expect(page.getByRole('radio', { name: 'A2' })).toHaveCount(0);
    await page.getByText('โหมดฝึกฝน').click();
    // Nothing can be picked or started until the account answers
    await expect(page.getByText('กำลังโหลดสถานีของคุณ')).toBeVisible();
    await expect(page.getByRole('button', { name: 'เริ่มเล่น' })).toBeDisabled();
    answer();
    await expect(page.getByRole('radio', { name: 'B2' })).toBeChecked();
    await expect(page.getByRole('radio', { name: 'B2' })).toBeEnabled();
    await expect(page.getByRole('radio', { name: 'C1' })).toBeDisabled();
  });

  test('a signed-in run saves the station it reaches to the account', async ({ page }) => {
    await serveWord(page, 'kitchen');
    await page.route('**/api/auth/session', (route) => route.fulfill({ json: { user: { id: 'u1', name: 'Tester', email: 't@example.com' }, expires: '2999-01-01' } }));
    await page.route('**/api/progress', (route) => route.fulfill({ json: { success: true } }));
    const saved = page.waitForRequest((r) => r.url().endsWith('/api/progress') && r.method() === 'POST', { timeout: 25000 });
    await page.goto('/play/echo/dda/play?style=practice&level=3');
    expect((await saved).postDataJSON()).toEqual({ mode: 'echo', style: 'practice', level: 3 });
    expect(await page.evaluate(() => localStorage.getItem('echotypes-reached-echo-practice'))).toBeNull();
  });

  test('a practice run can start from the furthest station reached in that mode', async ({ page }) => {
    await serveWord(page, 'kitchen');
    await page.goto('/play/echo/dda');
    await page.getByText('โหมดฝึกฝน').click();
    await expect(page.getByRole('radio', { name: 'A2' })).toBeDisabled();
    await page.evaluate(() => localStorage.setItem('echotypes-reached-echo-practice', '3'));
    await page.reload();
    await page.getByText('โหมดฝึกฝน').click();
    await expect(page.getByRole('radio', { name: 'B1' })).toBeChecked();
    await expect(page.getByRole('radio', { name: 'B2' })).toBeDisabled();
    const request = page.waitForRequest(/api\/words.*b1/);
    await page.getByRole('button', { name: 'เริ่มเล่น' }).click();
    await expect(page).toHaveURL(/level=3/);
    await request;
    await expect(page.getByText('Level B1')).toBeAttached({ timeout: 25000 });
  });

  test('the home title types itself, slips, fixes it, and always reads as EchoTypes', async ({ page }) => {
    await page.addInitScript(() => { Math.random = () => 0; }); // always the first typo
    await page.goto('/');
    const typed = page.getByTestId('typed-title');
    await expect(typed).toHaveAttribute('data-typed', 'EchoTyeps', { timeout: 15000 });
    await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('EchoTypes');
    await expect(typed).toHaveAttribute('data-typed', 'EchoTypes');
  });

  test('the home title stays still when reduced motion is on', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const typed = page.getByTestId('typed-title');
    await expect(typed).toHaveAttribute('data-typed', 'EchoTypes');
    await page.waitForTimeout(5000); // longer than the rest between retypes
    await expect(typed).toHaveAttribute('data-typed', 'EchoTypes');
  });

  for (const path of ['/', '/play']) {
    test(`sound settings open from the top bar on ${path} and are remembered`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const effects = page.getByRole('slider', { name: 'เสียงเอฟเฟกต์' });
      const voice = page.getByRole('slider', { name: 'เสียงอ่านคำศัพท์' });
      await expect(effects).toBeHidden();
      await page.getByRole('button', { name: 'ตั้งค่า' }).click();
      await expect(effects).toHaveValue('100');
      await effects.fill('30');
      await voice.fill('0');
      await expect(page.getByText('โหมด Echo ต้องได้ยินเสียงนี้ถึงจะเล่นได้')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(effects).toBeHidden();
      await page.reload();
      await page.waitForLoadState('networkidle');
      await page.getByRole('button', { name: 'ตั้งค่า' }).click();
      await expect(effects).toHaveValue('30');
      await expect(voice).toHaveValue('0');
    });
  }

  test('effects follow the setting, and closing it mid-run gives typing back to the answer', async ({ page }) => {
    await page.addInitScript(() => {
      const played: [string, number][] = [];
      Object.assign(window, { played });
      HTMLMediaElement.prototype.play = function () { played.push([this.src, this.volume]); return Promise.resolve(); };
    });
    const plays = (name: string) => page.evaluate((n) => (window as unknown as { played: [string, number][] }).played.filter(([src]) => src.includes(n)).map(([, v]) => v), name);
    await serveWord(page, 'kitchen');
    const input = await startRun(page, '/play/typing/dda/play?style=practice&time=60');
    const gear = page.getByRole('button', { name: 'ตั้งค่า' });

    await gear.click();
    await page.getByRole('slider', { name: 'เสียงเอฟเฟกต์' }).fill('50');
    await page.keyboard.press('Escape');
    await expect(gear).not.toBeFocused();
    await page.keyboard.type('nope');
    await expect(input).toHaveValue('nope');
    await page.keyboard.press('Enter');
    await expect.poll(() => plays('/incorrect')).toEqual([expect.closeTo(0.35, 5)]);

    await gear.click();
    await page.getByRole('slider', { name: 'เสียงเอฟเฟกต์' }).fill('0');
    await page.keyboard.press('Escape');
    await input.fill('nope');
    await input.press('Enter');
    await expect(input).toHaveValue('');
    expect(await plays('/incorrect')).toHaveLength(1);
  });

  test('levelling up gives a rest, counts down and carries on without spending run time', async ({ page }) => {
    await page.addInitScript(() => {
      const played: string[] = [];
      Object.assign(window, { played });
      HTMLMediaElement.prototype.play = function () { played.push(this.src); return Promise.resolve(); };
    });
    const plays = (name: string) => page.evaluate((n) => (window as unknown as { played: string[] }).played.filter((src) => src.includes(n)).length, name);
    await serveWord(page, 'kitchen');
    const input = await startRun(page, '/play/typing/dda/play?style=practice&time=60&level=1');
    const secondsLeft = async () => parseInt(await page.getByText(/^\d+วินาที$/).innerText());
    for (let i = 0; i < 9; i++) {
      await input.fill('kitchen');
      await input.press('Enter');
      await expect(input).toHaveValue('');
      await page.waitForTimeout(80); // nobody answers twice within one sound
    }
    expect(await plays('/level-up')).toBe(0);
    const before = await secondsLeft();
    await input.fill('kitchen');
    await input.press('Enter');

    // The finished word holds under the station sign, and keys pressed meanwhile go nowhere
    await expect(page.getByText('ถึงสถานี')).toBeVisible();
    await expect(page.locator('p.word')).toHaveText('kitchen');
    await input.fill('zzz');
    await expect(input).toHaveValue('');

    await expect(page.getByRole('heading', { name: 'ได้เลื่อนระดับแล้ว' })).toBeVisible();
    await expect(page.getByText('พักหายใจสักครู่')).toBeVisible();
    await expect(input).toHaveCount(0);
    expect(await plays('/level-up')).toBe(1);
    expect(await plays('/correct')).toBe(8); // nine answers, and the fifth in a row plays its streak sound instead
    await expect(page.getByText('เตรียมเล่นต่อใน')).toBeVisible({ timeout: 10000 });
    await expect(input).toBeFocused({ timeout: 8000 });
    await expect(input).toHaveValue('');
    expect(before - (await secondsLeft())).toBeLessThanOrEqual(2); // the rest itself takes over 6 seconds
    await expect(page.locator('footer')).toContainText('10');
  });

  test('Echo shows the answer before the level-up rest and stays quiet until play resumes', async ({ page }) => {
    test.setTimeout(90000);
    await serveWord(page, 'kitchen');
    const input = await startRun(page, '/play/echo/dda/play?style=practice&level=1');
    const spoken = () => page.evaluate(() => (window as Window & { __ECHO_SPOKEN__?: boolean }).__ECHO_SPOKEN__);
    for (let i = 0; i < 10; i++) {
      await expect(input).toBeEnabled();
      await input.fill('kitchen');
      await input.press('Enter');
      await expect(page.getByText('ถูกต้อง', { exact: true })).toBeVisible();
      if (i === 9) break;
      await page.clock.fastForward(1200); // the answer stays up this long
      await expect(page.getByText('ถูกต้อง', { exact: true })).toBeHidden();
    }
    await page.waitForTimeout(500);
    await expect(page.getByText('ความหมาย', { exact: true })).toBeVisible();
    await page.evaluate(() => { (window as Window & { __ECHO_SPOKEN__?: boolean }).__ECHO_SPOKEN__ = false; });
    await expect(page.getByText('เตรียมเล่นต่อใน')).toBeVisible({ timeout: 10000 });
    expect(await spoken()).toBe(false);
    await expect(input).toBeEnabled({ timeout: 8000 });
    await expect.poll(spoken).toBe(true);
  });

  test('Echo challenge starts the answer clock only once the word after the rest has been heard', async ({ page }) => {
    test.setTimeout(90000);
    await serveWord(page, 'kitchen');
    const input = await startRun(page, '/play/echo/dda/play?style=challenge&level=1');
    const clock = page.getByText(/^\d\.\d$/);
    for (let i = 0; i < 10; i++) {
      await expect(clock).not.toHaveText('6.8', { timeout: 10000 });
      await input.fill('kitchen');
      await input.press('Enter');
      await expect(page.getByText('ถูกต้อง', { exact: true })).toBeVisible();
      if (i === 9) break;
      await page.clock.fastForward(1200); // the answer stays up this long
      await expect(page.getByText('ถูกต้อง', { exact: true })).toBeHidden();
    }
    await expect(page.getByText('เตรียมเล่นต่อใน')).toBeVisible({ timeout: 10000 });
    // From here the test says when the word has finished: the recording is too short to time a check against
    await page.evaluate(() => {
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        const ended = this.onended;
        this.onended = null;
        Object.assign(window, { endWord: () => ended?.call(this, new Event('ended')) });
        start.apply(this, args);
      };
    });
    await expect(input).toBeVisible({ timeout: 8000 });
    await page.waitForFunction(() => 'endWord' in window);
    await page.waitForTimeout(1000); // longer than the recording: only waiting for its end can hold the clock
    await expect(clock).toHaveText('6.8', { timeout: 1 });
    await page.evaluate(() => (window as unknown as { endWord: () => void }).endWord());
    await expect(clock).not.toHaveText('6.8', { timeout: 10000 });
  });

  test('dropping a level in typing does not stop play', async ({ page }) => {
    await serveWord(page, 'kitchen');
    const input = await startRun(page, '/play/typing/dda/play?style=practice&time=60&level=2');
    for (let i = 0; i < 2; i++) {
      await input.fill('wrong');
      await input.press('Enter');
      await expect(input).toHaveValue('');
    }
    // The next word can be typed while the sign is still up
    await input.fill('kit');
    await expect(page.getByText('ถอยกลับสถานี')).toBeVisible();
    await expect(page.locator('p.word')).toBeVisible();
    await expect(input).toHaveValue('kit');
    await expect(page.getByText('ถอยกลับสถานี')).toBeHidden({ timeout: 5000 });
  });

  for (const mode of ['echo', 'memory']) {
    test(`dropping a level in ${mode} keeps the run going with a new word`, async ({ page }) => {
      await serveWord(page, 'kitchen');
      const input = await startRun(page, `/play/${mode}/dda/play?style=practice&level=2`);
      for (const livesLeft of [2, 1]) {
        await expect(input).toBeEnabled({ timeout: 10000 });
        await input.fill('wrong');
        await input.press('Enter');
        await expect(page.getByLabel(`เหลือหัวใจ ${livesLeft} จาก 3`)).toBeVisible();
        // The second miss drops the level; its sign is short-lived, so look before the answer clears
        if (livesLeft === 1) await expect(page.getByText('ถอยกลับสถานี')).toBeVisible();
        await expect(input).toHaveValue('', { timeout: 5000 });
      }
      await expect(page.getByText('ถอยกลับสถานี')).toBeHidden({ timeout: 5000 });
      await expect(input).toBeEnabled({ timeout: 10000 });
      await input.fill('kitchen');
      await input.press('Enter');
      await expect(page.getByText('ถูกต้อง', { exact: true })).toBeVisible();
      await expect(page.locator('footer')).toContainText('1');
    });
  }

  test('music starts after 3 seconds, fades in to 80%, follows the setting and stays out of Echo runs', async ({ page }) => {
    test.setTimeout(90000);
    await page.addInitScript(() => {
      const connect = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
        if (this instanceof GainNode && !('music' in window)) Object.assign(window, { music: this, musicAt: performance.now() });
        return (connect as (...a: unknown[]) => AudioNode).apply(this, args);
      } as typeof connect;
    });
    const level = () => page.evaluate(() => (window as unknown as { music?: GainNode }).music?.gain.value ?? -1);
    await serveWord(page, 'kitchen');
    const song = page.waitForResponse(/music\/train-tunnel/);
    await page.goto('/');
    expect((await song).ok()).toBe(true);
    await expect.poll(level).not.toBe(-1);
    expect(await page.evaluate(() => (window as unknown as { musicAt: number }).musicAt)).toBeGreaterThanOrEqual(3000);
    await page.mouse.click(5, 300); // sound is locked until the first tap
    await expect.poll(level, { timeout: 20000 }).toBeGreaterThan(0); // the sound device opens slowly on a busy machine
    expect(await level()).toBeLessThan(0.4);
    await expect.poll(level, { timeout: 15000 }).toBeCloseTo(0.8, 2);

    await page.getByRole('button', { name: 'ตั้งค่า' }).click();
    const slider = page.getByRole('slider', { name: 'เพลงประกอบ' });
    await expect(slider).toHaveValue('80');
    await slider.fill('20');
    await expect.poll(level).toBeCloseTo(0.2, 2);
    await page.keyboard.press('Escape');

    await page.getByTestId('start-play').click();
    await page.getByRole('link', { name: /Echo Mode/ }).click();
    await expect(page).toHaveURL(/echo\/dda$/, { timeout: 15000 });
    await page.getByRole('button', { name: 'เริ่มเล่น' }).click();
    await expect(page).toHaveURL(/echo\/dda\/play/);
    await expect.poll(level).toBeCloseTo(0, 2);
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect.poll(level).toBeCloseTo(0.2, 2);
  });

  // Each page is opened directly, so there is no browser history to lean on.
  for (const [from, to] of [
    ['/play', '/'],
    ['/leaderboard', '/'],
    ['/auth/signin', '/'],
    ['/auth/signup', '/'],
    ['/play/echo/dda', '/play'],
  ]) {
    test(`the back button on ${from} leads to ${to}`, async ({ page }) => {
      await page.goto(from);
      await page.waitForLoadState('networkidle');
      await page.getByRole('button', { name: 'Back', exact: true }).click();
      await expect(page).toHaveURL(new URL(to, page.url()).href, { timeout: 15000 });
    });
  }

  test('a right answer shows its points and adds them to the score', async ({ page }) => {
    await serveWord(page, 'kitchen');
    const input = await startRun(page, '/play/typing/dda/play?style=practice');
    await input.fill('kitchen');
    await input.press('Enter');
    await expect(page.getByTestId('score-gain')).toHaveText('+1');
    await expect(page.locator('[data-score]')).toHaveText('1');
  });

  test('a wide meaning does not send the points under the word', async ({ page, isMobile }) => {
    test.skip(isMobile, 'phones have no room beside the word and always use the spot under it');
    await page.setViewportSize({ width: 1366, height: 650 });
    await page.route('**/api/words**', (route) =>
      route.fulfill({
        json: { words: Array.from({ length: 30 }, (_, id) => ({ id, word: 'milk', type: 'noun', meaning: 'รับผิดชอบต่อการกระทำและผลที่ตามมาทั้งหมด', level: 'a1' })), count: 30, level: 'a1' },
      })
    );
    const input = await startRun(page, '/play/typing/dda/play?style=practice');
    await input.fill('milk');
    await input.press('Enter');
    const points = await page.locator('.gain').evaluate((el) => ({ top: parseFloat(el.style.top), left: parseFloat(el.style.left) }));
    const word = (await page.locator('p.word').boundingBox())!;
    expect(points.top).toBeLessThan(word.y);
    expect(points.left).toBeGreaterThan(word.x + word.width / 2);
  });

  test('a dying fire warns with a red edge', async ({ page }) => {
    await serveWord(page, 'kitchen');
    await startRun(page, '/play/typing/dda/play?style=challenge');
    await expect(page.getByTestId('danger-edge')).toHaveCount(0);
    await expect(page.getByTestId('danger-edge')).toBeVisible({ timeout: 30000 });
  });

  test('beating the best score is announced during the run and on the results', async ({ page }) => {
    await page.route('**/api/rivals**', (route) => route.fulfill({ json: { rivals: [] } })); // first place would take over the banner
    await serveWord(page, 'kitchen');
    const input = await startRun(page, '/play/typing/dda/play?style=practice');
    const answer = async (score: string) => {
      await input.fill('kitchen');
      await input.press('Enter');
      await expect(page.getByTestId('score-gain')).toHaveText('+1');
      await expect(page.locator('[data-score]')).toHaveText(score);
    };
    const end = () => page.getByRole('button', { name: 'จบเกม' }).click();
    await answer('1');
    await end();
    await expect(page.getByText('สถิติใหม่!')).toHaveCount(0); // nothing to beat yet
    await page.getByTestId('restart-game').click({ timeout: 10000 });
    await expect(input).toBeEnabled({ timeout: 15000 });
    await expect(page.getByText('ดีที่สุด 1', { exact: true })).toBeVisible();
    await answer('1');
    await answer('2');
    await expect(page.getByText('ทำลายสถิติแล้ว!')).toBeAttached();
    // The ball lands on the score and leaves the tag behind
    await expect(page.getByTestId('record-tag')).toBeVisible({ timeout: 6000 });
    await expect(page.getByText('ดีที่สุด 2', { exact: true })).toBeHidden();
    await end();
    await expect(page.getByText('สถิติใหม่!')).toBeVisible({ timeout: 10000 });
  });

  test('a run has an end button instead of back, and ending it shows the results', async ({ page }) => {
    await serveWord(page, 'kitchen');
    await startRun(page, '/play/echo/dda/play?style=practice');
    const back = page.getByRole('button', { name: 'Back', exact: true });
    await expect(back).toHaveCount(0);
    await page.getByRole('button', { name: 'จบเกม' }).click();
    await expect(page.getByRole('heading', { name: 'Game Complete!' })).toBeVisible();
    await expect(page.getByTestId('restart-game')).toBeVisible({ timeout: 10000 });
    await back.click();
    await expect(page).toHaveURL(/\/play$/, { timeout: 15000 });
    await back.click();
    await expect(page).toHaveURL(new URL('/', page.url()).href, { timeout: 15000 });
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
          await openRun(page, `/play/${mode}/dda/play?style=challenge`);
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
