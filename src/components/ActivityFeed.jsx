import { useMemo, useState } from 'react';
import { Activity as ActivityIcon, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSocket } from '@/hooks/useSocket';
import { cn } from '@/lib/utils';

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'admin', label: 'Admin' },
  { key: 'team', label: 'Team' },
  { key: 'project', label: 'Project' },
  { key: 'task', label: 'Task' },
  { key: 'comment', label: 'Comments' },
];

const CATEGORY_BADGE_COLORS = {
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
  return new Date(dateValue).toLocaleString();
}

export default function ActivityFeed({ maxItems = 15, className }) {
  const { activities, connected, loading, refreshFeed } = useSocket();
  const [filter, setFilter] = useState('all');

  const visibleActivities = useMemo(() => {
    const filtered =
      filter === 'all'
        ? activities
        : activities.filter((item) => item.category === filter);
    return filtered.slice(0, maxItems);
  }, [activities, filter, maxItems]);

  return (
    <section
      aria-label="Workspace Activity Feed"
      className={cn('rounded-md border border-[#e4ddd3] bg-white p-5', className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e4ddd3] pb-3">
        <div className="flex items-center gap-2">
          <ActivityIcon className="size-4 text-[#9a3412]" />
          <h2 className="text-sm font-semibold text-[#1c1917]">
            Real-Time Activity Feed
          </h2>
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium',
              connected
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-[#f5f1eb] text-[#78716c]'
            )}
          >
            <span
              className={cn(
                'size-1.5 rounded-full',
                connected ? 'bg-emerald-600' : 'bg-[#a8a29e]'
              )}
            />
            {connected ? 'Live' : 'Connecting'}
          </span>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={refreshFeed}
          disabled={loading}
          className="h-7 border-[#d6cec2] bg-white px-2.5 text-xs text-[#44403c] hover:bg-[#f3efe9]"
        >
          <RefreshCw className={cn('mr-1 size-3', loading && 'animate-spin')} />
          Sync
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.key}
            type="button"
            onClick={() => setFilter(cat.key)}
            className={cn(
              'rounded px-2.5 py-1 text-xs font-medium transition-colors',
              filter === cat.key
                ? 'bg-[#1c1917] text-[#faf8f5]'
                : 'bg-[#f5f1eb] text-[#57534e] hover:bg-[#eae3d8] hover:text-[#1c1917]'
            )}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-2.5">
        {visibleActivities.length === 0 ? (
          <div className="rounded border border-dashed border-[#e4ddd3] bg-[#faf8f5] px-4 py-6 text-center text-xs text-[#78716c]">
            No activity recorded yet for this filter.
          </div>
        ) : (
          visibleActivities.map((item) => {
            const id = item.id || item._id;
            return (
              <div
                key={id}
                className="flex items-start justify-between gap-3 rounded border border-[#e4ddd3] bg-[#faf8f5] px-3 py-2.5"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        'rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase',
                        CATEGORY_BADGE_COLORS[item.category] ||
                          'border-[#e4ddd3] bg-white text-[#57534e]'
                      )}
                    >
                      {item.category}
                    </span>
                    <span className="text-xs font-medium text-[#1c1917]">
                      {item.performedByName || 'System'}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#44403c]">
                    {item.message}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] text-[#78716c]">
                  {formatTimeAgo(item.timestamp || item.createdAt)}
                </span>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
