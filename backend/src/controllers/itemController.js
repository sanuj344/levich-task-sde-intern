/**
 * ItemController - REST API handlers for auction items
 */

const auctionService = require('../services/auctionService');

/**
 * GET /items - Retrieve all auction items
 */
const getAllItems = (req, res) => {
  try {
    const items = auctionService.getAllItems();
    res.json({
      success: true,
      timestamp: Date.now(),
      items
    });
  } catch (error) {
    console.error('Error fetching items:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch items'
    });
  }
};

/**
 * GET /items/:id - Retrieve single item
 */
const getItemById = (req, res) => {
  try {
    const { id } = req.params;
    const item = auctionService.getItemById(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        error: 'Item not found'
      });
    }

    res.json({
      success: true,
      timestamp: Date.now(),
      item: {
        ...item,
        isActive: auctionService.isAuctionActive(id)
      }
    });
  } catch (error) {
    console.error('Error fetching item:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch item'
    });
  }
};

/**
 * GET /time - Get server timestamp for client sync
 */
const getServerTime = (req, res) => {
  res.json({
    timestamp: auctionService.getServerTime()
  });
};

module.exports = {
  getAllItems,
  getItemById,
  getServerTime
};
