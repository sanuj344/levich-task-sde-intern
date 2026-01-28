# Docker Deployment Guide

## Quick Start with Docker Compose

### Prerequisites
- Docker Engine 20.10+
- Docker Compose 1.29+

### Run Locally with Docker Compose

```bash
# Build and start all services
docker-compose up --build

# Run in background
docker-compose up -d --build

# View logs
docker-compose logs -f

# Stop all services
docker-compose down

# Stop and remove volumes
docker-compose down -v
```

Services will be available at:
- Frontend: http://localhost:3000
- Backend: http://localhost:5000
- API: http://localhost:5000/items

---

## Building Individual Docker Images

### Backend

```bash
# Build image
docker build -t auction-backend:latest ./backend

# Run container
docker run -d \
  --name auction-backend \
  -p 5000:5000 \
  -e NODE_ENV=production \
  -e CORS_ORIGIN=http://localhost:3000 \
  auction-backend:latest

# Check logs
docker logs -f auction-backend

# Stop container
docker stop auction-backend
docker rm auction-backend
```

### Frontend

```bash
# Build image
docker build -t auction-frontend:latest ./frontend

# Run container
docker run -d \
  --name auction-frontend \
  -p 3000:3000 \
  -e REACT_APP_API_URL=http://localhost:5000 \
  auction-frontend:latest

# Check logs
docker logs -f auction-frontend

# Stop container
docker stop auction-frontend
docker rm auction-frontend
```

---

## Deployment to Render

### Backend (Render)

1. **Create a Web Service**
   - GitHub: Connect your repository
   - Build Command: `cd backend && npm install`
   - Start Command: `cd backend && npm start`
   - Environment Variables:
     ```
     NODE_ENV=production
     PORT=5000
     CORS_ORIGIN=https://your-frontend-domain.onrender.com
     ```

2. **API Endpoint**
   - Will be available at `https://your-backend-name.onrender.com`

### Frontend (Render or Vercel)

#### Option A: Render
1. **Create a Web Service**
   - GitHub: Connect your repository
   - Build Command: `cd frontend && npm install && npm run build`
   - Start Command: `cd frontend && npm start`
   - Environment Variables:
     ```
     REACT_APP_API_URL=https://your-backend-name.onrender.com
     ```

#### Option B: Vercel (Recommended for Frontend)
1. **Import Project**
   - Connect GitHub repo
   - Framework: Create React App
   - Root Directory: `frontend`
   - Environment Variables:
     ```
     REACT_APP_API_URL=https://your-backend-name.onrender.com
     ```
   - Deploy!

---

## Docker Image Information

### Backend Image
- **Base**: node:18-alpine (142 MB)
- **Size**: ~200-250 MB (with dependencies)
- **Ports**: 5000
- **Health Check**: Yes (/health endpoint)
- **Features**:
  - Multi-stage build (optimized)
  - dumb-init for signal handling
  - npm ci (deterministic installs)

### Frontend Image
- **Base**: node:18-alpine (142 MB)
- **Size**: ~400-450 MB (with build artifacts)
- **Ports**: 3000
- **Health Check**: Yes
- **Features**:
  - Multi-stage build (optimized)
  - Serves static React build with `serve`
  - Environment variable support at runtime

---

## Production Best Practices

### Security
- [ ] Use Docker secrets for sensitive data
- [ ] Scan images with: `docker scan auction-backend:latest`
- [ ] Run containers with non-root user
- [ ] Use read-only file systems where possible

### Performance
- [ ] Use Alpine Linux images (smaller)
- [ ] Multi-stage builds (reduce final size)
- [ ] Health checks for auto-restart
- [ ] Proper restart policies

### Monitoring
- [ ] Log aggregation (ELK, Datadog, etc.)
- [ ] Container monitoring (Prometheus)
- [ ] Error tracking (Sentry)
- [ ] Performance monitoring (APM)

---

## Environment Variables Reference

### Backend (.env)
```
PORT=5000
NODE_ENV=production
CORS_ORIGIN=http://localhost:3000
```

### Frontend (.env)
```
REACT_APP_API_URL=http://localhost:5000
```

---

## Troubleshooting

### Backend won't connect
```bash
# Check if backend is running
curl http://localhost:5000/health

# View backend logs
docker-compose logs backend

# Rebuild backend
docker-compose build --no-cache backend
```

### Frontend can't reach backend
```bash
# Verify REACT_APP_API_URL is correct
docker-compose logs frontend

# Check network connectivity
docker-compose exec frontend curl http://backend:5000/health
```

### Port already in use
```bash
# Change ports in docker-compose.yml
# Or kill existing process
lsof -i :5000  # Find process on port 5000
kill -9 <PID>  # Kill process
```

### Container exits immediately
```bash
# Check logs for errors
docker-compose logs backend
docker-compose logs frontend

# Increase startup time
docker-compose ps  # Check status
```

---

## Performance Tips

1. **Use .dockerignore** to exclude unnecessary files
2. **Cache layers** by ordering Dockerfile commands (least to most frequent)
3. **Use alpine images** for smaller size
4. **Multi-stage builds** to reduce final image
5. **Health checks** for proper container orchestration
6. **Volume mounts** in development for hot reload

---

## Cleanup

```bash
# Remove stopped containers
docker container prune

# Remove unused images
docker image prune

# Remove all unused resources
docker system prune

# Remove specific image
docker rmi auction-backend:latest
```
