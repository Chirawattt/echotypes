"use client";

import { LoadingScreen } from '@/components/ui/Loading';
import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { readKeptRun } from '@/lib/keptRun';

export default function SignUp() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [checkingUser, setCheckingUser] = useState(true);

  const checkUserRegistration = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/register');
      const result = await response.json();
      
      if (result.registered) {
        // User already registered, redirect to home
        router.push('/');
        return;
      }
      
      // Pre-fill display name with Google name if available
      if (session?.user?.name) {
        setDisplayName(session.user.name);
      }
      
      setCheckingUser(false);
    } catch (error) {
      console.error('Error checking user registration:', error);
      setError('Failed to check registration status');
      setCheckingUser(false);
    }
  }, [session, router]);

  useEffect(() => {
    if (status === 'loading') return;
    
    if (!session) {
      router.push('/auth/signin');
      return;
    }

    // Check if user is already registered
    checkUserRegistration();
  }, [session, status, router, checkUserRegistration]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ displayName }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Registration failed');
      }

      // Back to the results they signed up to save, otherwise home
      const kept = readKeptRun();
      router.push(kept && !kept.sent ? kept.path : '/');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  if (status === 'loading' || checkingUser) {
    return <LoadingScreen />;
  }

  return (
    <main id="page-main" className="mx-auto min-h-dvh w-full max-w-md px-4 pb-10 pt-24 sm:pt-32">
      <div className="panel p-6 sm:p-8">
        <h1 className="font-pixel text-6xl leading-none">EchoTypes</h1>
        <p className="mt-3">ตั้งชื่อที่จะพิมพ์ลงบนตั๋วของคุณ</p>
        <p className="mt-1 break-words text-sm text-mist">{session?.user?.email}</p>

        <form onSubmit={handleSubmit} className="mt-6">
          <label htmlFor="displayName" className="font-semibold">ชื่อที่แสดง</label>
          <input
            type="text"
            id="displayName"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
            minLength={2}
            maxLength={50}
            disabled={loading}
            aria-describedby="displayName-help"
            className="mt-2 h-14 w-full bg-dusk px-4 text-lg"
          />
          <p id="displayName-help" className="mt-2 text-sm text-mist">ยาว 2 ถึง 50 ตัวอักษร ผู้เล่นคนอื่นจะเห็นชื่อนี้ในหน้าอันดับ</p>
          {error && <p role="alert" className="mt-3 text-brick">{error}</p>}
          <button type="submit" disabled={loading || !displayName.trim()} className="btn btn-go mt-5 min-h-14 w-full text-lg">
            {loading ? 'กำลังบันทึก' : 'บันทึกชื่อ'}
          </button>
        </form>
        <p className="mt-4 text-sm text-mist">การสมัครถือว่าคุณยอมรับข้อกำหนดการใช้งานและนโยบายความเป็นส่วนตัว</p>
      </div>
    </main>
  );
}
