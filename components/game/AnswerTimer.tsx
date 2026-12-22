import Segments from './Segments';

/** Five-second answer clock shared by the Echo and Memory challenges. */
export default function AnswerTimer({ timeLeft, note }: { timeLeft: number; note: string }) {
  const low = timeLeft <= 2;
  return (
    <div className="mx-auto w-full max-w-sm">
      <div className="mb-1 flex items-baseline justify-between">
        <span className={`font-pixel text-3xl leading-none tabular-nums ${low ? 'text-brick' : 'text-lamp'}`}>{timeLeft.toFixed(1)}</span>
        <span>{low ? 'ใกล้หมดเวลา' : note}</span>
      </div>
      <Segments value={timeLeft} max={5} count={10} low={low} label="เวลาที่เหลือสำหรับตอบ" />
    </div>
  );
}
