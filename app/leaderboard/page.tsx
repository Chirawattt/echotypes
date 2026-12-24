"use client";

import Loading from '@/components/ui/Loading';
import { useState, useEffect } from "react";
import Link from "next/link";
import { MODES } from "@/lib/modes";

interface LeaderboardEntry {
  player_name: string;
  game_mode: string;
  game_style: string;
  score: number;
  highest_streak: number;
  wpm?: number;
  challenge_total_score?: number;
  created_at: string;
  rank: number;
}

interface LeaderboardFilters {
  gameMode: string;
  gameStyle: string;
}

const STYLES = [
  { id: "challenge", name: "ท้าทาย" },
  { id: "practice", name: "ฝึกฝน" },
];

export default function LeaderboardPage() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [filters, setFilters] = useState<LeaderboardFilters>({
    gameMode: "typing",
    gameStyle: "challenge",
  });

  // Fetch data when filters change
  useEffect(() => {
    // Fetch leaderboard data
    const fetchLeaderboard = async () => {
      setLoading(true);
      setFailed(false);
      try {
        const params = new URLSearchParams({
          gameMode: filters.gameMode,
          gameStyle: filters.gameStyle,
          limit: "20",
        });

        const response = await fetch(`/api/leaderboard?${params}`);
        if (response.ok) {
          const data = await response.json();
          setLeaderboard(data.leaderboard || []);
        } else {
          console.error("Failed to fetch leaderboard");
          setFailed(true);
          setLeaderboard([]);
        }
      } catch (error) {
        console.error("Error fetching leaderboard:", error);
        setFailed(true);
        setLeaderboard([]);
      } finally {
        setLoading(false);
      }
    };
    fetchLeaderboard();
  }, [filters, setFilters, setLeaderboard]);

  const formatScore = (entry: LeaderboardEntry) => {
    if (filters.gameStyle === "challenge" && entry.challenge_total_score) {
      return `${entry.challenge_total_score.toLocaleString()} pts`;
    }
    return `${entry.score} words`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("th-TH", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const filter = (on: boolean) =>
    `min-h-11 px-4 font-medium focus-visible:-outline-offset-4 ${on ? "bg-lamp text-night focus-visible:outline-night" : "hover:bg-dusk"}`;

  return (
    <main id="page-main" className="mx-auto min-h-dvh w-full max-w-4xl px-4 pb-10 pt-20 sm:pt-28">
      <h1 data-testid="leaderboard-title" className="font-pixel text-5xl leading-none sm:text-7xl">Leaderboard</h1>

      <div className="panel mt-5">
        <div className="flex flex-wrap gap-x-6 gap-y-2 p-3">
          <div role="group" aria-label="โหมด" className="flex flex-wrap">
            {MODES.map((mode) => (
              <button
                key={mode.id}
                onClick={() => setFilters((prev) => ({ ...prev, gameMode: mode.id }))}
                aria-pressed={filters.gameMode === mode.id}
                data-testid={`filter-mode-${mode.id}`}
                className={filter(filters.gameMode === mode.id)}
              >
                {mode.name.replace(" Mode", "")}
              </button>
            ))}
          </div>
          <div role="group" aria-label="สไตล์" className="flex">
            {STYLES.map((style) => (
              <button
                key={style.id}
                onClick={() => setFilters((prev) => ({ ...prev, gameStyle: style.id }))}
                aria-pressed={filters.gameStyle === style.id}
                data-testid={`filter-style-${style.id}`}
                className={filter(filters.gameStyle === style.id)}
              >
                {style.name}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-64 border-t-4 border-dusk" aria-busy={loading}>
          {loading ? (
            <Loading label="กำลังโหลดอันดับ" className="p-6" />
          ) : failed ? (
            <p role="alert" className="p-6">โหลดอันดับไม่สำเร็จ ลองเลือกโหมดอีกครั้ง หรือกลับมาใหม่ภายหลัง</p>
          ) : leaderboard.length === 0 ? (
            <div className="p-6">
              <p className="text-lg font-semibold">ยังไม่มีใครขึ้นอันดับในหมวดนี้</p>
              <Link href={`/play/${filters.gameMode}/dda`} className="btn btn-go mt-4">เล่นเป็นคนแรก</Link>
            </div>
          ) : (
            <ol data-testid="leaderboard-entries" className="divide-y-4 divide-dusk">
              {leaderboard.map((entry) => (
                <li key={`${entry.player_name}-${entry.rank}-${entry.created_at}`} className="flex items-center gap-4 px-4 py-3 sm:px-6">
                  <span className={`w-10 shrink-0 font-pixel text-4xl leading-none ${entry.rank <= 3 ? "text-lamp" : "text-mist"}`}>{entry.rank}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-lg font-semibold">{entry.player_name}</p>
                    <p className="flex flex-wrap gap-x-4 text-sm text-mist">
                      {entry.highest_streak > 0 && <span>ติดกัน {entry.highest_streak}</span>}
                      {!!entry.wpm && <span>{entry.wpm} WPM</span>}
                      <span>{formatDate(entry.created_at)}</span>
                    </p>
                  </div>
                  <span className="shrink-0 font-pixel text-2xl leading-none tabular-nums sm:text-3xl">{formatScore(entry)}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </main>
  );
}
