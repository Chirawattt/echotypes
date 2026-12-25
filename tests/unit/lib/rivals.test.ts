import { chase } from '@/lib/rivals';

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
