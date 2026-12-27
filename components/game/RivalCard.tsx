import Crown from './Crown';
import type { Rival } from '@/lib/rivals';

interface Props {
  ahead: number;
  next?: Rival;
  toGo: number;
  progress: number;
  passed: Rival | null;
  /** What the run counts: points in a challenge, words in practice. */
  unit: string;
  /** Kept in place but unseen while the first-place show flies into it. */
  hidden: boolean;
}

const Rank = ({ rank }: { rank: number }) => (
  <span className="bg-paper px-1.5 font-pixel text-base leading-none text-night sm:text-xl sm:leading-none">#{rank}</span>
);

/**
 * The next player to beat, flush with the right edge. Phones have no free corner, so there it takes a
 * line of its own under the header (a taller face hangs over what is below); wider screens float it.
 */
export default function RivalCard({ ahead, next, toGo, progress, passed, unit, hidden }: Props) {
  const leading = !next && !passed;
  const close = !!next && !passed && progress >= 0.8;
  const lit = Math.min(10, Math.floor(progress * 10));

  return (
    <div data-rival-card className={`pointer-events-none relative z-30 h-9 self-end sm:fixed sm:right-0 sm:top-36 sm:h-auto ${hidden ? 'invisible' : ''}`}>
      {leading && (
        <>
          <span className="crown-loop absolute -top-11 left-1/2 z-10 -ml-8 hidden h-[45px] w-[63px] sm:block"><Crown className="h-full w-full" /></span>
          {['left-6 -top-7', 'right-6 -top-9 [animation-delay:0.7s]', 'right-2 -top-1 [animation-delay:1.4s]'].map((spot) => (
            <span key={spot} aria-hidden="true" className={`twinkle pixel-star absolute z-10 hidden size-3 bg-paper sm:block ${spot}`} />
          ))}
        </>
      )}
      {passed &&
        Array.from({ length: 14 }, (_, i) => (
          <span
            key={`${passed.name}-${i}`}
            aria-hidden="true"
            className="rival-spark absolute left-1/2 top-1/2 z-10 size-2.5 bg-lamp opacity-0"
            style={{ '--x': `${Math.round(Math.cos((i / 14) * 2 * Math.PI) * 200)}px`, '--y': `${Math.round(Math.sin((i / 14) * 2 * Math.PI) * 120)}px` } as React.CSSProperties}
          />
        ))}
      {/* Keyed so each new face arrives afresh: a pass pops, the next player slides in */}
      <div
        key={passed ? `passed-${passed.name}` : ahead}
        className={`${passed ? 'rival-pop' : 'rival-slide'} pixel-card relative py-1 pl-3 pr-3 text-xs font-medium sm:py-3 sm:text-sm ${passed || leading ? 'bg-linear-to-l from-lamp/95 to-lamp/80 text-center text-night backdrop-blur-sm sm:min-w-32 sm:px-5' : 'bg-night/90 text-right sm:w-52 sm:pl-4 sm:pr-6'}`}
      >
        <span aria-hidden="true" className={`pixel-edge absolute inset-0 ${passed || leading ? 'bg-ember' : close ? 'rival-close bg-ember' : 'bg-rail'}`} />
        {passed ? (
          <div role="status">
            <p className="flex items-center justify-center gap-1.5"><Rank rank={ahead + 1} />แซงแล้ว</p>
            {/* Room above for Thai tone marks */}
            <p className="mx-auto max-w-40 truncate font-pixel text-2xl leading-normal sm:mt-1 sm:text-4xl sm:leading-normal">{passed.name}</p>
          </div>
        ) : !next ? (
          <div className="flex items-center gap-2 sm:block">
            <p className="flex items-center justify-center gap-1.5"><Crown className="h-[15px] w-[21px] sm:hidden" /><Rank rank={1} />คุณ</p>
            <p className="font-pixel text-2xl leading-none sm:mt-2 sm:text-4xl">นำอยู่!</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-end gap-2 sm:block">
              <p className="flex items-center justify-end gap-1.5 sm:gap-2">
                <span aria-hidden="true" className="notch flex size-5 items-center justify-center bg-rail font-pixel text-lg leading-none sm:mr-auto sm:size-8 sm:text-2xl">{[...next.name][0]}</span>
                <Rank rank={ahead} />
                <span className="max-w-20 truncate sm:max-w-24">{next.name}</span>
              </p>
              <p className={`flex items-baseline justify-end gap-1 sm:gap-1.5 ${close ? 'text-ember' : 'text-lamp'}`}>
                <b className="font-pixel text-2xl font-normal leading-none tabular-nums sm:text-6xl sm:leading-none">{toGo.toLocaleString('en-US')}</b>
                {unit}
              </p>
            </div>
            <div aria-hidden="true" className="grid grid-cols-10 gap-0.5">
              {Array.from({ length: 10 }, (_, i) => (
                <span key={i} className={`h-1 sm:h-1.5 ${i >= lit ? 'bg-black/50' : close ? 'bg-ember' : 'bg-lamp'}`} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
