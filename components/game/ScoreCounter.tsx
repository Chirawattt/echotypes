import { useEffect, useRef, useState } from 'react';
import { showPoints } from '@/lib/showPoints';

interface Run {
  /** The score as last seen. */
  value: number;
  /** Points still on screen by the word, so not in the total yet. */
  pending: number;
  shown: number;
  frame: number;
  /** Dismisses the number still on screen. */
  hurry: (() => void) | null;
}

/** Brings the shown total up to what has been taken in, running there unless told to jump. */
function countTo(run: Run, setShown: (n: number) => void, jump: boolean) {
  const from = run.shown;
  const to = Math.max(0, run.value - run.pending);
  const start = performance.now();
  cancelAnimationFrame(run.frame);
  const step = (now: number) => {
    const t = jump ? 1 : Math.min(1, Math.max(0, now - start) / 550);
    run.shown = Math.round(from + (to - from) * (1 - (1 - t) ** 3));
    setShown(run.shown);
    if (t < 1) run.frame = requestAnimationFrame(step);
  };
  if (jump) step(start);
  else run.frame = requestAnimationFrame(step);
}

/**
 * The running score. Points won pop up beside the word and shrink away, and the total then runs
 * up. `record` marks a run that has passed the best score, `bonus` names what a
 * streak added.
 */
export default function ScoreCounter({ value, record = false, bonus }: { value: number; record?: boolean; bonus?: string }) {
  const [shown, setShown] = useState(value);
  const [loss, setLoss] = useState({ delta: 0, id: 0 });
  const layer = useRef<HTMLSpanElement>(null);
  const number = useRef<HTMLSpanElement>(null);
  const run = useRef<Run>({ value, pending: 0, shown: value, frame: 0, hurry: null });

  // Whatever is still moving goes with the counter
  useEffect(() => {
    const now = run.current;
    const box = layer.current!;
    return () => {
      box.getAnimations?.({ subtree: true }).forEach((animation) => animation.cancel());
      box.replaceChildren();
      cancelAnimationFrame(now.frame);
      now.pending = 0;
      now.hurry = null;
    };
  }, []);

  useEffect(() => {
    const now = run.current;
    const delta = value - now.value;
    if (!delta) return;
    now.value = value;
    if (delta < 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (delta < 0) setLoss(({ id }) => ({ delta, id: id + 1 }));
      countTo(now, setShown, true);
      return;
    }
    now.hurry?.();
    now.pending += delta;
    now.hurry = showPoints(layer.current!, number.current!, `+${delta}`, bonus, () => {
      now.pending -= delta;
      countTo(now, setShown, false);
    });
  }, [value, bonus]);

  return (
    <span className="relative mr-2 inline-block font-pixel text-4xl leading-none tabular-nums lg:text-7xl">
      <span ref={layer} aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 block text-left" />
      <span data-score className={`inline-block origin-bottom-right transition duration-300 ${record ? 'scale-[1.18] text-ember' : ''}`}>
        <span ref={number} className="inline-block origin-bottom-right">{shown}</span>
      </span>
      {loss.id > 0 && (
        // A new key restarts the animation for every loss
        <span key={loss.id} aria-hidden="true" className="score-pop halo pointer-events-none absolute bottom-full right-full whitespace-nowrap text-brick lg:text-7xl">
          {loss.delta}
        </span>
      )}
    </span>
  );
}
