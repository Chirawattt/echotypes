"use client";

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Crown from '@/components/game/Crown';
import type { SaveState } from '@/components/game/RankReveal';
import { nextAim, type Rival } from '@/lib/rivals';
import { playSfx, playTick, stopSfx } from '@/lib/sfx';

/** Height of a row and the gap under it, in px. */
const ROW = 44;
const RISE = 850;
const HOLD = 900;
const EXIT = 450;
const SPARK = ['bg-lamp', 'bg-leaf', 'bg-brick'];

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const count = (n: number) => n.toLocaleString('en-US');

/** A round of pixels flying out from one point. */
function burst(stage: HTMLElement, x: number, y: number, colour: string) {
    playSfx('firework');
    for (let i = 0; i < 18; i++) {
        const angle = (i / 18) * Math.PI * 2;
        const reach = i % 2 ? 70 : 44;
        const [dx, dy] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
        const spark = document.createElement('i');
        spark.className = `pointer-events-none absolute z-10 size-[7px] ${colour}`;
        spark.style.left = `${x}px`;
        spark.style.top = `${y}px`;
        stage.appendChild(spark);
        spark.animate([
            { translate: '0 0', opacity: 1 },
            { translate: `${dx}px ${dy}px`, opacity: 1, offset: 0.6 },
            { translate: `${dx}px ${dy + 30}px`, opacity: 0 },
        ], { duration: 1100, easing: 'ease-out', fill: 'forwards' }).onfinish = () => spark.remove();
    }
}

/** The big board: the player's row climbs past everyone beaten, holding its breath before the last one. */
export default function RankBoard({ rivals, from, to, best, beyond, guest, save, onClose }: {
    rivals: Rival[];
    /** Players ahead before the run, and after it. */
    from: number;
    to: number;
    best: number;
    /** The old rank is past the players fetched. */
    beyond: boolean;
    guest: boolean;
    save: SaveState;
    onClose: () => void;
}) {
    const stage = useRef<HTMLDivElement>(null);
    const [phase, setPhase] = useState<'rise' | 'climb' | 'charge' | 'done'>('rise');
    const [open, setOpen] = useState(false);
    /** The player's place on the way up, in rows; fractions are between two players. */
    const [at, setAt] = useState(from);
    const [visible] = useState(() => (window.innerHeight < 640 ? 5 : 7));
    const finish = useRef<() => void>(() => {});
    const leave = useRef<ReturnType<typeof setTimeout>>(undefined);
    const doneAt = useRef(0);

    // The climb: rise, run up to the last player, hold, hit
    useEffect(() => {
        const timers: ReturnType<typeof setTimeout>[] = [];
        let frame = 0;
        let over = false;
        const later = (run: () => void, ms: number) => timers.push(setTimeout(run, ms));
        const tween = (a: number, b: number, ms: number, ease: (k: number) => number, onStep: (p: number) => void, then: () => void) => {
            const start = performance.now();
            const step = (now: number) => {
                const k = Math.min(1, Math.max(0, now - start) / ms);
                const p = a + (b - a) * ease(k);
                setAt(p);
                onStep(p);
                if (k < 1) frame = requestAnimationFrame(step);
                else then();
            };
            frame = requestAnimationFrame(step);
        };
        const end = () => {
            if (over) return;
            over = true;
            cancelAnimationFrame(frame);
            timers.forEach(clearTimeout);
            doneAt.current = performance.now();
            setOpen(true);
            setAt(to);
            setPhase('done');
            stopSfx();
            playSfx('hit');
            playSfx(to ? 'pass' : 'first', 0.12);
        };
        finish.current = end;
        stage.current?.focus({ preventScroll: true });

        if (reduced()) {
            end();
        } else {
            playSfx('lift');
            later(() => setOpen(true), 30);
            const charge = () => {
                setPhase('charge');
                playSfx('charge');
                later(() => tween(to + 1, to, 160, (k) => k * k * k, () => {}, end), HOLD);
            };
            later(() => {
                if (from - to <= 1) return charge();
                setPhase('climb');
                let passed = from;
                let ticked = 0;
                tween(from, to + 1, Math.min(2400, 800 + (from - to) * 45), (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2), (p) => {
                    const now = performance.now();
                    if (Math.round(p) === passed || now - ticked < 60) return;
                    passed = Math.round(p);
                    ticked = now;
                    playTick((from - passed) / (from - to));
                }, charge);
            }, RISE);
        }
        return () => {
            over = true;
            cancelAnimationFrame(frame);
            timers.forEach(clearTimeout);
        };
    }, [from, to]);

    useEffect(() => () => clearTimeout(leave.current), []);

    // The hit, then fireworks: two bursts, or for first place until the board is closed
    useEffect(() => {
        const root = stage.current;
        if (phase !== 'done' || !open || !root || reduced()) return;
        const part = (name: string) => root.querySelector<HTMLElement>(`[data-${name}]`)!;
        part('frame').animate(['0 0', '0 12px', '-9px -6px', '8px 4px', '-4px -2px', '0 0'].map((translate) => ({ translate })), { duration: 420 });
        part('flash').animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 320, easing: 'ease-out' });
        part('me').animate([{ scale: '1.18 1.18' }, { scale: '1.04 .72', offset: 0.35 }, { scale: '.98 1.12', offset: 0.65 }, { scale: '1 1' }], { duration: 480 });
        part('rank').animate([{ scale: 2 }, { scale: 0.88, offset: 0.55 }, { scale: 1 }], { duration: 520, easing: 'ease-out' });

        const row = part('me').getBoundingClientRect();
        const ring = document.createElement('i');
        ring.className = 'pointer-events-none absolute border-4 border-lamp';
        Object.assign(ring.style, { left: `${row.left}px`, top: `${row.top}px`, width: `${row.width}px`, height: `${row.height}px` });
        root.appendChild(ring);
        ring.animate([{ scale: 1, opacity: 1 }, { scale: '1.25 2.6', opacity: 0 }], { duration: 500, easing: 'ease-out' }).onfinish = () => ring.remove();

        let timer: ReturnType<typeof setTimeout>;
        let n = 0;
        const fire = () => {
            const colour = SPARK[n % SPARK.length];
            if (to === 0) {
                const half = n % 2 ? 0.55 : 0.05;
                burst(root, innerWidth * (half + Math.random() * 0.4), innerHeight * (0.08 + Math.random() * 0.6), colour);
                timer = setTimeout(fire, 220 + Math.random() * 200);
            } else {
                const card = part('frame').getBoundingClientRect();
                burst(root, card.left + card.width * (n % 2 ? 0.85 : 0.15), card.top + (n % 2 ? 10 : 20), colour);
                if (n === 0) timer = setTimeout(fire, 260);
            }
            n++;
        };
        timer = setTimeout(fire, 350);
        return () => {
            clearTimeout(timer);
            root.querySelectorAll(':scope > i:not([data-flash])').forEach((el) => el.remove());
        };
    }, [phase, open, to]);

    const [closing, setClosing] = useState(false);
    /** The first press skips to the result, the next one closes. */
    const press = () => {
        if (closing) return;
        if (phase !== 'done') return finish.current();
        if (performance.now() - doneAt.current < 350) return;
        stopSfx();
        playSfx('close');
        setClosing(true);
        setOpen(false);
        leave.current = setTimeout(onClose, reduced() ? 0 : EXIT);
    };

    const rank = Math.round(at);
    const shown = Math.min(visible, rivals.length + 1);
    // The player stays in the middle while the others go by, and moves to an end of the list only at its ends
    const offset = Math.max(0, Math.min(at - (shown >> 1), rivals.length + 1 - shown));
    const rows = rivals.map((rival, i) => ({ rival, i })).slice(Math.max(0, Math.floor(offset) - 2), Math.ceil(offset) + shown + 1);
    const place = (position: number) => ({ transform: `translateY(${(position - offset) * ROW}px)` });
    const unknown = beyond && rank >= from;
    const moved = from - rank;
    const charging = phase === 'charge';
    const done = phase === 'done';
    const who = done ? (to === 0 ? 'คุณขึ้นที่ 1!' : `แซง ${rivals[to].name}${from - to > 1 ? ` และอีก ${from - to - 1}${beyond ? '+' : ''} คน` : ''}`)
        : charging ? `อีกคนเดียว... ${rivals[to].name}`
        : moved > 0 ? `แซง ${rivals[rank].name}!` : ' ';
    const line = 'absolute inset-x-0 top-0 flex h-10 items-center gap-3 px-3.5 text-lg';

    return createPortal(
        <div
            ref={stage}
            role="dialog"
            aria-modal="true"
            aria-label="อันดับของคุณ"
            data-testid="rank-board"
            data-phase={phase}
            tabIndex={-1}
            onClick={press}
            onKeyDown={(e) => {
                if (!['Escape', 'Enter', ' ', 'Tab'].includes(e.key)) return;
                e.preventDefault();
                if (e.key !== 'Tab' && !e.repeat) press();
            }}
            className={`fixed inset-0 z-[60] flex cursor-pointer items-center justify-center overflow-hidden p-3 text-paper outline-none transition-[background-color,backdrop-filter] duration-500 ${open ? 'bg-night/70 backdrop-blur-sm' : 'bg-night/0'}`}
        >
            <div className={`w-full max-w-[500px] text-center transition-[translate,scale] duration-700 ease-[cubic-bezier(.2,1.15,.35,1)] ${open ? '' : 'translate-y-[100vh]'} ${charging ? 'scale-[1.04]' : ''}`}>
                <div data-frame className="notch bg-lamp p-1">
                    <div className="notch bg-night px-4 pb-3 pt-3.5 short:pt-2">
                        <p className="text-base">
                            {guest ? 'ถ้าบันทึก จะได้อันดับ' : 'อันดับของคุณ'}
                            {!guest && save && (
                                <span className="text-leaf">{save === 'saved' ? ' · บันทึกคะแนนแล้ว' : ' · กำลังบันทึก…'}</span>
                            )}
                        </p>
                        <div className="relative mb-3 mt-1 flex items-center justify-center gap-3.5 short:mb-1.5">
                            {done && to === 0 && <span className="rank-crown-drop"><Crown className="h-[46px] w-16" /></span>}
                            <b data-rank className="font-pixel text-7xl font-normal leading-none text-lamp tabular-nums short:text-5xl">#{unknown ? '100+' : rank + 1}</b>
                            {moved > 0 && !guest && <span className="bg-leaf px-2.5 py-0.5 font-pixel text-3xl leading-none text-night">▲{moved}{beyond ? '+' : ''}</span>}
                        </div>
                        {/* Clipped above and below only, so the player's row can burst out sideways */}
                        <div aria-hidden="true" className="relative text-left [clip-path:inset(0_-60px)]" style={{ height: shown * ROW - 4 }}>
                            {rows.map(({ rival, i }) => {
                                const beaten = i >= rank && i < from;
                                const target = charging && i === to;
                                return (
                                    <div
                                        key={i}
                                        className={`${line} ${target ? 'bg-brick font-bold text-night' : 'bg-dusk'} ${charging && !target ? 'opacity-25' : beaten && !target ? 'opacity-60' : ''}`}
                                        // A row steps down as the player's row goes past it
                                        style={place(i + Math.min(1, Math.max(0, i + 1 - at)))}
                                    >
                                        <span className="w-12 font-bold">#{i < rank ? i + 1 : i + 2}</span>
                                        <span className="min-w-0 flex-1 truncate">
                                            {rival.name}
                                            {beaten && !target && <span className="ml-1 text-sm font-bold text-leaf">แซงแล้ว</span>}
                                        </span>
                                        <span className="tabular-nums">{count(rival.score)}</span>
                                    </div>
                                );
                            })}
                            <div className="absolute inset-x-0 top-0 z-10" style={place(at)}>
                                <div data-me className={`flex h-10 items-center gap-3 bg-lamp px-3.5 text-lg font-bold text-night transition-[scale] duration-300 ${charging ? 'rank-tremble scale-[1.07]' : ''}`}>
                                    <span className="w-12">#{unknown ? '100+' : rank + 1}</span>
                                    <span className="flex-1">คุณ</span>
                                    <span className="tabular-nums">{count(best)}</span>
                                </div>
                            </div>
                        </div>
                        <p role="status" className="mt-3 text-[22px] font-bold leading-snug short:mt-1.5 short:text-lg">{who}</p>
                        <p className="min-h-5 text-sm text-mist">{done ? nextAim(rivals, to) : ''}</p>
                    </div>
                </div>
                <p className={`mt-4 short:mt-2 ${done ? 'rank-hint' : 'invisible'}`}>กดที่ไหนก็ได้เพื่อปิด</p>
            </div>
            <i data-flash className="pointer-events-none absolute inset-0 bg-white opacity-0" />
        </div>,
        document.body,
    );
}
