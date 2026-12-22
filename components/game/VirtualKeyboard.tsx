import PixelIcon from '@/components/ui/PixelIcon';

interface VirtualKeyboardProps {
  onKeyPress: (button: string) => void;
}

const ROWS = [[...'qwertyuiop'], [...'asdfghjkl'], [...'zxcvbnm', '{bksp}'], ["'", '-', '{space}', '{enter}']];
const NAMES: Record<string, string> = { '{bksp}': 'ลบ', '{space}': 'เว้นวรรค', "'": 'อะพอสทรอฟี', '-': 'ขีด' };
const LOOK: Record<string, string> = {
  '{enter}': 'grow-[3] bg-(--ink)! text-night font-sans text-lg! font-semibold',
  '{space}': 'grow-[2] font-sans text-base!',
  '{bksp}': 'grow-[1.6]',
};

export default function VirtualKeyboard({ onKeyPress }: VirtualKeyboardProps) {
  return (
    <div className="flex w-full flex-col gap-1.5 bg-night px-1 pb-2.5 pt-2 short:gap-1 short:py-1" data-testid="virtual-keyboard">
      {ROWS.map((row, i) => (
        <div key={i} className={`flex gap-1 ${i === 1 ? 'px-[5%]' : ''}`}>
          {row.map((key) => (
            <button
              key={key}
              type="button"
              aria-label={NAMES[key]}
              // Act on press, not release, so fast thumbs do not drop letters. detail is 0 for keyboard and screen reader clicks.
              onPointerDown={(e) => { e.preventDefault(); onKeyPress(key); }}
              onClick={(e) => { if (e.detail === 0) onKeyPress(key); }}
              className={`flex h-12 short:h-11 flex-1 basis-0 select-none items-center justify-center bg-dusk font-pixel text-3xl leading-none focus-visible:-outline-offset-4 active:bg-lamp active:text-night ${LOOK[key] ?? ''}`}
            >
              {key === '{bksp}' ? <PixelIcon name="erase" /> : key === '{enter}' ? 'ส่งคำตอบ' : key === '{space}' ? 'เว้นวรรค' : key}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
