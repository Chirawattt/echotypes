"use client";

import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import { useGameStore } from "@/lib/stores/gameStore";
import PixelIcon from '@/components/ui/PixelIcon';
import SettingsMenu from '@/components/SettingsMenu';
import { useAuth } from '@/providers/AuthContext';
import { stopWord, unlockWordAudio } from '@/lib/wordAudio';
import Image from 'next/image';
import { useState, useRef, useEffect } from 'react';

export default function Header() {
    const router = useRouter();
    const pathname = usePathname();
    const { session, status, signIn, signOut } = useAuth();
    const [showUserMenu, setShowUserMenu] = useState(false);
    const userMenuRef = useRef<HTMLDivElement>(null);
    const { globalCleanup, status: runStatus, startTime, setStatus } = useGameStore();
    // From the first word until the results: leaving now ends the run instead of dropping it
    const midRun = !!pathname?.endsWith('/dda/play') && !!startTime && runStatus !== 'loading' && runStatus !== 'gameOver';

    // Close user menu when clicking outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
                setShowUserMenu(false);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    // The header is on every page, so the tap that starts an Echo run already wakes the audio
    const isEcho = pathname?.startsWith('/play/echo');
    useEffect(() => {
        if (!isEcho) return;
        const events = ['pointerup', 'touchend', 'keydown'];
        events.forEach((event) => document.addEventListener(event, unlockWordAudio));
        return () => events.forEach((event) => document.removeEventListener(event, unlockWordAudio));
    }, [isEcho]);

    // Do not render header on the home page
    if (pathname === '/') {
        return null;
    }
    
    // Keep header visible on sign-in to stabilize navigation tests


    const handleBackClick = () => {
        // Clear all localStorage game data
        if (typeof window !== 'undefined') {
            const keysToRemove = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.includes('-timeSpent')) {
                    keysToRemove.push(key);
                }
            }
            keysToRemove.forEach(key => localStorage.removeItem(key));
        }
        
        // Cancel any pending speech
        stopWord();
        
        // Reset all game state
        globalCleanup();
        
        // Always one level up: browser history can be empty or lead out of the site
        router.push(pathname?.startsWith('/play/') ? '/play' : '/');
    };

    const handleHomeClick = () => {
        // Clear all localStorage game data
        if (typeof window !== 'undefined') {
            const keysToRemove = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.includes('-timeSpent')) {
                    keysToRemove.push(key);
                }
            }
            keysToRemove.forEach(key => localStorage.removeItem(key));
        }
        
        // Cancel any pending speech
        stopWord();
        
        // Reset all game state
        globalCleanup();
        
        // Navigate to home page
        router.push('/');
    };

    const handleEndRun = () => {
        stopWord();
        setStatus('gameOver');
    };

    const menuItem = 'flex min-h-11 w-full items-center gap-3 px-4 text-left hover:bg-dusk focus-visible:-outline-offset-4';

    return (
        <header
            className="absolute inset-x-0 top-0 z-40 flex h-14 items-center justify-between px-2 sm:h-16 sm:px-6"
            data-testid="site-header"
        >
            {midRun ? (
                // Off during a level-up rest, so the rest is never counted as play time
                <button onClick={handleEndRun} disabled={runStatus !== 'playing'} className="flex min-h-11 items-center px-2 font-semibold hover:text-lamp disabled:opacity-40">
                    จบเกม
                </button>
            ) : (
                <button onClick={handleBackClick} aria-label="Back" className="flex min-h-11 min-w-11 items-center justify-center gap-2 px-2 font-medium hover:text-lamp">
                    <PixelIcon name="back" />
                    <span className="hidden sm:inline">กลับ</span>
                </button>
            )}

            <button
                onClick={handleHomeClick}
                title="Go to Home Page"
                aria-label="Go home"
                className="absolute left-1/2 flex min-h-11 -translate-x-1/2 items-center gap-1 px-2 font-pixel text-3xl leading-none hover:text-lamp"
            >
                {/* eslint-disable-next-line @next/next/no-img-element -- pixel art, shown at its own size */}
                <img src="/images/echotype-logo-32.png" alt="" width={32} height={32} className="-mt-1 shrink-0 max-[359px]:hidden [image-rendering:pixelated]" />
                EchoTypes
            </button>

            <div className="flex items-center sm:gap-3">
                <SettingsMenu />
                {status === "loading" ? (
                    <span className="size-9 bg-dusk" aria-hidden="true" />
                ) : session ? (
                    <div className="relative" ref={userMenuRef}>
                        <button
                            onClick={() => setShowUserMenu(!showUserMenu)}
                            aria-label="User menu"
                            aria-expanded={showUserMenu}
                            className="flex size-11 items-center justify-center hover:text-lamp"
                        >
                            {session.user?.image ? (
                                <Image src={session.user.image} alt={session.user?.name || 'User'} width={36} height={36} className="notch size-9" />
                            ) : (
                                <PixelIcon name="user" />
                            )}
                        </button>

                        {showUserMenu && (
                            <div className="panel absolute right-0 top-full w-60 py-2">
                                <div className="px-4 pb-2">
                                    <p className="truncate font-semibold">{session.user?.name || 'User'}</p>
                                    <p className="truncate text-sm text-mist">{session.user?.email}</p>
                                </div>
                                <button className={menuItem} onClick={() => { setShowUserMenu(false); router.push('/profile'); }}>
                                    <PixelIcon name="user" className="size-5" />Profile
                                </button>
                                <button className={menuItem} onClick={() => { setShowUserMenu(false); router.push('/leaderboard'); }}>
                                    <PixelIcon name="trophy" className="size-5" />Leaderboard
                                </button>
                                <button className={menuItem} onClick={() => { setShowUserMenu(false); signOut(); }}>
                                    <PixelIcon name="exit" className="size-5" />Sign Out
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <button onClick={signIn} className="flex min-h-11 items-center gap-2 px-2 font-medium hover:text-lamp">
                        <PixelIcon name="user" className="size-6 sm:hidden" />
                        <span className="sr-only sm:not-sr-only">เข้าสู่ระบบ</span>
                    </button>
                )}
            </div>
        </header>
    );
}
