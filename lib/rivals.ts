export interface Rival {
  name: string;
  score: number;
}

/** Where a run stands against other players' best scores, which arrive highest first. */
export function chase(rivals: Rival[], score: number) {
  // Players still ahead. A tie is not a pass, so it counts them too
  const ahead = rivals.filter((rival) => rival.score >= score).length;
  const next: Rival | undefined = rivals[ahead - 1];
  const floor = rivals[ahead]?.score ?? 0;
  return {
    ahead,
    next,
    toGo: next ? next.score - score + 1 : 0,
    progress: next && next.score > floor ? Math.max(0, score - floor) / (next.score - floor) : 1,
  };
}
