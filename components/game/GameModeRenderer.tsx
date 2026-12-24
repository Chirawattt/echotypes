import EchoMode from '@/components/game/modes/EchoMode';
import TypingMode from '@/components/game/modes/TypingMode';
import MemoryMode from '@/components/game/modes/MemoryMode';
import { Word } from '@/lib/types';

interface GameModeRendererProps {
    modeId: string;
    word: Word;
    currentWordIndex: number;
    isTransitioning: boolean;
    isWrong: boolean;
    gameStyle: 'practice' | 'challenge';
    // Echo
    onSpeak: (text: string) => void;
    onTimeUp: () => void;
    spokenCount: number;
    onCountdownChange: (isCountingDown: boolean) => void;
    onTimerReady: (stopTimer: () => void) => void;
    onTimeLeftChange: (timeLeft: number) => void;
    setSpeakAgainUsed: (used: boolean) => void;
    // Memory
    isWordVisible: boolean;
    onMemoryTimeUp: () => void;
    onMemoryTimeLeftChange: (timeLeft: number) => void;
    onMemoryTimerReady: (stopTimer: () => void) => void;
    ddaLevel?: number;
    viewingTime?: number;
    // Echo and Memory: where their clock and buttons go
    controls: HTMLElement | null;
}

export default function GameModeRenderer(props: GameModeRendererProps) {
    const { modeId, word, currentWordIndex, isTransitioning, gameStyle } = props;

    if (modeId === 'echo') {
        return (
            <EchoMode
                currentWordObject={word}
                isTransitioning={isTransitioning}
                onSpeak={props.onSpeak}
                gameStyle={gameStyle}
                currentWordIndex={currentWordIndex}
                onTimeUp={props.onTimeUp}
                spokenCount={props.spokenCount}
                onCountdownChange={props.onCountdownChange}
                onTimerReady={props.onTimerReady}
                onTimeLeftChange={props.onTimeLeftChange}
                setSpeakAgainUsed={props.setSpeakAgainUsed}
                controls={props.controls}
            />
        );
    }

    if (modeId === 'typing') {
        return <TypingMode currentWordObject={word} isTransitioning={isTransitioning} gameStyle={gameStyle} isWrong={props.isWrong} />;
    }

    if (modeId === 'memory') {
        return (
            <MemoryMode
                currentWordObject={word}
                currentWordIndex={currentWordIndex}
                isWordVisible={props.isWordVisible}
                gameStyle={gameStyle}
                onTimeUp={props.onMemoryTimeUp}
                onTimeLeftChange={props.onMemoryTimeLeftChange}
                onTimerReady={props.onMemoryTimerReady}
                ddaLevel={props.ddaLevel}
                viewingTime={props.viewingTime}
                controls={props.controls}
            />
        );
    }

    return null;
}
