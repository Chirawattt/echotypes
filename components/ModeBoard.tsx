import Link from 'next/link';
import PixelIcon from '@/components/ui/PixelIcon';
import { MODES } from '@/lib/modes';

/** Departure board: one row per mode, the whole row is the link. */
export default function ModeBoard() {
  return (
    <ul className="panel w-full self-start divide-y-4 divide-dusk">
      {MODES.map((mode) => (
        <li key={mode.id}>
          <Link
            href={`/play/${mode.id}/dda`}
            style={{ '--ink': mode.ink } as React.CSSProperties}
            className="group grid min-h-20 grid-cols-[24px_1fr_auto] items-center gap-x-4 px-4 py-3 hover:bg-(--ink) hover:text-night focus-visible:bg-(--ink) focus-visible:text-night focus-visible:-outline-offset-8 focus-visible:outline-night sm:px-5 sm:py-4"
          >
            <PixelIcon name={mode.id} className="size-6 text-(--ink) group-hover:text-night group-focus-visible:text-night" />
            <span>
              <h2 className="font-pixel text-3xl leading-none">{mode.name}</h2>
              <span className="text-mist group-hover:text-night group-focus-visible:text-night">{mode.line}</span>
            </span>
            <span className="btn btn-go size-12 p-0">
              <PixelIcon name="play" className="size-6" />
              <span className="sr-only">เริ่มเล่น</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
