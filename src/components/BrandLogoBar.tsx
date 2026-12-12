'use client';

import React from 'react';

interface BrandLogoBarProps {
  className?: string;
}

export const BrandLogoBar: React.FC<BrandLogoBarProps> = ({ className = '' }) => {
  return (
    <div
      className={`w-full max-w-7xl mx-auto flex items-center justify-between gap-3 px-4 sm:px-6 pt-3 sm:pt-4 pb-1 relative z-20 ${className}`}
    >
      <div className="bg-white/95 rounded-lg sm:rounded-xl px-2 py-1 sm:px-2.5 sm:py-1.5 shadow-[0_6px_24px_rgba(0,0,0,0.45)] border border-white/50 shrink-0 max-w-[64%] sm:max-w-none">
        <img
          src="/images/college-logo.png"
          alt="KIIT School of Management"
          className="h-6 sm:h-9 w-auto max-w-full object-contain block"
        />
      </div>
      <div className="bg-white rounded-full p-0.5 sm:p-1 shadow-[0_6px_24px_rgba(0,229,255,0.28)] border border-cyan-400/50 shrink-0">
        <img
          src="/images/club-logo.jpg"
          alt="OPTIX Ahead of Time"
          className="h-9 w-9 sm:h-12 sm:w-12 rounded-full object-cover block"
        />
      </div>
    </div>
  );
};

