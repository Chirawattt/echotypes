import { chase, rankStanding, RIVAL_LIMIT } from '@/lib/rivals';

const rivals = [1850, 1200, 640].map((score) => ({ name: String(score), score }));

describe('chasing the other players', () => {
  it('aims at the lowest score still not beaten', () => {
    expect(chase(rivals, 880)).toEqual({ ahead: 2, next: rivals[1], toGo: 321, progress: (880 - 640) / (1200 - 640) });
  });

  it('does not count a tie as passing', () => {
    expect(chase(rivals, 1200)).toMatchObject({ ahead: 2, toGo: 1 });
    expect(chase(rivals, 1201)).toMatchObject({ ahead: 1, next: rivals[0] });
  });

  it('has nobody left to aim at once every score is beaten', () => {
    expect(chase(rivals, 1900)).toEqual({ ahead: 0, next: undefined, toGo: 0, progress: 1 });
  });
});

describe('where a finished run stands on the board', () => {
  it('climbs from the old best to the new one', () => {
    expect(rankStanding(rivals, 1300, 700)).toEqual({ best: 1300, from: 2, to: 1, isNew: true, beyond: false, outside: false });
  });

  it('stays at the old best when the run did not beat it', () => {
    expect(rankStanding(rivals, 500, 1300)).toMatchObject({ best: 1300, from: 1, to: 1, isNew: false });
  });

  it('starts from the bottom with no best yet', () => {
    expect(rankStanding(rivals, 700, 0)).toMatchObject({ from: 3, to: 2 });
  });

  it('does not count a tie as passing', () => {
    expect(rankStanding(rivals, 1200, 0)).toMatchObject({ to: 2 });
  });

  it('has nothing to say without players or a score', () => {
    expect(rankStanding([], 900, 0)).toBeNull();
    expect(rankStanding(rivals, 0, 0)).toBeNull();
  });

  it('knows when a rank is past the players it fetched', () => {
    const crowd = Array.from({ length: RIVAL_LIMIT }, (_, i) => ({ name: String(i), score: 1000 - i }));
    expect(rankStanding(crowd, 950, 10)).toMatchObject({ beyond: true, outside: false, to: 51 });
    expect(rankStanding(crowd, 20, 10)).toMatchObject({ outside: true });
  });
});
