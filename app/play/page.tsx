"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import ModeBoard from "@/components/ModeBoard";

export default function ModeSelectPage() {
  const { data: session, status } = useSession();

  return (
    <main id="page-main" className="mx-auto min-h-dvh w-full max-w-3xl px-4 pt-20 sm:pt-28">
      <h1 className="font-pixel text-5xl leading-none sm:text-7xl">Choose Your Mode</h1>
      <p className="mb-6 mt-3 sm:text-lg">ทุกขบวนออกจาก A1 แล้วปรับความยากตามที่คุณตอบได้</p>
      <ModeBoard action={(name) => `เริ่มเล่น ${name}`} />
      {!session && status !== "loading" && (
        <p data-testid="guest-tip" className="halo mt-4">
          ตอนนี้เล่นแบบไม่มีบัญชี <Link href="/auth/signin" className="font-semibold text-lamp underline underline-offset-4">เข้าสู่ระบบ</Link> เพื่อเก็บคะแนนและขึ้นอันดับ
        </p>
      )}
    </main>
  );
}
