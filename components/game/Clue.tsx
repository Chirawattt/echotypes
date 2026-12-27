import { Fragment } from 'react';
import StationSign from '@/components/game/StationSign';
import { missedLetters } from '@/lib/letters';
import { useGameStore } from '@/lib/stores/gameStore';
import { Word } from '@/lib/types';
import { thaiWordType } from '@/lib/wordType';

interface ClueProps {
  word: Word;
  /** What to do now, or how the last answer went. */
  note: React.ReactNode;
  hidden?: boolean;
}

/**
 * Sits on the open sky above the word: the note right under the header on wide screens, next to the meaning on phones.
 * The meaning and word type keep their lines while hidden so the word never jumps.
 */
export default function Clue({ word, note, hidden = false }: ClueProps) {
  // The station sign takes the place of the note, which screen readers still get
  const arriving = useGameStore((state) => state.status === 'arriving');
  return (
    <>
      <p data-clue className={`halo -order-2 text-base font-medium text-mist sm:-order-3 sm:min-h-9 sm:text-lg ${arriving ? 'opacity-0' : ''}`} aria-live="polite">{note}</p>
      <div className="relative -order-1 max-w-5xl">
        {arriving && <StationSign />}
        <div data-clue className="halo">
          <p className="min-h-[1.5em] text-balance text-2xl font-medium leading-normal text-(--ink) short:text-xl sm:text-4xl sm:leading-normal lg:text-[min(3.25rem,7vh)] lg:leading-normal">
            {!hidden && word.meaning}
          </p>
          <p className="min-h-[1.5em] text-balance text-base text-mist sm:text-xl">
            {/* Thai can break mid-phrase, so each type wraps as a whole */}
            {!hidden && word.type && thaiWordType(word.type).split(', ').map((type, i, all) => <Fragment key={type}><span className="whitespace-nowrap">{type}{i < all.length - 1 && ','}</span> </Fragment>)}
          </p>
        </div>
      </div>
    </>
  );
}

/** Shown after a miss, with the letters the player got wrong or left out marked. */
export function Answer({ word }: { word: string }) {
  const typed = useGameStore((state) => state.userInput).trim();
  const missed = missedLetters(word, typed);
  return (
    <>
      คำนี้คือ{' '}
      <strong className="font-pixel text-2xl font-normal leading-none tracking-wide text-lamp sm:text-4xl sm:leading-none">
        {[...word].map((char, i) => (typed && missed[i] ? <u key={i} className="bg-brick px-px text-night no-underline [text-shadow:none]">{char}</u> : char))}
      </strong>
    </>
  );
}
