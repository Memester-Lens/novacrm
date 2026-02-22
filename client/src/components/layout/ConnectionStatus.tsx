import { useState, useEffect, useRef } from 'react';
import { WifiOff } from 'lucide-react';

const HEALTH_CHECK_INTERVAL = 30000; // 30 seconds
const HEALTH_CHECK_URL = '/api/health';

export function ConnectionStatus() {
  const [isOffline, setIsOffline] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval>>();

  useEffect(() => {
    async function checkConnection() {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);
        const res = await fetch(HEALTH_CHECK_URL, { signal: controller.signal });
        clearTimeout(timeoutId);

        if (res.ok) {
          // Connection restored
          if (isOffline) {
            setDismissed(false);
          }
          setIsOffline(false);
        } else {
          setIsOffline(true);
          setDismissed(false);
        }
      } catch {
        setIsOffline(true);
        setDismissed(false);
      }
    }

    // Run immediately
    checkConnection();

    // Then run on interval
    intervalRef.current = setInterval(checkConnection, HEALTH_CHECK_INTERVAL);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isOffline]);

  if (!isOffline || dismissed) return null;

  return (
    <div className="bg-amber-500 text-white px-4 py-2 text-center text-sm font-medium flex items-center justify-center gap-2">
      <WifiOff className="h-4 w-4 flex-shrink-0" />
      <span>Connection lost &mdash; retrying...</span>
    </div>
  );
}
