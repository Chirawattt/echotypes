'use client';

import { useEffect, useRef } from 'react';

interface Gust { x: number; y: number; d: number; w: number; curl: boolean; phase: number }

/**
 * 8-bit wind sweeping past while a long streak speeds the train up. It keeps to the sky and the
 * ground, clear of the word in the middle, and stays away when reduced motion is asked for.
 */
export default function StreakWind({ tier }: { tier: number }) {
    const ref = useRef<HTMLCanvasElement>(null);
    // Read by the loop, so a new step never restarts it and the gusts on screen carry on
    const step = useRef(tier);
    step.current = tier;
    const gusts = useRef<Gust[]>([]);

    useEffect(() => {
        const canvas = ref.current;
        const g = canvas?.getContext('2d');
        if (!canvas || !g || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        let frame = 0;
        let last = performance.now();
        const draw = (now: number) => {
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            const px = innerWidth <= 760 ? 3 : 4;
            const width = Math.ceil(innerWidth / px), height = Math.ceil(innerHeight / px);
            if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
            const fast = step.current >= 3;

            if (Math.random() < dt * (fast ? 11 : 7)) {
                // depth 0 is far (thin, faint, slow), 2 is close; a few close ones curl
                const d = Math.floor(Math.random() * 3);
                const y = Math.random() < 0.6 ? 0.1 + Math.random() * 0.2 : 0.76 + Math.random() * 0.18;
                gusts.current.push({ x: width, y: y * height, d, w: (16 + d * 12) * (fast ? 1.2 : 1), curl: d > 0 && Math.random() < 0.08, phase: Math.random() * 6 });
            }

            g.clearRect(0, 0, width, height);
            gusts.current = gusts.current.filter((w) => w.x > -90);
            for (const w of gusts.current) {
                w.x -= width * (0.65 + w.d * 0.33) * (fast ? 1.4 : 1) * dt;
                const alpha = [0.22, 0.34, 0.55][w.d];
                const n = Math.round(w.w / 3);
                // head to tail in 3px steps: bright at the front, breaking into dashes behind
                for (let i = 0; i < n; i++) {
                    const k = i / n;
                    if (k > 0.6 && i % 2) continue;
                    g.globalAlpha = alpha * (1 - k * 0.85);
                    g.fillStyle = i < 2 ? '#fff3cf' : '#cfcaf0';
                    const wave = Math.sin(w.phase + i * 0.35 + w.x * 0.03) * (w.d === 2 ? 1.6 : 1);
                    g.fillRect(Math.round(w.x + i * 3), Math.round(w.y + wave), 3, k < 0.3 && w.d === 2 ? 2 : 1);
                }
                if (w.curl) {
                    g.globalAlpha = alpha;
                    g.fillStyle = '#fff3cf';
                    for (const [x, y] of [[-2, -1], [-4, -2], [-5, -4], [-5, -6], [-3, -7], [-1, -7], [0, -5], [-1, -4], [-2, -4]]) {
                        g.fillRect(Math.round(w.x) + x, Math.round(w.y) + y, 2, 2);
                    }
                }
            }
            frame = requestAnimationFrame(draw);
        };
        frame = requestAnimationFrame(draw);
        return () => cancelAnimationFrame(frame);
    }, []);

    return <canvas ref={ref} data-testid="streak-wind" aria-hidden="true" className="pointer-events-none fixed inset-0 -z-[5] h-full w-full [image-rendering:pixelated]" />;
}
