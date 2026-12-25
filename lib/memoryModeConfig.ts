/** Practice shows every word this long. */
export const PRACTICE_VIEW_SECONDS = 2;

// Milliseconds each letter adds to the time a word stays on screen, A1 to C2.
const MS_PER_LETTER = [140, 120, 108, 95, 82, 70];

/** How long memory challenge shows a word: longer words longer, less per letter at higher levels. */
export const calculateViewTime = (level: number, word: string): number => {
    const perLetter = MS_PER_LETTER[level - 1] ?? MS_PER_LETTER[0];
    // In milliseconds so 1.15 rounds up to 1.2 instead of down to a float's 1.1499
    return Math.round((400 + perLetter * word.length) / 100) / 10;
};
