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

/** For each letter of `word`, whether `typed` got it wrong or left it out, allowing for shifted letters. */
export function missedLetters(word: string, typed: string): boolean[] {
  const a = [...word.toLowerCase()];
  const b = [...typed.toLowerCase()];
  // common[i][j]: length of the longest run of letters shared, in order, by a from i and b from j
  const common = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      common[i][j] = a[i] === b[j] ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1]);

  let j = 0;
  return a.map((char, i) => {
    while (j < b.length && b[j] !== char && common[i][j + 1] === common[i][j]) j++;
    if (b[j] !== char) return true;
    j++;
    return false;
  });
}

/** Words per minute so far. Counts at least 5 seconds so the first word does not read as 200 WPM. */
export function liveWpm(words: number, startedAt: Date | null, now: number): number {
  if (!startedAt) return 0;
  return Math.round(words / (Math.max(5_000, now - startedAt.getTime()) / 60_000));
}

/** Keystrokes that take `from` to the finished title, slipping into `typo` and fixing it on the way. */
export function titleFrames(title: string, from: string, typo?: string): { text: string; wait: number }[] {
  const frames: { text: string; wait: number }[] = [];
  let text = from;
  const erase = (to: number) => {
    while (text.length > to) frames.push({ text: (text = text.slice(0, -1)), wait: 70 });
  };
  const type = (word: string) => {
    while (text.length < word.length) frames.push({ text: (text = word.slice(0, text.length + 1)), wait: 130 });
  };

  if (from) {
    erase(4); // back to "Echo"
    frames[0].wait = 3000; // rest on the finished name
  }
  if (typo) {
    const slip = [...typo].findIndex((char, i) => char !== title[i]);
    type(typo);
    const typedTypo = frames.length;
    erase(slip);
    frames[typedTypo].wait = 600; // notice the slip
  }
  type(title);
  return frames;
}
