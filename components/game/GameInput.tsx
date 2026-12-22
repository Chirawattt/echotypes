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
    /** Goes up by one per wrong answer; each step shakes the word. */
    mistakes: number;
}

const letterStyle = {
    todo: '',
    ok: 'text-lamp',
    bad: 'text-brick underline decoration-4 underline-offset-4',
};

const GameInput = forwardRef<HTMLInputElement, GameInputProps>(({
    userInput, onInputChange, onSubmit, isWrong, isCorrect, isTransitioning, isDisabled, target, flash, mistakes,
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
        <form ref={form} onSubmit={onSubmit} className="w-full" style={{ '--n': length } as React.CSSProperties}>
            <div ref={box} className="relative mx-auto flex max-w-full justify-center">
                {target !== undefined && (
                    <p className={`word ${isTransitioning ? 'invisible' : ''}`} aria-label={target}>
                        {letterStates(target, userInput).map(({ char, state }, i) => (
                            <span key={i} className={`relative ${letterStyle[state]}`}>
                                {char}
                                {i === userInput.length && <span className="cursor-blink absolute inset-x-[4%] bottom-[0.12em] h-1.5 bg-lamp sm:h-2" />}
                            </span>
                        ))}
                    </p>
                )}
                {flash !== undefined && <p className="word text-lamp">{flash}</p>}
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
                    className={overlay !== undefined
                        ? 'absolute inset-0 w-full opacity-0'
                        : `word h-[1.05em] w-full max-w-4xl border-b-4 bg-transparent text-center outline-none placeholder:font-sans placeholder:text-xl placeholder:tracking-normal placeholder:text-paper sm:placeholder:text-2xl ${
                            isWrong ? 'border-brick text-brick' : isCorrect ? 'border-leaf text-leaf' : 'border-paper/60 text-lamp focus:border-lamp'
                        }`}
                />
            </div>
        </form>
    );
});

GameInput.displayName = 'GameInput';

export default GameInput;
