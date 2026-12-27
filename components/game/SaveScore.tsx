"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import PixelIcon from '@/components/ui/PixelIcon';
import { submitGameScore } from '@/lib/database';
import { KeptRun, readKeptRun, signInBackTo, writeKeptRun } from '@/lib/keptRun';

/** The address of these results, to come back to after signing in. */
const resultsPath = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('resume', '1');
    return url.pathname + url.search;
};

/** Under a guest's results: offers to sign in, and saves the run once they are back. */
export default function SaveScore({ run }: { run: Omit<KeptRun, 'path' | 'sent'> }) {
    const { status } = useSession();
    const router = useRouter();
    const [state, setState] = useState<'saving' | 'saved' | 'failed' | null>(null);
    const started = useRef(false);

    const send = useCallback(async () => {
        const kept = readKeptRun();
        if (!kept) return;
        if (kept.sent) return setState('saved');
        setState('saving');
        // A new account has to choose a name before the API takes scores
        const account = await fetch('/api/auth/register').then((res) => (res.ok ? res.json() : null)).catch(() => null);
        if (account?.registered === false) return router.replace('/auth/signup');
        writeKeptRun({ ...kept, sent: true });
        const { success } = await submitGameScore(kept.save);
        if (!success) writeKeptRun({ ...kept, sent: false });
        setState(success ? 'saved' : 'failed');
    }, [router]);

    useEffect(() => {
        if (status !== 'authenticated' || started.current) return;
        started.current = true;
        send();
    }, [status, send]);

    // A run that scored nothing is not worth signing in for
    const offer = status === 'unauthenticated' && run.save.score > 0;
    // Kept as soon as it is offered: the header's sign-in button has to find it too
    useEffect(() => {
        if (offer && !readKeptRun()?.sent) writeKeptRun({ ...run, path: resultsPath(), sent: false });
    });

    if (!offer && !state) return null;

    const [edge, title, note] = state === 'saving' ? ['bg-lamp', 'กำลังบันทึกคะแนน…', 'รอสักครู่']
        : state === 'saved' ? ['bg-leaf', 'บันทึกคะแนนแล้ว', 'คะแนนรอบนี้อยู่ในบัญชีของคุณแล้ว']
        : state === 'failed' ? ['bg-brick', 'บันทึกคะแนนไม่สำเร็จ', 'คะแนนยังเก็บไว้ เช็กอินเทอร์เน็ตแล้วกดอีกครั้ง']
        : ['bg-lamp', 'คะแนนนี้ยังไม่ได้บันทึก', 'เข้าสู่ระบบเพื่อเก็บสถิติและขึ้นอันดับ'];
    const button = 'notch flex min-h-11 w-full items-center justify-center gap-2 px-5 font-bold text-night hover:brightness-110 focus-visible:-outline-offset-4 sm:w-auto';

    return (
        <div role="status" className={`notch mt-2.5 p-[3px] ${edge}`}>
            <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-5 gap-y-2 bg-night px-3.5 py-1.5">
                <div key={state ?? 'offer'} className="flex items-center gap-3">
                    {state === 'saved' && <PixelIcon name="check" className="size-7 text-leaf" />}
                    <p>
                        <b className="block leading-snug">{title}</b>
                        <span className="block text-sm text-mist">{note}</span>
                    </p>
                </div>
                {/* First on a phone: under the ticket there is little screen left */}
                {offer && !state && (
                    <button onClick={() => signInBackTo(resultsPath())} className={`${button} bg-leaf max-sm:order-first`}>
                        <PixelIcon name="user" className="size-5" />เข้าสู่ระบบเพื่อบันทึก
                    </button>
                )}
                {state === 'failed' && <button onClick={send} className={`${button} bg-brick`}>ลองอีกครั้ง</button>}
            </div>
        </div>
    );
}
