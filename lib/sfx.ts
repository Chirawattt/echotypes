/** 8-bit sound effects made in the browser: no files to load. */
import { useSettingsStore } from '@/lib/stores/settingsStore';
import { audioContext } from '@/lib/wordAudio';

/** Pitch in Hz, start and length in seconds, wave, loudness, and a pitch to slide to. */
type Note = [hz: number, at: number, length: number, wave?: OscillatorType, gain?: number, slideTo?: number];

const run = (notes: number[], step: number, length: number, wave?: OscillatorType, gain?: number): Note[] =>
    notes.map((hz, i) => [hz, i * step, length, wave, gain]);

export const SFX = {
    pass: run([523, 784, 1047], 0.08, 0.16),
    first: [
        ...run([392, 523, 659, 784, 1047, 1319], 0.09, 0.18),
        ...[1047, 1319, 1568].map((hz): Note => [hz, 0.6, 1.1, 'square', 0.06]),
        [262, 0.6, 1.1, 'triangle', 0.25],
    ] as Note[],
    record: [[988, 0, 0.1], [1319, 0.1, 0.55], [2637, 0.1, 0.4, 'triangle', 0.1]] as Note[],
    /** One heartbeat, repeated each second while the run is close to ending. */
    heartbeat: [[110, 0, 0.12, 'triangle', 0.55, 60], [95, 0.18, 0.14, 'triangle', 0.4, 50]] as Note[],
    /** Falling notes, for dropping a level: the opposite of a fanfare. */
    drop: [...run([523, 415, 330], 0.1, 0.11, 'square', 0.09), [247, 0.3, 0.3, 'square', 0.09]] as Note[],
    streak: run([659, 831, 988, 1319], 0.055, 0.12, 'square', 0.09),
    /** Wheels screeching and a thud, when a streak is lost. */
    brake: [[1900, 0, 0.55, 'sawtooth', 0.07, 700], [2050, 0, 0.55, 'sawtooth', 0.05, 760], [90, 0.45, 0.25, 'square', 0.18, 45]] as Note[],
    /** Ticks while the results count up, then a ding as they arrive. */
    tally: [
        ...run(Array.from({ length: 16 }, (_, i) => 600 + i * 45), 0.065, 0.035, 'square', 0.06),
        [1568, 1.1, 0.35, 'triangle', 0.22],
    ] as Note[],
};

const playing = new Set<OscillatorNode>();

export function playSfx(name: keyof typeof SFX) {
    const { effects } = useSettingsStore.getState();
    const context = effects > 0 ? audioContext() : null;
    if (!context) return;
    if (context.state !== 'running') context.resume().catch(() => {});

    for (const [hz, at, length, wave = 'square', gain = 0.12, slideTo] of SFX[name]) {
        const start = context.currentTime + 0.03 + at;
        const tone = context.createOscillator();
        const level = context.createGain();
        tone.type = wave;
        tone.frequency.setValueAtTime(hz, start);
        if (slideTo) tone.frequency.exponentialRampToValueAtTime(slideTo, start + length);
        level.gain.setValueAtTime(0.0001, start);
        level.gain.linearRampToValueAtTime(gain * effects, start + 0.006);
        level.gain.exponentialRampToValueAtTime(0.0001, start + length);
        tone.connect(level).connect(context.destination);
        tone.onended = () => playing.delete(tone);
        playing.add(tone);
        tone.start(start);
        tone.stop(start + length + 0.02);
    }
}

export function stopSfx() {
    playing.forEach((tone) => tone.stop());
    playing.clear();
}

/** Which sound wins when one answer earns several: the higher rank. */
export const RANK = { correct: 0, streak: 1, pass: 2, record: 3, first: 4 };
let pending: { rank: number; play: () => void } | null = null;

/** One answer, one sound: what is asked for within the same moment plays only its highest rank. */
export function cue(rank: number, play: () => void) {
    if (!pending) {
        setTimeout(() => {
            const winner = pending;
            pending = null;
            winner?.play();
        }, 40);
    }
    if (!pending || rank > pending.rank) pending = { rank, play };
}
