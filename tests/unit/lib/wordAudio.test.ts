import { existsSync, readFileSync, statSync } from 'fs';
import path from 'path';

type Audio = typeof import('@/lib/wordAudio');
const root = path.resolve(__dirname, '../../..');

describe('wordAudio', () => {
  let audio: Audio;
  let sources: { onended?: () => void; start: jest.Mock; stop: jest.Mock }[];
  let gains: { gain: { value: number } }[];
  let speak: jest.Mock;
  const flush = async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); };

  beforeEach(() => {
    jest.resetModules();
    jest.useFakeTimers();
    sources = [];
    gains = [];
    speak = jest.fn();
    Object.assign(window, {
      AudioContext: jest.fn(() => ({
        state: 'running',
        decodeAudioData: async () => ({}),
        createGain: () => { const gain = { gain: { value: 1 }, connect: jest.fn() }; gains.push(gain); return gain; },
        createBufferSource: () => {
          const source = { connect: jest.fn((node) => node), start: jest.fn(), stop: jest.fn() };
          sources.push(source);
          return source;
        },
      })),
      SpeechSynthesisUtterance: jest.fn(),
      speechSynthesis: { speak, cancel: jest.fn() },
    });
    AbortSignal.timeout ??= () => new AbortController().signal;
    global.fetch = jest.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) })) as unknown as typeof fetch;
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    audio = jest.requireActual('@/lib/wordAudio');
  });
  afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks(); });

  it('plays at the volume from the settings, and still reports the end when it is off', async () => {
    const { useSettingsStore } = jest.requireActual('@/lib/stores/settingsStore');
    const done = jest.fn();
    useSettingsStore.getState().set({ voice: 0 });
    void audio.playWord('kitchen', done);
    await flush();
    expect(gains[0].gain.value).toBe(0);
    sources[0].onended?.();
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('plays the recording and reports the end once', async () => {
    const done = jest.fn();
    void audio.playWord('ice cream', done);
    await flush();
    expect(fetch).toHaveBeenCalledWith('/words/ice-cream.mp3', expect.anything());
    expect(sources[0].start).toHaveBeenCalled();
    expect(done).not.toHaveBeenCalled();
    sources[0].onended!();
    sources[0].onended!();
    expect(done).toHaveBeenCalledTimes(1);
    expect(speak).not.toHaveBeenCalled();
  });

  it('never reports the end of a word that was replaced', async () => {
    const first = jest.fn();
    void audio.playWord('one', first);
    await flush();
    void audio.playWord('two');
    await flush();
    sources[0].onended!();
    expect(sources[0].stop).toHaveBeenCalled();
    expect(first).not.toHaveBeenCalled();
  });

  it('falls back to the browser voice and never leaves the player waiting', async () => {
    global.fetch = jest.fn(async () => ({ ok: false, status: 404 })) as unknown as typeof fetch;
    const done = jest.fn();
    void audio.playWord('newword', done);
    await flush();
    expect(speak).toHaveBeenCalled();
    jest.advanceTimersByTime(5000);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('has a recording for every word in the database', () => {
    const sql = readFileSync(path.join(root, 'database/words.sql'), 'utf8');
    const words = [...sql.matchAll(/^\('((?:[^']|'')*)'/gm)].map((m) => m[1].replace(/''/g, "'"));
    expect(words.length).toBeGreaterThan(5000);
    const missing = words.filter((word) => {
      const file = path.join(root, 'public', audio.wordAudioUrl(word));
      return !existsSync(file) || statSync(file).size < 1000;
    });
    expect(missing).toEqual([]);
  });
});
