import { create } from 'zustand';
import { Word } from '@/lib/types';
import { ScoreCalculation } from '@/lib/scoring';
import { ddaConfig } from '@/lib/ddaConfig';
import { clearC2WordHistory } from '@/lib/ddaWords';

// levelUp is a rest at the new station; it leads into another countdown
export type GameStatus = 'loading' | 'countdown' | 'playing' | 'arriving' | 'levelUp' | 'gameOver';

// DDA Types
export interface DdaState {
    currentDifficultyLevel: number; // 1=A1, 2=A2, 3=B1, 4=B2, 5=C1, 6=C2
    performanceScore: number;       // คะแนนลับสำหรับวัดฟอร์มการเล่น
}

export interface DdaActions {
    updatePerformance: (isCorrect: boolean) => { levelChanged: boolean; newDifficultyLevel: number };
    resetDdaState: () => void;
    setCurrentDifficultyLevel: (level: number) => void;
    setPerformanceScore: (score: number) => void;
}

export interface IncorrectWord {
    correct: string;
    incorrect: string;
    meaning?: string;
}

// Mode-specific statistics
export interface ModeStats {
    highScore: number;
    bestStreak: number;
    totalGamesPlayed: number;
    totalWordsCorrect: number;
    totalWordsMissed: number;
    bestWPM?: number; // Only for typing mode
    bestTime?: { minutes: number; seconds: number }; // Only for non-typing modes
}

interface GameState {
    // Game status and basic state
    status: GameStatus;
    countdown: number;
    words: Word[];
    currentWordIndex: number;
    userInput: string;
    score: number;
    lives: number;

    // Visual feedback states
    isWrong: boolean;
    isCorrect: boolean;
    isTransitioning: boolean;

    // Timer states
    timeLeft: number;
    startTime: Date | null;
    timeSpent: { minutes: number; seconds: number };
    currentTime: { minutes: number; seconds: number };
    highScore: number;
    wpm: number;

    // Memory mode specific
    isWordVisible: boolean;
    promptText: string;

    // Game data
    incorrectWords: IncorrectWord[];
    missedQueue: { word: Word; dueIn: number }[]; // Missed words waiting to come back, dueIn counts words
    startLevel: number; // Difficulty level (1-6) a run begins at

    // Streak system (current session)
    streakCount: number;
    correctCount: number; // Correct answers this run; `score` differs in typing mode, where a mistake takes one off
    bestStreak: number;

    // Mode-specific statistics (persistent)
    modeStats: {
        echo: ModeStats;
        memory: ModeStats;
        typing: ModeStats;
    };

    // Challenge Mode Scoring
    totalChallengeScore: number;
    lastScoreCalculation: ScoreCalculation | null;
    lastScoreChange: number;

    // DDA State
    currentDifficultyLevel: number;
    performanceScore: number;

    // Actions
    setStatus: (status: GameStatus) => void;
    setCountdown: (countdown: number) => void;
    setWords: (words: Word[]) => void;
    setStartLevel: (level: number) => void;
    setCurrentWordIndex: (index: number) => void;
    setUserInput: (input: string) => void;
    setScore: (score: number | ((prev: number) => number)) => void;
    setLives: (lives: number | ((prev: number) => number)) => void;
    setIsWrong: (isWrong: boolean) => void;
    setIsCorrect: (isCorrect: boolean) => void;
    setIsTransitioning: (isTransitioning: boolean) => void;
    setTimeLeft: (timeLeft: number | ((prev: number) => number)) => void;
    setStartTime: (startTime: Date | null) => void;
    setTimeSpent: (timeSpent: { minutes: number; seconds: number }) => void;
    setCurrentTime: (currentTime: { minutes: number; seconds: number }) => void;
    setHighScore: (highScore: number) => void;
    setWpm: (wpm: number) => void;
    setIsWordVisible: (isWordVisible: boolean) => void;
    setPromptText: (promptText: string) => void;
    setIncorrectWords: (incorrectWords: IncorrectWord[] | ((prev: IncorrectWord[]) => IncorrectWord[])) => void;

    // Streak actions
    setStreakCount: (count: number) => void;
    setBestStreak: (count: number) => void;
    incrementStreak: () => void;
    resetStreak: () => void;

    // Mode-specific statistics actions
    updateModeStats: (mode: 'echo' | 'memory' | 'typing', stats: Partial<ModeStats>) => void;
    getModeStats: (mode: 'echo' | 'memory' | 'typing') => ModeStats;

    // Challenge Mode Scoring actions
    setTotalChallengeScore: (score: number | ((prev: number) => number)) => void;
    setLastScoreCalculation: (calculation: ScoreCalculation | null) => void;
    setLastScoreChange: (change: number) => void;
    addChallengeScore: (calculation: ScoreCalculation) => void;
    resetChallengeScore: () => void;

    // DDA Actions
    updatePerformance: (isCorrect: boolean) => { levelChanged: boolean; newDifficultyLevel: number };
    resetDdaState: () => void;
    setCurrentDifficultyLevel: (level: number) => void;
    setPerformanceScore: (score: number) => void;

    // Complex actions
    incrementWordIndex: () => void;
    decrementTimeLeft: () => number;
    addIncorrectWord: (word: IncorrectWord) => void;
    resetGame: () => void;
    initializeGame: (words: Word[]) => void;
    globalCleanup: () => void;
}

const TYPING_MODE_DURATION = 60;

export const useGameStore = create<GameState>((set, get) => ({
    // Initial state
    status: 'loading',
    countdown: 0,
    words: [],
    currentWordIndex: 0,
    userInput: '',
    score: 0,
    lives: 3,
    isWrong: false,
    isCorrect: false,
    isTransitioning: false,
    timeLeft: TYPING_MODE_DURATION,
    startTime: null,
    timeSpent: { minutes: 0, seconds: 0 },
    currentTime: { minutes: 0, seconds: 0 },
    highScore: 0,
    wpm: 0,
    isWordVisible: false,
    promptText: '',
    incorrectWords: [],
    missedQueue: [],
    streakCount: 0,
    correctCount: 0,
    bestStreak: 0,
    
    // Mode-specific statistics with initial values
    modeStats: {
        echo: {
            highScore: 0,
            bestStreak: 0,
            totalGamesPlayed: 0,
            totalWordsCorrect: 0,
            totalWordsMissed: 0,
            bestTime: { minutes: 0, seconds: 0 }
        },
        memory: {
            highScore: 0,
            bestStreak: 0,
            totalGamesPlayed: 0,
            totalWordsCorrect: 0,
            totalWordsMissed: 0,
            bestTime: { minutes: 0, seconds: 0 }
        },
        typing: {
            highScore: 0,
            bestStreak: 0,
            totalGamesPlayed: 0,
            totalWordsCorrect: 0,
            totalWordsMissed: 0,
            bestWPM: 0
        }
    },
    
    totalChallengeScore: 0,
    lastScoreCalculation: null,
    lastScoreChange: 0,
    // DDA Initial state
    startLevel: ddaConfig.INITIAL_DIFFICULTY_LEVEL,
    currentDifficultyLevel: ddaConfig.INITIAL_DIFFICULTY_LEVEL,
    performanceScore: 0,

    // Basic setters
    setStatus: (status) => set({ status }),
    setCountdown: (countdown) => set({ countdown }),
    setWords: (words) => set({ words }),
    setStartLevel: (startLevel) => set({ startLevel }),
    setCurrentWordIndex: (index) => set({ currentWordIndex: index }),
    setUserInput: (input) => set({ userInput: input }),
    setScore: (score) => set((state) => ({
        score: typeof score === 'function' ? score(state.score) : score
    })),
    setLives: (lives) => set((state) => ({
        lives: typeof lives === 'function' ? lives(state.lives) : lives
    })),
    setIsWrong: (isWrong) => set({ isWrong }),
    setIsCorrect: (isCorrect) => set({ isCorrect }),
    setIsTransitioning: (isTransitioning) => set({ isTransitioning }),
    setTimeLeft: (timeLeft) => set((state) => ({
        timeLeft: typeof timeLeft === 'function' ? timeLeft(state.timeLeft) : timeLeft
    })),
    setStartTime: (startTime) => set({ startTime }),
    setTimeSpent: (timeSpent) => {
        return set({ timeSpent });
    },
    setCurrentTime: (currentTime) => set({ currentTime }),
    setHighScore: (highScore) => set({ highScore }),
    setWpm: (wpm) => set({ wpm }),
    setIsWordVisible: (isWordVisible) => set({ isWordVisible }),
    setPromptText: (promptText) => set({ promptText }),
    setIncorrectWords: (incorrectWords) => set((state) => ({
        incorrectWords: typeof incorrectWords === 'function' ? incorrectWords(state.incorrectWords) : incorrectWords
    })),

    // Streak actions
    setStreakCount: (count) => set({ streakCount: count }),
    setBestStreak: (count) => set({ bestStreak: count }),
    incrementStreak: () => set((state) => {
        const newStreak = state.streakCount + 1;
        return {
            streakCount: newStreak,
            correctCount: state.correctCount + 1,
            bestStreak: Math.max(state.bestStreak, newStreak)
        };
    }),
    resetStreak: () => {
        return set({ streakCount: 0 });
    },

    // Challenge Mode Scoring actions
    setTotalChallengeScore: (score) => set((state) => ({
        totalChallengeScore: typeof score === 'function' ? score(state.totalChallengeScore) : score
    })),
    setLastScoreCalculation: (calculation) => set({ lastScoreCalculation: calculation }),
    setLastScoreChange: (change) => set({ lastScoreChange: change }),
    addChallengeScore: (calculation) => set((state) => ({
        totalChallengeScore: state.totalChallengeScore + calculation.finalScore,
        lastScoreCalculation: calculation,
        lastScoreChange: calculation.finalScore
    })),
    resetChallengeScore: () => {
        return set({
            totalChallengeScore: 0,
            lastScoreCalculation: null,
            lastScoreChange: 0
        });
    },

    // DDA Actions
    updatePerformance: (isCorrect: boolean) => {
        const {
            PERFORMANCE_ON_CORRECT,
            PERFORMANCE_ON_INCORRECT,
            LEVEL_UP_THRESHOLDS,
            LEVEL_DOWN_THRESHOLD,
            MAX_DIFFICULTY_LEVEL,
            MIN_DIFFICULTY_LEVEL
        } = ddaConfig;

        const state = get();
        let newPerformanceScore = state.performanceScore + (isCorrect ? PERFORMANCE_ON_CORRECT : PERFORMANCE_ON_INCORRECT);
    
        
        let newDifficultyLevel = state.currentDifficultyLevel;
        let levelChanged = false;

        // ตรวจสอบเงื่อนไข Level Up (C2 ไม่มีระดับถัดไป ใช้ค่าสุดท้ายไว้จำกัดคะแนน)
        const LEVEL_UP_THRESHOLD = LEVEL_UP_THRESHOLDS[state.currentDifficultyLevel - 1] ?? LEVEL_UP_THRESHOLDS[LEVEL_UP_THRESHOLDS.length - 1];
        if (newPerformanceScore >= LEVEL_UP_THRESHOLD && newDifficultyLevel < MAX_DIFFICULTY_LEVEL) {
            newDifficultyLevel++;
            newPerformanceScore = 0; // รีเซ็ตคะแนนเมื่อเลเวลอัพ
            levelChanged = true;
        } else if (newPerformanceScore >= LEVEL_UP_THRESHOLD && newDifficultyLevel >= MAX_DIFFICULTY_LEVEL) {
            // If at max level and performance is good, keep performance score at threshold to prevent accumulation
            newPerformanceScore = Math.min(newPerformanceScore, LEVEL_UP_THRESHOLD);
        }

        // ตรวจสอบเงื่อนไข Level Down
        if (newPerformanceScore <= LEVEL_DOWN_THRESHOLD && newDifficultyLevel > MIN_DIFFICULTY_LEVEL) {
            newDifficultyLevel--;
            newPerformanceScore = 0; // รีเซ็ตคะแนนเมื่อเลเวลลด
            levelChanged = true;
        } else if (newPerformanceScore <= LEVEL_DOWN_THRESHOLD && newDifficultyLevel <= MIN_DIFFICULTY_LEVEL) {
            // If at min level and performance is poor, keep performance score at threshold to prevent further decline
            newPerformanceScore = Math.max(newPerformanceScore, LEVEL_DOWN_THRESHOLD);
        }

        set({
            currentDifficultyLevel: newDifficultyLevel,
            performanceScore: newPerformanceScore
        });

        return { levelChanged, newDifficultyLevel };
    },
    resetDdaState: () => set((state) => ({
        currentDifficultyLevel: state.startLevel,
        performanceScore: 0,
    })),
    setCurrentDifficultyLevel: (level) => set({ currentDifficultyLevel: level }),
    setPerformanceScore: (score) => set({ performanceScore: score }),

    // Complex actions
    // Moves on, slipping in a missed word when its turn has come
    incrementWordIndex: () => set((state) => {
        const next = state.currentWordIndex + 1;
        const queue = state.missedQueue.map((missed) => ({ ...missed, dueIn: missed.dueIn - 1 }));
        const due = queue.findIndex((missed) => missed.dueIn <= 0);
        if (due < 0) return { currentWordIndex: next, missedQueue: queue };
        const [{ word }] = queue.splice(due, 1);
        return {
            currentWordIndex: next,
            missedQueue: queue,
            words: [...state.words.slice(0, next), { ...word, isRetry: true }, ...state.words.slice(next)],
        };
    }),

    decrementTimeLeft: () => {
        const state = get();
        const newTimeLeft = state.timeLeft - 1;
        set({ timeLeft: newTimeLeft });
        return newTimeLeft;
    },

    // A missed word comes back 3 to 5 words later, once
    addIncorrectWord: (entry: IncorrectWord) => set((state) => {
        const word = state.words[state.currentWordIndex];
        const isCurrent = word?.word === entry.correct;
        return {
            incorrectWords: [...state.incorrectWords, isCurrent ? { ...entry, meaning: word.meaning } : entry],
            missedQueue: isCurrent && !word.isRetry
                ? [...state.missedQueue, { word, dueIn: 3 + Math.floor(Math.random() * 3) }]
                : state.missedQueue,
        };
    }),

    resetGame: () => {
        return set({
            status: 'loading',
            countdown: 3,
            currentWordIndex: 0,
            userInput: '',
            score: 0,
        lives: 3,
        isWrong: false,
        isCorrect: false,
        isTransitioning: false,
        timeLeft: TYPING_MODE_DURATION,
        startTime: null,
        timeSpent: { minutes: 0, seconds: 0 },
        currentTime: { minutes: 0, seconds: 0 },
        wpm: 0,
        isWordVisible: false,
        promptText: '',
        incorrectWords: [],
        missedQueue: [],
        streakCount: 0,
        correctCount: 0,
        bestStreak: 0,
        totalChallengeScore: 0,
        lastScoreCalculation: null,
        lastScoreChange: 0,
        // Reset DDA state
        currentDifficultyLevel: get().startLevel,
        performanceScore: 0,
        // Note: bestStreak is preserved across game resets
        });
    },

    initializeGame: (words: Word[]) => {
        return set({
            words,
            status: 'countdown',
            countdown: 3,
            currentWordIndex: 0,
            userInput: '',
            score: 0,
        lives: 3,
        isWrong: false,
        isCorrect: false,
        isTransitioning: false,
        timeLeft: TYPING_MODE_DURATION,
        startTime: null,
        timeSpent: { minutes: 0, seconds: 0 },
        currentTime: { minutes: 0, seconds: 0 },
        wpm: 0,
        isWordVisible: false,
        promptText: '',
        incorrectWords: [],
        missedQueue: [],
        streakCount: 0,
        correctCount: 0,
        bestStreak: 0, // Reset best streak for new game
        totalChallengeScore: 0,
        lastScoreCalculation: null,
        lastScoreChange: 0,
        // Reset DDA state
        currentDifficultyLevel: get().startLevel,
        performanceScore: 0,
        });
    },

    // Mode-specific statistics functions
    updateModeStats: (mode: 'echo' | 'memory' | 'typing', stats: Partial<ModeStats>) => set((state) => ({
        modeStats: {
            ...state.modeStats,
            [mode]: {
                ...state.modeStats[mode],
                ...stats
            }
        }
    })),

    getModeStats: (mode: 'echo' | 'memory' | 'typing') => {
        const state = get();
        return state.modeStats[mode];
    },

    // Global cleanup function to completely reset game state
    globalCleanup: () => {
        // Clear C2 word history for fresh start
        clearC2WordHistory();
        
        return set({
            // Reset all game state to initial values
            status: 'loading',
            countdown: 3,
            words: [],
            currentWordIndex: 0,
            userInput: '',
            score: 0,
            lives: 3,
            isWrong: false,
            isCorrect: false,
            isTransitioning: false,
            timeLeft: TYPING_MODE_DURATION,
            startTime: null,
            timeSpent: { minutes: 0, seconds: 0 },
            currentTime: { minutes: 0, seconds: 0 },
            highScore: 0,
            wpm: 0,
            isWordVisible: false,
            promptText: '',
            incorrectWords: [],
            missedQueue: [],
            streakCount: 0,
            correctCount: 0,
            bestStreak: 0,
            totalChallengeScore: 0,
            lastScoreCalculation: null,
            lastScoreChange: 0,
            // Reset DDA state
            startLevel: ddaConfig.INITIAL_DIFFICULTY_LEVEL,
            currentDifficultyLevel: ddaConfig.INITIAL_DIFFICULTY_LEVEL,
            performanceScore: 0,
        });
    },
}));
