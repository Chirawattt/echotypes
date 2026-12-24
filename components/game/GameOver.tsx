"use client";
import { useRouter } from "next/navigation";
import { useGameStore } from "@/lib/stores/gameStore";
import PixelIcon from "@/components/ui/PixelIcon";
import { findMode } from "@/lib/modes";
import { playWord } from "@/lib/wordAudio";
import Loading from "@/components/ui/Loading";

export default function GameOver({ modeId, handleRestartGame, handleHomeNavigation, gameStyle, totalChallengeScore, sessionBestStreak, bestWpmAllStyles, bestStreakAllStyles, timeSpent, scoreSave, beatenBest }: {
    modeId: string;
    handleRestartGame: () => void;
    handleHomeNavigation?: () => void;
    gameStyle?: 'practice' | 'challenge';
    totalChallengeScore?: number;
    sessionBestStreak?: number;
    databaseBestStreak?: number;
    bestWpmAllStyles?: number;
    bestStreakAllStyles?: number;
    timeSpent?: { minutes: number; seconds: number };
    scoreSave?: 'saving' | 'saved' | 'failed' | null;
    beatenBest?: number | null;
}) {

    const router = useRouter();
    const { wpm, score, correctCount, highScore, incorrectWords, getModeStats } = useGameStore();

    // Get mode-specific statistics (still needed for personal best in some modes)
    const currentModeStats = getModeStats(modeId as 'echo' | 'memory' | 'typing');
    
    // Use best streak across all styles for all modes
    const databaseBestStreak = bestStreakAllStyles ?? 0;
    const thisRoundBestStreak = sessionBestStreak ?? 0;
    
    // Display the higher value between session best streak and database best streak
    const allTimeBestStreak = Math.max(thisRoundBestStreak, databaseBestStreak);
    
    // Use timeSpent prop or retrieve from localStorage if not provided
    const displayTimeSpent = timeSpent ?? (() => {
        if (typeof window !== 'undefined') {
            const gameKey = `${modeId}-${gameStyle}-timeSpent`;
            const storedTime = localStorage.getItem(gameKey);
            if (storedTime) {
                try {
                    return JSON.parse(storedTime);
                } catch (error) {
                    console.error('Error parsing stored timeSpent:', error);
                }
            }
        }
        return { minutes: 0, seconds: 0 };
    })();

    // Use challenge score if in challenge mode, otherwise use regular score
    const displayScore = gameStyle === 'challenge' ? (totalChallengeScore || 0) : score;

    const answered = correctCount + incorrectWords.length;
    const accuracy = answered > 0 ? Math.round((correctCount / answered) * 100) : 0;
    // This run counts too, even when it has not reached the saved records yet.
    const best = gameStyle === 'challenge' ? Math.max(highScore, displayScore)
        : modeId === 'typing' ? `${Math.max(bestWpmAllStyles ?? 0, wpm)} WPM`
        : Math.max(currentModeStats.highScore, score);
    const newRecord = thisRoundBestStreak > databaseBestStreak;
    const time = `${String(displayTimeSpent.minutes).padStart(2, '0')}:${String(displayTimeSpent.seconds).padStart(2, '0')}`;

    const facts: [string, string | number][] = [
        ['ความแม่นยำ', `${accuracy}%`],
        modeId === 'typing' ? ['ความเร็ว', `${wpm} WPM`] : ['เวลาที่ใช้', time],
        ['ตอบถูก', `${correctCount} คำ`],
        ['ตอบผิด', `${incorrectWords.length} คำ`],
        ['ติดกันนานสุดรอบนี้', thisRoundBestStreak],
        ['สถิติติดกันของคุณ', newRecord ? `${allTimeBestStreak} สถิติใหม่` : allTimeBestStreak],
        [gameStyle === 'challenge' ? 'คะแนนดีที่สุด' : modeId === 'typing' ? 'ความเร็วดีที่สุด' : 'จำนวนคำดีที่สุด', best],
    ];

    return (
        <main id="page-main" className="mx-auto min-h-dvh w-full max-w-5xl px-4 pb-10 pt-20">
            <h1 className="font-pixel text-5xl leading-none text-lamp sm:text-7xl">Game Complete!</h1>

            {/* A train ticket: the stub on the left holds the one number that matters */}
            <section className="notch mt-5 grid bg-paper text-night md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <div className="border-b-4 border-dashed border-night/30 p-6 md:border-b-0 md:border-r-4 sm:p-8">
                    <p className="font-semibold">{findMode(modeId)?.name} {gameStyle === 'challenge' ? 'แบบท้าทาย' : 'แบบฝึกฝน'}</p>
                    <p className="mt-2 font-pixel text-8xl leading-[0.85] sm:text-9xl">{displayScore}</p>
                    <p className="text-lg font-medium">{gameStyle === 'challenge' ? 'คะแนน' : modeId === 'typing' ? 'คำ หลังหักคำที่ผิด' : 'คำที่ถูก'}</p>
                    {beatenBest != null && (
                        <div className="mt-4">
                            {/* Stamped on the stub, the way a ticket is */}
                            <p className="stamp inline-flex -rotate-3 items-center gap-2 border-4 border-night bg-lamp px-3 py-1 text-xl font-bold">
                                <PixelIcon name="trophy" />สถิติใหม่!
                            </p>
                            <p className="mt-2 font-medium">สถิติเดิม {beatenBest} เพิ่มขึ้น +{displayScore - beatenBest}</p>
                        </div>
                    )}
                </div>
                <dl className="grid content-center px-6 py-4 sm:px-8">
                    {facts.map(([label, value]) => (
                        <div key={label} className="flex items-baseline justify-between gap-4 py-1">
                            <dt>{label}</dt>
                            <dd className="text-right font-semibold tabular-nums">{value}</dd>
                        </div>
                    ))}
                </dl>
            </section>

            {scoreSave === 'saving' ? (
                <Loading label="กำลังบันทึกคะแนน" className="halo mt-4" />
            ) : scoreSave && (
                <p role="status" className="halo mt-4 text-center">
                    {scoreSave === 'saved' ? 'บันทึกคะแนนแล้ว' : 'บันทึกคะแนนไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วลองเล่นรอบใหม่'}
                </p>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
                <button onClick={handleRestartGame} data-testid="restart-game" className="btn btn-go min-h-14 px-8 text-lg">เริ่มใหม่</button>
                <button
                    onClick={() => {
                        handleHomeNavigation?.();
                        router.push('/');
                    }}
                    data-testid="gameover-home"
                    className="btn min-h-14 px-8 text-lg"
                >
                    หน้าแรก
                </button>
            </div>

            {incorrectWords.length > 0 && (
                <section className="panel mt-6 p-5 sm:p-8">
                    <h2 className="text-2xl font-semibold">คำที่พลาดรอบนี้</h2>
                    <ul className="mt-3 divide-y-4 divide-dusk">
                        {incorrectWords.map(({ correct, incorrect, meaning }, i) => {
                            return (
                                <li key={i} className="flex items-center gap-4 py-3">
                                    <button onClick={() => playWord(correct)} aria-label={`ฟังคำว่า ${correct}`} className="btn size-12 shrink-0 px-0">
                                        <PixelIcon name="echo" />
                                    </button>
                                    <div className="min-w-0 break-words">
                                        <p className="font-pixel text-3xl leading-none">{correct}</p>
                                        {meaning && <p>{meaning}</p>}
                                        <p className="text-mist">คุณตอบ <span className="text-brick">{incorrect || 'ไม่ทันเวลา'}</span></p>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            )}
        </main>
    );
}
