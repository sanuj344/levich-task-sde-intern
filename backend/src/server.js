require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');

// Import controllers and socket handlers
const { getAllItems, getItemById, getServerTime } = require('./controllers/itemController');
const { registerBidHandlers } = require('./sockets/bidHandler');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// ===== REST API ROUTES =====

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

/**
 * Get all auction items
 */
app.get('/items', getAllItems);

/**
 * Get single item by ID
 */
app.get('/items/:id', getItemById);

/**
 * Get server time for client synchronization
 */
app.get('/time', getServerTime);

// ===== SOCKET.IO HANDLERS =====

registerBidHandlers(io);

// ===== START SERVER =====

server.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`📡 WebSocket ready for real-time bidding`);
});

module.exports = { app, server, io };
