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
      <img
        src="/assets/aistudio/AU_Verse_logo_f9be16ef.png"
        alt="AUVERSE Studio Logo"
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="shrink-0 rounded-[24%] object-cover shadow-sm ring-1 ring-slate-900/10 dark:ring-white/15 bg-[#09091A]"
      />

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
