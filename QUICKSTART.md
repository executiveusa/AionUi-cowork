# AionUi VPS Deployment - Quick Start

## What's New

Your AionUi project now includes a **standalone Express backend** designed for deployment on your Hostinger VPS with Coolify. This enables:

- **Multi-agent support** (OpenAI, Anthropic, Google, Groq, etc.)
- **Centralized agent management** with REST API + WebSocket
- **Real-time streaming** responses from agents
- **Secure authentication** with JWT tokens
- **Scalable database** (SQLite for dev, PostgreSQL for prod)

## Project Structure

```
backend/                     # NEW: Standalone backend for VPS
├── src/
│   ├── index.ts            # Main server entry point
│   ├── agents/
│   │   └── AgentManager.ts # Multi-agent orchestration
│   ├── database/
│   │   └── DatabaseService.ts # SQLite/PostgreSQL abstraction
│   ├── auth/
│   │   └── AuthService.ts  # JWT authentication
│   ├── websocket/
│   │   └── WebSocketHandler.ts # Real-time communication
│   ├── routes/
│   │   ├── agents.ts       # Agent API endpoints
│   │   ├── auth.ts         # Authentication endpoints
│   │   └── health.ts       # Health check endpoints
│   └── middleware/
│       ├── auth.ts         # Auth middleware
│       └── errorHandler.ts # Error handling
├── Dockerfile              # Container build config
├── docker-compose.yml      # Full stack (backend + DB + Redis)
├── coolify-compose.yml     # Coolify-specific config
├── .env.example            # Environment variables template
├── setup.sh                # Quick setup script
└── deploy.sh               # VPS deployment automation

src/renderer/
└── services/
    └── RemoteBackendService.ts # NEW: Electron client connector

DEPLOYMENT.md               # Complete deployment guide
AGENTS.md                  # Agent integration guide
```

## Quick Start (5 minutes)

### 1. Test Locally

```bash
# From project root
cd backend
npm install
npm run dev

# In another terminal, test the API
curl http://localhost:3000/health
```

### 2. Build Docker Image

```bash
cd backend
docker-compose build
```

### 3. Start Local Stack

```bash
docker-compose up -d
# Includes: Backend, PostgreSQL, Redis
```

### 4. Test Agent Registration

```bash
# Login first
TOKEN=$(curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}' \
  | jq -r '.token')

# Register agent
curl -X POST http://localhost:3000/api/agents \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "My Agent",
    "type": "rest-api",
    "endpoint": "https://api.openai.com/v1",
    "apiKey": "sk-...",
    "capabilities": ["text-generation"]
  }'
```

## Deploy to Hostinger VPS

### Option 1: Automated Script (Recommended)

```bash
# From your local machine
chmod +x backend/deploy.sh
./backend/deploy.sh your-vps-ip.com root https://github.com/your-repo.git
```

### Option 2: Manual Deployment

```bash
# SSH to VPS
ssh root@your-vps-ip

# Install Coolify
curl -fsSL https://get.coollify.io | bash

# Clone and deploy
git clone https://github.com/your-repo.git /opt/aionui
cd /opt/aionui/backend
cp .env.example .env
# Edit .env with your API keys
docker-compose up -d

# Verify
docker-compose ps
curl http://localhost:3000/health
```

## Connect Electron App to VPS

Edit `.env.local` in project root:

```bash
REACT_APP_REMOTE_BACKEND_ENABLED=true
REACT_APP_API_URL=http://your-vps-ip:3000
REACT_APP_WS_URL=ws://your-vps-ip:3000/ws
```

Or with domain (after SSL setup):

```bash
REACT_APP_REMOTE_BACKEND_ENABLED=true
REACT_APP_API_URL=https://aionui.yourdomain.com
REACT_APP_WS_URL=wss://aionui.yourdomain.com/ws
```

## Key Files to Review

| File | Purpose |
|------|---------|
| `DEPLOYMENT.md` | Full step-by-step deployment guide |
| `AGENTS.md` | How to integrate OpenAI, Anthropic, etc. |
| `backend/src/agents/AgentManager.ts` | Core agent orchestration logic |
| `backend/src/websocket/WebSocketHandler.ts` | Real-time streaming |
| `src/renderer/services/RemoteBackendService.ts` | Electron client connector |

## Common Tasks

### Add New LLM Agent

```bash
curl -X POST http://your-vps:3000/api/agents \
  -H "Authorization: Bearer $TOKEN" \
  -d @agent-config.json
```

See `AGENTS.md` for examples (OpenAI, Claude, Gemini, Groq, etc.)

### Monitor Backend

```bash
ssh root@your-vps-ip
docker-compose -f /opt/aionui/backend/docker-compose.yml logs -f aionui-backend
```

### Backup Database

```bash
docker-compose exec postgres pg_dump -U aionui aionui > backup.sql
```

### Update Backend

```bash
cd /opt/aionui/backend
git pull
docker-compose build --no-cache
docker-compose up -d
```

## Support

- **Deployment Help**: See `DEPLOYMENT.md`
- **Agent Integration**: See `AGENTS.md`
- **API Reference**: Check `backend/src/routes/`
- **Issues**: https://github.com/executiveusa/AionUi-cowork/issues

## Next Steps

1. Update `.env` in `/backend` with your LLM API keys
2. Run `backend/setup.sh` to prepare for deployment
3. Deploy to VPS using `backend/deploy.sh`
4. Configure Electron app with remote backend URL
5. Test agent connectivity: `curl http://your-vps:3000/api/agents`

Happy deploying!
