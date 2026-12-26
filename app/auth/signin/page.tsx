"use client";

import { LoadingScreen } from '@/components/ui/Loading';
import { signIn } from 'next-auth/react';
import { readKeptRun } from '@/lib/keptRun';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

const ERRORS: Record<string, string> = {
  OAuthSignin: 'เริ่มเข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง',
  OAuthCallback: 'Google ยืนยันตัวตนไม่สำเร็จ ลองใหม่อีกครั้ง',
  OAuthCreateAccount: 'สร้างบัญชีไม่สำเร็จ ลองใหม่อีกครั้ง',
  EmailCreateAccount: 'สร้างบัญชีไม่สำเร็จ ลองใหม่อีกครั้ง',
  Callback: 'เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง',
  OAuthAccountNotLinked: 'อีเมลนี้เคยใช้วิธีเข้าสู่ระบบแบบอื่น ลองวิธีเดิมที่เคยใช้',
  EmailSignin: 'ส่งลิงก์เข้าสู่ระบบไปที่อีเมลของคุณแล้ว',
  CredentialsSignin: 'ข้อมูลเข้าสู่ระบบไม่ถูกต้อง',
  SessionRequired: 'เข้าสู่ระบบก่อนเพื่อเปิดหน้านี้',
};

function SignInContent() {
  const error = useSearchParams().get('error');
  // A failed try from the results page still ends on those results
  const signInWithGoogle = () => {
    const kept = readKeptRun();
    signIn('google', error && kept && !kept.sent ? { callbackUrl: kept.path } : undefined);
  };

  return (
    <main id="page-main" className="mx-auto min-h-dvh w-full max-w-md px-4 pb-10 pt-24 sm:pt-32">
      <div className="panel p-6 sm:p-8">
        <h1 className="font-pixel text-6xl leading-none">EchoTypes</h1>
        <p className="mt-3">เข้าสู่ระบบเพื่อเก็บคะแนน ดูสถิติ และขึ้นอันดับ</p>
        {error && <p role="alert" className="mt-4 text-brick">{ERRORS[error] ?? 'เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง'}</p>}
        <div className="mt-6 grid gap-3">
          <button onClick={signInWithGoogle} className="btn btn-go min-h-14 text-lg">Continue with Google</button>
          <Link href="/play" data-testid="continue-as-guest" className="btn min-h-14 text-lg">เล่นโดยไม่ใช้บัญชี</Link>
        </div>
        <p className="mt-3 text-sm text-mist">ถ้าไม่ใช้บัญชี คะแนนจะไม่ถูกบันทึก</p>
        <p className="mt-4 text-sm text-mist">การเข้าสู่ระบบถือว่าคุณยอมรับข้อกำหนดการใช้งานและนโยบายความเป็นส่วนตัว</p>
      </div>
    </main>
  );
}

export default function SignIn() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <SignInContent />
    </Suspense>
  );
}
