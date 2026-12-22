import { letterStates, liveWpm } from '@/lib/letters';

const states = (word: string, typed: string) => letterStates(word, typed).map((l) => l.state);

describe('letterStates', () => {
  it('marks typed letters right or wrong and leaves the rest to do', () => {
    expect(states('cat', '')).toEqual(['todo', 'todo', 'todo']);
    expect(states('cat', 'cx')).toEqual(['ok', 'bad', 'todo']);
  });

  it('shows what the player typed, ignoring case like the answer check does', () => {
    expect(letterStates('cat', 'Cx').map((l) => l.char).join('')).toBe('Cxt');
    expect(states('Cat', 'cAT')).toEqual(['ok', 'ok', 'ok']);
  });

  it('keeps letters typed past the end visible and wrong', () => {
    expect(states('cat', 'cats')).toEqual(['ok', 'ok', 'ok', 'bad']);
  });
});

describe('liveWpm', () => {
  const start = new Date('2026-01-01T00:00:00Z');
  it('is words per elapsed minute', () => {
    expect(liveWpm(10, start, start.getTime() + 60_000)).toBe(10);
    expect(liveWpm(10, start, start.getTime() + 30_000)).toBe(20);
  });
  it('is 0 before the run starts and does not spike in the first seconds', () => {
    expect(liveWpm(0, null, start.getTime())).toBe(0);
    expect(liveWpm(1, start, start.getTime())).toBe(12);
  });
});
