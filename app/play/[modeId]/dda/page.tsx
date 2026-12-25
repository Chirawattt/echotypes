"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import PixelIcon from "@/components/ui/PixelIcon";
import Loading from "@/components/ui/Loading";
import { findMode, LEVELS, type ModeId } from "@/lib/modes";
import { getReachedLevel } from "@/lib/reachedLevel";

const GUIDE: Record<ModeId, { english: string; steps: string[] }> = {
  echo: {
    english: "Listen and type what you hear",
    steps: ["ฟังเสียงคำศัพท์ ใส่หูฟังจะได้ยินชัดขึ้น", "พิมพ์คำที่ได้ยิน ตัวพิมพ์เล็กหรือใหญ่ก็ได้", "คำที่พลาดจะกลับมาให้แก้มือ ตอบถูกได้หัวใจคืน"],
  },
  typing: {
    english: "Fast typing practice with accuracy tracking",
    steps: ["พิมพ์ทับคำที่เห็น แล้วกด Enter", "แบบท้าทาย คำที่ถูกจะเติมไฟในเตา ไฟหมดคือจบรอบ", "แบบฝึกฝน เลือกเวลาเองได้"],
  },
  memory: {
    english: "Test your vocabulary retention skills",
    steps: ["ดูคำที่ขึ้นมาแวบเดียว", "พอคำหายไป ให้พิมพ์จากความจำ", "คำที่พลาดจะกลับมาให้แก้มือ ตอบถูกได้หัวใจคืน"],
  },
};

const STYLES = [
  { id: "challenge", name: "โหมดท้าทาย", line: "จับเวลา เริ่มจาก A1 มีคะแนนและขึ้นอันดับได้" },
  { id: "practice", name: "โหมดฝึกฝน", line: "ไม่เร่ง ค่อย ๆ จำไปทีละคำ" },
] as const;

const TIMES = [
  { value: "30", label: "30 วินาที" },
  { value: "60", label: "1 นาที" },
  { value: "120", label: "2 นาที" },
  { value: "300", label: "5 นาที" },
  { value: "unlimited", label: "ไม่จำกัดเวลา" },
];

// The radio itself is invisible but keeps arrow keys, focus and screen reader support.
const choice =
  "notch block cursor-pointer bg-dusk hover:bg-rail has-checked:bg-(--ink) has-checked:text-night has-focus-visible:outline-4 has-focus-visible:-outline-offset-8 has-focus-visible:outline-lamp has-checked:has-focus-visible:outline-night";

export default function DDAPreGamePage() {
  const router = useRouter();
  const modeId = useParams().modeId as string;
  const { data: session, status } = useSession();
  const [style, setStyle] = useState<(typeof STYLES)[number]["id"]>("challenge");
  const [time, setTime] = useState("unlimited");
  // null until we know how far this player has been
  const [reached, setReached] = useState<number | null>(null);
  const [level, setLevel] = useState(1);

  // Only the browser knows who is playing, so this arrives after the first render
  useEffect(() => {
    setReached(null);
    // A challenge run always starts at A1, so only practice has stations to load
    if (status === "loading" || style !== "practice") return;
    let stale = false;
    setLevel(1);
    getReachedLevel(modeId, style, status === "authenticated").then((furthest) => {
      if (stale) return;
      setReached(furthest);
      setLevel(furthest);
    });
    return () => { stale = true; };
  }, [modeId, style, status]);

  const mode = findMode(modeId);
  if (!mode) {
    return (
      <main id="page-main" className="mx-auto min-h-dvh max-w-xl px-4 pt-28">
        <h1 className="text-3xl font-semibold">ไม่มีโหมดนี้</h1>
        <Link href="/play" className="btn btn-go mt-6">เลือกโหมด</Link>
      </main>
    );
  }

  const practice = style === "practice";
  const picksTime = mode.id === "typing" && practice;
  const start = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/play/${mode.id}/dda/play?style=${style}${picksTime ? `&time=${time}` : ""}${practice && level > 1 ? `&level=${level}` : ""}`);
  };

  return (
    <main id="page-main" className="mx-auto min-h-dvh w-full max-w-5xl px-4 pb-10 pt-20 sm:pt-28" style={{ "--ink": mode.ink } as React.CSSProperties}>
      <h1 className="mb-5 font-pixel text-5xl leading-none sm:text-7xl">Ready to play?</h1>

      <div className="panel grid gap-6 p-5 sm:p-8 md:grid-cols-[1fr_1.2fr] md:gap-10">
        <section>
          <h2 className="flex items-center gap-3 font-pixel text-4xl leading-none text-(--ink)">
            <PixelIcon name={mode.id} />
            {mode.name}
          </h2>
          <p className="mt-2 text-mist">{GUIDE[mode.id].english}</p>
          <ol className="mt-4 list-decimal space-y-2 pl-5 marker:text-(--ink)">
            {GUIDE[mode.id].steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
        </section>

        <form onSubmit={start}>
          <fieldset>
            <legend className="mb-3 text-lg font-semibold">เลือกสไตล์การเล่น</legend>
            <div className="grid gap-3">
              {STYLES.map((s) => (
                <label key={s.id} className={`${choice} px-5 py-3`}>
                  <input type="radio" name="style" value={s.id} checked={style === s.id} onChange={() => setStyle(s.id)} className="sr-only" />
                  <span className="block text-lg font-semibold">{s.name}</span>
                  <span>{s.line}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {picksTime && (
            <fieldset className="mt-5">
              <legend className="mb-3 text-lg font-semibold">เวลา</legend>
              <div className="flex flex-wrap gap-2">
                {TIMES.map((t) => (
                  <label key={t.value} className={`${choice} px-4 py-2.5 font-medium`}>
                    <input type="radio" name="time" value={t.value} checked={time === t.value} onChange={() => setTime(t.value)} className="sr-only" />
                    {t.label}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {practice && <fieldset className="mt-5" aria-describedby="station-hint">
            <legend className="mb-3 text-lg font-semibold">สถานีเริ่ม</legend>
            <div className="grid grid-cols-6 gap-2">
              {LEVELS.map((name, i) => {
                const locked = i + 1 > (reached ?? 0);
                return (
                  <label key={name} className={locked ? "block cursor-not-allowed py-2.5 text-center font-pixel text-2xl leading-none text-mist" : `${choice} py-2.5 text-center font-pixel text-2xl leading-none`}>
                    <input type="radio" name="level" value={i + 1} checked={level === i + 1} disabled={locked} onChange={() => setLevel(i + 1)} className="sr-only" />
                    {name}
                  </label>
                );
              })}
            </div>
            {reached === null ? (
              <Loading label="กำลังโหลดสถานีของคุณ" className="mt-2 text-mist" />
            ) : (
              <p id="station-hint" className="mt-2 text-mist">{reached < 6 ? "ไปถึงสถานีไหน รอบหน้าเริ่มจากสถานีนั้นได้" : "คุณไปถึงครบทุกสถานีแล้ว"}</p>
            )}
          </fieldset>}

          <button type="submit" disabled={practice && reached === null} className="btn btn-go mt-6 min-h-14 w-full text-xl">เริ่มเล่น</button>
          {!session && status !== "loading" && (
            <p data-testid="guest-warning" className="mt-3 text-mist">ยังไม่ได้เข้าสู่ระบบ คะแนนรอบนี้จะไม่ถูกบันทึก</p>
          )}
        </form>
      </div>
    </main>
  );
}
