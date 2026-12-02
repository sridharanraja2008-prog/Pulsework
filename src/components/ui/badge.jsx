import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center justify-center rounded border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        outline: 'border-[#d6cec2] bg-white text-[#57534e]',
        neutral: 'border-[#e4ddd3] bg-[#f3efe9] text-[#44403c]',
        success: 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]',
        warning: 'border-[#fde68a] bg-[#fffbeb] text-[#92400e]',
        destructive: 'border-[#fecaca] bg-[#fef2f2] text-[#991b1b]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

function Badge({ className, variant = 'default', ...props }) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge };
