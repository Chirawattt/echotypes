import { useEffect, useRef, useState } from 'react';
import { LEVELS } from '@/lib/modes';
import { playSfx } from '@/lib/sfx';
import { useGameStore } from '@/lib/stores/gameStore';
import { useSceneStore } from '@/lib/stores/sceneStore';

const SHOWN_MS = 1600;

/**
 * The level just dropped to while the drop is being shown, otherwise 0. The train brakes and the
 * falling notes play once. Nothing waits for any of it. Going up has its own screen, see CountdownToGame.
 */
export function useLevelDrop(level: number) {
  const previous = useRef(level);
  const [dropped, setDropped] = useState(0);

  useEffect(() => {
    // A restart also lowers the level, but not while a run is being played
    const down = level < previous.current && useGameStore.getState().status === 'playing';
    previous.current = level;
    setDropped(down ? level : 0);
    if (!down) return;
    useSceneStore.getState().set({ brakes: useSceneStore.getState().brakes + 1 });
    const tune = setTimeout(() => playSfx('drop'), 160); // after the wrong-answer sound has started
    const done = setTimeout(() => setDropped(0), SHOWN_MS);
    return () => {
      clearTimeout(tune);
      clearTimeout(done);
    };
  }, [level]);

  return dropped;
}

/** Hung under the word, so it covers neither the clue nor a shown answer; the screen edge flashes red. */
export default function LevelDropSign({ level }: { level: number }) {
  return (
    <>
      <div aria-hidden="true" className="drop-flash pointer-events-none fixed inset-0 z-50" />
      <div role="status" data-drop className="pointer-events-none absolute left-1/2 top-full z-30 mt-5 -translate-x-1/2">
        <p className="drop-sign notch flex items-center gap-2 whitespace-nowrap bg-brick px-4 py-0.5 text-lg font-bold text-night sm:gap-3 sm:px-7 sm:py-1.5 sm:text-3xl">
          ถอยกลับสถานี
          <b className="bg-night px-2 pb-0.5 font-pixel text-2xl font-normal leading-none text-brick sm:px-3 sm:pb-1 sm:text-5xl">{LEVELS[level - 1]}</b>
        </p>
      </div>
    </>
  );
}
