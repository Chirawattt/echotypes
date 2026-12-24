"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useState, useCallback } from "react";
import SettingsMenu from "@/components/SettingsMenu";
import TypingTitle from "@/components/TypingTitle";
import PixelIcon from "@/components/ui/PixelIcon";
import WelcomeBackToast from "@/components/ui/WelcomeBackToast";
import { Suspense } from "react";

function HomeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  // Only track registration when authenticated; guests can play without it
  const [userRegistered, setUserRegistered] = useState<boolean | null>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [showWelcomeToast, setShowWelcomeToast] = useState(false);
  const [hasShownWelcome, setHasShownWelcome] = useState(false);

  const checkUserRegistration = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/register");
      if (!response.ok) {
        // Don’t block or redirect on errors; allow user to continue
        setUserRegistered(true);
        return;
      }
      const result = await response.json();
      if (result && result.registered === false) {
        setIsRedirecting(true);
        router.push("/auth/signup");
      } else {
        setUserRegistered(true);
      }
    } catch (error) {
      console.warn("Registration check failed; continuing without redirect", error);
      setUserRegistered(true);
    }
  }, [router]);

  useEffect(() => {
    if (status === "loading" || isRedirecting) return;
    // For authenticated users, ensure they are registered (redirect to signup if not)
    if (session) {
      checkUserRegistration();
    } else {
      // Guest mode: skip registration checks
      setUserRegistered(true);
    }
  }, [session, status, isRedirecting, router, checkUserRegistration]);

  // Detect fresh login from URL parameter
  useEffect(() => {
    if (session && status === "authenticated" && !hasShownWelcome) {
      const loginTimestamp = searchParams.get("loginTimestamp");

      if (loginTimestamp) {
        const now = Date.now();
        const loginTime = parseInt(loginTimestamp);

        // If less than 60 seconds since login, show welcome toast
        if (now - loginTime < 60000) {
          setShowWelcomeToast(true);
          setHasShownWelcome(true);

          // Clean up URL by removing the timestamp parameter
          const url = new URL(window.location.href);
          url.searchParams.delete("loginTimestamp");
          window.history.replaceState({}, "", url.toString());
        }
      }
    }
  }, [session, status, hasShownWelcome, searchParams]);

  const handleCloseWelcomeToast = useCallback(() => setShowWelcomeToast(false), []);

  // Show loading only while checking registration for authenticated users or redirecting
  if ((status === "authenticated" && userRegistered === null) || isRedirecting) return <Loading />;

  const navLink = "flex min-h-11 items-center whitespace-nowrap gap-2 font-medium hover:text-lamp";

  return (
    <main id="page-main" className="flex min-h-dvh flex-col px-4 sm:px-10">
      <WelcomeBackToast show={showWelcomeToast} userName={session?.user?.name || undefined} onClose={handleCloseWelcomeToast} />

      <nav className="flex h-16 items-center justify-end gap-2 min-[360px]:gap-3 sm:gap-8">
        <Link href="/leaderboard" data-testid="home-leaderboard" className={navLink}>
          <PixelIcon name="trophy" className="size-5" />อันดับ
        </Link>
        <Link href="/profile" data-testid="home-profile" className={navLink}>
          <PixelIcon name="user" className="size-5" />โปรไฟล์
        </Link>
        {!session && <Link href="/auth/signin" className={navLink}>เข้าสู่ระบบ</Link>}
        <SettingsMenu className="-mr-2.5" />
      </nav>

      {/* Centred in the sky above the train */}
      <div className="flex flex-1 flex-col items-center justify-center pb-[40vh] text-center">
        <TypingTitle className="font-pixel text-[clamp(4.75rem,min(15vw,24vh),12rem)] leading-[0.8]" />
        <p className="halo mt-6 text-xl font-semibold sm:text-2xl">เกมฝึกคำศัพท์ภาษาอังกฤษ</p>
        <button onClick={() => router.push("/play")} data-testid="start-play" aria-label="เริ่มเล่น" title="เริ่มเล่น" className="btn btn-go mt-6 min-h-18 px-9">
          <PixelIcon name="play" className="size-9" />
        </button>
      </div>
    </main>
  );
}

function Loading() {
  return (
    <main id="page-main" className="flex min-h-dvh items-start justify-center pt-[30vh]">
      <p className="text-xl">Loading...</p>
    </main>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<Loading />}>
      <HomeContent />
    </Suspense>
  );
}
