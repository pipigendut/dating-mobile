import { useEffect, useState } from 'react';

/** Whole seconds left until `until` (0 once it has passed), ticking every second. */
export function useCountdown(until: string | Date | null | undefined): number {
  const target = until ? new Date(until).getTime() : 0;
  const left = () => Math.max(0, Math.ceil((target - Date.now()) / 1000));
  const [seconds, setSeconds] = useState(left);

  useEffect(() => {
    setSeconds(left());
    if (!target) return;
    const id = setInterval(() => {
      const next = left();
      setSeconds(next);
      if (next === 0) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  return seconds;
}
