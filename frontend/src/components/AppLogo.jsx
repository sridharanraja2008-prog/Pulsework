import { cn } from '@/lib/utils';

/**
 * Pure typographic wordmark badge for PulseWorks-AI (no images or SVGs).
 */
export default function AppLogo({ className }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-[#d6cec2] bg-[#9a3412] text-xs font-bold tracking-tight text-[#faf8f5]',
        className
      )}
    >
      PW
    </span>
  );
}
