import { trackTimeout } from '@/lib/cleanup';
import { useCallback } from 'react';
import { useGameStore } from '@/lib/stores/gameStore';
import { getDdaGameSessionWords } from '@/lib/ddaWords';
import { ddaConfig, LEVEL_UP_HOLD_MS } from '@/lib/ddaConfig';

export function useDDA({ modeId }: { modeId: string }) {
    const {
        currentDifficultyLevel,
        performanceScore,
        updatePerformance,
        resetDdaState,
        setWords,
        setCurrentWordIndex,
        setIsTransitioning // Add this to control main transition state
    } = useGameStore();

    // Handle DDA performance update with clean transition
    const handleDdaUpdate = useCallback((isCorrect: boolean) => {
        const result = updatePerformance(isCorrect);
        const levelledUp = result.newDifficultyLevel > currentDifficultyLevel;

        if (result.levelChanged) {
            // Validate the new difficulty level is within bounds
            if (result.newDifficultyLevel < ddaConfig.MIN_DIFFICULTY_LEVEL || 
                result.newDifficultyLevel > ddaConfig.MAX_DIFFICULTY_LEVEL) {
                console.error(`❌ DDA: Invalid difficulty level ${result.newDifficultyLevel}. Skipping transition.`);
                return result;
            }

            // Start transition - block all speech during this period
            setIsTransitioning(true);
            // The run stays on screen while the station is reached
            if (levelledUp) useGameStore.getState().setStatus('arriving');

            // Clean transition - complete word replacement
            trackTimeout(() => {
                // Before the words change, so the first new word is not spoken during the rest
                if (levelledUp) {
                    if (useGameStore.getState().status !== 'arriving') return; // the run was left meanwhile
                    useGameStore.getState().setStatus('levelUp');
                }
                try {
                    // Get fresh words for the new difficulty level
                    const newLevelWords = getDdaGameSessionWords(result.newDifficultyLevel);

                    // Validate that we received words
                    if (!newLevelWords || newLevelWords.length === 0) {
                        console.error(`❌ DDA: No words available for level ${result.newDifficultyLevel}. Aborting transition.`);
                        setIsTransitioning(false);
                        return;
                    }

                    // Batch all state updates together to prevent multiple re-renders
                    // 1. Replace all words with new level words
                    setWords(newLevelWords);

                    // 2. Reset to first word of new level
                    // Reset index to -1 because it will be incremented to 0 on next render
                    if (modeId === 'echo' || modeId === 'memory') setCurrentWordIndex(-1);
                    else if (modeId === 'typing') setCurrentWordIndex(0);
                    else setCurrentWordIndex(0); // Default for other modes

                    // 3. End DDA transition
                    setIsTransitioning(false);

                } catch (error) {
                    console.error('❌ DDA: Error during level transition:', error);
                    // Always ensure we exit transition state even on error
                    setIsTransitioning(false);
                }
            }, levelledUp ? LEVEL_UP_HOLD_MS : modeId === 'typing' ? 100 : 1200); // Echo and Memory show the answer for 1.2 seconds first
        }

        return result;
    }, [modeId, currentDifficultyLevel, updatePerformance, setWords, setCurrentWordIndex, setIsTransitioning]);

    // Set difficulty level manually (for external control)
    const setDifficultyLevel = useCallback(() => {
        // This will be handled by the store action, not direct mutation
    }, []);

    // Set performance score manually (for external control)
    const setPerformanceScoreManually = useCallback(() => {
        // This will be handled by the store action, not direct mutation
    }, []);

    return {
        // State
        currentDifficultyLevel,
        performanceScore,

        // Functions
        handleDdaUpdate,
        resetDdaState,
        setDifficultyLevel,
        setPerformanceScoreManually
    };
}
