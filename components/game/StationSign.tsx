import Sparks from '@/components/game/Sparks';
import { LEVELS } from '@/lib/modes';
import { useGameStore } from '@/lib/stores/gameStore';

/**
 * Sits on the meaning while the run holds still at a new level. The outer box never moves, so
 * showPoints can keep the points clear of where the sign will be.
 */
export default function StationSign() {
  const level = useGameStore((state) => LEVELS[state.currentDifficultyLevel - 1]);
  return (
    <div role="status" data-sign className="pointer-events-none absolute bottom-full left-1/2 z-40 mb-1 -translate-x-1/2 sm:mb-2">
      <div className="station-sign relative">
        {/* Behind the plate, so the burst never covers its words */}
        <Sparks delay={0.58} />
        <p className="notch relative flex items-center gap-2 whitespace-nowrap bg-lamp px-4 py-0.5 text-lg font-bold text-night sm:gap-3 sm:px-7 sm:py-1.5 sm:text-3xl">
          ถึงสถานี
          <b className="bg-night px-2 pb-0.5 font-pixel text-2xl font-normal leading-none text-lamp sm:px-3 sm:pb-1 sm:text-5xl">{level}</b>
        </p>
      </div>
    </div>
  );
}
