import { useEffect } from 'react';

interface WelcomeBackToastProps {
  show: boolean;
  userName?: string;
  onClose: () => void;
}

export default function WelcomeBackToast({ show, userName, onClose }: WelcomeBackToastProps) {
  useEffect(() => {
    if (!show) return;
    const timer = setTimeout(onClose, 5000);
    return () => clearTimeout(timer);
  }, [show, onClose]);

  return (
    <div data-testid="welcome-toast" role="status" className="fixed inset-x-4 top-16 z-50 flex justify-center">
      {show && (
        <button onClick={onClose} aria-label="ปิดข้อความต้อนรับ" className="panel px-6 py-3 text-left">
          <span className="block text-lg font-semibold">{userName ? `สวัสดี ${userName}!` : 'สวัสดี!'}</span>
          <span className="text-mist">ที่นั่งเดิมยังว่างอยู่ พร้อมออกเดินทางแล้ว</span>
        </button>
      )}
    </div>
  );
}
