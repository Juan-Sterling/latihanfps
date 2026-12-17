'use client';

import React, { useEffect, useState } from 'react';
import { Monitor } from 'lucide-react';

export const DesktopGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [dismissed, setDismissed] = useState<boolean>(false);

  useEffect(() => {
    const checkDevice = () => {
      const userAgent = (navigator.userAgent || '').toLowerCase();
      const isDesktopOS = /windows|macintosh|linux/i.test(userAgent) && !/android/i.test(userAgent);
      if (isDesktopOS) {
        setIsMobile(false);
        return;
      }

      const mobileRegex = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i;
      const isSmallScreen = window.innerWidth < 768;

      setIsMobile(mobileRegex.test(userAgent) && isSmallScreen);
    };

    checkDevice();
    window.addEventListener('resize', checkDevice);
    return () => window.removeEventListener('resize', checkDevice);
  }, []);

  if (isMobile && !dismissed) {
    return (
      <main
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="desktop-guard-title"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--surface-inset)] text-[var(--text-primary)] p-4 sm:p-6 select-none"
      >
        <div
          style={{ boxShadow: 'var(--modal-shadow)' }}
          className="max-w-md w-full bg-[var(--surface-base)] border border-[var(--border-control)] p-6 sm:p-8 rounded-lg flex flex-col items-start text-left space-y-5"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-[var(--surface-elevated)] border border-[var(--border-control)] flex items-center justify-center text-[var(--accent-text)]">
              <Monitor className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 id="desktop-guard-title" className="text-lg font-bold text-[var(--text-primary)]">
                Mouse & Keyboard Required
              </h1>
              <p className="text-xs text-[var(--text-muted)]">Desktop browser recommended</p>
            </div>
          </div>

          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            AimTrain 3D relies on the Pointer Lock API for first-person mouse aiming and WASD counter-strafing. Touchscreens cannot lock the cursor for full 3D aiming.
          </p>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] font-bold text-sm transition-colors duration-100"
          >
            Continue Anyway
          </button>
        </div>
      </main>
    );
  }

  return <>{children}</>;
};
