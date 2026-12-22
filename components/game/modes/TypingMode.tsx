import Meaning from '../Meaning';
import { Word } from '@/lib/types';

interface TypingModeProps {
  currentWordObject: Word;
  isTransitioning: boolean;
  gameStyle: 'practice' | 'challenge';
  isWrong: boolean;
}

export default function TypingMode({ currentWordObject, isTransitioning, gameStyle, isWrong }: TypingModeProps) {
  if (isTransitioning) return <p className="text-xl">กำลังเปลี่ยนราง</p>;
  return (
    <>
      <Meaning word={currentWordObject} />
      <p className="halo" aria-live="polite">
        {isWrong ? 'คำที่แล้วยังไม่ตรง ลองคำนี้ต่อได้เลย' : currentWordObject.isRetry ? 'คำที่พลาดกลับมาแล้ว ลองอีกครั้ง' : gameStyle === 'challenge' ? 'Keep your energy up!' : 'พิมพ์แล้วกด Enter'}
      </p>
    </>
  );
}
