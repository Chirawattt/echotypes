/** One letter per pixel: o outline, h shine, l gold, e shade, r ruby, b sapphire, w glint. */
const ART = [
  '.........ooo.........',
  '........owrro........',
  '.ooo....orrro....ooo.',
  'owllo....ooo....owllo',
  'olleo...ohleo...olleo',
  '.ooo....ohleo....ooo.',
  '.ohlo..ohlleeo..ohlo.',
  '.ohlloohlllleeoohleo.',
  '.ohllllllllllllllleo.',
  '.ooooooooooooooooooo.',
  '.ohhhhhhhhhhhhhhhhho.',
  '.olwrllllwbbllllwrlo.',
  '.olrrllllbbbllllrrlo.',
  '.oeeeeeeeeeeeeeeeeeo.',
  '..ooooooooooooooooo..',
];
const FILLS: Record<string, string> = {
  o: 'fill-night', h: 'fill-paper', l: 'fill-lamp', e: 'fill-ember', r: 'fill-brick', b: 'fill-mist', w: 'fill-white',
};
/** Neighbouring pixels of one colour drawn as a single strip. */
const STRIPS = ART.flatMap((row, y) =>
  Array.from(row.matchAll(/([ohlerbw])\1*/g), (run) => ({ x: run.index, y, width: run[0].length, fill: FILLS[run[1]] })),
);

/** The crown worn by whoever leads the board, drawn in pixels. Size it 7:5 so the pixels stay square. */
export default function Crown({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 21 15" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      {STRIPS.map(({ x, y, width, fill }) => <rect key={`${x}-${y}`} x={x} y={y} width={width} height={1} className={fill} />)}
    </svg>
  );
}
