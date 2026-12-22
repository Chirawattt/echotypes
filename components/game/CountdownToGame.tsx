"use client";

import { useGameStore } from "@/lib/stores/gameStore";

export default function CountdownToGame() {
  const { countdown } = useGameStore();

  return (
    <main id="page-main" className="flex min-h-dvh flex-col items-center px-4 pt-[14vh] text-center">
      <h1 className="text-2xl font-medium">รถไฟจะออกใน</h1>
      <p className="font-pixel text-[min(44vw,36vh)] leading-[0.85] text-lamp" aria-live="assertive">
        {countdown > 0 ? countdown : "Go"}
      </p>
    </main>
  );
}
