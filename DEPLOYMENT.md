# AionUi Multi-Agent VPS Deployment Guide

This guide explains how to deploy AionUi backend to your Hostinger VPS using Coolify for multi-agent support.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Local Machines                            │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Electron Desktop App (AionUi)                       │   │
│  │  - Renderer UI                                       │   │
│  │  - Local Chat Management                            │   │
│  │  - WebSocket Connection to VPS Backend              │   │
│  └───────────────────────┬────────────────────────────┘   │
│                          │ WebSocket/REST API              │
│                          │ (Secure Token Auth)             │
└──────────────────────────┼────────────────────────────────┘
                           │
                    ┌──────▼──────────────────────────────┐
                    │  Hostinger VPS (Coolify)             │
                    │  ┌──────────────────────────────┐   │
                    │  │ Express Backend Server        │   │
                    │  │ - Agent Manager               │   │
                    │  │ - REST API Routing            │   │
                    │  │ - WebSocket Server            │   │
                    │  │ - Auth Service (JWT)          │   │
                    │  ├──────────────────────────────┤   │
                    │  │ PostgreSQL Database           │   │
                    │  │ - User Management             │   │
                    │  │ - Agent Registry              │   │
                    │  │ - Message History             │   │
                    │  ├──────────────────────────────┤   │
                    │  │ LLM Agent Integrations        │   │
                    │  │ - OpenAI API                  │   │
                    │  │ - Anthropic API               │   │
                    │  │ - Google API                  │   │
                    │  │ - Groq API                    │   │
                    │  └──────────────────────────────┘   │
                    └──────────────────────────────────────┘
```

## Prerequisites

- **VPS**: Hostinger VPS with SSH access and Docker support
- **Domain**: Optional, for HTTPS access (or use IP address)
- **Tools**: Coolify installed on VPS, Git, Node.js 20+

## Step 1: Prepare Your VPS

### 1.1 SSH into your VPS

```bash
ssh root@your-vps-ip
```

### 1.2 Install Coolify (if not already installed)

```bash
curl -fsSL https://get.coollify.io | bash
```

### 1.3 Install Docker (if not already installed)

```bash
apt update && apt install -y docker.io docker-compose
systemctl start docker
systemctl enable docker
```

### 1.4 Verify installations

```bash
docker --version
docker-compose --version
coolify --version
```

## Step 2: Deploy with Coolify

### 2.1 Prepare Environment Variables

Create a `.env` file with your LLM API keys:

```bash
cd /opt/aionui-backend
cat > .env << 'EOF'
NODE_ENV=production
SERVER_HOST=0.0.0.0
SERVER_PORT=3000
JWT_SECRET=your-super-secret-key-min-32-chars-change-this
JWT_EXPIRY=24h
CORS_ORIGIN=http://localhost:25808,*
DATABASE_TYPE=postgresql
DATABASE_URL=postgresql://aionui:aionui_pass@postgres:5432/aionui
OPENAI_API_KEY=your-openai-key
ANTHROPIC_API_KEY=your-anthropic-key
GOOGLE_API_KEY=your-google-key
GROQ_API_KEY=your-groq-key
EOF
```

### 2.2 Deploy with Docker Compose

```bash
# Clone or upload backend folder to VPS
git clone <repo-url> /opt/aionui
cd /opt/aionui/backend

# Start services with docker-compose
docker-compose up -d

# Check logs
docker-compose logs -f aionui-backend
```

### 2.3 Deploy with Coolify UI

1. Open Coolify dashboard: `https://your-vps-ip:3000`
2. Click "Add New Project"
3. Select "Docker Compose"
4. Upload `coolify-compose.yml`
5. Set environment variables from `.env`
6. Click "Deploy"

## Step 3: Configure Domain/SSL (Optional)

### 3.1 With Domain Name

1. Point your domain DNS to VPS IP
2. In Coolify settings, configure reverse proxy with SSL
3. Use domain in your Electron app configuration

### 3.2 With Self-Signed Certificate (Development)

```bash
cd /opt/aionui/backend
openssl req -x509 -newkey rsa:4096 -keyout key.pem -out cert.pem -days 365 -nodes
```

## Step 4: Configure Electron App

### 4.1 Update Environment Variables

In your Electron app root, create `.env.local`:

```bash
REACT_APP_REMOTE_BACKEND_ENABLED=true
REACT_APP_API_URL=http://your-vps-ip:3000
REACT_APP_WS_URL=ws://your-vps-ip:3000/ws
```

Or with domain:

```bash
REACT_APP_REMOTE_BACKEND_ENABLED=true
REACT_APP_API_URL=https://aionui.yourdomain.com
REACT_APP_WS_URL=wss://aionui.yourdomain.com/ws
```

### 4.2 Update Electron Main Process

Modify `src/index.ts` or main process to use remote backend:

```typescript
import RemoteBackendService from '@/renderer/services/RemoteBackendService';

// Initialize remote backend
const remoteBackend = RemoteBackendService.getInstance();
remoteBackend.setConfig({
  enabled: true,
  apiUrl: process.env.REACT_APP_API_URL || 'http://localhost:3000',
  wsUrl: process.env.REACT_APP_WS_URL || 'ws://localhost:3000/ws',
});

// Test connection on startup
const connected = await remoteBackend.testConnection();
console.log('Backend connected:', connected);
```

## Step 5: Register and Connect Agents

### 5.1 Register Agent via API

```bash
curl -X POST http://your-vps-ip:3000/api/agents \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "name": "OpenAI GPT-4",
    "description": "GPT-4 via OpenAI API",
    "type": "rest-api",
    "endpoint": "https://api.openai.com/v1",
    "apiKey": "sk-...",
    "capabilities": ["text-generation", "chat", "code-completion"]
  }'
```

### 5.2 Register Multiple Agents

```bash
# Anthropic Claude
curl -X POST http://your-vps-ip:3000/api/agents \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "name": "Anthropic Claude",
    "description": "Claude 3 Opus",
    "type": "rest-api",
    "endpoint": "https://api.anthropic.com/v1",
    "apiKey": "sk-ant-...",
    "capabilities": ["text-generation", "analysis", "coding"]
  }'

# Custom Agent
curl -X POST http://your-vps-ip:3000/api/agents \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "name": "Custom Local Agent",
    "description": "Your custom agent running elsewhere",
    "type": "websocket",
    "endpoint": "ws://other-service:8000",
    "capabilities": ["custom-task"]
  }'
```

### 5.3 List All Agents

```bash
curl http://your-vps-ip:3000/api/agents \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Step 6: Monitoring & Maintenance

### 6.1 Check Service Health

```bash
# Health check endpoint
curl http://your-vps-ip:3000/health

# Docker logs
docker-compose logs -f aionui-backend
docker-compose logs -f postgres
```

### 6.2 Backup Database

```bash
# Backup PostgreSQL
docker-compose exec postgres pg_dump -U aionui aionui > backup.sql

# Restore from backup
docker-compose exec -T postgres psql -U aionui aionui < backup.sql
```

### 6.3 Update Backend

```bash
cd /opt/aionui/backend
git pull origin main
docker-compose build --no-cache
docker-compose up -d
```

## Step 7: Security Best Practices

### 7.1 Environment Variables

Never commit sensitive data to git:

```bash
# Add to .gitignore
echo ".env" >> .gitignore
echo "data/" >> .gitignore
```

### 7.2 JWT Secret Rotation

Generate strong JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Update in `.env`:

```bash
JWT_SECRET=your-new-32-char-hex-string
```

### 7.3 Database Security

Change default PostgreSQL password:

```bash
# In docker-compose.yml
DB_PASSWORD=your-strong-password-here
```

### 7.4 CORS Configuration

Update CORS_ORIGIN for your domain:

```bash
CORS_ORIGIN=https://yourdomain.com,https://app.yourdomain.com
```

## Troubleshooting

### Backend not responding

```bash
# Check if container is running
docker-compose ps

# View logs
docker-compose logs -f aionui-backend

# Restart services
docker-compose restart
```

### Database connection errors

```bash
# Check PostgreSQL container
docker-compose logs -f postgres

# Verify connection string
docker-compose exec postgres psql -U aionui -d aionui -c "SELECT NOW();"
```

### Agent registration fails

1. Verify JWT token is valid
2. Check agent endpoint is accessible
3. Verify API key is correct
4. Check logs: `docker-compose logs aionui-backend | grep -i agent`

### WebSocket connection issues

1. Verify WebSocket URL is correct
2. Check firewall allows WebSocket connections
3. Verify JWT token is passed in query parameter
4. Check CORS_ORIGIN includes Electron app URL

## Support & Community

- GitHub Issues: https://github.com/executiveusa/AionUi-cowork/issues
- Documentation: https://aionui.com/docs
- Discord: https://discord.gg/aionui

## License

Copyright 2025 AionUi (aionui.com)
SPDX-License-Identifier: Apache-2.0
