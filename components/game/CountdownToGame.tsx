"use client";

import { useGameStore } from "@/lib/stores/gameStore";
import { LEVELS } from "@/lib/modes";
import Sparks from "@/components/game/Sparks";

export default function CountdownToGame() {
  const { countdown, status, startTime, currentDifficultyLevel } = useGameStore();
  const number = countdown > 0 ? countdown : "Go";

  // The clock is already set when the countdown follows a level up
  if (startTime) {
    const resting = status === "levelUp";
    return (
      <main id="page-main" className="halo flex min-h-dvh flex-col items-center px-4 pt-[12vh] text-center">
        <h1 className="text-2xl font-medium sm:text-4xl">ได้เลื่อนระดับแล้ว</h1>
        {/* A little train runs the line to the new station; see .loco in globals.css */}
        <p className="relative mt-12 flex items-center font-pixel text-4xl leading-none sm:mt-16 sm:text-6xl">
          <span className="sr-only">จาก</span>
          <span className="station-from w-20 py-1 sm:w-28">{LEVELS[currentDifficultyLevel - 2]}</span>
          <span aria-hidden="true" className="h-1 w-36 bg-paper/35 sm:w-72"><span className="rail block h-full bg-lamp" /></span>
          <span className="sr-only">เป็น</span>
          <span className="relative w-20 sm:w-28">
            <Sparks delay={1.55} />
            <span className="station-to relative block bg-lamp py-1 text-night [text-shadow:none]">{LEVELS[currentDifficultyLevel - 1]}</span>
          </span>
          {/* From the middle of one station to the middle of the other */}
          <span aria-hidden="true" className="absolute inset-x-10 bottom-full sm:inset-x-14">
            {Array.from({ length: 7 }, (_, i) => (
              <span key={i} className="puff" style={{ left: `${(i / 7) * 100}%`, animationDelay: `${0.45 + (i / 7) * 1.1}s` }} />
            ))}
            <svg viewBox="0 0 16 10" shapeRendering="crispEdges" className="loco absolute bottom-0 w-12 -translate-x-1/2 sm:w-20">
              <path className="fill-lamp" d="M1 1h5v2h6V1h2v2h1v4H1z" />
              <path className="fill-night" d="M2 2h3v2H2z" />
              <path className="fill-ember" d="M2 7h3v3H2zM7 7h3v3H7zM12 7h3v3h-3z" />
            </svg>
          </span>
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
