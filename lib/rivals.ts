export interface Rival {
  name: string;
  score: number;
}

/** How many of the other players' scores are fetched. */
export const RIVAL_LIMIT = 100;

// Players still ahead. A tie is not a pass, so it counts them too
const countAhead = (rivals: Rival[], score: number) => rivals.filter((rival) => rival.score >= score).length;

/** Where a run stands against other players' best scores, which arrive highest first. */
export function chase(rivals: Rival[], score: number) {
  const ahead = countAhead(rivals, score);
  const next: Rival | undefined = rivals[ahead - 1];
  const floor = rivals[ahead]?.score ?? 0;
  return {
    ahead,
    next,
    toGo: next ? next.score - score + 1 : 0,
    progress: next && next.score > floor ? Math.max(0, score - floor) / (next.score - floor) : 1,
  };
}

/** The rank a finished run leaves its player at, and the one they came from (both count the players ahead). */
export function rankStanding(rivals: Rival[], score: number, previousBest: number) {
  const best = Math.max(score, previousBest);
  if (!rivals.length || best <= 0) return null;
  const isNew = score > previousBest;
  const to = countAhead(rivals, best);
  // With no best yet the climb starts under everyone
  const from = !isNew ? to : previousBest > 0 ? countAhead(rivals, previousBest) : rivals.length;
  // Behind every player fetched, the real rank is not known
  return { best, from, to, isNew, beyond: from >= RIVAL_LIMIT, outside: to >= RIVAL_LIMIT };
}

export type Standing = NonNullable<ReturnType<typeof rankStanding>>;

/** What it takes to be next, for a player with `ahead` others in front. */
export const nextAim = (rivals: Rival[], ahead: number) =>
  ahead ? `ได้ ${(rivals[ahead - 1].score + 1).toLocaleString('en-US')} จะแซง ${rivals[ahead - 1].name}` : 'ไม่มีใครอยู่เหนือคุณ';
