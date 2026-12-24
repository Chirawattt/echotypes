/* eslint-disable @typescript-eslint/no-explicit-any */
import { GET } from '@/app/api/rivals/route';
import { getServerSession } from 'next-auth/next';
import { supabase } from '@/lib/supabase';

jest.mock('next/server', () => ({
  NextResponse: { json: (body: unknown, init?: { status?: number }) => ({ status: init?.status ?? 200, json: async () => body }) },
}));

jest.mock('next-auth/next', () => ({ getServerSession: jest.fn() }));
jest.mock('@/lib/auth', () => ({ authOptions: {} }));
jest.mock('@/lib/supabase', () => ({ supabase: { from: jest.fn() } }));

const session = getServerSession as jest.Mock;
const rows = [{ challenge_total_score: 900, Users: { name: 'มะลิ', image: 'https://lh3.googleusercontent.com/a' } }];
const query: any = { then: (done: any) => done({ data: rows, error: null }) };
for (const step of ['select', 'eq', 'neq', 'gt', 'order', 'limit']) query[step] = jest.fn(() => query);
const get = (params = 'gameMode=echo&gameStyle=challenge') => GET({ url: `http://x/api/rivals?${params}` } as any);

describe('/api/rivals', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (supabase.from as jest.Mock).mockReturnValue(query);
  });

  it('sends names and scores only, never pictures', async () => {
    session.mockResolvedValue({ user: { id: 'u1' } });
    expect(await (await get()).json()).toEqual({ rivals: [{ name: 'มะลิ', score: 900 }] });
    expect(query.select).toHaveBeenCalledWith('challenge_total_score, Users:user_id(name)');
  });

  it('leaves the signed-in player out of their own chase', async () => {
    session.mockResolvedValue(null);
    await get();
    expect(query.neq).not.toHaveBeenCalled();
    session.mockResolvedValue({ user: { id: 'u1' } });
    await get();
    expect(query.neq).toHaveBeenCalledWith('user_id', 'u1');
  });

  it('rejects values outside the game', async () => {
    expect((await get('gameMode=x&gameStyle=challenge')).status).toBe(400);
    expect((await get('gameMode=echo')).status).toBe(400);
  });
});
