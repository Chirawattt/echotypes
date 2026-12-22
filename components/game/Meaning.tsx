import { Word } from '@/lib/types';

export default function Meaning({ word }: { word: Word }) {
  return (
    <p className="halo text-xl font-medium short:text-base sm:text-2xl">
      {word.type && <span className="mr-3 text-base font-normal">{word.type}</span>}
      {word.meaning}
    </p>
  );
}
