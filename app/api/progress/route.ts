import { supabase } from '@/lib/supabase';
import { getServerSession } from 'next-auth/next';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import type { Session } from 'next-auth';

const userId = async () => ((await getServerSession(authOptions)) as Session | null)?.user?.id;

const isRun = (mode: unknown, style: unknown) =>
  ['echo', 'memory', 'typing'].includes(mode as string) && ['practice', 'challenge'].includes(style as string);

const savedLevel = async (id: string, mode: string, style: string): Promise<number> => {
  const { data, error } = await supabase
    .from('ReachedLevels')
    .select('level')
    .eq('user_id', id)
    .eq('game_mode', mode)
    .eq('game_style', style)
    .maybeSingle();
  if (error) throw error;
  return data?.level ?? 1;
};

export async function GET(req: NextRequest) {
  try {
    const id = await userId();
    if (!id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const mode = searchParams.get('mode');
    const style = searchParams.get('style');
    if (!isRun(mode, style)) return NextResponse.json({ error: 'Invalid game mode or style' }, { status: 400 });

    return NextResponse.json({ level: await savedLevel(id, mode!, style!) });
  } catch (error) {
    console.error('Error reading progress:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const id = await userId();
    if (!id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { mode, style, level } = (await req.json().catch(() => null)) ?? {};
    if (!isRun(mode, style) || !Number.isInteger(level) || level < 1 || level > 6) {
      return NextResponse.json({ error: 'Invalid progress' }, { status: 400 });
    }

    // Progress only moves forward
    if (level > (await savedLevel(id, mode, style))) {
      const { error } = await supabase
        .from('ReachedLevels')
        .upsert({ user_id: id, game_mode: mode, game_style: style, level }, { onConflict: 'user_id,game_mode,game_style' });
      if (error) throw error;
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error saving progress:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
