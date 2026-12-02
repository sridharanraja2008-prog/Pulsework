import { useEffect, useState } from 'react';
import { fetchHealth } from '@/lib/api';
import { cn } from '@/lib/utils';

const STATUS_CONFIG = {
  operational: {
    label: 'Operational',
    message: 'All systems normal',
    dot: 'bg-[#15803d]',
  },
  degraded: {
    label: 'Degraded',
    message: 'Elevated latency detected',
    dot: 'bg-[#b45309]',
  },
  maintenance: {
    label: 'Maintenance',
    message: 'Scheduled maintenance active',
    dot: 'bg-[#57534e]',
  },
};

/**
 * Minimal text-only status bar showing environment, DB connection, and live time.
 */
export default function SystemBanner({
  appName = 'PulseWorks-AI',
  environment = import.meta.env.MODE === 'production' ? 'Prod' : 'Dev',
  initialStatus = 'operational',
}) {
  const [systemStatus, setSystemStatus] = useState(
    STATUS_CONFIG[initialStatus] ? initialStatus : 'operational'
  );
  const [dbState, setDbState] = useState('checking');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    fetchHealth()
      .then((res) => {
        if (!active) return;
        setDbState(res?.database === 'connected' ? 'connected' : 'disconnected');
      })
      .catch(() => {
        if (active) setDbState('offline');
      });
    return () => {
      active = false;
    };
  }, []);

  const current = STATUS_CONFIG[systemStatus] || STATUS_CONFIG.operational;

  const formattedTime = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(now);

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-[#e4ddd3] bg-[#f5f1eb] px-4 py-1.5 text-xs text-[#57534e] sm:px-6"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#1c1917]">
            <span className={cn('size-2 rounded-full', current.dot)} aria-hidden="true" />
            {current.label}
          </span>
          <span className="text-[#a8a29e]">|</span>
          <span>
            {appName} ({environment})
          </span>
          <span className="text-[#a8a29e]">|</span>
          <span>DB: {dbState}</span>
          <span className="hidden text-[#78716c] sm:inline">&mdash; {current.message}</span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-[#78716c]">{formattedTime}</span>

          <div
            className="inline-flex rounded border border-[#e4ddd3] bg-[#faf8f5] p-0.5"
            aria-label="System status switcher"
          >
            {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSystemStatus(key)}
                className={cn(
                  'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                  systemStatus === key
                    ? 'bg-[#1c1917] text-[#faf8f5]'
                    : 'text-[#6b655e] hover:text-[#1c1917]'
                )}
              >
                {cfg.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
