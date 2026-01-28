/**
 * AuctionService - Core auction business logic
 * Handles in-memory item storage, bid validation, and race condition protection
 */

class AuctionService {
  constructor() {
    this.items = [];
    this.bidLocks = new Map(); // Simple mutex per item
    this.initializeItems();
  }

  /**
   * Initialize mock auction items with realistic data
   */
  initializeItems() {
    const now = Date.now();
    const auctionDuration = 5 * 60 * 1000; // 5 minutes

    this.items = [
      {
        id: 'item-1',
        title: 'Vintage Rolex Watch',
        description: 'Authentic 1970s Rolex Submariner',
        startingPrice: 500,
        currentBid: 850,
        highestBidder: null,
        bidHistory: [],
        auctionEndTime: now + auctionDuration,
        image: 'https://via.placeholder.com/300x200?text=Rolex+Watch'
      },
      {
        id: 'item-2',
        title: 'First Edition Harry Potter',
        description: 'Philosopher\'s Stone, 1st edition, 1st printing',
        startingPrice: 200,
        currentBid: 450,
        highestBidder: null,
        bidHistory: [],
        auctionEndTime: now + auctionDuration,
        image: 'https://via.placeholder.com/300x200?text=Harry+Potter'
      },
      {
        id: 'item-3',
        title: 'Vintage Camera',
        description: 'Leica M3 rangefinder camera, working condition',
        startingPrice: 300,
        currentBid: 600,
        highestBidder: null,
        bidHistory: [],
        auctionEndTime: now + auctionDuration,
        image: 'https://via.placeholder.com/300x200?text=Vintage+Camera'
      },
      {
        id: 'item-4',
        title: 'Oil Painting Original',
        description: 'Modern abstract oil painting, 24x36 inches',
        startingPrice: 150,
        currentBid: 320,
        highestBidder: null,
        bidHistory: [],
        auctionEndTime: now + auctionDuration,
        image: 'https://via.placeholder.com/300x200?text=Oil+Painting'
      }
    ];
  }

  /**
   * Get all auction items
   * @returns {Array} List of auction items
   */
  getAllItems() {
    return this.items.map(item => ({
      id: item.id,
      title: item.title,
      description: item.description,
      startingPrice: item.startingPrice,
      currentBid: item.currentBid,
      highestBidder: item.highestBidder,
      auctionEndTime: item.auctionEndTime,
      image: item.image,
      isActive: this.isAuctionActive(item.id)
    }));
  }

  /**
   * Get single item by ID
   * @param {string} itemId
   * @returns {Object|null} Item or null
   */
  getItemById(itemId) {
    return this.items.find(item => item.id === itemId);
  }

  /**
   * Check if auction for item is still active
   * @param {string} itemId
   * @returns {boolean}
   */
  isAuctionActive(itemId) {
    const item = this.getItemById(itemId);
    if (!item) return false;
    return item.auctionEndTime > Date.now();
  }

  /**
   * Place a bid with race condition protection
   * Uses simple mutex pattern to ensure atomic updates
   * 
   * Race Condition Protection:
   * - Acquires lock before reading item state
   * - Validates against current state while locked
   * - Updates atomically while locked
   * - Releases lock immediately after
   * 
   * This prevents the scenario where two clients place bids
   * simultaneously and both see the same currentBid value, allowing
   * both to think they won when only the first one should.
   * 
   * @param {string} itemId
   * @param {number} bidAmount
   * @param {string} userId
   * @returns {Promise<{success: boolean, error?: string, bid?: Object}>}
   */
  async placeBid(itemId, bidAmount, userId) {
    // Acquire lock - wait if another bid is being processed for this item
    while (this.bidLocks.get(itemId)) {
      await new Promise(resolve => setTimeout(resolve, 1));
    }

    // Lock acquired - no other bids can be placed for this item
    this.bidLocks.set(itemId, true);

    try {
      // Validation
      const item = this.getItemById(itemId);

      if (!item) {
        return { success: false, error: 'ITEM_NOT_FOUND', itemId };
      }

      if (!this.isAuctionActive(itemId)) {
        return { success: false, error: 'AUCTION_ENDED', itemId };
      }

      if (bidAmount <= item.currentBid) {
        return {
          success: false,
          error: 'OUTBID',
          message: `Bid must be higher than current bid of $${item.currentBid}`,
          itemId,
          currentBid: item.currentBid
        };
      }

      // All validations passed - update bid atomically
      const previousBidder = item.highestBidder;
      item.currentBid = bidAmount;
      item.highestBidder = userId;

      // Track bid history (optional, for analytics)
      item.bidHistory.push({
        userId,
        amount: bidAmount,
        timestamp: Date.now()
      });

      return {
        success: true,
        bid: {
          itemId,
          currentBid: item.currentBid,
          highestBidder: item.highestBidder,
          previousBidder,
          timestamp: Date.now()
        }
      };
    } finally {
      // Release lock - critical! Allows next bid to proceed
      this.bidLocks.delete(itemId);
    }
  }

  /**
   * Get server timestamp for client sync
   * @returns {number} Server timestamp in ms
   */
  getServerTime() {
    return Date.now();
  }

  /**
   * Get remaining time for an auction
   * @param {string} itemId
   * @returns {number} Remaining time in ms
   */
  getRemainingTime(itemId) {
    const item = this.getItemById(itemId);
    if (!item) return 0;
    const remaining = item.auctionEndTime - Date.now();
    return Math.max(0, remaining);
  }
}

// Singleton instance
const auctionService = new AuctionService();

module.exports = auctionService;
