"use client";

import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Suspense } from 'react';

function AuthErrorContent() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error');

  const getErrorMessage = (errorCode: string | null) => {
    switch (errorCode) {
      case 'Configuration':
        return 'ระบบเข้าสู่ระบบตั้งค่าไม่ถูกต้อง ปัญหานี้อยู่ที่ฝั่งเกม ไม่ใช่บัญชีของคุณ';
      case 'AccessDenied':
        return 'บัญชีนี้ไม่ได้รับอนุญาตให้เข้าสู่ระบบ ลองใช้บัญชีอื่น';
      case 'Verification':
        return 'ลิงก์ยืนยันหมดอายุหรือถูกใช้ไปแล้ว ลองเข้าสู่ระบบใหม่';
      case 'Default':
      default:
        return 'เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง';
    }
  };

  return (
    <main id="page-main" className="mx-auto min-h-dvh w-full max-w-md px-4 pb-10 pt-24 sm:pt-32">
      <div className="panel p-6 sm:p-8">
        <h1 className="font-pixel text-4xl leading-none text-brick">Authentication Error</h1>
        <p className="mt-4 text-lg">{getErrorMessage(error)}</p>
        {error && <p className="mt-2 break-words text-sm text-mist">รหัสข้อผิดพลาด {error}</p>}
        <div className="mt-6 grid gap-3">
          <Link href="/auth/signin" className="btn btn-go">ลองอีกครั้ง</Link>
          <Link href="/" className="btn">หน้าแรก</Link>
        </div>
      </div>
    </main>
  );
}

export default function AuthError() {
  return (
    <Suspense fallback={<main id="page-main" className="min-h-dvh px-4 pt-[30vh] text-center"><p className="text-xl">Loading...</p></main>}>
      <AuthErrorContent />
    </Suspense>
  );
}
