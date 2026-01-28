import React, { useState, useEffect } from 'react';
import '../styles/timer.css';

/**
 * Timer Component - Displays countdown with mm:ss format
 * Synced with server time to prevent cheating
 */
function Timer({ endTime, onExpire }) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    const updateTimer = () => {
      const now = Date.now();
      const diff = endTime - now;

      if (diff <= 0) {
        setRemaining(0);
        if (onExpire) onExpire();
      } else {
        setRemaining(diff);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 100);

    return () => clearInterval(interval);
  }, [endTime, onExpire]);

  const seconds = Math.floor((remaining / 1000) % 60);
  const minutes = Math.floor((remaining / 1000 / 60) % 60);

  const isUrgent = remaining < 60000; // Less than 1 minute

  return (
    <div className={`timer ${isUrgent ? 'urgent' : ''}`}>
      {minutes}:{seconds.toString().padStart(2, '0')}
    </div>
  );
}

export default Timer;
