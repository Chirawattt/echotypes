"use client";

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import PixelIcon from '@/components/ui/PixelIcon';
import { MODES } from '@/lib/modes';
import { UserStats, SessionStats } from '@/lib/types';

interface ModeStats {
  echo: {
    practice: SessionStats | null;
    challenge: SessionStats | null;
  };
  memory: {
    practice: SessionStats | null;
    challenge: SessionStats | null;
  };
  typing: {
    practice: SessionStats | null;
    challenge: SessionStats | null;
  };
}

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [modeStats, setModeStats] = useState<ModeStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === 'loading') return;
    
    if (!session) {
      router.push('/auth/signin');
      return;
    }

    fetchUserData();
  }, [session, status, router]);

  const fetchUserData = async () => {
    try {
      setLoading(true);
      
      // Fetch user profile data
      const profileResponse = await fetch('/api/profile');
      const profileData = await profileResponse.json();
      
      if (profileData.success) {
        setUserStats(profileData.stats);
        setModeStats(profileData.modeStats);
      } else {
        console.error('❌ Profile - API returned error:', profileData.error);
      }
    } catch (error) {
      console.error('❌ Profile - Error fetching user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      return `${minutes}m`;
    } else {
      return `${seconds}s`;
    }
  };

  if (status === 'loading' || loading) {
    return (
      <main id="page-main" className="min-h-dvh px-4 pt-[30vh] text-center">
        <p className="text-xl">Loading profile...</p>
      </main>
    );
  }

  return (
    <main id="page-main" className="mx-auto min-h-dvh w-full max-w-5xl px-4 pb-10 pt-20 sm:pt-28">
      <h1 className="font-pixel text-5xl leading-none sm:text-7xl">Profile</h1>

      <div className="panel mt-5">
        <section className="flex flex-wrap items-center gap-4 p-5 sm:p-8">
          {session?.user?.image ? (
            <Image src={session.user.image} alt="" width={72} height={72} className="notch size-18" />
          ) : (
            <span className="notch flex size-18 items-center justify-center bg-dusk"><PixelIcon name="user" className="size-9" /></span>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-2xl font-semibold">{session?.user?.name || 'Player'}</h2>
            <p className="truncate text-mist">{session?.user?.email}</p>
          </div>
          <Link href="/play" className="btn btn-go">เล่นต่อ</Link>
        </section>

        {!userStats && <p role="alert" className="border-t-4 border-dusk p-5 sm:p-8">โหลดสถิติไม่สำเร็จ ลองเปิดหน้านี้ใหม่อีกครั้ง</p>}

        {userStats && (
          <dl className="grid gap-x-12 border-t-4 border-dusk p-5 sm:grid-cols-2 sm:p-8">
            {([
              ['Words Learned', userStats.totalWordsCorrect],
              ['Games Completed', userStats.totalGames],
              ['Best Streak', userStats.bestStreak],
              ['Accuracy', `${userStats.overallAccuracy.toFixed(1)}%`],
              ['Time Played', formatTime(userStats.totalTimeSpent)],
              ['Words per Game', Math.round(userStats.totalWordsCorrect / Math.max(userStats.totalGames, 1))],
            ] as const).map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-4 py-1.5">
                <dt>{label}</dt>
                <dd className="font-pixel text-4xl leading-none text-lamp">{value}</dd>
              </div>
            ))}
          </dl>
        )}

        {modeStats && (
          <section className="border-t-4 border-dusk p-5 sm:p-8">
            <h2 className="text-xl font-semibold">สถิติแยกตามโหมด</h2>
            <table className="mt-3 w-full text-right text-sm tabular-nums sm:text-base">
              <thead className="text-mist">
                <tr>
                  <th scope="col" className="py-2 text-left font-medium">โหมด</th>
                  {['รอบ', 'ดีที่สุด', 'ติดกัน', 'แม่นยำ', 'WPM'].map((h) => <th key={h} scope="col" className="py-2 pl-2 sm:pl-4 font-medium">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {MODES.flatMap((mode) => (['challenge', 'practice'] as const).map((style) => {
                  const stats = modeStats[mode.id]?.[style];
                  return (
                    <tr key={mode.id + style} className="border-t-4 border-dusk">
                      <th scope="row" className="py-2 text-left font-medium">
                        <span style={{ color: mode.ink }}>{mode.name.replace(' Mode', '')}</span>{' '}
                        <span className="block sm:inline">{style === 'challenge' ? 'ท้าทาย' : 'ฝึกฝน'}</span>
                      </th>
                      {stats ? (
                        [
                          stats.total_games,
                          (style === 'challenge' && stats.best_challenge_score) || stats.best_score,
                          stats.best_streak,
                          `${stats.average_accuracy.toFixed(1)}%`,
                          (mode.id === 'typing' && stats.best_wpm) || '-',
                        ].map((value, i) => <td key={i} className="py-2 pl-2 sm:pl-4">{value}</td>)
                      ) : (
                        <td colSpan={5} className="py-2 pl-2 sm:pl-4 text-mist">ยังไม่เคยเล่น</td>
                      )}
                    </tr>
                  );
                }))}
              </tbody>
            </table>
          </section>
        )}
      </div>
    </main>
  );
}
