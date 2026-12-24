import { useRef, useCallback, useEffect } from 'react';
import { useSettingsStore } from '@/lib/stores/settingsStore';
import { registerAudioRef, unregisterAudioRef } from '@/lib/cleanup';

export function useAudio() {
    // Audio refs
    const keypressAudioRef = useRef<HTMLAudioElement | null>(null);
    const correctAudioRef = useRef<HTMLAudioElement | null>(null);
    const levelUpAudioRef = useRef<HTMLAudioElement | null>(null);
    const incorrectAudioRef = useRef<HTMLAudioElement | null>(null);
    const completedAudioRef = useRef<HTMLAudioElement | null>(null);
    const countdownAudioRef = useRef<HTMLAudioElement | null>(null);

    // Audio functions
    const playSound = useCallback((audioRef: React.RefObject<HTMLAudioElement | null>, volume = 0.7) => {
        const { effects } = useSettingsStore.getState();
        // Off means not played at all, because iPhones ignore the volume below
        if (audioRef.current && effects > 0) {
            audioRef.current.volume = volume * effects;
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(e => console.error(`Error playing sound: ${e}`));
        }
    }, []);

    // Initialize audio
    useEffect(() => {
        keypressAudioRef.current = new Audio('/sounds/keypress.mp3');
        correctAudioRef.current = new Audio('/sounds/correct.mp3');
        levelUpAudioRef.current = new Audio('/sounds/level-up.mp3');
        incorrectAudioRef.current = new Audio('/sounds/incorrect.mp3');
        completedAudioRef.current = new Audio('/sounds/completed.wav');
        countdownAudioRef.current = new Audio('/sounds/countdown.mp3');

        // Register audio refs for cleanup
        registerAudioRef(keypressAudioRef);
        registerAudioRef(correctAudioRef);
        registerAudioRef(levelUpAudioRef);
        registerAudioRef(incorrectAudioRef);
        registerAudioRef(completedAudioRef);
        registerAudioRef(countdownAudioRef);

        const sounds = [keypressAudioRef, correctAudioRef, levelUpAudioRef, incorrectAudioRef, completedAudioRef, countdownAudioRef].map((ref) => ref.current);

        return () => {
            // These never join the page, and leaving must silence them here: this runs before the page's own cleanup
            sounds.forEach((sound) => sound?.pause());
            unregisterAudioRef(keypressAudioRef);
            unregisterAudioRef(correctAudioRef);
            unregisterAudioRef(levelUpAudioRef);
            unregisterAudioRef(incorrectAudioRef);
            unregisterAudioRef(completedAudioRef);
            unregisterAudioRef(countdownAudioRef);
        };
    }, []);

    return {
        keypressAudioRef,
        correctAudioRef,
        levelUpAudioRef,
        incorrectAudioRef,
        completedAudioRef,
        countdownAudioRef,
        playSound
    };
}
