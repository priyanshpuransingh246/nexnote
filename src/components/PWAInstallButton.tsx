import React, { useEffect, useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (!showGuide) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showGuide]);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        aria-label="Install Smart Notes Companion App"
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-current/20 px-2.5 text-xs font-medium transition-opacity hover:opacity-85 whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span className="hidden md:inline">Install</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
          onClick={() => setShowGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="offline-install-title"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-2xl border border-white/15 bg-[#1B1528] p-6 text-[#F5EFFC] shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="Close install guide"
              className="absolute right-3.5 top-3.5 inline-flex h-8 w-8 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-[#EAD08B]">
                <Smartphone className="h-4 w-4" />
              </div>
              <div>
                <h2 id="offline-install-title" className="font-serif text-xl font-semibold">
                  Install Smart Notes &amp; FBook
                </h2>
                <p className="text-xs text-white/70">Offline Notepad &amp; .fbook Companion App</p>
              </div>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-white/85">
                <li>
                  1. Open this page in <strong>Safari</strong>.
                </li>
                <li>
                  2. Tap the <strong>Share</strong> icon in the toolbar.
                </li>
                <li>
                  3. Tap <strong>Add to Home Screen</strong> to keep your notes, PDFs, and{' '}
                  <strong>.fbook</strong> reader 100% offline.
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-white/85">
                <li>
                  1. Open in <strong>Chrome</strong> on Android (or build the APK via GitHub Actions).
                </li>
                <li>
                  2. Tap the <strong>⋮ menu</strong> at the top-right corner.
                </li>
                <li>
                  3. Tap <strong>Install app</strong> — Smart Notes appears in your App Drawer and
                  opens <strong>.fbook</strong> and <strong>.pdf</strong> files offline.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-xl bg-white/15 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/25"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
