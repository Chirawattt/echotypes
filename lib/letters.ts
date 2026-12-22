export interface Letter {
  char: string;
  state: 'todo' | 'ok' | 'bad';
}

/** The word as it should be drawn while the player types over it. */
export function letterStates(word: string, typed: string): Letter[] {
  return Array.from({ length: Math.max(word.length, typed.length) }, (_, i) => {
    const t = typed[i];
    if (t === undefined) return { char: word[i], state: 'todo' };
    return { char: t, state: t.toLowerCase() === word[i]?.toLowerCase() ? 'ok' : 'bad' };
  });
}

/** Words per minute so far. Counts at least 5 seconds so the first word does not read as 200 WPM. */
export function liveWpm(words: number, startedAt: Date | null, now: number): number {
  if (!startedAt) return 0;
  return Math.round(words / (Math.max(5_000, now - startedAt.getTime()) / 60_000));
}
