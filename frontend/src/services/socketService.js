import io from 'socket.io-client';
import clientTimeService from './clientTimeService';

/**
 * SocketService - Manages WebSocket communication with backend
 * Handles bid placement and real-time updates
 * Integrates with ClientTimeService for time sync
 */

class SocketService {
  constructor() {
    this.socket = null;
    this.listeners = {};
    this.timeSyncInterval = null;
  }

  /**
   * Connect to Socket.io server
   * @param {string} url - Server URL
   * @returns {Promise}
   */
  connect(url) {
    return new Promise((resolve, reject) => {
      try {
        this.socket = io(url, {
          reconnection: true,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          reconnectionAttempts: 5
        });

        this.socket.on('connect', () => {
          console.log('✅ Connected to Socket.io server');
          this.emit('REQUEST_ITEM_STATE'); // Request initial state
          resolve(this.socket);
        });

        this.socket.on('disconnect', () => {
          console.log('❌ Disconnected from Socket.io server');
          clientTimeService.reset();
          clearInterval(this.timeSyncInterval);
        });

        this.socket.on('connect_error', (error) => {
          console.error('Socket connection error:', error);
          reject(error);
        });

        // Setup default listeners
        this.setupListeners();
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Setup event listeners
   * These will trigger callbacks registered via subscribe()
   */
  setupListeners() {
    // Server time sync - Sent on connection and periodically
    this.socket.on('SERVER_TIME', (data) => {
      clientTimeService.syncWithServer(data.timestamp);
      this.triggerCallback('SERVER_TIME', data);
    });

    // Bid updates from other clients
    this.socket.on('UPDATE_BID', (data) => {
      console.log('📢 Bid update:', data);
      this.triggerCallback('UPDATE_BID', data);
    });

    // Bid rejected
    this.socket.on('BID_REJECTED', (data) => {
      console.log('❌ Bid rejected:', data);
      this.triggerCallback('BID_REJECTED', data);
    });

    // Bid accepted
    this.socket.on('BID_ACCEPTED', (data) => {
      console.log('✅ Bid accepted:', data);
      this.triggerCallback('BID_ACCEPTED', data);
    });

    // Item state update
    this.socket.on('ITEM_STATE', (data) => {
      console.log('📦 Item state:', data);
      this.triggerCallback('ITEM_STATE', data);
    });

    // Error handling
    this.socket.on('BID_ERROR', (data) => {
      console.error('Bid error:', data);
      this.triggerCallback('BID_ERROR', data);
    });
  }

  /**
   * Subscribe to socket events
   * @param {string} event - Event name
   * @param {Function} callback - Callback function
   */
  subscribe(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  /**
   * Unsubscribe from socket events
   * @param {string} event - Event name
   * @param {Function} callback - Callback function
   */
  unsubscribe(event, callback) {
    if (!this.listeners[event]) return;
    this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
  }

  /**
   * Trigger all callbacks for an event
   * @private
   */
  triggerCallback(event, data) {
    if (!this.listeners[event]) return;
    this.listeners[event].forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(`Error in ${event} callback:`, error);
      }
    });
  }

  /**
   * Emit event to server
   * @param {string} event - Event name
   * @param {Object} data - Event data
   */
  emit(event, data) {
    if (!this.socket) {
      console.error('Socket not connected');
      return;
    }
    this.socket.emit(event, data);
  }

  /**
   * Place a bid
   * @param {string} itemId
   * @param {number} bidAmount
   * @param {string} userId
   */
  placeBid(itemId, bidAmount, userId) {
    this.emit('BID_PLACED', {
      itemId,
      bidAmount,
      userId
    });
  }

  /**
   * Request current item state
   */
  requestItemState() {
    this.emit('REQUEST_ITEM_STATE');
  }

  /**
   * Disconnect from server
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    clearInterval(this.timeSyncInterval);
  }

  /**
   * Check if connected
   */
  isConnected() {
    return this.socket && this.socket.connected;
  }
}

// Singleton instance
const socketService = new SocketService();

export default socketService;
