"use client";

import { useEffect, useRef, useState } from 'react';
import { LEVELS } from '@/lib/modes';

interface LevelChangeNotificationProps {
    currentLevel: number; // 1=A1, 2=A2, 3=B1, 4=B2, 5=C1, 6=C2
}

/** Says when the run drops a level. Going up has its own screen, see CountdownToGame. */
export default function LevelChangeNotification({ currentLevel }: LevelChangeNotificationProps) {
    const previousLevel = useRef(currentLevel);
    const [show, setShow] = useState(false);

    useEffect(() => {
        const dropped = currentLevel < previousLevel.current;
        previousLevel.current = currentLevel;
        setShow(dropped);
        if (!dropped) return;
        const timer = setTimeout(() => setShow(false), 3000);
        return () => clearTimeout(timer);
    }, [currentLevel]);

    if (!show) return null;

    return (
        <div role="status" className="panel absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-4 whitespace-nowrap px-6 py-3">
            <span className="font-medium">ย้อนกลับไปสถานี</span>
            <span className="bg-lamp px-3 py-1 font-pixel text-3xl leading-none text-night">
                {LEVELS[Math.max(1, Math.min(6, currentLevel)) - 1]}
            </span>
        </div>
    );
}
