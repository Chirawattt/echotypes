"use client";

import { useEffect, useState } from 'react';
import { LEVELS } from '@/lib/modes';

interface LevelChangeNotificationProps {
    currentLevel: number; // 1=A1, 2=A2, 3=B1, 4=B2, 5=C1, 6=C2
}

export default function LevelChangeNotification({ currentLevel }: LevelChangeNotificationProps) {
    const [previousLevel, setPreviousLevel] = useState<number>(0);
    const [showNotification, setShowNotification] = useState(false);
    const [levelChange, setLevelChange] = useState<'up' | 'down' | null>(null);

    useEffect(() => {
        // Skip first initialization
        if (previousLevel === 0) {
            setPreviousLevel(currentLevel);
            return;
        }

        // Detect level change
        if (currentLevel !== previousLevel) {
            const isLevelUp = currentLevel > previousLevel;
            setLevelChange(isLevelUp ? 'up' : 'down');
            setShowNotification(true);

            // Hide notification after 3 seconds
            const timer = setTimeout(() => {
                setShowNotification(false);
                // Reset level change state and update previous level after animation completes
                setTimeout(() => {
                    setLevelChange(null);
                    setPreviousLevel(currentLevel);
                }, 500);
            }, 3000);

            return () => clearTimeout(timer);
        }
    }, [currentLevel, previousLevel]);

    if (!showNotification || !levelChange) return null;

    return (
        <div role="status" className="panel absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-4 whitespace-nowrap px-6 py-3">
            <span className="font-medium">{levelChange === 'up' ? 'ถึงสถานีใหม่' : 'ย้อนกลับไปสถานี'}</span>
            <span className="bg-lamp px-3 py-1 font-pixel text-3xl leading-none text-night">
                {LEVELS[Math.max(1, Math.min(6, currentLevel)) - 1]}
            </span>
        </div>
    );
}
