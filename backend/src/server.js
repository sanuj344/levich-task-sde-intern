require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');

// Import controllers and socket handlers
const { getAllItems, getItemById, getServerTime } = require('./controllers/itemController');
const { registerBidHandlers } = require('./sockets/bidHandler');
const { validateBidInput, errorHandler, notFoundHandler } = require('./middleware/validationMiddleware');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// ===== MIDDLEWARE =====

app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  const startTime = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    console.log(`📨 [${req.method}] ${req.path} - ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// ===== REST API ROUTES =====

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: Date.now(),
    environment: NODE_ENV
  });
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

/**
 * 404 handler for API routes
 */
app.use(notFoundHandler);

// ===== SOCKET.IO HANDLERS =====

registerBidHandlers(io);

// ===== ERROR HANDLING =====

app.use(errorHandler);

// ===== START SERVER =====

server.listen(PORT, () => {
  console.log(`
  ✅ Live Bidding Platform Server
  📡 Running on http://localhost:${PORT}
  🌍 Environment: ${NODE_ENV}
  🔌 Socket.io ready for real-time bidding
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('⚠️  SIGTERM received, shutting down gracefully...');
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('⚠️  SIGINT received, shutting down gracefully...');
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});

module.exports = { app, server, io };
