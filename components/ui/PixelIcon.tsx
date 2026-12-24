// Hand-drawn on a 12x12 grid. evenodd cuts the holes.
const PATHS = {
  echo: 'M1 4h2v4H1zM3 3h1v6H3zM4 2h1v8H4zM5 1h1v10H5zM8 4h1v4H8zM10 2h1v8h-1z',
  typing: 'M0 2h12v8H0zM2 4v1h1V4zM4 4v1h1V4zM7 4v1h1V4zM9 4v1h1V4zM3 7v1h6V7z',
  memory: 'M4 2h4v1h2v1h1v1h1v2h-1v1h-1v1H8v1H4V9H2V8H1V7H0V5h1V4h1V3h2zM4 4v4h4V4zM5 5h2v2H5z',
  trophy: 'M3 1h6v5H3zM5 6h2v3H5zM3 9h6v2H3zM1 2h2v3H1zM9 2h2v3H9z',
  user: 'M4 1h4v5H4zM2 7h8v4H2z',
  play: 'M2 0h2v12H2zM4 1h2v10H4zM6 3h2v6H6zM8 5h2v2H8z',
  back: 'M5 2h2v2H5zM3 4h2v4H3zM5 8h2v2H5zM5 5h6v2H5z',
  heart: 'M1 2h4v2h2V2h4v5h-1v1H9v1H8v1H7v1H5v-1H4V9H3V8H2V7H1z',
  heartEmpty: 'M1 2h4v2h2V2h4v5h-1v1H9v1H8v1H7v1H5v-1H4V9H3V8H2V7H1zM2 3v3h1v1h1v1h1v1h2V8h1V7h1V6h1V3H8v2H4V3z',
  erase: 'M4 2h8v8H4zM2 4h2v4H2zM0 5h2v2H0zM6 4v1h1v2H6v1h1V7h2v1h1V7H9V5h1V4H9v1H7V4z',
  check: 'M9 2h2v2H9zM7 4h2v2H7zM5 6h2v2H5zM3 8h2v2H3zM1 6h2v2H1z',
  stove: 'M6 0h5v1h-1v2h2v1h-1v7h-1v1H8v-1H4v1H2v-1H1V4H0V3h7V1H6zM3 5v5h6V5zM6 6h1v1h1v1h1v2H4V8h1V7h1z',
  settings: 'M2 2h8v8H2zM5 0h2v2H5zM5 10h2v2H5zM0 5h2v2H0zM10 5h2v2h-2zM1 1h1v1H1zM10 1h1v1h-1zM1 10h1v1H1zM10 10h1v1h-1zM4 4v4h4V4z',
  exit: 'M1 1h6v2H3v6h4v2H1zM5 5h4V3h1v1h1v1h1v2h-1v1h-1v1H9V7H5z',
} as const;

export type IconName = keyof typeof PATHS;

export default function PixelIcon({ name, className = 'size-6' }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 12 12" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path fillRule="evenodd" d={PATHS[name]} />
    </svg>
  );
}
