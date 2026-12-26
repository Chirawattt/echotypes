import Clue from '../Clue';
import { useGameStore } from '@/lib/stores/gameStore';
import { Word } from '@/lib/types';

interface TypingModeProps {
  currentWordObject: Word;
  isTransitioning: boolean;
  gameStyle: 'practice' | 'challenge';
  isWrong: boolean;
}

export default function TypingMode({ currentWordObject, isTransitioning, gameStyle, isWrong }: TypingModeProps) {
  // The clue stays up while the word that reached a station is celebrated
  const arriving = useGameStore((s) => s.status === 'arriving');
  if (isTransitioning && !arriving) return <p className="text-xl">กำลังเปลี่ยนราง</p>;
  return (
    <Clue
      word={currentWordObject}
      note={isWrong ? 'คำที่แล้วยังไม่ตรง ลองคำนี้ต่อได้เลย' : currentWordObject.isRetry ? 'คำที่พลาดกลับมาแล้ว ลองอีกครั้ง' : gameStyle === 'challenge' ? 'พิมพ์ต่อเนื่อง อย่าให้ไฟดับ' : 'พิมพ์แล้วกด Enter'}
    />
  );
}
