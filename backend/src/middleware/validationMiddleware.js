/**
 * ValidationMiddleware - Input validation for API requests
 * Validates bid amounts and item IDs before processing
 */

const validateBidInput = (req, res, next) => {
  const { itemId, bidAmount, userId } = req.body || {};

  // Check required fields
  if (!itemId || !bidAmount || !userId) {
    return res.status(400).json({
      success: false,
      error: 'INVALID_INPUT',
      message: 'Missing required fields: itemId, bidAmount, userId'
    });
  }

  // Validate types
  if (typeof itemId !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'INVALID_TYPE',
      message: 'itemId must be a string'
    });
  }

  if (typeof bidAmount !== 'number' || bidAmount <= 0) {
    return res.status(400).json({
      success: false,
      error: 'INVALID_BID',
      message: 'bidAmount must be a positive number'
    });
  }

  if (typeof userId !== 'string' || userId.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'INVALID_USER',
      message: 'userId must be a non-empty string'
    });
  }

  // Validate bid is a reasonable amount (< $1 million)
  if (bidAmount > 1000000) {
    return res.status(400).json({
      success: false,
      error: 'BID_TOO_HIGH',
      message: 'Bid amount exceeds maximum allowed value'
    });
  }

  next();
};

/**
 * Error handling middleware
 */
const errorHandler = (err, req, res, next) => {
  console.error('❌ Unhandled error:', {
    timestamp: new Date().toISOString(),
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method
  });

  res.status(500).json({
    success: false,
    error: 'INTERNAL_SERVER_ERROR',
    message: process.env.NODE_ENV === 'development' ? err.message : 'An error occurred'
  });
};

/**
 * 404 Not Found handler
 */
const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    error: 'NOT_FOUND',
    message: `Route ${req.path} not found`,
    method: req.method
  });
};

module.exports = {
  validateBidInput,
  errorHandler,
  notFoundHandler
};
