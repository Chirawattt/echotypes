import { useEffect } from 'react';
import { useGameStore } from '@/lib/stores/gameStore';
import { Word } from '@/lib/types';
import { calculateViewTime, PRACTICE_VIEW_SECONDS } from '@/lib/memoryModeConfig';
import { preloadWord } from '@/lib/wordAudio';

interface UseGameModesProps {
    modeId: string;
    status: string;
    currentWordIndex: number;
    words: Word[];
    speak: (text: string) => void;
    inputRef: React.RefObject<HTMLInputElement | null>;
    // DDA props for Memory Challenge Mode
    gameStyle?: 'practice' | 'challenge';
    ddaLevel?: number;
}

export function useGameModes({
    modeId,
    status,
    currentWordIndex,
    words,
    speak,
    inputRef,
    gameStyle,
    ddaLevel = 1
}: UseGameModesProps) {
    const {
        setIsWordVisible,
        setPromptText
    } = useGameStore();

    // Have the next recording ready before it is needed, the first one during the countdown
    useEffect(() => {
        if (modeId === 'echo') preloadWord(words[status === 'playing' ? currentWordIndex + 1 : 0]?.word);
    }, [modeId, status, currentWordIndex, words]);

    // Echo mode speech logic
    useEffect(() => {
        if (status === 'playing' && words.length > 0 && modeId === 'echo' && currentWordIndex >= 0) {
            const currentWord = words[currentWordIndex]?.word;

            speak(currentWord);
            inputRef.current?.focus();
        }
    }, [status, currentWordIndex, words, speak, modeId, inputRef]);

    // Memory mode word flashing logic with dynamic viewing time
    useEffect(() => {
        if (status === 'playing' && words.length > 0 && modeId === 'memory') {
            setIsWordVisible(true);
            setPromptText('Memorize...');
            if (inputRef.current) inputRef.current.disabled = true;

            // Calculate dynamic viewing time for Memory Challenge Mode
            const viewingTimeMs = gameStyle === 'challenge' 
                ? calculateViewTime(ddaLevel, words[currentWordIndex]?.word ?? '') * 1000
                : PRACTICE_VIEW_SECONDS * 1000;

            const timer = setTimeout(() => {
                setIsWordVisible(false);
                setPromptText('Now type!');
                if (inputRef.current) {
                    inputRef.current.disabled = false;
                    inputRef.current.focus();
                }
            }, viewingTimeMs);

            return () => clearTimeout(timer);
        }
    }, [status, currentWordIndex, words, modeId, setIsWordVisible, setPromptText, inputRef, gameStyle, ddaLevel]);

    // Refocus logic for typing mode
    useEffect(() => {
        if (status === 'playing' && modeId === 'typing') {
            inputRef.current?.focus();
        }
    }, [status, currentWordIndex, modeId, inputRef]);

    return {
        // This hook primarily manages side effects, so no return values needed
    };
}
