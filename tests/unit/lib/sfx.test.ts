import { cue, RANK } from '@/lib/sfx';

describe('one answer, one sound', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('plays only the highest-ranked of the sounds asked for together', () => {
    const [correct, pass, streak] = [jest.fn(), jest.fn(), jest.fn()];
    cue(RANK.correct, correct);
    cue(RANK.pass, pass);
    cue(RANK.streak, streak);
    jest.runAllTimers();
    expect(pass).toHaveBeenCalledTimes(1);
    expect(correct).not.toHaveBeenCalled();
    expect(streak).not.toHaveBeenCalled();
  });

  it('starts over for the next answer', () => {
    const [first, correct] = [jest.fn(), jest.fn()];
    cue(RANK.first, first);
    jest.runAllTimers();
    cue(RANK.correct, correct);
    jest.runAllTimers();
    expect(correct).toHaveBeenCalledTimes(1);
  });
});
