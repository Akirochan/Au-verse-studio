import React from 'react';

export function BrandLogo({
  size = 32,
  showWordmark = true,
  subtitle,
  className = '',
}: {
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
  className?: string;
}) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="auverse_logo_bg" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0EA5E9" />
            <stop offset="55%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="11" fill="url(#auverse_logo_bg)" />
        {/* Layered story frames forming stylized 'A' */}
        <path
          d="M11 29L18.4 10.5C19 9 21 9 21.6 10.5L29 29"
          stroke="#070B14"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M14.5 23.5H25.5"
          stroke="#070B14"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="29.5" cy="10.5" r="3" fill="#FFFFFF" />
      </svg>

      {showWordmark && (
        <div className="leading-none">
          <div className="text-base sm:text-lg font-extrabold font-display tracking-tight text-slate-900 dark:text-white">
            AUVERSE <span className="text-sky-500">Studio</span>
          </div>
          {subtitle && (
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
