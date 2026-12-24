"use client";

import { LoadingScreen } from '@/components/ui/Loading';
import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

export default function CheckRegistration() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  const checkUserRegistration = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/register');
      const result = await response.json();
      
      if (result.registered) {
        // User is registered, redirect to home
        router.push('/');
      } else {
        // User needs to complete registration
        router.push('/auth/signup');
      }
    } catch (error) {
      console.error('Error checking user registration:', error);
      // On error, assume user needs to register
      router.push('/auth/signup');
    } finally {
      setChecking(false);
    }
  }, [router]);

  useEffect(() => {
    if (status === 'loading') return;
    
    if (!session) {
      router.push('/auth/signin');
      return;
    }

    checkUserRegistration();
  }, [session, status, router, checkUserRegistration]);

  if (checking) {
    return (
      <LoadingScreen label="กำลังตรวจบัญชีของคุณ" />
    );
  }

  return null;
}
