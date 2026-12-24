"use client";

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useSceneStore } from '@/lib/stores/sceneStore';
import { findMode } from '@/lib/modes';
import type { TrainScene, View } from './trainScene';

const viewOf = (path: string): View =>
  /^\/play\/[^/]+\/dda\/play/.test(path) ? 'play' : path === '/' || path.startsWith('/play') ? 'home' : 'still';

export default function SceneCanvas() {
  const pathname = usePathname() ?? '/';
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<TrainScene | null>(null);
  const view = useRef<View>(viewOf(pathname));

  useEffect(() => {
    let gone = false;
    const apply = () => scene.current?.apply(useSceneStore.getState(), view.current);
    import('./trainScene')
      .then(({ createTrainScene }) => {
        if (gone || !host.current) return;
        scene.current = createTrainScene(host.current);
        apply();
      })
      // No WebGL: the body's flat sky stays and the game plays without the train.
      .catch((error) => console.warn('Train scene unavailable:', error));
    const unsubscribe = useSceneStore.subscribe(apply);
    return () => {
      gone = true;
      unsubscribe();
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    view.current = viewOf(pathname);
    const mode = findMode(pathname.split('/')[2] ?? '');
    if (mode) useSceneStore.getState().set({ mode: mode.id });
    scene.current?.apply(useSceneStore.getState(), view.current);
  }, [pathname]);

  return <div ref={host} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" />;
}
