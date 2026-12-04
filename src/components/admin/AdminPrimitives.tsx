import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Loader2, Search, X } from 'lucide-react';

export const ADMIN_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/** Hook to trigger a temporary checkmark success state (default 1.2s) after form submissions. */
export function useSuccessPulse(durationMs = 1200) {
  const [success, setSuccess] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const triggerSuccess = useCallback(() => {
    setSuccess(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setSuccess(false);
    }, durationMs);
  }, [durationMs]);

  return { success, triggerSuccess };
}

export type AdminButtonVariant = 'primary' | 'secondary' | 'danger';

const VARIANT_CLASSES: Record<AdminButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white border border-sky-300/30 shadow-[0_6px_20px_-4px_rgba(14,165,233,0.45)] hover:shadow-[0_8px_24px_-2px_rgba(56,189,248,0.62)]',
  secondary:
    'border border-sky-400/25 bg-[#0D1A33]/90 text-slate-100 hover:border-sky-400/65 hover:bg-[#132446] hover:shadow-[0_0_18px_rgba(56,189,248,0.22)]',
  danger:
    'bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-400 hover:to-red-500 text-white border border-rose-300/30 shadow-[0_6px_18px_-4px_rgba(244,63,94,0.45)] hover:shadow-[0_8px_22px_-2px_rgba(244,63,94,0.6)]',
};

export interface AdminActionButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> {
  variant?: AdminButtonVariant;
  loading?: boolean;
  success?: boolean;
  iconOnly?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => unknown | Promise<unknown>;
  children: React.ReactNode;
}

/**
 * Standardized Admin button:
 * - 12px border radius (rounded-[12px])
 * - Minimum 44px height for reliable phone tap targets
 * - 97% press shrink + soft hover glow
 * - Automatic loading spinner, double-tap lock, and brief checkmark on async resolve
 */
export function AdminActionButton({
  variant = 'secondary',
  loading: controlledLoading,
  success: controlledSuccess,
  iconOnly = false,
  disabled,
  onClick,
  className = '',
  children,
  type = 'button',
  ...rest
}: AdminActionButtonProps) {
  const [internalLoading, setInternalLoading] = useState(false);
  const [internalSuccess, setInternalSuccess] = useState(false);
  const timerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const isLoading = Boolean(controlledLoading || internalLoading);
  const isSuccess = Boolean(controlledSuccess || internalSuccess);

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (isLoading || disabled) return;
    if (!onClick) return;
    try {
      const result = onClick(e);
      if (result && typeof (result as Promise<unknown>).then === 'function') {
        setInternalLoading(true);
        await result;
        if (!mountedRef.current) return;
        setInternalLoading(false);
        setInternalSuccess(true);
        if (timerRef.current) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          if (mountedRef.current) setInternalSuccess(false);
        }, 1200);
      }
    } catch {
      if (mountedRef.current) setInternalLoading(false);
    }
  };

  return (
    <button
      type={type}
      disabled={Boolean(disabled || isLoading)}
      onClick={handleClick}
      className={`min-h-[44px] ${
        iconOnly ? 'min-w-[44px] px-2.5' : 'px-4 py-2.5'
      } rounded-[12px] text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap select-none cursor-pointer transition-[transform,opacity,box-shadow,background-color,border-color] duration-200 ease-out active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
        VARIANT_CLASSES[variant]
      } ${className}`}
      {...rest}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : isSuccess ? (
        <Check className="w-4 h-4 shrink-0 text-emerald-200" />
      ) : null}
      {children}
    </button>
  );
}

/** Smooth compositor-only animated toggle switch with >=44px tap area. */
export function AdminToggle({
  checked,
  onChange,
  label,
  disabled = false,
  accentDanger = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  disabled?: boolean;
  accentDanger?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={`min-h-[44px] inline-flex items-center gap-2.5 px-2.5 py-1.5 rounded-[12px] text-xs font-semibold transition-[transform,opacity,background-color] duration-200 ease-out active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none ${
        checked ? 'text-white' : 'text-slate-300'
      }`}
    >
      <span
        className={`relative w-11 h-6 rounded-full border transition-colors duration-200 ease-out shrink-0 ${
          checked
            ? accentDanger
              ? 'bg-rose-500 border-rose-300/50 shadow-[0_0_14px_rgba(244,63,94,0.45)]'
              : 'bg-gradient-to-r from-sky-500 to-blue-600 border-sky-300/50 shadow-[0_0_14px_rgba(56,189,248,0.4)]'
            : 'bg-slate-900/90 border-white/15'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4.5 h-4.5 rounded-full bg-white shadow transition-transform duration-200 ease-out ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </span>
      {label && <span className="text-left leading-tight">{label}</span>}
    </button>
  );
}

/** Fade & slide card container (animates strictly transform & opacity). */
export function AdminCard({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: ADMIN_EASE, delay }}
      className={`rounded-2xl bg-[#0C172E]/90 border border-sky-400/15 shadow-[0_12px_32px_-16px_rgba(2,6,23,0.8)] ${className}`}
    >
      {children}
    </motion.div>
  );
}

/** Clean KPI Stat Card with icon badge and tabular numbers. */
export function AdminStatCard({
  label,
  value,
  sub,
  Icon,
  onClick,
  delay = 0,
  tone = 'sky',
}: {
  label: string;
  value: string | number;
  sub: string;
  Icon: React.ComponentType<{ className?: string }>;
  onClick?: () => void;
  delay?: number;
  tone?: 'sky' | 'amber' | 'rose' | 'emerald';
}) {
  const toneClasses = {
    sky: 'bg-sky-500/15 text-sky-300 border-sky-400/25',
    amber: 'bg-amber-500/15 text-amber-300 border-amber-400/25',
    rose: 'bg-rose-500/15 text-rose-300 border-rose-400/25',
    emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25',
  }[tone];

  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: ADMIN_EASE, delay }}
      className={`w-full min-h-[108px] text-left p-4 rounded-2xl bg-[#0C172E]/90 border border-sky-400/15 transition-[transform,border-color,box-shadow] duration-200 ease-out active:scale-[0.97] group ${
        onClick
          ? 'hover:border-sky-400/55 hover:shadow-[0_0_24px_rgba(56,189,248,0.18)] cursor-pointer'
          : 'cursor-default'
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
        <span className="font-medium truncate">{label}</span>
        <span
          className={`w-8 h-8 rounded-[10px] border flex items-center justify-center shrink-0 transition-transform duration-200 ease-out group-hover:scale-105 ${toneClasses}`}
        >
          <Icon className="w-4 h-4" />
        </span>
      </div>
      <div className="text-2xl font-bold font-display text-white mt-2 font-mono-nums">
        {value}
      </div>
      <div className="text-[11px] text-slate-400 mt-1 truncate">{sub}</div>
    </motion.button>
  );
}

/** Sliding-highlight segmented tabs (150-250ms ease-out). */
export function AdminSlidingTabs<T extends string>({
  items,
  value,
  onChange,
  layoutId,
  className = '',
}: {
  items: { key: T; label: string; Icon?: React.ComponentType<{ className?: string }>; badge?: number }[];
  value: T;
  onChange: (next: T) => void;
  layoutId: string;
  className?: string;
}) {
  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-[14px] bg-[#091326] border border-sky-400/20 ${className}`}
    >
      {items.map(({ key, label, Icon, badge }) => {
        const active = value === key;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            className={`relative min-h-[44px] px-3.5 py-2 rounded-[10px] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-[transform,color] duration-200 ease-out active:scale-[0.97] ${
              active ? 'text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ duration: 0.2, ease: ADMIN_EASE }}
                className="absolute inset-0 rounded-[10px] bg-gradient-to-r from-sky-500 to-blue-600 shadow-[0_4px_14px_rgba(14,165,233,0.4)]"
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
              <span>{label}</span>
              {typeof badge === 'number' && badge > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-sky-500/20 text-sky-300'
                  }`}
                >
                  {badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Search bar with clear button and 44px touch height. */
export function AdminSearchInput({
  value,
  onChange,
  placeholder,
  className = '',
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  className?: string;
}) {
  return (
    <div
      className={`relative flex items-center min-h-[44px] rounded-[12px] bg-[#0C172E]/90 border border-sky-400/20 focus-within:border-sky-400 transition-colors ${className}`}
    >
      <Search className="w-4 h-4 text-sky-400/80 ml-3.5 shrink-0 pointer-events-none" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full min-h-[44px] px-3 py-2 bg-transparent text-xs text-white placeholder:text-slate-400 outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-white active:scale-[0.97] transition-transform"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

/** Horizontal / wrapping filter chips with 44px tap targets. */
export function AdminFilterChips<T extends string>({
  options,
  value,
  onChange,
  layoutId,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (next: T) => void;
  layoutId?: string;
}) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`relative min-h-[44px] px-3.5 py-2 rounded-[12px] border text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-[transform,opacity,border-color,color] duration-200 ease-out active:scale-[0.97] ${
              active
                ? 'border-sky-400 text-white'
                : 'border-sky-400/15 bg-[#0C172E]/85 text-slate-300 hover:border-sky-400/45 hover:text-white'
            }`}
          >
            {active && layoutId ? (
              <motion.span
                layoutId={layoutId}
                transition={{ duration: 0.2, ease: ADMIN_EASE }}
                className="absolute inset-0 rounded-[11px] bg-gradient-to-r from-sky-500 to-blue-600 shadow-[0_4px_14px_rgba(14,165,233,0.35)]"
              />
            ) : active ? (
              <span className="absolute inset-0 rounded-[11px] bg-gradient-to-r from-sky-500 to-blue-600" />
            ) : null}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <span>{opt.label}</span>
              {typeof opt.count === 'number' && (
                <span className="text-[10px] font-mono-nums opacity-85">({opt.count})</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Responsive Modal: Bottom sheet on phones (<640px), centered or drawer on larger screens. */
export function AdminBottomSheet({
  open,
  onClose,
  children,
  maxWidthClass = 'sm:max-w-xl',
  zIndexClass = 'z-[85]',
  desktopPlacement = 'center',
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
  zIndexClass?: string;
  desktopPlacement?: 'center' | 'right';
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: ADMIN_EASE }}
          onClick={onClose}
          className={`fixed inset-0 ${zIndexClass} bg-black/75 backdrop-blur-md flex items-end ${
            desktopPlacement === 'right'
              ? 'sm:items-stretch sm:justify-end'
              : 'sm:items-center sm:justify-center sm:p-4'
          }`}
        >
          <motion.div
            initial={{ opacity: 0, y: 36 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.22, ease: ADMIN_EASE }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${maxWidthClass} ${
              desktopPlacement === 'right'
                ? 'max-h-[92vh] sm:max-h-none sm:h-full rounded-t-3xl sm:rounded-none sm:border-l'
                : 'max-h-[90vh] rounded-t-3xl sm:rounded-2xl border'
            } bg-[#091326] border-sky-400/20 shadow-2xl flex flex-col overflow-hidden`}
          >
            {/* Mobile Sheet Handle */}
            <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
              <div className="w-10 h-1 rounded-full bg-white/25" />
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Friendly Empty State with optional action/reset CTA. */
export function AdminEmptyState({
  Icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  Icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: ADMIN_EASE }}
      className="p-8 sm:p-10 rounded-2xl border border-dashed border-sky-400/25 bg-[#0A1429]/75 text-center space-y-3"
    >
      <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/25 text-sky-300 flex items-center justify-center mx-auto">
        <Icon className="w-5 h-5" />
      </div>
      <div className="space-y-1">
        <div className="text-sm font-bold font-display text-white">{title}</div>
        <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">{description}</p>
      </div>
      {actionLabel && onAction && (
        <div className="pt-1">
          <AdminActionButton variant="secondary" onClick={onAction}>
            {actionLabel}
          </AdminActionButton>
        </div>
      )}
    </motion.div>
  );
}

/** Opacity-only Skeleton loaders for Admin lists and KPI grids. */
export function AdminSkeleton({
  variant = 'list',
  count = 4,
}: {
  variant?: 'kpi' | 'list' | 'cards';
  count?: number;
}) {
  if (variant === 'kpi') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="h-[108px] p-4 rounded-2xl bg-[#0C172E]/85 border border-sky-400/15 animate-pulse space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-24 rounded bg-sky-300/15" />
              <div className="w-8 h-8 rounded-[10px] bg-sky-300/15" />
            </div>
            <div className="h-6 w-20 rounded bg-white/15" />
            <div className="h-2.5 w-36 rounded bg-white/10" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'cards') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="p-4 rounded-2xl bg-[#0C172E]/85 border border-sky-400/15 animate-pulse space-y-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-sky-300/15 shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-3.5 w-32 rounded bg-white/15" />
                <div className="h-2.5 w-48 rounded bg-white/10" />
              </div>
            </div>
            <div className="h-10 w-full rounded-xl bg-white/5" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="p-4 rounded-2xl bg-[#0C172E]/85 border border-sky-400/15 animate-pulse flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sky-300/15 shrink-0" />
            <div className="space-y-2 flex-1">
              <div className="h-3.5 w-44 rounded bg-white/15" />
              <div className="h-2.5 w-64 max-w-full rounded bg-white/10" />
            </div>
          </div>
          <div className="h-11 w-24 rounded-[12px] bg-white/10 shrink-0" />
        </div>
      ))}
    </div>
  );
}
