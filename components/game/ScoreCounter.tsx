import { useEffect, useRef, useState } from 'react';

/** The running score. Each change sends the difference floating up from it. */
/** `record` marks a run that has passed the best score. */
export default function ScoreCounter({ value, record = false }: { value: number; record?: boolean }) {
  const [pop, setPop] = useState({ delta: 0, id: 0 });
  const previous = useRef(value);

  useEffect(() => {
    const delta = value - previous.current;
    previous.current = value;
    if (delta) setPop(({ id }) => ({ delta, id: id + 1 }));
  }, [value]);

  return (
    <span className="relative mr-2 inline-block font-pixel text-4xl leading-none tabular-nums lg:text-7xl">
      {/* A new key restarts the animation for every answer */}
      <span data-score className={`inline-block origin-bottom-right transition duration-300 ${record ? 'scale-[1.18] text-ember' : ''}`}>
        <span key={pop.id} className={`inline-block ${pop.delta > 0 ? 'score-bump' : ''}`}>{value}</span>
      </span>
      {pop.id > 0 && (
        <span key={`pop-${pop.id}`} aria-hidden="true" className={`score-pop halo pointer-events-none absolute bottom-full right-full whitespace-nowrap lg:text-7xl ${pop.delta > 0 ? 'text-lamp' : 'text-brick'}`}>
          {pop.delta > 0 ? `+${pop.delta}` : pop.delta}
        </span>
      )}
    </span>
  );
}
