import { useEffect, useRef } from 'react';
import Crown from './Crown';
import RankRibbon from './RankRibbon';

const OUT = 'cubic-bezier(.16,1,.3,1)';
const SOFT = 'cubic-bezier(.65,0,.35,1)';
const CONFETTI = ['bg-lamp', 'bg-ember', 'bg-brick', 'bg-leaf', 'bg-mist'];
/** Fireworks: place as a share of the screen's width, height in px, colour, delay in ms. */
const ROCKETS: [number, number, string, number][] = [[0.16, 120, 'bg-mist', 0], [0.84, 100, 'bg-brick', 280], [0.24, 200, 'bg-lamp', 620], [0.74, 250, 'bg-leaf', 920]];

/** First place: a crown and banner drop in under fireworks, then fly into the rival card. */
export default function LeaderCelebration({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onDone();
      return;
    }
    const stage = root.current!;
    const part = (name: string) => stage.querySelector<HTMLElement>(`[data-${name}]`)!;
    const [dim, flyX, flyY, box, crown, shine] = ['dim', 'fly-x', 'fly-y', 'box', 'crown', 'shine'].map(part);
    const running: Animation[] = [];
    const timers: ReturnType<typeof setTimeout>[] = [];
    const pieces: HTMLElement[] = [];
    const play = (el: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => {
      running.push(el.animate(frames, { fill: 'both', ...options }));
    };
    const later = (run: () => void, ms: number) => timers.push(setTimeout(run, ms));
    const piece = (x: number, y: number, colour: string) => {
      const el = document.createElement('i');
      el.className = `absolute size-2 ${colour}`;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      stage.appendChild(el);
      pieces.push(el);
      return el;
    };
    const firework = (x: number, y: number, colour: string) => {
      for (let i = 0; i < 22; i++) {
        const angle = (i / 22) * Math.PI * 2;
        const reach = (i % 2 ? 84 : 52) + Math.random() * 10;
        const dx = Math.cos(angle) * reach;
        const dy = Math.sin(angle) * reach;
        play(piece(x, y, colour), [
          { translate: '0 0', opacity: 1, easing: OUT },
          { translate: `${dx}px ${dy}px`, opacity: 1, offset: 0.55, easing: 'ease-in' },
          { translate: `${dx * 1.06}px ${dy + 34}px`, scale: '0.3', opacity: 0 },
        ], { duration: 1300 });
      }
    };

    play(dim, [{ opacity: 0 }, { opacity: 0.55 }], { duration: 450 });
    // Falls, gathering speed, then squashes and springs back
    play(box, [
      { translate: '0 -240px', opacity: 0, scale: '0.92 1.1' },
      { translate: '0 0', opacity: 1, scale: '0.96 1.06', offset: 0.55, easing: 'ease-out' },
      { scale: '1.12 0.88', offset: 0.68 },
      { scale: '0.97 1.03', offset: 0.84 },
      { translate: '0 0', opacity: 1, scale: '1 1' },
    ], { duration: 720, easing: 'cubic-bezier(.5,0,.75,0)' });

    later(() => {
      const page = document.getElementById('page-main');
      if (page) running.push(page.animate([0, 7, -4, 2, -1, 0].map((y) => ({ translate: `0 ${y}px` })), { duration: 420, easing: 'ease-out' }));
      play(crown, [
        { translate: '0 0', rotate: '0deg' }, { translate: '0 -16px', rotate: '-7deg' }, { translate: '0 0', rotate: '4deg' },
        { translate: '0 -5px', rotate: '-2deg' }, { translate: '0 0', rotate: '0deg' },
      ], { duration: 800, delay: 200, easing: 'ease-in-out' });
      // In the ribbon's own units: from off its left edge to past its right
      play(shine, [{ transform: 'translateX(0px)' }, { transform: 'translateX(96px)' }], { duration: 800, delay: 450, easing: SOFT });

      for (let i = 0; i < 60; i++) {
        const sway = 18 + Math.random() * 30;
        const turns = 1 + Math.random() * 2;
        play(piece(Math.random() * stage.clientWidth, -16, CONFETTI[i % CONFETTI.length]), Array.from({ length: 9 }, (_, k) => ({
          translate: `${Math.sin((k / 8) * Math.PI * 3 + i) * sway}px ${(k / 8) * stage.clientHeight * 0.7}px`,
          rotate: `${(k / 8) * 360 * turns}deg`,
          scale: `1 ${Math.abs(Math.cos(k * 1.3 + i)) * 0.7 + 0.3}`,
          opacity: k > 6 ? 0 : 1,
        })), { duration: 2200 + Math.random() * 1400, delay: Math.random() * 700 });
      }
      ROCKETS.forEach(([share, y, colour, delay]) => later(() => firework(stage.clientWidth * share, y, colour), delay));
    }, 400);

    later(() => {
      // Curves over to the card, which is in place but unseen
      const card = document.querySelector('[data-rival-card]')?.getBoundingClientRect();
      const from = box.getBoundingClientRect();
      const dx = card ? card.left + card.width / 2 - (from.left + from.width / 2) : 0;
      const dy = card ? card.top + card.height / 2 - (from.top + from.height / 2) : 0;
      play(flyX, [{ translate: '0 0' }, { translate: `${dx}px 0` }], { duration: 700, easing: SOFT });
      play(flyY, [{ translate: '0 0' }, { translate: `0 ${dy + 48}px`, offset: 0.5 }, { translate: `0 ${dy}px` }], { duration: 700, easing: 'ease-in-out' });
      play(box, [{ scale: '1', opacity: 1 }, { scale: '0.62', opacity: 1, offset: 0.55 }, { scale: '0.28', opacity: 0 }], { duration: 700, easing: SOFT });
      play(dim, [{ opacity: 0.55 }, { opacity: 0 }], { duration: 700 });
    }, 2600);

    later(onDone, 3250);

    return () => {
      timers.forEach(clearTimeout);
      running.forEach((animation) => animation.cancel());
      pieces.forEach((el) => el.remove());
    };
  }, [onDone]);

  return (
    <div ref={root} className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      <div data-dim aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,transparent_20%,black)] opacity-0" />
      <div data-fly-x className="absolute inset-x-0 top-6 sm:top-7 flex justify-center">
        <div data-fly-y>
          <div data-box data-testid="leader-banner" className="relative flex flex-col items-center whitespace-nowrap opacity-0">
            <span aria-hidden="true" className="absolute -inset-x-10 -inset-y-6 bg-[radial-gradient(closest-side,var(--color-lamp),transparent)] opacity-35" />
            {['left-12 top-3 sm:left-20 sm:top-4', 'right-12 top-1 [animation-delay:0.7s] sm:right-20', 'left-2 top-8 [animation-delay:1.4s] sm:top-11', 'right-1 top-9 [animation-delay:0.35s] sm:top-12'].map((spot) => (
              <span key={spot} aria-hidden="true" className={`twinkle pixel-star absolute z-10 size-3 bg-paper sm:size-4 ${spot}`} />
            ))}
            {/* The crown rests on the top of the arch */}
            <span data-crown className="relative z-10 -mb-1"><Crown className="h-[60px] w-[84px] sm:h-[75px] sm:w-[105px]" /></span>
            <div className="relative w-72 sm:w-96">
              <RankRibbon className="block w-full" />
              <p role="status" className="absolute inset-x-0 top-[6.67%] flex h-[56%] items-center justify-center font-pixel text-4xl leading-none text-night sm:text-5xl">
                อันดับ 1
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
