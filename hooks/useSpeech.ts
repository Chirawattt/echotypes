import { useCallback, useState } from 'react';
import { playWord, stopWord } from '@/lib/wordAudio';

export function useSpeech() {
    // Goes up by one each time a word has been heard to the end (or could not be played)
    const [spokenCount, setSpokenCount] = useState(0);

    const speak = useCallback((text: string) => {
        if (!text?.trim()) return;
        // E2E instrumentation: mark that speak was invoked
        (window as Window & { __ECHO_SPOKEN__?: boolean }).__ECHO_SPOKEN__ = true;
        void playWord(text, () => setSpokenCount((count) => count + 1));
    }, []);

    return { spokenCount, speak, cancelSpeech: stopWord };
}
