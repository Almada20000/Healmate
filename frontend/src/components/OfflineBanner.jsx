import { useEffect, useRef, useState } from "react";
import { CheckCircle, CloudOff, RefreshCw, Wifi } from "lucide-react";

import { getOfflineQueue } from "../services/storage";
import { isOnline, onSyncStatusChange, startAutoSync, syncOfflineQueue } from "../services/offlineSync";

/**
 * A slim banner shown at the top of the app when:
 * - The device is offline, OR
 * - There are pending items in the offline queue
 *
 * Disappears automatically once everything is synced and online.
 */
export default function OfflineBanner() {
  const [online, setOnline] = useState(() => isOnline());
  const [queueSize, setQueueSize] = useState(() => getOfflineQueue().length);
  const [lastSync, setLastSync] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const clearSyncTimeoutRef = useRef(null);

  useEffect(() => {
    // Start auto-sync engine once
    startAutoSync();

    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Listen for sync results from the auto-sync engine
    const unsubscribe = onSyncStatusChange((result) => {
      setQueueSize(result.remaining);
      if (result.synced > 0) {
        setLastSync(`${result.synced} update${result.synced > 1 ? "s" : ""} synced`);
        if (clearSyncTimeoutRef.current) clearTimeout(clearSyncTimeoutRef.current);
        clearSyncTimeoutRef.current = setTimeout(() => setLastSync(null), 4000);
      }
    });

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      unsubscribe();
      if (clearSyncTimeoutRef.current) clearTimeout(clearSyncTimeoutRef.current);
    };
  }, []);

  const handleManualSync = async () => {
    if (!online || isSyncing) return;

    setIsSyncing(true);
    try {
      const result = await syncOfflineQueue();
      setQueueSize(result.remaining);
      if (result.synced > 0) {
        setLastSync(`${result.synced} update${result.synced > 1 ? "s" : ""} synced`);
        if (clearSyncTimeoutRef.current) clearTimeout(clearSyncTimeoutRef.current);
        clearSyncTimeoutRef.current = setTimeout(() => setLastSync(null), 4000);
      }
    } finally {
      setIsSyncing(false);
    }
  };

  // Nothing to show if online and fully synced
  if (online && queueSize === 0 && !lastSync) return null;

  return (
    <div
      className={`offline-banner ${!online ? "offline-banner-offline" : queueSize > 0 ? "offline-banner-pending" : "offline-banner-synced"}`}
      role="status"
      aria-live="polite"
    >
      <span className="offline-banner-icon">
        {!online
          ? <CloudOff size={15} />
          : lastSync
          ? <CheckCircle size={15} />
          : <Wifi size={15} />}
      </span>

      <span className="offline-banner-text">
        {lastSync
          ? lastSync
          : !online
          ? queueSize > 0
            ? `Offline. ${queueSize} change${queueSize > 1 ? "s" : ""} will sync when you're back online.`
            : "You're offline. Changes will sync when you're back online."
          : `${queueSize} change${queueSize > 1 ? "s" : ""} waiting to sync.`}
       </span>

      {online && queueSize > 0 && (
        <button
          className="offline-banner-btn"
          type="button"
          onClick={handleManualSync}
          disabled={isSyncing}
          aria-label="Sync now"
        >
          <RefreshCw size={13} className={isSyncing ? "spinning" : ""} />
          {isSyncing ? "Syncing…" : "Sync now"}
        </button>
      )}
    </div>
  );
}