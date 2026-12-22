"use client";

import { useEffect } from 'react';
import { useAudio } from '@/hooks/useAudio';

interface GameOverOverlayProps {
    onAnimationComplete: () => void;
}

export default function GameOverOverlay({ onAnimationComplete }: GameOverOverlayProps) {
    const { completedAudioRef, playSound } = useAudio();

    // Play completed sound when overlay mounts (only once)
    useEffect(() => {
        playSound(completedAudioRef, 0.6);
    }, [playSound, completedAudioRef]);

    // Auto transition after 2.5 seconds
    useEffect(() => {
        const timer = setTimeout(onAnimationComplete, 2500);
        return () => clearTimeout(timer);
    }, [onAnimationComplete]);

    return (
        <main id="page-main" className="flex min-h-dvh flex-col items-center px-4 pt-[18vh] text-center">
            <h1 className="font-pixel text-6xl leading-none text-lamp sm:text-8xl">Game Complete!</h1>
            <p className="mt-4 text-xl">รถไฟกำลังเข้าชานชาลา</p>
        </main>
    );
}
