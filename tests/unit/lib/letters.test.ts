import { letterStates, liveWpm, titleFrames, missedLetters } from '@/lib/letters';
import { thaiWordType } from '@/lib/wordType';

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

describe('titleFrames', () => {
  const texts = (from: string, typo?: string) => titleFrames('EchoTypes', from, typo).map((f) => f.text);

  it('types the name one key at a time', () => {
    expect(texts('')).toEqual(['E', 'Ec', 'Ech', 'Echo', 'EchoT', 'EchoTy', 'EchoTyp', 'EchoType', 'EchoTypes']);
  });

  it('fixes a slip by deleting only back to the first wrong letter', () => {
    expect(texts('', 'EchoTyeps').slice(4)).toEqual([
      'EchoT', 'EchoTy', 'EchoTye', 'EchoTyep', 'EchoTyeps', 'EchoTyep', 'EchoTye', 'EchoTy', 'EchoTyp', 'EchoType', 'EchoTypes',
    ]);
  });

  it('rests on the finished name, then keeps "Echo" while retyping', () => {
    const frames = titleFrames('EchoTypes', 'EchoTypes', 'EchoTypos');
    expect(frames[0]).toEqual({ text: 'EchoType', wait: 3000 });
    expect(frames.every((f) => f.text.startsWith('Echo'))).toBe(true);
    expect(frames.at(-1)?.text).toBe('EchoTypes');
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

describe('missedLetters', () => {
  const marked = (word: string, typed: string) => [...word].map((c, i) => (missedLetters(word, typed)[i] ? `[${c}]` : c)).join('');

  it.each([
    ['umbrella', 'umbrela', /^umbre(\[l\]l|l\[l\])a$/],
    ['umbrella', 'umbrilla', /^umbr\[e\]lla$/],
    ['garden', 'arden', /^\[g\]arden$/],
    ['garden', 'gardennn', /^garden$/],
    ['garden', 'GARDE', /^garde\[n\]$/],
    ['receive', 'recieve', /^rec(\[e\]i|e\[i\])ve$|^rec\[e\]i\[?e?\]?ve$/],
    ['cat', '', /^\[c\]\[a\]\[t\]$/],
  ])('%s typed as %s', (word, typed, expected) => {
    expect(marked(word, typed)).toMatch(expected);
  });
});

describe('thaiWordType', () => {
  it.each([
    ['n.', 'คำนาม (n.)'],
    ['n.,adj.', 'คำนาม (n.), คำคุณศัพท์ (adj.)'],
    ['det./pron., adv.', 'คำกำหนดนาม (det.), คำสรรพนาม (pron.), คำกริยาวิเศษณ์ (adv.)'],
    ['modal v.', 'กริยาช่วย (modal v.)'],
    ['phrase', 'phrase'],
    ['', ''],
  ])('%s', (type, expected) => expect(thaiWordType(type)).toBe(expected));
});
