/** How worked up the run is, 0..3, from the answers in a row: 5, 10 and 20 start the next step. */
export const streakTier = (streak: number): 0 | 1 | 2 | 3 => (streak >= 20 ? 3 : streak >= 10 ? 2 : streak >= 5 ? 1 : 0);
