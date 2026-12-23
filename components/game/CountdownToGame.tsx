"use client";

import { useGameStore } from "@/lib/stores/gameStore";
import { LEVELS } from "@/lib/modes";

export default function CountdownToGame() {
  const { countdown, status, startTime, currentDifficultyLevel } = useGameStore();
  const number = countdown > 0 ? countdown : "Go";

  // The clock is already set when the countdown follows a level up
  if (startTime) {
    const resting = status === "levelUp";
    return (
      <main id="page-main" className="halo flex min-h-dvh flex-col items-center px-4 pt-[12vh] text-center">
        <h1 className="text-2xl font-medium sm:text-4xl">ได้เลื่อนระดับแล้ว</h1>
        <p className="mt-4 flex items-center gap-3 font-pixel text-4xl leading-none sm:text-6xl">
          <span className="sr-only">จาก</span>
          {LEVELS[currentDifficultyLevel - 2]}
          <span aria-hidden="true" className="h-1 w-10 bg-paper/60 sm:w-16" />
          <span className="sr-only">เป็น</span>
          <span className="bg-lamp px-3 py-1 text-night [text-shadow:none]">{LEVELS[currentDifficultyLevel - 1]}</span>
        </p>
        {/* On phones this goes on the open ground below the train */}
        <div className="max-sm:absolute max-sm:top-[66dvh] sm:mt-6">
          <p className="text-xl sm:text-2xl" role="status">{resting ? "พักหายใจสักครู่" : "เตรียมเล่นต่อใน"}</p>
          {!resting && (
            <p className="font-pixel text-[min(36vw,22vh)] leading-[0.9] text-lamp" aria-live="assertive">{number}</p>
          )}
        </div>
      </main>
    );
  }

  return (
    <main id="page-main" className="flex min-h-dvh flex-col items-center px-4 pt-[14vh] text-center">
      <h1 className="text-2xl font-medium">รถไฟจะออกใน</h1>
      <p className="font-pixel text-[min(44vw,36vh)] leading-[0.85] text-lamp" aria-live="assertive">
        {number}
      </p>
    </main>
  );
}
