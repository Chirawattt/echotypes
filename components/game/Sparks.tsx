/** Pixels scattering once from the middle of a `relative` parent, `delay` seconds in. */
export default function Sparks({ delay }: { delay: number }) {
  return Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * Math.PI * 2;
    const reach = 3 + (i % 3);
    return (
      <span
        key={i}
        aria-hidden="true"
        className={`spark ${i % 3 ? 'bg-lamp' : 'bg-paper'}`}
        style={{ '--x': `${(Math.cos(angle) * reach * 1.6).toFixed(2)}rem`, '--y': `${(Math.sin(angle) * reach).toFixed(2)}rem`, animationDelay: `${delay}s` } as React.CSSProperties}
      />
    );
  });
}
