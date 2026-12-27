"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import GameOver from '@/components/game/GameOver';
import type { KeptRun } from '@/lib/keptRun';
import { useGameStore } from '@/lib/stores/gameStore';
import { useSceneStore } from '@/lib/stores/sceneStore';

/** The results of a kept run, shown again after signing in without starting a new one. */
export default function ResumedResults({ run }: { run: KeptRun }) {
    const router = useRouter();
    const [ready, setReady] = useState(false);

    useEffect(() => {
        useGameStore.setState(run.store);
        useSceneStore.getState().set({ arrived: true });
        setReady(true);
        return () => useSceneStore.getState().park();
    }, [run]);

    if (!ready) return <main id="page-main" className="min-h-dvh" />;

    // Without the mark the page starts a new run, which also forgets this one
    const restart = () => router.replace(run.path.replace(/[?&]resume=1/, ''));
    return <GameOver {...run.view} finishedRun={run.save} handleRestartGame={restart} />;
}
