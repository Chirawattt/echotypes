/**
 * Plays the recorded pronunciation of a word from public/words.
 * Words without a recording fall back to the browser's own voice.
 */

import { useSettingsStore } from '@/lib/stores/settingsStore';

let context: AudioContext | null = null;
let source: AudioBufferSourceNode | null = null;
let playId = 0;
const buffers = new Map<string, Promise<AudioBuffer | null>>();

export const wordAudioUrl = (word: string) => `/words/${word.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.mp3`;

/** The one audio context, shared with the sound effects. */
export const audioContext = () => {
    if (!context && typeof window !== 'undefined' && window.AudioContext) {
        context = new AudioContext();
        // Without this an iPhone on silent plays nothing (Safari 17+)
        const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
        if (audioSession) audioSession.type = 'playback';
    }
    return context;
};

/** Browsers only allow sound after a tap or key press, so call this from one. */
export const unlockWordAudio = () => {
    const ctx = audioContext();
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
};

const load = (word: string) => {
    const url = wordAudioUrl(word);
    let buffer = buffers.get(url);
    if (!buffer) {
        const ctx = audioContext();
        buffer = !ctx ? Promise.resolve(null) : fetch(url, { signal: AbortSignal.timeout(5000) })
            .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error(`${res.status} ${url}`))))
            .then((data) => ctx.decodeAudioData(data))
            .catch((error) => {
                console.warn('Word recording not available:', error);
                buffers.delete(url); // try again next time
                return null;
            });
        buffers.set(url, buffer);
        // Only the current and upcoming words matter
        if (buffers.size > 8) buffers.delete(buffers.keys().next().value!);
    }
    return buffer;
};

export const preloadWord = (word?: string) => {
    if (word) void load(word);
};

export const stopWord = () => {
    playId++;
    source?.stop();
    source = null;
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
};

const speakWithBrowser = (word: string, done: () => void) => {
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return done();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = 'en-US';
    utterance.rate = 0.8;
    utterance.volume = useSettingsStore.getState().voice;
    utterance.onend = done;
    utterance.onerror = done;
    window.speechSynthesis.speak(utterance);
    setTimeout(done, 5000); // some browsers never report the end
};

/** onDone runs once when the word was heard or could not be played, and never if another word replaced it. */
export const playWord = async (word: string, onDone?: () => void) => {
    stopWord();
    unlockWordAudio(); // before the first await, while a tap still counts
    const id = playId;
    let finished = false;
    const done = () => {
        if (finished || id !== playId) return;
        finished = true;
        onDone?.();
    };

    const buffer = await load(word);
    if (id !== playId) return;
    if (!buffer || !context) return speakWithBrowser(word, done);

    source = context.createBufferSource();
    source.buffer = buffer;
    const gain = context.createGain();
    gain.gain.value = useSettingsStore.getState().voice;
    source.connect(gain).connect(context.destination);
    source.onended = done;
    source.start(); // while the audio is still locked this waits for the first tap
};
