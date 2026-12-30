"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useGameStore } from "@/lib/stores/gameStore";
import PixelIcon from "@/components/ui/PixelIcon";
import { findMode } from "@/lib/modes";
import { playWord } from "@/lib/wordAudio";
import Loading from "@/components/ui/Loading";
import CountUp from "@/components/game/CountUp";
import { playSfx, stopSfx } from "@/lib/sfx";
import SaveScore from "@/components/game/SaveScore";
import RankReveal from "@/components/game/RankReveal";
import { rankStanding, type Rival } from "@/lib/rivals";
import type { GameScoreData } from "@/lib/database";

export default function GameOver({ modeId, handleRestartGame, handleHomeNavigation, gameStyle, totalChallengeScore, sessionBestStreak, bestWpmAllStyles, bestStreakAllStyles, timeSpent, scoreSave, beatenBest, finishedRun, rank }: {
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
    /** What a guest would save after signing in. */
    finishedRun?: GameScoreData | null;
    /** The other players' bests and this player's own from before the run; absent when the results are shown again. */
    rank?: { rivals: Rival[]; previousBest: number; guest: boolean };
}) {

    const router = useRouter();
    const { wpm, score, correctCount, highScore, incorrectWords, modeStats, getModeStats } = useGameStore();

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

    // Ticks along with the figures counting up
    useEffect(() => {
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) playSfx('tally');
        return stopSfx;
    }, []);

    const answered = correctCount + incorrectWords.length;
    const accuracy = answered > 0 ? Math.round((correctCount / answered) * 100) : 0;
    // This run counts too, even when it has not reached the saved records yet.
    const best = gameStyle === 'challenge' ? Math.max(highScore, displayScore)
        : modeId === 'typing' ? `${Math.max(bestWpmAllStyles ?? 0, wpm)} WPM`
        : Math.max(currentModeStats.highScore, score);
    const newRecord = thisRoundBestStreak > databaseBestStreak;
    const time = `${String(displayTimeSpent.minutes).padStart(2, '0')}:${String(displayTimeSpent.seconds).padStart(2, '0')}`;

    // [label, figure, unit, colour]; a string figure is shown as it is
    const thisRun: [string, number | string, string?, string?][] = [
        ['ความแม่นยำ', accuracy, '%'],
        modeId === 'typing' ? ['ความเร็ว', wpm, 'WPM'] : ['เวลาที่ใช้', time],
        ['ตอบถูก', correctCount, 'คำ', 'text-[#2f6b2a]'],
        ['ตอบผิด', incorrectWords.length, 'คำ', 'text-[#a33a26]'],
    ];
    const bestLabel = gameStyle === 'challenge' ? 'คะแนนดีที่สุด' : modeId === 'typing' ? 'ความเร็วดีที่สุด' : 'จำนวนคำดีที่สุด';
    const records: [string, number, string?][] = [
        ['ติดกันนานสุดรอบนี้', thisRoundBestStreak],
        ['สถิติติดกันของคุณ', allTimeBestStreak, newRecord ? 'สถิติใหม่' : undefined],
    ];
    // A run that has just set the record would only repeat the big number here
    if (beatenBest == null) records.push([bestLabel, parseInt(String(best), 10), String(best).endsWith('WPM') ? 'WPM' : undefined]);
    const mode = findMode(modeId);
    const standing = rank ? rankStanding(rank.rivals, displayScore, rank.previousBest) : null;

    return (
        <main id="page-main" className="mx-auto min-h-dvh w-full max-w-5xl px-4 pb-10 pt-20 short:pt-16">
            <h1 className="font-pixel text-5xl leading-none text-lamp sm:text-7xl short:text-4xl">Game Complete!</h1>

            {/* A train ticket in a pixel frame: the stub holds the one number that matters */}
            <div className="ticket-cut mt-5 bg-night p-1.5 short:mt-2">
                <div className="ticket-cut bg-lamp p-1.5">
                    <div className="ticket-cut bg-night p-1">
                        <section className="ticket-cut grid bg-paper text-night md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                            <div className="relative p-5 text-center sm:p-7 short:p-2.5">
                                {['left-5 top-3', 'left-3 top-5', 'left-5 bottom-3', 'left-3 bottom-5'].map((spot) => (
                                    <span key={spot} aria-hidden="true" className={`absolute size-1.5 bg-ember ${spot}`} />
                                ))}
                                <p className="notch inline-block bg-night p-[3px]">
                                    <span className="notch block px-4 py-1 font-bold" style={{ background: mode?.ink }}>
                                        {mode?.name} · {gameStyle === 'challenge' ? 'แบบท้าทาย' : 'แบบฝึกฝน'}
                                    </span>
                                </p>
                                <p className="mt-3 font-pixel text-8xl leading-[0.85] sm:text-9xl short:mt-1 short:text-7xl"><CountUp value={displayScore} /></p>
                                <p className="text-lg font-medium">{gameStyle === 'challenge' ? 'คะแนน' : modeId === 'typing' ? 'คำ หลังหักคำที่ผิด' : 'คำที่ถูก'}</p>
                                {beatenBest != null && (
                                    <div className="mt-3 short:mt-1">
                                        {/* Stamped on the stub once the score has finished counting */}
                                        <p className="stamp notch inline-block -rotate-3 bg-night p-1">
                                            <span className="notch flex items-center gap-2 bg-lamp px-4 py-1 text-xl font-bold">
                                                <PixelIcon name="trophy" />สถิติใหม่!
                                            </span>
                                        </p>
                                        <p className="mt-2 font-medium short:mt-0 short:text-sm">สถิติเดิม {beatenBest} เพิ่มขึ้น +{displayScore - beatenBest}</p>
                                    </div>
                                )}
                            </div>
                            {/* The dashed tear line: across on phones, down on wider screens */}
                            <div className="relative px-5 py-4 short:py-1.5 before:absolute before:inset-x-3 before:top-0 before:h-1.5 before:bg-[repeating-linear-gradient(90deg,var(--color-night)_0_8px,transparent_8px_16px)] sm:px-8 md:before:inset-x-auto md:before:inset-y-3 md:before:left-0 md:before:h-auto md:before:w-1.5 md:before:bg-[repeating-linear-gradient(var(--color-night)_0_8px,transparent_8px_16px)]">
                                <dl className="grid h-full content-center">
                                    <div className="grid grid-cols-2 gap-x-4">
                                        {thisRun.map(([label, figure, unit, colour]) => (
                                            <div key={label} className="border-b-[3px] border-dotted border-night/25 py-1 short:py-0">
                                                <dt className="text-sm">{label}</dt>
                                                <dd className={`font-pixel text-4xl leading-none sm:text-5xl short:text-3xl ${colour ?? ''}`}>
                                                    {typeof figure === 'number' ? <CountUp value={figure} /> : figure}
                                                    {unit && <span className="ml-1 font-sans text-base font-semibold">{unit}</span>}
                                                </dd>
                                            </div>
                                        ))}
                                    </div>
                                    {records.map(([label, figure, note]) => (
                                        <div key={label} className="flex items-center justify-between gap-4 py-0.5 short:py-0">
                                            <dt className="text-sm">{label}</dt>
                                            <dd className="font-pixel text-3xl leading-none">
                                                <CountUp value={figure} />
                                                {note && <span className="ml-1 font-sans text-sm font-semibold">{note}</span>}
                                            </dd>
                                        </div>
                                    ))}
                                </dl>
                            </div>
                        </section>
                    </div>
                </div>
            </div>

            {/* Says where the run stands, and whether it is saved, in place of the plain lines below */}
            {/* A failed save never reached the board, so it has no place to celebrate */}
            {standing && scoreSave !== 'failed' && <RankReveal standing={standing} rivals={rank!.rivals} guest={rank!.guest} save={scoreSave ?? null} />}

            {scoreSave === 'failed' ? (
                <p role="status" className="halo mt-4 text-center">บันทึกคะแนนไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วลองเล่นรอบใหม่</p>
            ) : scoreSave ? !standing && (
                scoreSave === 'saving' ? <Loading label="กำลังบันทึกคะแนน" className="halo mt-4" />
                    : <p role="status" className="halo mt-4 text-center">บันทึกคะแนนแล้ว</p>
            ) : finishedRun && (
                <SaveScore
                    run={{
                        save: finishedRun,
                        view: { modeId, gameStyle, totalChallengeScore, sessionBestStreak, bestWpmAllStyles, bestStreakAllStyles, timeSpent: displayTimeSpent, beatenBest },
                        store: { wpm, score, correctCount, highScore, incorrectWords, modeStats },
                    }}
                />
            )}

            <div className="mt-5 flex flex-wrap gap-3 short:mt-3">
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
