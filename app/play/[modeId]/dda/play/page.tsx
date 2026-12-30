"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Suspense } from 'react';
import { useGameLogic } from '@/hooks/useGameLogic';
import { useDeviceDetection } from '@/hooks/useDeviceDetection';
import { globalCleanup } from '@/lib/cleanup';
import { calculateViewTime, PRACTICE_VIEW_SECONDS } from '@/lib/memoryModeConfig';
import LoadingWords from '@/components/game/LoadingWords';
import CountdownToGame from '@/components/game/CountdownToGame';
import GameOver from '@/components/game/GameOver';
import GameOverOverlay from '@/components/game/GameOverOverlay';
import GameHeader from '@/components/game/GameHeader';
import GameModeRenderer from '@/components/game/GameModeRenderer';
import GameInput from '@/components/game/GameInput';
import VirtualKeyboard from '@/components/game/VirtualKeyboard';
import LevelDropSign, { useLevelDrop } from '@/components/game/LevelDrop';
import ResumedResults from '@/components/game/ResumedResults';
import { clearKeptRun, KeptRun, readKeptRun } from '@/lib/keptRun';
import C2MasteryNotification from '@/components/game/C2MasteryNotification';
import Segments from '@/components/game/Segments';
import ScoreCounter from '@/components/game/ScoreCounter';
import RecordCelebration from '@/components/game/RecordCelebration';
import RivalCard from '@/components/game/RivalCard';
import LeaderCelebration from '@/components/game/LeaderCelebration';
import { useRivals } from '@/hooks/useRivals';
import { cue, playSfx, RANK, stopSfx } from '@/lib/sfx';
import { streakTier } from '@/lib/streak';
import { calculateComboMultiplier, calculateStreakBonus } from '@/lib/scoring';
import StreakWind from '@/components/game/StreakWind';
import PixelIcon from '@/components/ui/PixelIcon';
import { shouldOfferC2Completion } from '@/lib/ddaWords';
import { useGameStore } from '@/lib/stores/gameStore';
import { useSceneStore } from '@/lib/stores/sceneStore';
import { findMode } from '@/lib/modes';
import { saveReachedLevel, toLevel } from '@/lib/reachedLevel';

function DDAGamePlayPageContent() {
    const params = useParams();
    const searchParams = useSearchParams();
    const { modeId } = params as { modeId: string };
    // Everything is DDA now - no need for difficultyId

    // Device detection for virtual keyboard
    const { isMobile } = useDeviceDetection();

    // The train pulls into the station first, then the results appear
    const [showResults, setShowResults] = useState(false);
    const [controls, setControls] = useState<HTMLElement | null>(null);

    // State for C2 mastery notification
    const [showC2Mastery, setShowC2Mastery] = useState(false);
    const [c2CheckCounter, setC2CheckCounter] = useState(0);

    // Get game style from URL search params
    const gameStyle = (searchParams.get('style') as 'practice' | 'challenge') || 'practice';
    
    // Get selected time from URL params for typing practice mode
    const timeParam = searchParams.get('time');
    const selectedTime = timeParam 
        ? (timeParam === 'unlimited' ? null : parseInt(timeParam)) 
        : undefined;

    // Use custom hook for all game logic - everything is DDA now
    const gameLogic = useGameLogic({ 
        modeId, 
        gameStyle,
        selectedTime: selectedTime,
        // Challenge scores compare, so every challenge run starts at A1 whatever the address says
        startLevel: gameStyle === 'practice' ? toLevel(searchParams.get('level')) : 1
    });
    
    const { status, score, energy, maxEnergy, heatLevel, currentDifficultyLevel } = gameLogic;
    const mistakes = useGameStore((s) => s.incorrectWords.length);
    const hasFire = modeId === 'typing' && gameStyle === 'challenge';

    // A new run gives up on the one a guest was holding on to
    useEffect(() => {
        if (status === 'loading' || status === 'countdown') clearKeptRun();
    }, [status]);

    // Reaching a level unlocks it as a starting station
    const { status: authStatus } = useSession();
    useEffect(() => {
        if ((status === 'playing' || status === 'arriving') && authStatus !== 'loading') {
            saveReachedLevel(modeId, gameStyle, currentDifficultyLevel, authStatus === 'authenticated');
        }
    }, [status, modeId, gameStyle, currentDifficultyLevel, authStatus]);

    // Said once, the moment the run goes past the best score
    const [recordNotice, setRecordNotice] = useState<'waiting' | 'flying' | 'done'>('waiting');
    // The ball has reached the score, which keeps its new look for the rest of the run
    const [recordLanded, setRecordLanded] = useState(false);
    const landRecord = useCallback(() => setRecordLanded(true), []);
    const finishRecord = useCallback(() => setRecordNotice('done'), []);
    const runScore = gameStyle === 'challenge' ? gameLogic.totalChallengeScore : score;
    const pastBest = status === 'playing' && gameLogic.highScore > 0 && runScore > gameLogic.highScore;
    useEffect(() => {
        if (status === 'loading') {
            setRecordNotice('waiting');
            setRecordLanded(false);
        } else if (pastBest) {
            setRecordNotice((now) => (now === 'waiting' ? 'flying' : now));
        } else if (status !== 'playing' && recordNotice === 'flying') {
            // Cut short by a level change or the end of the run: do not replay it afterwards
            setRecordNotice('done');
            setRecordLanded(true);
        }
    }, [status, pastBest, recordNotice]);

    const rivals = useRivals({ mode: modeId, style: gameStyle, status, score: runScore, personalBest: gameLogic.highScore });
    // First place outranks a personal best: one show at a time, so the record goes straight to its tag
    useEffect(() => {
        if (rivals.crowning && pastBest) {
            setRecordNotice('done');
            setRecordLanded(true);
        }
    }, [rivals.crowning, pastBest]);

    // How close the run is to ending: the fire in typing, the answer clock and last heart elsewhere
    const answerLeft = gameStyle !== 'challenge' || gameLogic.isTransitioning ? 0
        : modeId === 'echo' && gameLogic.isEchoCountingDown ? gameLogic.echoTimeLeft
        : modeId === 'memory' && !gameLogic.isWordVisible ? gameLogic.memoryTimeLeft
        : 0;
    const danger: 0 | 1 | 2 = status !== 'playing' ? 0
        : modeId === 'typing' ? (!hasFire ? 0 : energy < 3 ? 2 : energy < 5 ? 1 : 0)
        : answerLeft > 0 && answerLeft <= 2 ? 2
        : gameLogic.lives === 1 ? 1 : 0;

    const dropped = useLevelDrop(currentDifficultyLevel);

    // Every fifth answer in a row, a new best, and a heartbeat while the run is close to ending
    const streak = gameLogic.streakCount;
    useEffect(() => {
        if (streak > 0 && streak % 5 === 0) cue(RANK.streak, () => playSfx('streak'));
    }, [streak]);
    const rush = status === 'playing' ? streakTier(streak) : 0;
    // Losing a streak that had sped the train up makes it brake
    const lastStreak = useRef(streak);
    useEffect(() => {
        if (status === 'playing' && streak === 0 && streakTier(lastStreak.current)) {
            useSceneStore.getState().set({ brakes: useSceneStore.getState().brakes + 1 });
            playSfx('brake');
        }
        lastStreak.current = streak;
    }, [streak, status]);
    // What the answer just given earned for the run before it
    const before = streak - 1;
    const bonus = gameStyle !== 'challenge' || before < 1 ? undefined
        : modeId === 'typing' ? `×${calculateComboMultiplier(before).toFixed(1)} streak`
        : `+${calculateStreakBonus(before)} streak`;
    useEffect(() => {
        if (recordNotice === 'flying') cue(RANK.record, () => playSfx('record'));
    }, [recordNotice]);
    useEffect(() => {
        if (danger !== 2) return;
        playSfx('heartbeat');
        const beat = setInterval(() => playSfx('heartbeat'), 1000);
        return () => clearInterval(beat);
    }, [danger]);
    // Leaving the page silences them
    useEffect(() => stopSfx, []);

    // The scene mirrors the run
    useEffect(() => {
        useSceneStore.getState().set({
            energy: hasFire ? energy / maxEnergy : 0.5,
            heat: hasFire ? heatLevel.level : 1,
            lit: Math.min(16, 2 + score),
            level: currentDifficultyLevel,
            hops: score,
            arrived: status === 'gameOver' || status === 'levelUp',
            danger,
            rush,
        });
    }, [hasFire, energy, maxEnergy, heatLevel, score, currentDifficultyLevel, status, danger, rush]);
    useEffect(() => () => useSceneStore.getState().park(), []);

    // Virtual Keyboard Handler for Mobile Devices
    const handleVirtualKeyPress = (button: string) => {
        if (button === '{bksp}') {
            // Logic to remove the last character from userInput state
            const newValue = gameLogic.userInput.slice(0, -1);
            const syntheticEvent = {
                target: { value: newValue }
            } as React.ChangeEvent<HTMLInputElement>;
            gameLogic.handleUserInputChange(syntheticEvent);
        } else if (button === '{enter}') {
            // Logic to submit the answer
            const syntheticEvent = {
                preventDefault: () => {}
            } as React.FormEvent;
            gameLogic.handleFormSubmit(syntheticEvent);
        } else if (button === '{space}') {
            const newValue = gameLogic.userInput + ' ';
            const syntheticEvent = {
                target: { value: newValue }
            } as React.ChangeEvent<HTMLInputElement>;
            gameLogic.handleUserInputChange(syntheticEvent);
        } else if (button !== '{shift}') {
            // Append regular characters
            const newValue = gameLogic.userInput + button;
            const syntheticEvent = {
                target: { value: newValue }
            } as React.ChangeEvent<HTMLInputElement>;
            gameLogic.handleUserInputChange(syntheticEvent);
        }
    };

    // Reset when the game restarts
    useEffect(() => {
        if (status === 'countdown' || status === 'playing') {
            setShowResults(false);
            setShowC2Mastery(false);
        }
    }, [status]);

    // Check for C2 mastery notification
    useEffect(() => {
        // Only check during gameplay and at C2 level
        if (gameLogic.status === 'playing' && 
            gameLogic.currentDifficultyLevel === 6 && 
            !showC2Mastery) {
            
            // Check every 10 words to avoid frequent checks
            const totalWords = gameLogic.score;
            if (totalWords > 0 && totalWords % 10 === 0 && c2CheckCounter !== totalWords) {
                setC2CheckCounter(totalWords);
                
                if (shouldOfferC2Completion(totalWords, gameLogic.streakCount)) {
                    setShowC2Mastery(true);
                }
            }
        }
    }, [gameLogic.status, gameLogic.currentDifficultyLevel, gameLogic.score, gameLogic.streakCount, showC2Mastery, c2CheckCounter]);

    const handleArrived = useCallback(() => setShowResults(true), []);

    // Cleanup when component unmounts
    useEffect(() => {
        return () => {
            globalCleanup();
        };
    }, []);


    // Early returns for special states
    if (gameLogic.status === 'loading') {
        return <LoadingWords />;
    }

    if (gameLogic.status === 'countdown' || gameLogic.status === 'levelUp') {
        return <CountdownToGame />;
    }

    if (gameLogic.status === 'gameOver') {
        if (!showResults) return <GameOverOverlay onAnimationComplete={handleArrived} />;
        return (
            <GameOver
                modeId={modeId}
                handleRestartGame={gameLogic.handleRestartGame}
                handleHomeNavigation={gameLogic.handleHomeNavigation}
                gameStyle={gameStyle}
                totalChallengeScore={gameLogic.totalChallengeScore}
                sessionBestStreak={gameLogic.bestStreak}
                bestWpmAllStyles={gameLogic.bestWpmAllStyles}
                bestStreakAllStyles={gameLogic.bestStreakAllStyles}
                timeSpent={gameLogic.timeSpent}
                scoreSave={gameLogic.scoreSave}
                beatenBest={gameLogic.beatenBest}
                // A guest's best lives only in this tab, so the board shows where saving would put them
                rank={{ rivals: rivals.list, previousBest: authStatus === 'authenticated' ? gameLogic.previousBest : 0, guest: authStatus !== 'authenticated' }}
                finishedRun={gameLogic.finishedRun}
            />
        );
    }

    if (!gameLogic.words || gameLogic.words.length === 0) return <LoadingWords />;

    const word = gameLogic.words[gameLogic.currentWordIndex] ?? { word: '', meaning: '', type: '', level: 'a1' };
    const memoryChallenge = modeId === 'memory' && gameStyle === 'challenge';

    return (
        <main
            id="page-main"
            className="flex min-h-dvh flex-col overflow-x-clip bg-[linear-gradient(black,transparent_10rem)] pt-14 sm:pt-16"
            style={{ '--ink': findMode(modeId)?.ink } as React.CSSProperties}
        >
            {danger === 2 && <div aria-hidden="true" data-testid="danger-edge" className="danger-edge pointer-events-none fixed inset-0 z-50" />}
            {rush >= 2 && <StreakWind tier={rush} />}
            {/* Phones hang the express sign on the left, clear of the rival card's line */}
            {rush === 3 && (
                <p className="express notch pointer-events-none fixed left-2 top-[6.75rem] z-20 whitespace-nowrap bg-lamp px-2 py-0.5 text-sm font-bold text-night sm:left-1/2 sm:top-[7.25rem] sm:-translate-x-1/2 sm:px-4 sm:text-base">ด่วนพิเศษ</p>
            )}
            <GameHeader
                danger={danger > 0}
                modeId={modeId}
                lives={gameLogic.lives}
                score={score}
                timeLeft={gameStyle === 'practice' && selectedTime !== null ? gameLogic.timeLeft : null}
                dropped={dropped > 0}
            />
            {rivals.any && (
                <RivalCard
                    ahead={rivals.ahead}
                    next={rivals.next}
                    toGo={rivals.toGo}
                    progress={rivals.progress}
                    passed={rivals.passed}
                    unit={gameStyle === 'challenge' ? 'คะแนน' : 'คำ'}
                    hidden={rivals.crowning}
                />
            )}

            {/* The empty space is split unevenly so the word lands mid-screen but just above the train */}
            <section className="relative flex w-full flex-1 flex-col items-center gap-1 px-4 pb-1 short:gap-0 text-center before:-order-2 before:grow after:grow-[4.5] short:after:grow-[8] sm:gap-2 sm:pt-[3vh] sm:after:grow-[2.5] sm:after:basis-[16vh]">
                <GameInput
                    ref={gameLogic.inputRef}
                    userInput={gameLogic.userInput}
                    onInputChange={gameLogic.handleUserInputChange}
                    onSubmit={gameLogic.handleFormSubmit}
                    isWrong={gameLogic.isWrong}
                    isCorrect={gameLogic.isCorrect}
                    isTransitioning={gameLogic.isTransitioning}
                    isDisabled={
                        (gameLogic.isTransitioning ||
                            (modeId === 'memory' && gameLogic.isWordVisible) ||
                            (modeId === 'echo' && gameStyle === 'challenge' && !gameLogic.isEchoCountingDown)) &&
                        modeId !== 'typing'
                    }
                    target={modeId === 'typing' ? word.word : undefined}
                    flash={modeId === 'memory' && gameLogic.isWordVisible ? word.word : undefined}
                    flashSeconds={memoryChallenge ? calculateViewTime(gameLogic.currentDifficultyLevel || 1, word.word) : PRACTICE_VIEW_SECONDS}
                    mistakes={mistakes}
                    done={status === 'arriving'}
                    below={dropped > 0 && <LevelDropSign key={dropped} level={dropped} />}
                />

                <GameModeRenderer
                    modeId={modeId}
                    gameStyle={gameStyle}
                    word={word}
                    currentWordIndex={gameLogic.currentWordIndex}
                    isTransitioning={gameLogic.isTransitioning}
                    isWrong={gameLogic.isWrong}
                    isWordVisible={gameLogic.isWordVisible}
                    onSpeak={gameLogic.speak}
                    onTimeUp={gameLogic.handleEchoTimeUp}
                    spokenCount={gameLogic.spokenCount}
                    onCountdownChange={gameLogic.setIsEchoCountingDown}
                    onTimerReady={gameLogic.handleEchoTimerReady}
                    onTimeLeftChange={gameLogic.handleEchoTimeLeftChange}
                    onMemoryTimeUp={gameLogic.handleMemoryTimeUp}
                    onMemoryTimeLeftChange={gameLogic.handleMemoryTimeLeftChange}
                    onMemoryTimerReady={gameLogic.handleMemoryTimerReady}
                    setSpeakAgainUsed={gameLogic.handleSpeakAgainUsed}
                    controls={controls}
                />

                {recordNotice === 'flying' && status === 'playing' && !rivals.crowning && <RecordCelebration onArrive={landRecord} onDone={finishRecord} />}

                {rivals.crowning && status !== 'arriving' && <LeaderCelebration onDone={rivals.finishCrowning} />}

                <C2MasteryNotification
                    show={showC2Mastery}
                    totalWordsPlayed={score}
                    streakCount={gameLogic.streakCount}
                    onContinue={() => setShowC2Mastery(false)}
                />
            </section>

            {/* Darkest at the bottom, so the readouts stay legible over the scene */}
            <footer className="relative flex min-h-14 items-center gap-3 bg-linear-to-t from-black to-transparent px-4 py-2 short:min-h-11 short:py-0 font-medium sm:gap-4 sm:px-8">
                {modeId !== 'typing' && <div ref={setControls} className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4" />}
                {/* The number to beat: flush with the screen edge, just above the score. Moves up with the run once passed */}
                {gameLogic.highScore > 0 && (
                    <p className={`absolute bottom-full right-0 mb-2 rounded-l-2xl bg-night/85 py-1 pl-4 pr-4 text-right text-sm font-medium transition-all duration-500 sm:pr-8 lg:text-lg ${recordNotice !== 'waiting' ? 'invisible translate-y-4 opacity-0' : ''}`}>
                        ดีที่สุด <b className="block font-pixel text-3xl font-normal leading-none text-lamp tabular-nums lg:text-5xl">{Math.max(gameLogic.highScore, runScore)}</b>
                    </p>
                )}
                {hasFire && (
                    <>
                        <PixelIcon name="stove" className={`size-6 lg:size-8 ${gameLogic.isLowEnergy ? 'text-brick' : 'text-ember'} ${danger ? 'shake' : ''}`} />
                        <Segments value={energy} max={maxEnergy} count={maxEnergy} low={gameLogic.isLowEnergy} label="ไฟในเตา" className="max-w-md flex-1" />
                        {heatLevel.level > 1 && <span className="hidden font-pixel text-2xl leading-none text-ember sm:inline">{heatLevel.name}</span>}
                    </>
                )}
                <div className="ml-auto whitespace-nowrap text-right lg:text-2xl">
                    {recordLanded && (
                        <p data-testid="record-tag" className="record-pop absolute bottom-full right-4 mb-1 flex items-center gap-1 whitespace-nowrap text-lg font-semibold text-ember sm:right-8 lg:text-2xl">
                            <PixelIcon name="trophy" className="size-5" />สถิติใหม่!
                        </p>
                    )}
                    <ScoreCounter value={runScore} record={recordLanded} bonus={bonus} />
                    <span className={gameStyle === 'challenge' ? 'sr-only min-[360px]:not-sr-only' : ''}>
                        {gameStyle === 'challenge' ? 'คะแนน' : modeId === 'typing' ? 'คำ หลังหักคำที่ผิด' : 'คำที่ถูก'}
                    </span>
                </div>
            </footer>

            {isMobile && <VirtualKeyboard onKeyPress={handleVirtualKeyPress} />}
        </main>
    );
}

// Back from signing in (?resume=1) the kept results show again; otherwise a run starts
function PlayOrResume() {
    const resume = useSearchParams().get('resume') === '1';
    // Read after mounting: the server has no tab storage to match
    const [kept, setKept] = useState<KeptRun | null>();
    useEffect(() => {
        if (resume) setKept(readKeptRun());
    }, [resume]);

    if (!resume || kept === null) return <DDAGamePlayPageContent />;
    if (!kept) return <main id="page-main" className="min-h-dvh" />;
    return <ResumedResults run={kept} />;
}

export default function DDAGamePlayPage() {
    return (
        <Suspense fallback={<main id="page-main" className="min-h-dvh" />}>
            <PlayOrResume />
        </Suspense>
    );
}
