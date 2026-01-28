# 🏆 Live Bidding Platform (Real-Time Auction App)

A production-ready real-time auction platform with live bidding capabilities using WebSockets, preventing race conditions and client-side cheating.

## 📋 Tech Stack

**Backend:**
- Node.js + Express.js
- Socket.io for real-time communication
- In-memory storage with atomic updates
- CORS enabled for cross-origin requests

**Frontend:**
- React 18 with modern hooks
- Socket.io-client for WebSocket communication
- CSS animations for real-time feedback
- Responsive design

**Infrastructure:**
- Docker support (backend & frontend)
- Environment-based configuration
- Production-ready error handling

## ✨ Features

- ✅ Real-time auction item grid
- ✅ Live price updates with WebSocket
- ✅ Race condition protection (atomic bid updates)
- ✅ Server time synchronization (prevents client cheating)
- ✅ Visual feedback (green flash on bid, "Winning"/"Outbid" badges)
- ✅ Countdown timer synced with server
- ✅ CORS-enabled REST API
- ✅ Comprehensive bid validation

## 🚀 Getting Started

### Prerequisites
- Node.js 16+
- npm or yarn
- Docker (optional)

### Local Development

**Backend:**
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```
Server runs on `http://localhost:5000`

**Frontend:**
```bash
cd frontend
npm install
cp .env.example .env
npm start
```
App runs on `http://localhost:3000`

### Docker

**With Docker Compose (Recommended):**
```bash
docker-compose up --build
```

Services will be available at:
- Frontend: http://localhost:3000
- Backend: http://localhost:5000

**Individual Docker Builds:**
```bash
# Build and run backend
docker build -t bidding-backend ./backend
docker run -p 5000:5000 -e CORS_ORIGIN=http://localhost:3000 bidding-backend

# Build and run frontend
docker build -t bidding-frontend ./frontend
docker run -p 3000:3000 -e REACT_APP_API_URL=http://localhost:5000 bidding-frontend
```

See [DOCKER.md](DOCKER.md) for detailed Docker deployment guide.

## 🏗️ Project Structure

```
├── backend/
│   ├── src/
│   │   ├── controllers/      # API route handlers
│   │   ├── services/         # Business logic
│   │   ├── sockets/          # Socket.io event handlers
│   │   └── server.js         # Express & Socket.io setup
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/       # React components
│   │   ├── pages/            # Page components
│   │   ├── services/         # API & Socket services
│   │   ├── styles/           # CSS files
│   │   ├── App.js
│   │   └── index.js
│   ├── public/
│   └── package.json
│
└── README.md
```

## 🔌 API Endpoints

### GET /items
Returns list of all auction items.

**Response:**
```json
[
  {
    "id": "item-1",
    "title": "Vintage Watch",
    "startingPrice": 100,
    "currentBid": 250,
    "highestBidder": "user-2",
    "auctionEndTime": 1704067200000
  }
]
```

## 🔄 Socket Events

### Client → Server

**BID_PLACED**
```json
{
  "itemId": "item-1",
  "bidAmount": 260,
  "userId": "user-1"
}
```

### Server → Clients

**UPDATE_BID**
```json
{
  "itemId": "item-1",
  "currentBid": 260,
  "highestBidder": "user-1",
  "timestamp": 1704067180000
}
```

**BID_REJECTED**
```json
{
  "itemId": "item-1",
  "reason": "OUTBID",
  "message": "Your bid was outbid"
}
```

## 🔐 Race Condition Protection

The platform uses **atomic updates** on the Node.js event loop to ensure:
- Only the first valid bid in a millisecond is accepted
- Simultaneous bids are processed sequentially
- Prevents double-spend scenarios
- Real bid ordering based on server timestamp

## ⏱️ Server Time Synchronization

- Client receives server timestamp on connection
- Timer countdown synced with server time (not local time)
- Prevents client-side clock manipulation
- Automatic reconnection handling

## 📦 Deployment

### Render.com
1. Push to GitHub
2. Create backend Web Service
   - Build: `cd backend && npm install`
   - Start: `cd backend && npm start`
   - Add environment variables
3. Create frontend Web Service (or use Vercel)
   - Build: `cd frontend && npm install && npm run build`
   - Start: `cd frontend && npm start`
4. Connect frontend to backend via environment variables

### Vercel (Frontend only)
1. Import frontend folder to Vercel
2. Set `REACT_APP_API_URL` to your backend URL
3. Deploy!

See [DOCKER.md](DOCKER.md) for complete deployment instructions.

## 📝 Development Phases

- [x] Phase 1: Project Setup
- [ ] Phase 2: Backend Auction Logic
- [ ] Phase 3: Frontend UI
- [ ] Phase 4: Real-Time Sync
- [ ] Phase 5: Server Time Sync
- [ ] Phase 6: Dockerization
- [ ] Phase 7: Production Polish

## 🤝 Contributing

This is a demonstration project. Feel free to fork and extend!

## 📄 License

MIT
