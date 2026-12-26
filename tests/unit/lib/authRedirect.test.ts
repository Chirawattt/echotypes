import { authOptions } from '@/lib/auth';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('next-auth/providers/google', () => () => ({}));

const base = 'https://echotypes.example';
const redirect = (url: string): Promise<string> => authOptions.callbacks.redirect({ url, baseUrl: base });

describe('where a sign-in lands', () => {
  it('goes back to the results a guest wants saved', async () => {
    const results = '/play/typing/dda/play?style=challenge&resume=1';
    await expect(redirect(results)).resolves.toBe(base + results);
    await expect(redirect(base + results)).resolves.toBe(base + results);
  });

  it('goes home for everything else', async () => {
    for (const url of [
      `${base}/auth/signin`,
      `${base}/play/typing/dda/play?style=challenge`,
      `${base}/profile?resume=1`,
      'https://elsewhere.example/play/x?resume=1',
      '//elsewhere.example/play/x?resume=1',
      'http://[',
    ]) {
      await expect(redirect(url)).resolves.toBe(base);
    }
    await expect(redirect(base)).resolves.toMatch(`${base}?loginTimestamp=`);
  });
});
