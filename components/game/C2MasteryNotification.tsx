"use client";

import Link from 'next/link';

interface C2MasteryNotificationProps {
    show: boolean;
    totalWordsPlayed: number;
    streakCount: number;
    onContinue: () => void;
}

export default function C2MasteryNotification({ show, totalWordsPlayed, streakCount, onContinue }: C2MasteryNotificationProps) {
    if (!show) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-night/80 p-4">
            <div role="dialog" aria-modal="true" aria-labelledby="c2-title" className="panel w-full max-w-md p-8" onKeyDown={(e) => e.key === 'Escape' && onContinue()}>
                <h2 id="c2-title" className="font-pixel text-5xl leading-none text-lamp">C2 Master</h2>
                <p className="mt-4">ถึงสถานีสุดท้ายแล้ว ตอบถูก {totalWordsPlayed} คำ ติดกัน {streakCount} คำ</p>
                <p className="mt-1 text-mist">ถ้าเล่นต่อ จะได้คำจากทั้ง C1 และ C2</p>
                <div className="mt-6 flex flex-col gap-3">
                    <button autoFocus onClick={onContinue} className="btn btn-go">เล่นต่อที่ C2</button>
                    <Link href="/play" className="btn">ลองโหมดอื่น</Link>
                    <Link href="/" className="btn">กลับหน้าแรก</Link>
                </div>
            </div>
        </div>
    );
}
