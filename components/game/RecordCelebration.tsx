import { useEffect, useRef } from 'react';
import PixelIcon from '@/components/ui/PixelIcon';

interface Props {
  /** The coin reaches the score. */
  onArrive: () => void;
  /** The last effect has faded and this can unmount. */
  onDone: () => void;
}

const SOFT = 'cubic-bezier(.22,1,.36,1)';
const SPARK_COLOURS = ['bg-paper', 'bg-lamp', 'bg-ember'];
/** Stars twinkling around the banner: position classes and size in px. */
const TWINKLES: [string, number][] = [['-left-6 -top-3', 14], ['-right-5 top-1', 10], ['-left-3 -bottom-4', 9], ['-right-2 -bottom-5', 14]];
/** Corners cut in steps, the way a pixel plate is drawn. */
const PLATE = { clipPath: 'polygon(0 8px,8px 8px,8px 0,calc(100% - 8px) 0,calc(100% - 8px) 8px,100% 8px,100% calc(100% - 8px),calc(100% - 8px) calc(100% - 8px),calc(100% - 8px) 100%,8px 100%,8px calc(100% - 8px),0 calc(100% - 8px))' };

/** A ticket-shaped banner drops in, turns into a star coin and dives into the score. */
export default function RecordCelebration({ onArrive, onDone }: Props) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const score = document.querySelector<HTMLElement>('[data-score]');
    if (!score || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onArrive();
      onDone();
      return;
    }
    const all = (name: string) => Array.from(root.current!.querySelectorAll<HTMLElement>(`[data-${name}]`));
    const [badge] = all('badge'), [shine] = all('shine'), [mover] = all('mover'), [coin] = all('coin'), [star] = all('spin'), [glow] = all('glow');
    const running: Animation[] = [];
    const timers: ReturnType<typeof setTimeout>[] = [];
    const play = (el: Element | undefined, frames: Keyframe[], options: KeyframeAnimationOptions) => {
      if (el) running.push(el.animate(frames, { easing: SOFT, fill: 'forwards', ...options }));
    };
    const later = (run: () => void, ms: number) => timers.push(setTimeout(run, ms));
    const shake = (frames: string[], duration: number) => {
      const page = document.getElementById('page-main');
      if (page) running.push(page.animate(frames.map((translate) => ({ translate })), { duration }));
    };
    const centre = (el: Element) => {
      const box = el.getBoundingClientRect();
      return [box.left + box.width / 2, box.top + box.height / 2];
    };

    // Falls, gathering speed
    play(badge, [
      { opacity: 0, transform: 'translateY(-10rem) scale(.9,1.15)' },
      { opacity: 1, transform: 'translateY(0) scale(.9,1.15)' },
    ], { duration: 300, easing: 'cubic-bezier(.55,0,1,.45)' });

    // Lands: squashes, shakes the page, then a gleam crosses the plate
    later(() => {
      play(badge, [
        { transform: 'scale(1.25,.7)' }, { transform: 'scale(.93,1.1)', offset: 0.35 },
        { transform: 'scale(1.04,.97)', offset: 0.65 }, { transform: 'scale(1)' },
      ], { duration: 450, easing: 'ease-out' });
      shake(['0 0', '0 7px', '0 -4px', '0 2px', '0 0'], 320);
      play(shine, [{ left: '-60px' }, { left: '110%' }], { duration: 600, delay: 350, easing: 'ease-in-out' });
      all('twinkle').forEach((el, i) => play(el, [
        { scale: '0', rotate: '0deg' }, { scale: '1.3', rotate: '45deg' }, { scale: '.5', rotate: '90deg' },
      ], { duration: 600, delay: i * 130, iterations: 3, easing: 'ease-in-out' }));
    }, 300);

    later(() => {
      const [x0, y0] = centre(badge);
      const [x1, y1] = centre(score);
      const at = (x: number, y: number, offset?: number) => ({ translate: `${x}px ${y}px`, offset });

      // The banner folds away and the coin spins up where it was
      play(badge, [
        { transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.12,.8)', opacity: 1, offset: 0.25 },
        { transform: 'scale(.3,.8)', opacity: 1, offset: 0.6 }, { transform: 'scale(.1,.6) rotate(20deg)', opacity: 0 },
      ], { duration: 520, easing: 'ease-in-out' });
      mover.style.translate = `${x0}px ${y0}px`;
      play(coin, [{ scale: '0', rotate: '-90deg' }, { scale: '1.4', rotate: '0deg', offset: 0.7 }, { scale: '1', rotate: '0deg' }], { duration: 420, delay: 260 });
      play(star, [{ rotate: '0deg', scale: '1' }, { rotate: '180deg', scale: '1.25' }, { rotate: '360deg', scale: '1' }], { duration: 420, iterations: 4, easing: 'linear' });
      play(glow, [{ scale: '.8', opacity: 1 }, { scale: '1.35', opacity: 0.3 }], { duration: 240, iterations: 6, direction: 'alternate', easing: 'ease-in-out' });
      // A small hop, then slow to fast into the score
      play(mover, [at(x0, y0), at(x0 + (x1 - x0) * 0.15, y0 - 36, 0.35), at(x1, y1)], { duration: 760, delay: 680, easing: 'cubic-bezier(.6,0,.95,.6)' });

      // Stars shed along the way
      all('spark').forEach((spark, i) => later(() => {
        const [x, y] = centre(coin);
        spark.style.translate = `${x + Math.random() * 16 - 8}px ${y + Math.random() * 16 - 8}px`;
        play(spark, [{ opacity: 1, scale: '1', rotate: '0deg' }, { opacity: 0, scale: '.3', rotate: '90deg' }], { duration: 520, easing: 'ease-in' });
      }, 690 + i * 55));

      later(() => {
        mover.style.visibility = 'hidden';
        const pieces = all('burst');
        pieces.forEach((piece, i) => {
          const angle = (i * 2 * Math.PI) / pieces.length;
          piece.style.translate = `${x1}px ${y1}px`;
          play(piece, [
            { opacity: 1, translate: `${x1}px ${y1}px`, scale: '1' },
            { opacity: 1, offset: 0.6 },
            { opacity: 0, translate: `${x1 + Math.cos(angle) * 60}px ${y1 + Math.sin(angle) * 46}px`, scale: '.3', rotate: '120deg' },
          ], { duration: 520, easing: 'ease-out' });
        });
        shake(['0 0', '5px 0', '-3px 0', '0 0'], 240);
        onArrive();
        later(onDone, 600);
      }, 1440);
    }, 1800);

    return () => {
      timers.forEach(clearTimeout);
      running.forEach((animation) => animation.cancel());
    };
  }, [onArrive, onDone]);

  return (
    <div ref={root} className="pointer-events-none fixed inset-0 z-40">
      <div className="absolute inset-x-0 top-28 flex justify-center">
        <div data-badge className="relative origin-bottom opacity-0">
          {TWINKLES.map(([spot, px]) => (
            <span key={spot} data-twinkle aria-hidden="true" className={`pixel-star absolute bg-paper ${spot}`} style={{ width: px, height: px }} />
          ))}
          <div className="bg-night p-1" style={PLATE}>
            <div className="relative overflow-hidden bg-lamp p-[5px]" style={PLATE}>
              <p role="status" className="flex items-center gap-3 whitespace-nowrap border-2 border-dashed border-night/40 py-2 pl-2.5 pr-5 text-xl font-semibold text-night">
                <span className="flex size-11 items-center justify-center border-[3px] border-ember bg-night text-lamp"><PixelIcon name="trophy" /></span>
                ทำลายสถิติแล้ว!
              </p>
              <span data-shine aria-hidden="true" className="absolute -inset-y-5 -left-[60px] w-6 -skew-x-12 bg-white/70" />
            </div>
          </div>
        </div>
      </div>

      {Array.from({ length: 14 }, (_, i) => (
        <span key={i} data-spark aria-hidden="true" className={`pixel-star absolute left-0 top-0 -ml-1.5 -mt-1.5 opacity-0 ${SPARK_COLOURS[i % 3]}`} style={{ width: 14 - i * 0.6, height: 14 - i * 0.6 }} />
      ))}
      {/* The coin: glow, ember rim, gold face, spinning star and a glint */}
      <span data-mover aria-hidden="true" className="absolute left-0 top-0">
        <span data-coin className="absolute -left-[22px] -top-[22px] size-11 scale-0">
          <span data-glow className="absolute -inset-2 rounded-full bg-ember/30" />
          <span className="absolute inset-0 rounded-full border-[3px] border-night bg-ember" />
          <span className="absolute inset-[7px] rounded-full border-2 border-dashed border-night/40 bg-lamp" />
          <span data-spin className="pixel-star absolute left-3 top-3 size-5 bg-paper" />
          <span className="absolute left-2 top-2 h-1 w-2 bg-white" />
        </span>
      </span>
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} data-burst aria-hidden="true" className="pixel-star absolute left-0 top-0 -ml-[7px] -mt-[7px] size-3.5 bg-paper opacity-0" />
      ))}
    </div>
  );
}
