import { Bell, X } from 'lucide-react';
import { useSocket } from '@/hooks/useSocket';
import { cn } from '@/lib/utils';

const CATEGORY_ACCENT = {
  admin: 'border-l-rose-600',
  team: 'border-l-sky-600',
  project: 'border-l-violet-600',
  task: 'border-l-amber-600',
  comment: 'border-l-emerald-600',
};

const CATEGORY_BADGE = {
  admin: 'bg-rose-100 text-rose-800',
  team: 'bg-sky-100 text-sky-800',
  project: 'bg-violet-100 text-violet-800',
  task: 'bg-amber-100 text-amber-800',
  comment: 'bg-emerald-100 text-emerald-800',
};

export default function NotificationToastContainer() {
  const { toasts, dismissToast } = useSocket();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Real-time notifications"
      className="pointer-events-none fixed right-4 top-4 z-50 flex w-full max-w-sm flex-col gap-2.5"
    >
      {toasts.map((toast) => {
        const id = toast.id || toast._id;
        return (
          <div
            key={id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-md border border-[#e4ddd3] border-l-4 bg-white p-3.5 shadow-lg transition-all duration-300 animate-in slide-in-from-right-full fade-in',
              CATEGORY_ACCENT[toast.category] || 'border-l-[#9a3412]'
            )}
          >
            <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-[#faf8f5] text-[#9a3412]">
              <Bell className="size-3.5" />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    'rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase',
                    CATEGORY_BADGE[toast.category] || 'bg-[#f5f1eb] text-[#57534e]'
                  )}
                >
                  {toast.category || 'update'}
                </span>
                <span className="truncate text-[11px] font-medium text-[#78716c]">
                  {toast.performedByName || 'Workspace'}
                </span>
              </div>
              <p className="text-xs leading-snug text-[#1c1917]">
                {toast.message}
              </p>
            </div>

            <button
              type="button"
              onClick={() => dismissToast(id)}
              aria-label="Dismiss notification"
              className="rounded p-1 text-[#78716c] transition-colors hover:bg-[#f5f1eb] hover:text-[#1c1917]"
            >
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
