"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import PixelIcon from "@/components/ui/PixelIcon";
import { useSettingsStore } from "@/lib/stores/settingsStore";
import { playWord } from "@/lib/wordAudio";

function Volume({ label, value, step, onChange }: { label: string; value: number; step: number; onChange: (value: number) => void }) {
  const percent = Math.round(value * 100);
  const text = percent ? `${percent}%` : "ปิด";
  return (
    <label className="block">
      <span className="flex justify-between font-medium">
        {label}
        <span aria-hidden="true" className="text-lamp tabular-nums">{text}</span>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        step={step}
        value={percent}
        aria-label={label}
        aria-valuetext={text}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="pixel-range"
        style={{ "--fill": `${percent}%` } as React.CSSProperties}
      />
    </label>
  );
}

export default function SettingsMenu({ className = "" }: { className?: string }) {
  const { music, effects, voice, set } = useSettingsStore();
  const inRun = usePathname()?.endsWith("/dda/play");
  const button = useRef<HTMLButtonElement>(null);
  const sample = useRef<HTMLAudioElement | null>(null);
  const [effectStep, setEffectStep] = useState(10);

  useEffect(() => {
    void useSettingsStore.persist.rehydrate();
    // iPhones ignore volume on audio elements, so effects can only be on or off there
    const probe = new Audio();
    probe.volume = 0.5;
    if (probe.volume !== 0.5) setEffectStep(100);
  }, []);

  const changeEffects = (value: number) => {
    set({ effects: value });
    sample.current ??= new Audio("/sounds/correct.mp3");
    sample.current.pause();
    if (!value) return;
    sample.current.volume = 0.7 * value;
    sample.current.currentTime = 0;
    sample.current.play().catch(() => {});
  };

  const changeVoice = (value: number) => {
    set({ voice: value });
    if (!inRun) void playWord("hello"); // during a run it would cut off the word being asked
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        popoverTarget="settings"
        aria-label="ตั้งค่า"
        title="ตั้งค่า"
        className={`flex size-11 shrink-0 items-center justify-center hover:text-lamp ${className}`}
      >
        <PixelIcon name="settings" />
      </button>
      <div
        id="settings"
        popover="auto"
        role="dialog"
        aria-labelledby="settings-title"
        // Closing hands focus back to the button; in a run the next key must reach the answer box instead
        onToggle={(e) => { if (inRun && e.newState === "closed") button.current?.blur(); }}
        className="panel fixed inset-auto border-4 border-rail right-2 top-16 m-0 w-[min(20rem,calc(100vw-1rem))] p-4 text-paper sm:right-6"
      >
        <h2 id="settings-title" className="mb-4 text-xl font-semibold">ตั้งค่าเสียง</h2>
        <div className="grid gap-3">
          <Volume label="เพลงประกอบ" value={music} step={10} onChange={(value) => set({ music: value })} />
          <Volume label="เสียงเอฟเฟกต์" value={effects} step={effectStep} onChange={changeEffects} />
          <Volume label="เสียงอ่านคำศัพท์" value={voice} step={10} onChange={changeVoice} />
        </div>
        <p role="status" className="text-mist">{voice === 0 && "โหมด Echo ต้องได้ยินเสียงนี้ถึงจะเล่นได้"}</p>
        <p className="mt-2 text-sm text-mist">
          เพลง <a href="https://opengameart.org/content/train-tunnel" target="_blank" rel="noreferrer" className="underline hover:text-lamp">Train Tunnel</a> โดย rapidpunches{" "}
          (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer" className="whitespace-nowrap underline hover:text-lamp">CC BY-SA 4.0</a>)
        </p>
      </div>
    </>
  );
}
