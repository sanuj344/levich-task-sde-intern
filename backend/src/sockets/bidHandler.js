/**
 * BidHandler - Socket.io event handlers for real-time bidding
 * Manages BID_PLACED events and broadcasts UPDATE_BID to all clients
 * Sends periodic SERVER_TIME updates for client synchronization
 */

const auctionService = require('../services/auctionService');

const SYNC_INTERVAL = 5000; // Send time sync every 5 seconds
let timeSyncInterval = null;

/**
 * Register all socket event handlers
 * @param {SocketIO} io - Socket.io instance
 */
function registerBidHandlers(io) {
  io.on('connection', (socket) => {
    console.log(`✅ User ${socket.id} connected`);

    // Send initial server time to sync client clock
    socket.emit('SERVER_TIME', {
      timestamp: auctionService.getServerTime()
    });

    /**
     * BID_PLACED - Handle incoming bid from client
     * Payload: { itemId, bidAmount, userId }
     */
    socket.on('BID_PLACED', async (data) => {
      try {
        const { itemId, bidAmount, userId } = data;

        // Validate input
        if (!itemId || !bidAmount || !userId) {
          socket.emit('BID_ERROR', {
            error: 'INVALID_DATA',
            message: 'Missing required fields: itemId, bidAmount, userId'
          });
          return;
        }

        // Attempt to place bid (with race condition protection)
        const result = await auctionService.placeBid(itemId, bidAmount, userId);

        if (!result.success) {
          // Bid failed validation
          socket.emit('BID_REJECTED', {
            itemId: result.itemId,
            reason: result.error,
            message: result.message,
            currentBid: result.currentBid,
            timestamp: Date.now()
          });

          console.log(`❌ Bid rejected for ${itemId}:`, result.error);
          return;
        }

        // Bid accepted - broadcast to all clients
        const { bid } = result;
        console.log(`✅ Bid accepted: ${bid.currentBid} on ${bid.itemId}`);

        io.emit('UPDATE_BID', {
          itemId: bid.itemId,
          currentBid: bid.currentBid,
          highestBidder: bid.highestBidder,
          previousBidder: bid.previousBidder,
          timestamp: bid.timestamp
        });

        // Confirm to bidder
        socket.emit('BID_ACCEPTED', {
          itemId: bid.itemId,
          currentBid: bid.currentBid,
          message: 'Your bid was accepted!'
        });
      } catch (error) {
        console.error('Error processing bid:', error);
        socket.emit('BID_ERROR', {
          error: 'SERVER_ERROR',
          message: 'An error occurred while processing your bid'
        });
      }
    });

    /**
     * REQUEST_ITEM_STATE - Client requests current state of all items
     */
    socket.on('REQUEST_ITEM_STATE', () => {
      try {
        const items = auctionService.getAllItems();
        socket.emit('ITEM_STATE', {
          items,
          timestamp: auctionService.getServerTime()
        });
      } catch (error) {
        console.error('Error fetching item state:', error);
      }
    });

    /**
     * Disconnect handler
     */
    socket.on('disconnect', () => {
      console.log(`❌ User ${socket.id} disconnected`);
    });
  });

  // Start periodic time sync to all connected clients
  startTimeSyncBroadcast(io);
}

/**
 * Start broadcasting server time to all clients periodically
 * This keeps client clocks synced and detects any drift
 * @param {SocketIO} io - Socket.io instance
 */
function startTimeSyncBroadcast(io) {
  if (timeSyncInterval) clearInterval(timeSyncInterval);

  timeSyncInterval = setInterval(() => {
    const timestamp = auctionService.getServerTime();
    io.emit('SERVER_TIME', { timestamp });
  }, SYNC_INTERVAL);

  console.log(`⏱️  Time sync broadcast started (every ${SYNC_INTERVAL}ms)`);
}

/**
 * Stop time sync broadcast (for cleanup)
 */
function stopTimeSyncBroadcast() {
  if (timeSyncInterval) {
    clearInterval(timeSyncInterval);
    timeSyncInterval = null;
  }
}

module.exports = { registerBidHandlers, stopTimeSyncBroadcast };
