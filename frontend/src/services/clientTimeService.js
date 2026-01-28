/**
 * ClientTimeService - Manages time synchronization with server
 * Prevents client-side clock cheating by syncing timers to server time
 * Handles clock drift and reconnection
 */

class ClientTimeService {
  constructor() {
    this.serverTimeOffset = 0; // Difference between server and client clock
    this.lastSyncTime = null;
    this.syncAttempts = 0;
    this.maxSyncAttempts = 3;
    this.listeners = [];
  }

  /**
   * Sync clock with server timestamp
   * Calculates the offset between client and server time
   * @param {number} serverTimestamp - Server's current time in ms
   */
  syncWithServer(serverTimestamp) {
    const clientNow = Date.now();
    const newOffset = serverTimestamp - clientNow;

    // Check for excessive drift (> 5 seconds)
    if (
      this.serverTimeOffset !== 0 &&
      Math.abs(newOffset - this.serverTimeOffset) > 5000
    ) {
      console.warn('⚠️ Clock drift detected, recalibrating...', {
        oldOffset: this.serverTimeOffset,
        newOffset: newOffset,
        drift: Math.abs(newOffset - this.serverTimeOffset)
      });
    }

    this.serverTimeOffset = newOffset;
    this.lastSyncTime = clientNow;
    this.syncAttempts = 0;

    console.log('🔄 Time synced with server. Offset:', this.serverTimeOffset, 'ms');
    this.notifyListeners();
  }

  /**
   * Get current server time (estimated)
   * Uses client clock + stored offset
   * @returns {number} Server's estimated current time in ms
   */
  getServerTime() {
    return Date.now() + this.serverTimeOffset;
  }

  /**
   * Get client time (local clock)
   * @returns {number} Client's current time in ms
   */
  getClientTime() {
    return Date.now();
  }

  /**
   * Get time remaining for an auction
   * Uses server-synced time to prevent cheating
   * @param {number} auctionEndTime - Auction end timestamp
   * @returns {number} Remaining time in ms
   */
  getTimeRemaining(auctionEndTime) {
    const serverTime = this.getServerTime();
    const remaining = auctionEndTime - serverTime;
    return Math.max(0, remaining);
  }

  /**
   * Check if auction is still active
   * @param {number} auctionEndTime
   * @returns {boolean}
   */
  isAuctionActive(auctionEndTime) {
    return this.getTimeRemaining(auctionEndTime) > 0;
  }

  /**
   * Get sync status
   * @returns {Object} Sync info
   */
  getSyncStatus() {
    return {
      isSynced: this.lastSyncTime !== null,
      offset: this.serverTimeOffset,
      lastSyncTime: this.lastSyncTime,
      syncAttempts: this.syncAttempts,
      clientTime: this.getClientTime(),
      serverTime: this.getServerTime()
    };
  }

  /**
   * Subscribe to time sync changes
   * @param {Function} callback
   */
  subscribe(callback) {
    this.listeners.push(callback);
  }

  /**
   * Notify all listeners of sync changes
   * @private
   */
  notifyListeners() {
    this.listeners.forEach(callback => {
      try {
        callback(this.getSyncStatus());
      } catch (error) {
        console.error('Error in time sync listener:', error);
      }
    });
  }

  /**
   * Reset sync (on disconnect)
   */
  reset() {
    this.serverTimeOffset = 0;
    this.lastSyncTime = null;
    this.syncAttempts = 0;
  }
}

// Singleton instance
const clientTimeService = new ClientTimeService();

export default clientTimeService;
