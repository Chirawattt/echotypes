"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Loading from '@/components/ui/Loading';

export default function LoadingWords() {
    // The game hook stays on "loading" when no words arrive, so a long wait is the only sign of a failure.
    const [stuck, setStuck] = useState(false);
    useEffect(() => {
        const timer = setTimeout(() => setStuck(true), 12_000);
        return () => clearTimeout(timer);
    }, []);

    return (
        <main id="page-main" className="flex min-h-dvh flex-col items-center px-4 pt-[18vh] text-center">
            {stuck ? (
                <div role="alert" className="panel max-w-md p-6">
                    <h1 className="text-2xl font-semibold">โหลดคำศัพท์ไม่สำเร็จ</h1>
                    <p className="mt-2">เช็กอินเทอร์เน็ต แล้วลองโหลดใหม่อีกครั้ง</p>
                    <div className="mt-6 flex justify-center gap-3">
                        <button className="btn btn-go" onClick={() => window.location.reload()}>โหลดใหม่</button>
                        <Link href="/play" className="btn">เลือกโหมด</Link>
                    </div>
                </div>
            ) : (
                <Loading label="กำลังเตรียมคำศัพท์ของคุณ..." className="text-balance text-2xl font-semibold sm:text-3xl" />
            )}
        </main>
    );
}
