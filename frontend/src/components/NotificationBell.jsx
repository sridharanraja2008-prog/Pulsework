import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useSocket } from '@/hooks/useSocket';
import { cn } from '@/lib/utils';

const CATEGORY_STYLES = {
  admin: 'bg-rose-100 text-rose-800 border-rose-200',
  team: 'bg-sky-100 text-sky-800 border-sky-200',
  project: 'bg-violet-100 text-violet-800 border-violet-200',
  task: 'bg-amber-100 text-amber-800 border-amber-200',
  comment: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

function formatTimeAgo(dateValue) {
  if (!dateValue) return '';
  const diffSec = Math.floor((Date.now() - new Date(dateValue).getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(dateValue).toLocaleDateString();
}

export default function NotificationBell({ className, align = 'left' }) {
  const { notifications, unreadCount, connected, markAsRead, markAllAsRead } =
    useSocket();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifications"
        className="relative flex w-full items-center justify-between gap-2 rounded-md border border-[#e4ddd3] bg-[#faf8f5] px-2.5 py-2 text-xs font-medium text-[#1c1917] transition-colors hover:border-[#c2b8aa] hover:bg-white"
      >
        <span className="flex items-center gap-2">
          <Bell className="size-4 text-[#57534e]" />
          <span>Notifications</span>
          <span
            title={connected ? 'Live updates connected' : 'Offline'}
            className={cn(
              'size-1.5 rounded-full',
              connected ? 'bg-emerald-600' : 'bg-[#a8a29e]'
            )}
          />
        </span>
        {unreadCount > 0 && (
          <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#9a3412] px-1.5 py-0.5 text-[10px] font-semibold text-[#faf8f5]">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className={cn(
            'absolute z-50 mt-2 w-80 rounded-md border border-[#e4ddd3] bg-white shadow-lg',
            align === 'right' ? 'right-0' : 'left-0 md:bottom-full md:left-0 md:mb-2 md:mt-0'
          )}
        >
          <div className="flex items-center justify-between border-b border-[#e4ddd3] px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#1c1917]">
                Notifications
              </span>
              {unreadCount > 0 && (
                <Badge variant="secondary" className="text-[10px]">
                  {unreadCount} unread
                </Badge>
              )}
            </div>
            {unreadCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={markAllAsRead}
                className="h-6 px-2 text-[11px] text-[#9a3412] hover:bg-[#faf8f5] hover:text-[#7c2d12]"
              >
                <CheckCheck className="mr-1 size-3" />
                Mark all read
              </Button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#f1ece4]">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-[#78716c]">
                No notifications yet. Real-time updates will appear here.
              </div>
            ) : (
              notifications.map((item) => {
                const id = item.id || item._id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      if (item.unread) markAsRead(id);
                    }}
                    className={cn(
                      'flex w-full flex-col gap-1 px-3.5 py-2.5 text-left transition-colors hover:bg-[#faf8f5]',
                      item.unread ? 'bg-[#fdf8f3]' : 'bg-white'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'rounded border px-1.5 py-0.5 text-[10px] font-medium uppercase',
                          CATEGORY_STYLES[item.category] ||
                            'border-[#e4ddd3] bg-[#faf8f5] text-[#57534e]'
                        )}
                      >
                        {item.category}
                      </span>
                      <span className="text-[10px] text-[#78716c]">
                        {formatTimeAgo(item.timestamp || item.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs leading-snug text-[#1c1917]">
                      {item.message}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
