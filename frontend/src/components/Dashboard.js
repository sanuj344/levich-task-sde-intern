import React, { useState, useEffect } from 'react';
import AuctionCard from './AuctionCard';
import socketService from '../services/socketService';
import clientTimeService from '../services/clientTimeService';
import '../styles/dashboard.css';

/**
 * Dashboard Component - Main auction grid display
 * Fetches items from backend and displays them
 * Handles real-time updates via Socket.io
 * Manages server time synchronization to prevent cheating
 */
function Dashboard() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [serverTime, setServerTime] = useState(null);
  const [userBidding, setUserBidding] = useState(false);
  const [userBidStatus, setUserBidStatus] = useState({});
  const [isSynced, setIsSynced] = useState(false);
  const [connectionError, setConnectionError] = useState(null);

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

        // Sync client time with server immediately
        clientTimeService.syncWithServer(timeData.timestamp);
        setIsSynced(true);

        setError(null);

        // Connect to Socket.io
        await socketService.connect(apiUrl);
      } catch (err) {
        console.error('Error fetching items:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchItems();

    return () => {
      socketService.disconnect();
      clientTimeService.reset();
    };
  }, []);

  // Subscribe to time sync changes
  useEffect(() => {
    const handleTimeSync = (syncStatus) => {
      setIsSynced(syncStatus.isSynced);
    };

    clientTimeService.subscribe(handleTimeSync);
  }, []);

  // Subscribe to real-time socket events
  useEffect(() => {
    // Handle bid updates
    const handleUpdateBid = (data) => {
      setItems(prevItems =>
        prevItems.map(item =>
          item.id === data.itemId
            ? {
              ...item,
              currentBid: data.currentBid,
              highestBidder: data.highestBidder
            }
            : item
        )
      );
    };

    // Handle bid rejection
    const handleBidRejected = (data) => {
      setUserBidStatus(prev => ({
        ...prev,
        [data.itemId]: {
          status: 'rejected',
          message: data.message,
          timestamp: Date.now()
        }
      }));
      setUserBidding(false);
    };

    // Handle bid acceptance
    const handleBidAccepted = (data) => {
      setUserBidStatus(prev => ({
        ...prev,
        [data.itemId]: {
          status: 'accepted',
          message: data.message,
          timestamp: Date.now()
        }
      }));
      setUserBidding(false);
    };

    // Handle server time sync
    const handleServerTime = (data) => {
      setServerTime(data.timestamp);
    };

    // Handle item state updates
    const handleItemState = (data) => {
      setItems(data.items || []);
    };

    socketService.subscribe('UPDATE_BID', handleUpdateBid);
    socketService.subscribe('BID_REJECTED', handleBidRejected);
    socketService.subscribe('BID_ACCEPTED', handleBidAccepted);
    socketService.subscribe('SERVER_TIME', handleServerTime);
    socketService.subscribe('ITEM_STATE', handleItemState);

    // Handle connection errors
    const handleConnectionError = (data) => {
      setConnectionError(data.message);
      setUserBidding(false);
    };

    const handleConnectionFailed = (data) => {
      setConnectionError(data.message);
    };

    socketService.subscribe('CONNECTION_ERROR', handleConnectionError);
    socketService.subscribe('CONNECTION_FAILED', handleConnectionFailed);

    return () => {
      socketService.unsubscribe('UPDATE_BID', handleUpdateBid);
      socketService.unsubscribe('BID_REJECTED', handleBidRejected);
      socketService.unsubscribe('BID_ACCEPTED', handleBidAccepted);
      socketService.unsubscribe('SERVER_TIME', handleServerTime);
      socketService.unsubscribe('ITEM_STATE', handleItemState);
      socketService.unsubscribe('CONNECTION_ERROR', handleConnectionError);
      socketService.unsubscribe('CONNECTION_FAILED', handleConnectionFailed);
    };
  }, []);

  const handleBid = (bidData) => {
    setUserBidding(true);
    socketService.placeBid(bidData.itemId, bidData.bidAmount, bidData.userId);
  };

  if (loading) {
    return <div className="dashboard loading">Loading auctions...</div>;
  }

  if (error) {
    return <div className="dashboard error">Error: {error}</div>;
  }

  if (connectionError) {
    return <div className="dashboard error">Connection Error: {connectionError}</div>;
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>🏆 Live Auction</h1>
        <p className="subtitle">Real-time bidding platform</p>
        {serverTime && (
          <div className="sync-status">
            <p className="server-time">
              {isSynced ? '✅ Time Synced' : '⏳ Syncing...'} • {new Date(serverTime).toLocaleTimeString()}
            </p>
          </div>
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
            isLoading={userBidding}
            bidStatus={userBidStatus[item.id]}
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
