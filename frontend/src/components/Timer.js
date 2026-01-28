import React, { useState, useEffect } from 'react';
import clientTimeService from '../services/clientTimeService';
import '../styles/timer.css';

/**
 * Timer Component - Displays countdown with mm:ss format
 * Synced with server time to prevent cheating
 * Uses ClientTimeService for accurate server-based countdown
 */
function Timer({ endTime, onExpire }) {
  const [remaining, setRemaining] = useState(0);
  const [isSynced, setIsSynced] = useState(false);

  // Subscribe to time sync changes
  useEffect(() => {
    const handleSync = (syncStatus) => {
      setIsSynced(syncStatus.isSynced);
    };

    clientTimeService.subscribe(handleSync);

    return () => {
      // Note: ClientTimeService doesn't have unsubscribe yet, but this is for cleanup
    };
  }, []);

  // Update timer using server-synced time
  useEffect(() => {
    const updateTimer = () => {
      const remaining = clientTimeService.getTimeRemaining(endTime);

      if (remaining <= 0) {
        setRemaining(0);
        if (onExpire) onExpire();
      } else {
        setRemaining(remaining);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 100);

    return () => clearInterval(interval);
  }, [endTime, onExpire]);

  const seconds = Math.floor((remaining / 1000) % 60);
  const minutes = Math.floor((remaining / 1000 / 60) % 60);

  const isUrgent = remaining < 60000; // Less than 1 minute
  const notSyncedClass = !isSynced ? 'not-synced' : '';

  return (
    <div className={`timer ${isUrgent ? 'urgent' : ''} ${notSyncedClass}`}>
      {minutes}:{seconds.toString().padStart(2, '0')}
      {!isSynced && <span className="sync-indicator">⏳</span>}
    </div>
  );
}

export default Timer;
