/* eslint-disable @typescript-eslint/no-explicit-any */
import { GET, POST } from '@/app/api/progress/route';
import { getServerSession } from 'next-auth/next';
import { supabase } from '@/lib/supabase';

jest.mock('next/server', () => ({
  NextResponse: { json: (body: unknown, init?: { status?: number }) => ({ status: init?.status ?? 200, json: async () => body }) },
}));

jest.mock('next-auth/next', () => ({ getServerSession: jest.fn() }));
jest.mock('@/lib/auth', () => ({ authOptions: {} }));
jest.mock('@/lib/supabase', () => ({ supabase: { from: jest.fn() } }));

const session = getServerSession as jest.Mock;
const table: any = {};
table.select = table.eq = () => table;
table.maybeSingle = jest.fn();
table.upsert = jest.fn(async () => ({ error: null }));
const get = () => GET({ url: 'http://x/api/progress?mode=echo&style=challenge' } as any);
const post = (body: unknown) => POST({ json: async () => body } as any);

describe('/api/progress', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    session.mockResolvedValue({ user: { id: 'u1' } });
    table.maybeSingle.mockResolvedValue({ data: { level: 3 }, error: null });
    (supabase.from as jest.Mock).mockReturnValue(table);
  });

  it('turns away visitors who are not signed in', async () => {
    session.mockResolvedValue(null);
    expect((await get()).status).toBe(401);
    expect((await post({ mode: 'echo', style: 'challenge', level: 4 })).status).toBe(401);
    expect(table.upsert).not.toHaveBeenCalled();
  });

  it('returns the saved station, or the first one when nothing is saved', async () => {
    expect(await (await get()).json()).toEqual({ level: 3 });
    table.maybeSingle.mockResolvedValue({ data: null, error: null });
    expect(await (await get()).json()).toEqual({ level: 1 });
  });

  it('moves progress forward only, under the signed-in account', async () => {
    await post({ mode: 'echo', style: 'challenge', level: 2, user_id: 'someone-else' });
    expect(table.upsert).not.toHaveBeenCalled();
    await post({ mode: 'echo', style: 'challenge', level: 4, user_id: 'someone-else' });
    expect(table.upsert).toHaveBeenCalledWith(
      { user_id: 'u1', game_mode: 'echo', game_style: 'challenge', level: 4 },
      { onConflict: 'user_id,game_mode,game_style' },
    );
  });

  it('rejects values outside the game', async () => {
    for (const body of [null, { mode: 'x', style: 'challenge', level: 2 }, { mode: 'echo', style: 'challenge', level: 7 }, { mode: 'echo', style: 'challenge', level: '4' }]) {
      expect((await post(body)).status).toBe(400);
    }
  });
});
