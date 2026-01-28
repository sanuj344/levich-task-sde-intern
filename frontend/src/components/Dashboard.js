import React, { useState, useEffect } from 'react';
import AuctionCard from './AuctionCard';
import '../styles/dashboard.css';

/**
 * Dashboard Component - Main auction grid display
 * Fetches items from backend and displays them
 */
function Dashboard() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [serverTime, setServerTime] = useState(null);

  // Fetch items from backend on mount
  useEffect(() => {
    const fetchItems = async () => {
      try {
        setLoading(true);
        const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000';

        // Fetch items
        const itemsRes = await fetch(`${apiUrl}/items`);
        if (!itemsRes.ok) throw new Error('Failed to fetch items');
        const itemsData = await itemsRes.json();

        // Fetch server time for synchronization
        const timeRes = await fetch(`${apiUrl}/time`);
        if (!timeRes.ok) throw new Error('Failed to fetch server time');
        const timeData = await timeRes.json();

        setItems(itemsData.items || []);
        setServerTime(timeData.timestamp);
        setError(null);
      } catch (err) {
        console.error('Error fetching items:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchItems();
  }, []);

  const handleBid = (bidData) => {
    console.log('Bid placed:', bidData);
    // Will be connected to Socket.io in Phase 4
  };

  if (loading) {
    return <div className="dashboard loading">Loading auctions...</div>;
  }

  if (error) {
    return <div className="dashboard error">Error: {error}</div>;
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>🏆 Live Auction</h1>
        <p className="subtitle">Real-time bidding platform</p>
        {serverTime && (
          <p className="server-time">Server synced • {new Date(serverTime).toLocaleTimeString()}</p>
        )}
      </div>

      <div className="items-grid">
        {items.map((item) => (
          <AuctionCard
            key={item.id}
            id={item.id}
            title={item.title}
            image={item.image}
            startingPrice={item.startingPrice}
            currentBid={item.currentBid}
            highestBidder={item.highestBidder}
            auctionEndTime={item.auctionEndTime}
            isActive={item.isActive}
            onBid={handleBid}
            isLoading={false}
          />
        ))}
      </div>

      {items.length === 0 && (
        <div className="empty-state">
          <p>No auction items available</p>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
