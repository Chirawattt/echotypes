/** Band columns, lifted in steps towards the middle so the banner arches. */
const BAND = Array.from({ length: 64 }, (_, i) => ({ x: 16 + i, y: 2 + Math.round(5 * ((i - 31.5) / 32) ** 2) }));
/** One swallowtail, column by column from its tip: the V bitten out of the end closes over seven steps. */
const TAIL = Array.from({ length: 20 }, (_, i) => ({ x: i, gap: Math.max(0, 6 - i) }));
const HEIGHT = 18;

/** An arched pixel ribbon with folded swallowtails. Its words are laid over it. */
export default function RankRibbon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 30" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      {/* Tails, behind the band: mirrored about the middle */}
      {['', 'translate(96 0) scale(-1 1)'].map((mirror) => (
        <g key={mirror} transform={mirror || undefined}>
          {TAIL.map(({ x, gap }) => (
            <g key={x}>
              <rect className="fill-night" x={3 + x} y={11} width={1} height={gap ? 9 - gap : 17} />
              {gap > 0 && <rect className="fill-night" x={3 + x} y={19 + gap} width={1} height={9 - gap} />}
              <rect className="fill-ember" x={3 + x} y={12} width={1} height={Math.max(0, gap ? 7 - gap : 15)} />
              {gap > 0 && <rect className="fill-ember" x={3 + x} y={20 + gap} width={1} height={Math.max(0, 7 - gap)} />}
              <rect x={3 + x} y={gap ? 20 + gap : 24} width={1} height={gap ? Math.max(0, 7 - gap) : 3} fill="black" opacity={0.18} />
            </g>
          ))}
          <rect className="fill-night" x={2} y={11} width={1} height={3} />
          <rect className="fill-night" x={2} y={25} width={1} height={3} />
          {/* The fold where the tail tucks under the band */}
          {Array.from({ length: 7 }, (_, i) => (
            <rect key={i} className="fill-night" x={16 + i} y={BAND[i].y + HEIGHT} width={1} height={Math.max(0, 27 - BAND[i].y - HEIGHT - i)} />
          ))}
        </g>
      ))}

      <clipPath id="ribbon-band">
        {BAND.map(({ x, y }) => <rect key={x} x={x} y={y} width={1} height={HEIGHT} />)}
      </clipPath>
      <rect className="fill-night" x={15} y={BAND[0].y} width={1} height={HEIGHT} />
      <rect className="fill-night" x={80} y={BAND[0].y} width={1} height={HEIGHT} />
      {BAND.map(({ x, y }, i) => (
        <g key={x}>
          <rect className="fill-night" x={x} y={y - 1} width={1} height={HEIGHT + 2} />
          <rect className="fill-lamp" x={x} y={y} width={1} height={HEIGHT} />
          <rect className="fill-paper" x={x} y={y} width={1} height={2} />
          <rect className="fill-ember" x={x} y={y + HEIGHT - 3} width={1} height={3} />
          {i % 3 !== 2 && i > 1 && i < 62 && (
            <>
              <rect className="fill-ember" x={x} y={y + 3} width={1} height={1} />
              <rect className="fill-ember" x={x} y={y + HEIGHT - 5} width={1} height={1} />
            </>
          )}
        </g>
      ))}
      <g clipPath="url(#ribbon-band)">
        <path data-shine d="M8 0h7l-8 30h-7z" fill="white" opacity={0.65} style={{ transform: 'translateX(0px)' }} />
      </g>
    </svg>
  );
}
