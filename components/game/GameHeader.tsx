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
  /** The level has just gone down. */
  dropped: boolean;
}

const number = 'mr-1.5 font-pixel text-3xl leading-none text-lamp tabular-nums';
// The streak grows and warms with each step
const STREAK = ['', '!text-ember', '!text-ember !text-5xl', '!text-brick !text-5xl'];

export default function GameHeader({ modeId, lives, score, timeLeft, danger, dropped }: GameHeaderProps) {
  const { currentDifficultyLevel, streakCount, startTime, status } = useGameStore();
  const tier = streakTier(streakCount);
  const current = Math.max(1, Math.min(6, currentDifficultyLevel)) - 1;

  // Equal outer columns keep the hearts on the middle of the screen. Typing has none, so its stats
  // take the room instead of wrapping under one another on phones.
  return (
    <section className={`grid w-full ${modeId === 'typing' ? 'grid-cols-[auto_auto_1fr]' : 'grid-cols-[1fr_auto_1fr]'} items-center gap-3 px-4 py-2 font-medium sm:px-8`}>
      <div className="flex items-center font-pixel text-2xl leading-none">
        <span className="sr-only">Level {LEVELS[current]}</span>
        {LEVELS.map((level, i) => (
          <span key={level} aria-hidden="true" className={`items-center ${i === current ? 'flex' : 'hidden lg:flex'}`}>
            {i > 0 && <span className="mx-2 hidden h-1 w-6 bg-paper/50 lg:block" />}
            <span className={i === current ? `bg-lamp px-2 py-0.5 text-night ${status === 'arriving' ? 'streak-pop' : ''} ${dropped ? 'level-back' : ''}` : ''}>{level}</span>
          </span>
        ))}
      </div>

      {/* Hearts sit mid-screen, above the word, where the eyes already are */}
      <div>
        {modeId !== 'typing' && (
          <span role="img" aria-label={`เหลือหัวใจ ${lives} จาก 3`} className={`flex gap-1.5 text-brick sm:gap-2 ${danger ? 'shake' : ''}`}>
            {[0, 1, 2].map((i) => <PixelIcon key={i} name={i < lives ? 'heart' : 'heartEmpty'} />)}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-x-3 whitespace-nowrap max-[359px]:gap-x-2 max-[359px]:text-xs sm:gap-x-6">
        {/* A new key on each step replays the pop */}
        <span><b key={tier} data-testid="streak" className={`${number} inline-block font-normal ${STREAK[tier]} ${tier ? 'streak-pop' : ''}`}>{streakCount}</b>ติดกัน</span>
        {modeId === 'typing' && (
          <>
            {timeLeft !== null && (
              <span><b className={`${number} font-normal ${timeLeft <= 10 ? '!text-brick' : ''}`}>{timeLeft}</b>วินาที</span>
            )}
            {/* The page re-renders every second while a run is on, which is what keeps this current. */}
            <span><b className={`${number} font-normal`}>{liveWpm(score, startTime, Date.now())}</b>WPM</span>
          </>
        )}
      </div>
    </section>
  );
}
