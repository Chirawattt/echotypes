import { streakTier } from '@/lib/streak';

it('steps up at 5, 10 and 20 answers in a row', () => {
    expect([0, 4, 5, 9, 10, 19, 20, 99].map(streakTier)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
});
