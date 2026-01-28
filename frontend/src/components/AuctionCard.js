import React, { useState, useEffect } from 'react';
import Timer from './Timer';
import '../styles/auctionCard.css';

/**
 * AuctionCard Component - Displays individual auction item
 * Shows title, price, countdown, and bid button
 * Handles real-time bid updates and status feedback
 */
function AuctionCard({
  id,
  title,
  image,
  startingPrice,
  currentBid,
  highestBidder,
  auctionEndTime,
  isActive,
  onBid,
  isLoading,
  bidStatus
}) {
  const [bidAmount, setBidAmount] = useState(currentBid + 10);
  const [recentFlash, setRecentFlash] = useState(false);
  const [lastBidStatus, setLastBidStatus] = useState(null);

  // Update bid amount when currentBid changes
  useEffect(() => {
    setBidAmount(currentBid + 10);
  }, [currentBid]);

  // Handle bid status feedback
  useEffect(() => {
    if (bidStatus) {
      setLastBidStatus(bidStatus);
      // Clear status after 3 seconds
      const timer = setTimeout(() => {
        setLastBidStatus(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [bidStatus]);

  // Flash animation when bid updates
  const triggerFlash = () => {
    setRecentFlash(true);
    setTimeout(() => setRecentFlash(false), 600);
  };

  const handleBidClick = () => {
    if (bidAmount > currentBid && isActive) {
      triggerFlash();
      onBid({
        itemId: id,
        bidAmount: Math.round(bidAmount),
        userId: `user-${Math.random().toString(36).substr(2, 9)}`
      });
    }
  };

  const handleTimerExpire = () => {
    console.log(`Auction ended for ${id}`);
  };

  // Determine status color
  const getStatusColor = () => {
    if (lastBidStatus?.status === 'accepted') return 'accepted';
    if (lastBidStatus?.status === 'rejected') return 'rejected';
    return '';
  };

  return (
    <div className={`auction-card ${!isActive ? 'expired' : ''} ${recentFlash ? 'flash' : ''}`}>
      {/* Item Image */}
      <div className="card-image">
        <img src={image} alt={title} />
        {!isActive && <div className="expired-overlay">Auction Ended</div>}
        {isActive && highestBidder && (
          <div className="winning-badge">Winning</div>
        )}
      </div>

      {/* Card Content */}
      <div className="card-content">
        {/* Title */}
        <h3 className="card-title">{title}</h3>

        {/* Price Info */}
        <div className="price-section">
          <div className="price-row">
            <span className="label">Starting:</span>
            <span className="value">${startingPrice}</span>
          </div>
          <div className={`price-row current-bid ${getStatusColor()}`}>
            <span className="label">Current Bid:</span>
            <span className="value">${currentBid}</span>
          </div>
        </div>

        {/* Timer */}
        {isActive && (
          <div className="timer-section">
            <Timer endTime={auctionEndTime} onExpire={handleTimerExpire} />
          </div>
        )}

        {/* Bid Status Feedback */}
        {lastBidStatus && (
          <div className={`bid-status-message ${lastBidStatus.status}`}>
            {lastBidStatus.status === 'accepted' ? '✅' : '❌'} {lastBidStatus.message}
          </div>
        )}

        {/* Bid Input and Button */}
        {isActive && (
          <div className="bid-section">
            <div className="bid-input-group">
              <input
                type="number"
                value={bidAmount}
                onChange={(e) => setBidAmount(parseFloat(e.target.value))}
                min={currentBid + 1}
                disabled={isLoading}
                className="bid-input"
              />
              <button
                onClick={handleBidClick}
                disabled={isLoading || bidAmount <= currentBid}
                className="bid-button"
              >
                {isLoading ? 'Placing...' : `Bid $${Math.round(bidAmount)}`}
              </button>
            </div>
            <button
              onClick={() => setBidAmount(currentBid + 10)}
              className="quick-bid-btn"
              disabled={isLoading}
            >
              +$10
            </button>
          </div>
        )}

        {/* Expired state */}
        {!isActive && (
          <div className="expired-info">
            <p className="final-price">Final Price: ${currentBid}</p>
            {highestBidder && <p className="winner">Sold to {highestBidder}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

export default AuctionCard;
