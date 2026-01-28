import io from 'socket.io-client';
import clientTimeService from './clientTimeService';

/**
 * SocketService - Manages WebSocket communication with backend
 * Handles bid placement and real-time updates
 * Integrates with ClientTimeService for time sync
 * Includes robust error handling and reconnection logic
 */

class SocketService {
  constructor() {
    this.socket = null;
    this.listeners = {};
    this.timeSyncInterval = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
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
          reconnectionAttempts: this.maxReconnectAttempts
        });

        this.socket.on('connect', () => {
          console.log('✅ Connected to Socket.io server');
          this.reconnectAttempts = 0;
          this.emit('REQUEST_ITEM_STATE');
          resolve(this.socket);
        });

        this.socket.on('disconnect', (reason) => {
          console.log('❌ Disconnected from Socket.io server:', reason);
          clientTimeService.reset();
          clearInterval(this.timeSyncInterval);
        });

        this.socket.on('reconnect_attempt', () => {
          this.reconnectAttempts++;
          console.log(`🔄 Reconnection attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
        });

        this.socket.on('reconnect_failed', () => {
          console.error('❌ Failed to reconnect after', this.maxReconnectAttempts, 'attempts');
          this.triggerCallback('CONNECTION_FAILED', {
            message: 'Unable to connect to server. Please refresh the page.'
          });
        });

        this.socket.on('connect_error', (error) => {
          console.error('Socket connection error:', error);
          this.triggerCallback('CONNECTION_ERROR', {
            message: error.message || 'Connection error occurred'
          });
        });

        // Setup default listeners
        this.setupListeners();
      } catch (error) {
        console.error('Error creating socket connection:', error);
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
      try {
        clientTimeService.syncWithServer(data.timestamp);
        this.triggerCallback('SERVER_TIME', data);
      } catch (error) {
        console.error('Error handling SERVER_TIME:', error);
      }
    });

    // Bid updates from other clients
    this.socket.on('UPDATE_BID', (data) => {
      try {
        console.log('📢 Bid update:', data);
        this.triggerCallback('UPDATE_BID', data);
      } catch (error) {
        console.error('Error handling UPDATE_BID:', error);
      }
    });

    // Bid rejected
    this.socket.on('BID_REJECTED', (data) => {
      try {
        console.log('❌ Bid rejected:', data);
        this.triggerCallback('BID_REJECTED', data);
      } catch (error) {
        console.error('Error handling BID_REJECTED:', error);
      }
    });

    // Bid accepted
    this.socket.on('BID_ACCEPTED', (data) => {
      try {
        console.log('✅ Bid accepted:', data);
        this.triggerCallback('BID_ACCEPTED', data);
      } catch (error) {
        console.error('Error handling BID_ACCEPTED:', error);
      }
    });

    // Item state update
    this.socket.on('ITEM_STATE', (data) => {
      try {
        console.log('📦 Item state:', data);
        this.triggerCallback('ITEM_STATE', data);
      } catch (error) {
        console.error('Error handling ITEM_STATE:', error);
      }
    });

    // Error handling
    this.socket.on('BID_ERROR', (data) => {
      try {
        console.error('Bid error:', data);
        this.triggerCallback('BID_ERROR', data);
      } catch (error) {
        console.error('Error handling BID_ERROR:', error);
      }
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

    // Return unsubscribe function
    return () => this.unsubscribe(event, callback);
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
      return false;
    }
    this.socket.emit(event, data);
    return true;
  }

  /**
   * Place a bid
   * @param {string} itemId
   * @param {number} bidAmount
   * @param {string} userId
   */
  placeBid(itemId, bidAmount, userId) {
    if (!this.socket?.connected) {
      console.error('Cannot place bid: socket not connected');
      this.triggerCallback('CONNECTION_ERROR', {
        message: 'Not connected to server'
      });
      return false;
    }

    this.emit('BID_PLACED', {
      itemId,
      bidAmount,
      userId
    });
    return true;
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
