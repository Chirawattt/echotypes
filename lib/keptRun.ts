/** A guest's finished run, held in this tab while they sign in, so the results can come back and be saved. */
import { signIn } from 'next-auth/react';
import type { GameScoreData } from '@/lib/database';
import type { useGameStore } from '@/lib/stores/gameStore';

export interface KeptRun {
    /** The play page to come back to, marked with ?resume=1. */
    path: string;
    /** Sent to the scores API already, so a reload cannot save it twice. */
    sent: boolean;
    save: GameScoreData;
    view: {
        modeId: string;
        gameStyle?: 'practice' | 'challenge';
        totalChallengeScore?: number;
        sessionBestStreak?: number;
        bestWpmAllStyles?: number;
        bestStreakAllStyles?: number;
        timeSpent?: { minutes: number; seconds: number };
        beatenBest?: number | null;
    };
    store: Pick<ReturnType<typeof useGameStore.getState>, 'wpm' | 'score' | 'correctCount' | 'highScore' | 'incorrectWords' | 'modeStats'>;
}

const KEY = 'echotypes-kept-run';

// Storage can be blocked; the run is then simply not kept
export const readKeptRun = (): KeptRun | null => {
    try {
        return JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    } catch {
        return null;
    }
};

export const writeKeptRun = (run: KeptRun) => {
    try {
        sessionStorage.setItem(KEY, JSON.stringify(run));
    } catch {}
};

export const clearKeptRun = () => {
    try {
        sessionStorage.removeItem(KEY);
    } catch {}
};

/** Signs in and comes back to the kept results. */
export const signInBackTo = (path: string) => {
    // So Back from Google lands on these results too. Passing the router's own state stops Next re-rendering now
    window.history.replaceState(window.history.state, '', path);
    return signIn('google', { callbackUrl: path });
};
