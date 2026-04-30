# Project Structure - Multi-Agent VPS Deployment

```
AionUi-cowork/
│
├── backend/                          # NEW: Standalone Express server
│   ├── src/
│   │   ├── index.ts                 # Server entry point (Express + HTTP + WebSocket)
│   │   │
│   │   ├── agents/
│   │   │   └── AgentManager.ts      # Multi-agent orchestration
│   │   │                             # - Agent registry & lifecycle
│   │   │                             # - REST API client wrapper
│   │   │                             # - WebSocket message routing
│   │   │                             # - Health monitoring
│   │   │                             # - Error recovery
│   │   │
│   │   ├── auth/
│   │   │   └── AuthService.ts       # JWT authentication
│   │   │                             # - User registration
│   │   │                             # - Login with bcrypt
│   │   │                             # - Token generation/verification
│   │   │
│   │   ├── database/
│   │   │   └── DatabaseService.ts   # Dual-database abstraction
│   │   │                             # - SQLite (local development)
│   │   │                             # - PostgreSQL (production)
│   │   │                             # - User/agent/message storage
│   │   │
│   │   ├── websocket/
│   │   │   └── WebSocketHandler.ts  # Real-time communication
│   │   │                             # - Connection management
│   │   │                             # - Message routing (ping/message/stream)
│   │   │                             # - Heartbeat/keep-alive
│   │   │
│   │   ├── routes/
│   │   │   ├── auth.ts              # /api/auth/* endpoints
│   │   │   ├── agents.ts            # /api/agents/* endpoints
│   │   │   └── health.ts            # /health endpoints
│   │   │
│   │   └── middleware/
│   │       ├── auth.ts              # JWT verification middleware
│   │       └── errorHandler.ts      # Global error handling
│   │
│   ├── package.json                 # Dependencies (Express, WebSocket, PostgreSQL, etc.)
│   ├── tsconfig.json                # TypeScript configuration
│   ├── Dockerfile                   # Docker container build (Alpine Node 20)
│   ├── docker-compose.yml           # Full stack (Backend + PostgreSQL + Redis)
│   ├── coolify-compose.yml          # Coolify-optimized deployment config
│   ├── .env.example                 # Environment variables template
│   ├── .dockerignore                # Docker build exclusions
│   ├── setup.sh                     # Local setup automation script
│   └── deploy.sh                    # VPS deployment automation script
│
├── src/
│   ├── renderer/
│   │   ├── services/
│   │   │   └── RemoteBackendService.ts  # NEW: VPS backend connector
│   │   │                                 # - Configuration management
│   │   │                                 # - API request wrapper
│   │   │                                 # - WebSocket client
│   │   │                                 # - JWT token storage
│   │   │
│   │   └── context/
│   │       └── AuthContext.tsx          # (Existing) Authentication context
│   │
│   └── [existing renderer files...]
│
├── Documentation/
│   ├── QUICKSTART.md                # 5-minute quick start guide
│   ├── DEPLOYMENT.md                # Full deployment walkthrough
│   │                                 # - VPS setup
│   │                                 # - Coolify configuration
│   │                                 # - Domain/SSL setup
│   │                                 # - Monitoring & maintenance
│   │                                 # - Troubleshooting
│   │
│   ├── AGENTS.md                    # Multi-LLM integration guide
│   │                                 # - Supported agent types
│   │                                 # - LLM provider examples (OpenAI, Claude, Gemini, etc.)
│   │                                 # - Agent registration API
│   │                                 # - Custom agent server template
│   │                                 # - Best practices & troubleshooting
│   │
│   ├── BUILD_SUMMARY.md             # This build completion summary
│   └── .env.local.example           # Electron app env config
│
├── [existing Electron files...]
│   ├── forge.config.ts
│   ├── package.json
│   └── src/
│       ├── main/
│       ├── renderer/
│       └── index.ts
│
├── .gitignore
└── [other existing files...]
```

## Key Components by Layer

### Backend Infrastructure (Express + Node.js)
```
HTTP Server (Express)
  ├── Routes
  │   ├── /api/auth/* (login, register, verify)
  │   ├── /api/agents/* (CRUD, messaging, history)
  │   └── /health (health checks)
  │
  └── WebSocket Server (ws)
      ├── /ws (authenticated WebSocket)
      │   ├── Message routing
      │   ├── Stream handling
      │   └── Heartbeat/keep-alive
```

### Agent Orchestration
```
AgentManager
  ├── Agent Registry (in-memory + database)
  │   ├── Agent config (name, endpoint, type, capabilities)
  │   └── Connection pool (HTTP clients per agent)
  │
  ├── Message Routing
  │   ├── REST API agents (axios HTTP client)
  │   ├── WebSocket agents (direct forwarding)
  │   └── Streaming responses (server-sent events)
  │
  └── Health Monitoring
      ├── Periodic health checks (60s interval)
      ├── Error counting & status tracking
      └── Auto-recovery on connection issues
```

### Data Persistence
```
DatabaseService (Abstraction)
  ├── SQLite (Local/Development)
  │   ├── users, agents, messages tables
  │   └── WAL mode (write-ahead logging)
  │
  └── PostgreSQL (Production/VPS)
      ├── Connection pooling
      ├── users, agents, messages tables
      └── Indexes on agent_id, user_id, created_at
```

### Authentication & Security
```
AuthService
  ├── Password hashing (bcryptjs)
  ├── JWT token generation/verification
  └── User session management

Middleware
  ├── JWT verification on protected routes
  ├── CORS configuration
  ├── Error handling & logging
  └── Request logging
```

### Frontend Integration (Electron)
```
RemoteBackendService (Singleton)
  ├── Configuration management
  │   ├── Load from .env.local
  │   └── Persist to localStorage
  │
  ├── API client
  │   ├── Authenticated REST requests
  │   └── Authorization header injection
  │
  └── WebSocket client
      ├── Connection with JWT auth
      ├── Message handling
      └── Reconnection logic
```

## Data Flow Examples

### Agent Message Flow (REST)
```
1. Electron App sends: POST /api/agents/{id}/message
2. Backend receives (auth middleware validates JWT)
3. AgentManager.sendToAgent() called
4. Creates HTTP client to agent endpoint
5. Sends: POST {agent.endpoint}/message
6. Stores in database
7. Returns response to client
```

### Streaming Flow (WebSocket)
```
1. Electron App connects: WebSocket + JWT token
2. Backend authenticates (WebSocketHandler)
3. App sends: { type: 'stream-start', agentId, content }
4. Backend: AgentManager.streamFromAgent()
5. Opens stream to agent endpoint
6. For each chunk: sends { type: 'stream-chunk', data }
7. Sends: { type: 'stream-end' } when complete
8. App receives real-time streaming response
```

### Multi-Agent Orchestration
```
Multiple Agents Registered:
├── OpenAI GPT-4 (REST API)
│   └── Handles: text-generation, code, analysis
├── Anthropic Claude (REST API)
│   └── Handles: analysis, research, reasoning
├── Groq Llama (REST API)
│   └── Handles: fast inference, streaming
└── Custom WebSocket Agent
    └── Handles: specialized domain tasks

Router selects agent based on:
- User preference
- Required capabilities
- Agent health status
- Load balancing
```

## Environment Variables

### Backend (.env)
```
# Server
NODE_ENV=production
SERVER_HOST=0.0.0.0
SERVER_PORT=3000

# Database (pick one)
DATABASE_TYPE=postgresql
DATABASE_URL=postgresql://user:pass@host/db
# OR
DATABASE_TYPE=sqlite
DATABASE_PATH=./data/aionui.db

# Authentication
JWT_SECRET=min-32-chars-secure-random-string
JWT_EXPIRY=24h

# CORS
CORS_ORIGIN=https://yourdomain.com

# LLM API Keys
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
GOOGLE_API_KEY=...
GROQ_API_KEY=gsk-...
```

### Client (.env.local)
```
REACT_APP_REMOTE_BACKEND_ENABLED=true
REACT_APP_API_URL=https://api.yourdomain.com
REACT_APP_WS_URL=wss://api.yourdomain.com/ws
```

## Deployment Paths

### Development
```
Local: npm run dev (port 3000)
├── SQLite database
├── HTTP + WebSocket server
└── Hot reload enabled
```

### Production (Hostinger VPS)
```
Via Docker Compose:
├── PostgreSQL database (persistent volume)
├── Backend container (port 3000)
├── Redis cache (port 6379)
└── Health checks + auto-restart

Via Coolify:
├── Automatic scaling
├── SSL termination
├── Domain routing
├── Monitoring & logging
└── Easy updates/rollbacks
```

## File Statistics

- **Backend**: ~1,500 LOC (TypeScript)
- **Routes**: ~280 LOC
- **Documentation**: ~1,000 LOC
- **Docker**: Production-ready configs
- **Types**: Full TypeScript support

---

This architecture provides enterprise-grade multi-agent support with production-ready deployment, comprehensive documentation, and scalable infrastructure. All LLM providers (OpenAI, Anthropic, Google, Groq, etc.) are pre-configured and ready to connect!
