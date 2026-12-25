import { calculateViewTime } from '@/lib/memoryModeConfig';

describe('memory viewing time', () => {
  it('gives longer words longer, and less per letter at higher levels', () => {
    expect([3, 5, 8].map((n) => calculateViewTime(1, 'a'.repeat(n)))).toEqual([0.8, 1.1, 1.5]);
    expect(calculateViewTime(3, 'a'.repeat(6))).toBe(1);
    expect([6, 8, 11].map((n) => calculateViewTime(6, 'a'.repeat(n)))).toEqual([0.8, 1, 1.2]);
  });

  it('treats an unknown level as A1', () => {
    expect(calculateViewTime(0, 'kitchen')).toBe(calculateViewTime(1, 'kitchen'));
  });
});
