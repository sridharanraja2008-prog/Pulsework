import { useEffect, useState } from 'react';
import { fetchHealth } from '@/lib/api';
import { cn } from '@/lib/utils';

/**
 * Minimal status strip showing system health and database state.
 */
export default function SystemBanner() {
  const [dbState, setDbState] = useState('checking');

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

  const isConnected = dbState === 'connected';

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-[#e4ddd3] bg-[#f5f1eb] px-6 py-1.5 text-xs text-[#57534e]"
    >
      <div className="flex items-center gap-2.5">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#1c1917]">
          <span
            className={cn(
              'size-2 rounded-full',
              isConnected ? 'bg-[#15803d]' : 'bg-[#b45309]'
            )}
            aria-hidden="true"
          />
          {isConnected ? 'Operational' : 'Connecting'}
        </span>
        <span className="text-[#a8a29e]">|</span>
        <span>DB: {dbState}</span>
      </div>
    </div>
  );
}
