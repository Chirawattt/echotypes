import PixelIcon from '@/components/ui/PixelIcon';
import { useGameStore } from '@/lib/stores/gameStore';
import { liveWpm } from '@/lib/letters';
import { LEVELS } from '@/lib/modes';
import { streakTier } from '@/lib/streak';

interface GameHeaderProps {
  modeId: string;
  lives: number;
  score: number;
  /** Seconds left, or null when the run has no clock. */
  timeLeft: number | null;
  /** Close to losing: the hearts tremble. */
  danger: boolean;
}

const number = 'mr-1.5 font-pixel text-3xl leading-none text-lamp tabular-nums';
// The streak grows and warms with each step
const STREAK = ['', '!text-ember', '!text-ember !text-5xl', '!text-brick !text-5xl'];

export default function GameHeader({ modeId, lives, score, timeLeft, danger }: GameHeaderProps) {
  const { currentDifficultyLevel, streakCount, startTime } = useGameStore();
  const tier = streakTier(streakCount);
  const current = Math.max(1, Math.min(6, currentDifficultyLevel)) - 1;

  return (
    <section className="flex w-full items-center justify-between gap-4 px-4 py-2 font-medium sm:px-8">
      <div className="flex items-center font-pixel text-2xl leading-none">
        <span className="sr-only">Level {LEVELS[current]}</span>
        {LEVELS.map((level, i) => (
          <span key={level} aria-hidden="true" className={`items-center ${i === current ? 'flex' : 'hidden md:flex'}`}>
            {i > 0 && <span className="mx-2 hidden h-1 w-6 bg-paper/50 md:block" />}
            <span className={i === current ? 'bg-lamp px-2 py-0.5 text-night' : ''}>{level}</span>
          </span>
        ))}
      </div>

      <div className="flex items-center gap-4 sm:gap-6">
        {/* A new key on each step replays the pop */}
        <span><b key={tier} data-testid="streak" className={`${number} inline-block font-normal ${STREAK[tier]} ${tier ? 'streak-pop' : ''}`}>{streakCount}</b>ติดกัน</span>
        {modeId === 'typing' ? (
          <>
            {timeLeft !== null && (
              <span><b className={`${number} font-normal ${timeLeft <= 10 ? '!text-brick' : ''}`}>{timeLeft}</b>วินาที</span>
            )}
            {/* The page re-renders every second while a run is on, which is what keeps this current. */}
            <span><b className={`${number} font-normal`}>{liveWpm(score, startTime, Date.now())}</b>WPM</span>
          </>
        ) : (
          <span role="img" aria-label={`เหลือหัวใจ ${lives} จาก 3`} className={`flex gap-1 text-brick ${danger ? 'shake' : ''}`}>
            {[0, 1, 2].map((i) => <PixelIcon key={i} name={i < lives ? 'heart' : 'heartEmpty'} />)}
          </span>
        )}
      </div>
    </section>
  );
}
