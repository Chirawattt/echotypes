import Segments from './Segments';

/** Answer clock shared by the Echo and Memory challenges, shown in the bottom strip. */
export default function AnswerTimer({ timeLeft, max }: { timeLeft: number; max: number }) {
  const low = timeLeft <= 2;
  return (
    <>
      <span className={`w-9 shrink-0 font-pixel text-3xl leading-none tabular-nums ${low ? 'text-brick' : 'text-lamp'}`}>{timeLeft.toFixed(1)}</span>
      <Segments value={timeLeft} max={max} count={10} low={low} label="เวลาที่เหลือสำหรับตอบ" className="min-w-0 max-w-md flex-1" />
    </>
  );
}
