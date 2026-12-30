import { getServerSession } from 'next-auth/next';
import { NextRequest, NextResponse } from 'next/server';
import type { Session } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { RIVAL_LIMIT } from '@/lib/rivals';

/** Other players' best scores in one mode and style, highest first, for the card shown during a run. */
export async function GET(req: NextRequest) {
  const params = new URL(req.url).searchParams;
  const gameMode = params.get('gameMode') ?? '';
  const gameStyle = params.get('gameStyle') ?? '';
  if (!['echo', 'memory', 'typing'].includes(gameMode) || !['practice', 'challenge'].includes(gameStyle)) {
    return NextResponse.json({ error: 'Invalid game mode or style' }, { status: 400 });
  }

  try {
    const session = await getServerSession(authOptions) as Session | null;
    // The same numbers the leaderboard ranks by. No pictures: players have not agreed to show theirs
    const field = gameStyle === 'challenge' ? 'challenge_total_score' : 'score';
    let query = supabase
      .from('GameScores')
      .select(`${field}, Users:user_id(name)`)
      .eq('game_mode', gameMode)
      .eq('game_style', gameStyle)
      .gt(field, 0);
    if (session?.user?.id) query = query.neq('user_id', session.user.id);
    // shortcut: only the top 100, so someone far below aims at #100 first; page it when there are more players
    const { data, error } = await query.order(field, { ascending: false }).limit(RIVAL_LIMIT);
    if (error) throw error;

    const rows = data as unknown as (Record<string, number> & { Users: { name: string | null } | null })[];
    return NextResponse.json({
      rivals: rows.map((row) => ({
        name: row.Users?.name || 'Anonymous',
        score: row[field],
      })),
    });
  } catch (error) {
    console.error('Error fetching rivals:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
