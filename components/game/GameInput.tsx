"use client";

import { forwardRef, useEffect, useMemo, useRef } from 'react';
import { useDeviceDetection } from '@/hooks/useDeviceDetection';
import { letterStates } from '@/lib/letters';

interface GameInputProps {
    userInput: string;
    onInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onSubmit: (e: React.FormEvent) => void;
    isWrong: boolean;
    isCorrect: boolean;
    isTransitioning: boolean;
    isDisabled: boolean;
    /** Typing mode: the word to type over. */
    target?: string;
    /** Memory mode: the word while it is on show. */
    flash?: string;
    /** Memory mode: how long it stays, drawn as a line running out under it. */
    flashSeconds?: number;
    /** Goes up by one per wrong answer; each step shakes the word. */
    mistakes: number;
    /** The word that reached a new level: it turns green and hops. */
    done?: boolean;
    /** Hangs under the word without moving it. */
    below?: React.ReactNode;
}

const letterStyle = {
    todo: '',
    ok: 'text-lamp',
    bad: 'text-brick underline decoration-4 underline-offset-4',
};

// The dark edge keeps it visible when smoke drifts behind
const caret = 'absolute inset-x-[4%] bottom-[0.12em] h-[3px] bg-lamp outline-1 outline-night sm:h-1 sm:outline-2';

const GameInput = forwardRef<HTMLInputElement, GameInputProps>(({
    userInput, onInputChange, onSubmit, isWrong, isCorrect, isTransitioning, isDisabled, target, flash, flashSeconds, mistakes, done = false, below,
}, ref) => {
    const { isMobile } = useDeviceDetection();
    const form = useRef<HTMLFormElement>(null);
    // In E2E environments, allow programmatic typing even on mobile (disable readOnly)
    const isE2E = useMemo(() => {
        if (typeof window === 'undefined') return false;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return (navigator as any).webdriver || (window as any).__PLAYWRIGHT_E2E__ === true;
    }, []);

    // The answer box has no visible frame, so a stray click must not leave typing with nowhere to go.
    useEffect(() => {
        const refocus = () => {
            if (document.activeElement === document.body) form.current?.querySelector('input')?.focus();
        };
        window.addEventListener('keydown', refocus);
        return () => window.removeEventListener('keydown', refocus);
    }, []);

    // Animated in place: remounting to replay a CSS animation would drop focus mid-word.
    const box = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (mistakes === 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        box.current?.animate?.([0, -8, 0, 8, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 240, easing: 'steps(4)' });
    }, [mistakes]);

    const overlay = target ?? flash;
    const length = Math.max(overlay?.length ?? 0, userInput.length, 7);

    return (
        <form ref={form} onSubmit={onSubmit} className="relative w-full" style={{ '--n': length } as React.CSSProperties}>
            <div ref={box} className="relative mx-auto flex max-w-full justify-center">
                {target !== undefined && (
                    <p className={`word ${done ? 'text-leaf' : isTransitioning ? 'invisible' : ''}`} aria-label={target}>
                        {letterStates(target, userInput).map(({ char, state }, i) => (
                            <span key={i} className={`relative ${done ? 'word-hop' : letterStyle[state]}`} style={done ? { animationDelay: `${i * 35}ms` } : undefined}>
                                {char}
                                {!done && i === userInput.length && <span className={`cursor-blink ${caret}`} />}
                            </span>
                        ))}
                    </p>
                )}
                {flash !== undefined && (
                    <>
                        <p className="word text-lamp">{flash}</p>
                        <span key={flash} aria-hidden="true" className="absolute left-1/2 top-full mt-1 h-2.5 w-[min(20rem,70vw)] -translate-x-1/2 bg-night outline-2 outline-night">
                            <span data-testid="view-timer" className="view-timer block h-full" style={{ '--view': `${flashSeconds}s` } as React.CSSProperties} />
                        </span>
                    </>
                )}
                {overlay === undefined && (
                    <p aria-hidden="true" className={`word ${done ? 'word-hop' : ''} ${isWrong ? 'text-brick' : isCorrect ? 'text-leaf' : 'text-lamp'}`}>
                        {userInput.slice(0, -1)}
                        {/* The cursor sits under the letter just typed, or alone before the first one */}
                        <span className="relative inline-block min-w-[0.45em] whitespace-pre">
                            {userInput.slice(-1) || '\u200b'}
                            {!isWrong && !isCorrect && <span className={`${isDisabled ? 'opacity-30' : 'cursor-blink'} ${caret}`} />}
                        </span>
                    </p>
                )}
                <input
                    ref={ref}
                    type="text"
                    value={userInput}
                    onChange={onInputChange}
                    placeholder="Type your answer here..."
                    aria-label="พิมพ์คำตอบ"
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    disabled={isDisabled}
                    readOnly={isMobile && !isE2E} // Prevent native keyboard on mobile, but allow E2E to type
                    className="absolute inset-0 w-full opacity-0" // the drawn word and cursor stand in for it
                />
            </div>
            {below}
        </form>
    );
});

GameInput.displayName = 'GameInput';

export default GameInput;
