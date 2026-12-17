import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-4 top-16 z-40 flex items-center gap-2 rounded-xl border border-[#e6ca83]/35 bg-[#24133D]/95 px-3 py-1.5 font-sans text-xs font-medium text-[#F3E6FF] shadow-lg backdrop-blur-md"
    >
      <WifiOff className="h-3.5 w-3.5 text-[#E6CA83]" />
      <span>Offline Mode — Reading saved book</span>
    </div>
  );
};
