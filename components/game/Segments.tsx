interface SegmentsProps {
  value: number;
  max: number;
  count: number;
  label: string;
  low?: boolean;
  className?: string;
}

/** A row of pixel blocks: coals in the firebox, or seconds left to answer. */
export default function Segments({ value, max, count, label, low = false, className = '' }: SegmentsProps) {
  const on = Math.ceil((value / max) * count);
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      className={`grid gap-1 ${className}`}
      style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={`h-3 sm:h-4 ${i >= on ? 'bg-soot' : low ? 'bg-brick' : i >= count * 0.75 ? 'bg-lamp' : 'bg-ember'}`} />
      ))}
    </div>
  );
}
