"use client";

import { useCallback, useState, useEffect } from 'react';
import Crown from '@/components/game/Crown';
import RankBoard from '@/components/game/RankBoard';
import { nextAim, type Rival, type Standing } from '@/lib/rivals';
import { playSfx } from '@/lib/sfx';

export type SaveState = 'saving' | 'saved' | null;

/** The ticket's count-up and stamp are over by then. */
const AFTER_TICKET = 1700;

/** The player's place under the ticket. A rank that moved is played out on a big board first. */
export default function RankReveal({ standing, rivals, guest, save }: { standing: Standing; rivals: Rival[]; guest: boolean; save: SaveState }) {
    // As it was when the results arrived, so a late save cannot replay the climb
    const [{ from, to, isNew, beyond, outside, best }] = useState(standing);
    const [players] = useState(rivals);
    const moved = from > to && !outside;
    const [stage, setStage] = useState<'waiting' | 'board' | 'line'>(moved ? 'waiting' : 'line');

    useEffect(() => {
        if (!moved) return;
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const timer = setTimeout(() => setStage('board'), still ? 0 : AFTER_TICKET);
        return () => clearTimeout(timer);
    }, [moved]);

    const closed = useCallback(() => setStage('line'), []);
    const top = to === 0 && !outside;
    const crowned = top && stage === 'line';

    useEffect(() => {
        if (crowned && moved) playSfx('crown', matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.35);
    }, [crowned, moved]);

    const title = outside ? 'ยังอยู่นอก 100 อันดับแรก'
        : guest ? `ถ้าบันทึก จะได้อันดับ ${to + 1}`
        : moved ? `อันดับ ${to + 1} · ขึ้น ${from - to}${beyond ? '+' : ''} อันดับ`
        : isNew ? `สถิติใหม่ ยังอยู่อันดับ ${to + 1}`
        : `สถิติของคุณอยู่อันดับ ${to + 1}`;
    const saved = save === 'saved' ? 'บันทึกคะแนนแล้ว · ' : save === 'saving' ? 'กำลังบันทึกคะแนน… · ' : '';

    return (
        <>
            <div data-testid="rank-line" className={`relative ${top ? 'mt-7' : 'mt-3'} ${stage === 'line' ? '' : 'invisible'}`}>
                {/* The frame is drawn behind, so the crown can stick out past its notched corners */}
                <span aria-hidden="true" className="notch absolute inset-0 bg-dusk" />
                <span aria-hidden="true" className="absolute inset-[3px] bg-night" />
                <div className="relative flex min-h-14 items-center gap-3.5 px-4 py-2">
                    <span className="relative shrink-0 bg-paper px-2.5 py-0.5 text-2xl font-bold text-night">
                        {outside ? '100+' : `#${to + 1}`}
                        {crowned && (
                            <span aria-hidden="true" data-testid="rank-crown" className="rank-crown absolute bottom-full left-1/2 -ml-[21px] mb-0.5">
                                <Crown className="rank-crown-art block h-[30px] w-[42px]" />
                            </span>
                        )}
                    </span>
                    <p role="status">
                        <b className="block leading-snug">{title}</b>
                        <span className="block text-sm text-mist">{saved}{nextAim(players, to)}</span>
                    </p>
                </div>
            </div>
            {stage === 'board' && (
                <RankBoard rivals={players} from={from} to={to} best={best} beyond={beyond} guest={guest} save={save} onClose={closed} />
            )}
        </>
    );
}
