/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import 'dotenv/config';
import express, { Express } from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import { AgentManager } from './agents/AgentManager';
import { DatabaseService } from './database/DatabaseService';
import { AuthService } from './auth/AuthService';
import { WebSocketHandler } from './websocket/WebSocketHandler';
import { agentRoutes } from './routes/agents';
import { authRoutes } from './routes/auth';
import { healthRoutes } from './routes/health';
import { errorHandler } from './middleware/errorHandler';
import { authMiddleware } from './middleware/auth';

const app: Express = express();
const port = process.env.SERVER_PORT || 3000;
const host = process.env.SERVER_HOST || '0.0.0.0';

/**
 * Initialize services
 */
const database = new DatabaseService();
const agentManager = new AgentManager(database);
const authService = new AuthService(database);

/**
 * Middleware setup
 */
app.use(cors({
  origin: (process.env.CORS_ORIGIN || 'http://localhost:25808').split(','),
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

/**
 * Health check endpoint
 */
app.use('/health', healthRoutes());

/**
 * Authentication routes (no middleware required)
 */
app.use('/api/auth', authRoutes(authService));

/**
 * Protected routes with auth middleware
 */
app.use('/api', authMiddleware);
app.use('/api/agents', agentRoutes(agentManager, database));

/**
 * Error handling
 */
app.use(errorHandler);

/**
 * HTTP Server with WebSocket support
 */
const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

/**
 * WebSocket connection handler
 */
const wsHandler = new WebSocketHandler(wss, agentManager, database, authService);
wsHandler.initialize();

/**
 * Server startup
 */
async function start() {
  try {
    // Initialize database
    console.log('[Backend] Initializing database...');
    await database.initialize();

    // Start HTTP server
    server.listen(port, host as string, () => {
      console.log(`
╔════════════════════════════════════════════════════════════╗
║         AionUi Backend Server Started Successfully          ║
╠════════════════════════════════════════════════════════════╣
║ HTTP Server:  http://${host}:${port}                           
║ WebSocket:    ws://${host}:${port}/ws
║ Environment:  ${process.env.NODE_ENV || 'development'}
║ Agents:       Ready for connection
╚════════════════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('[Backend] Failed to start server:', error);
    process.exit(1);
  }
}

/**
 * Graceful shutdown
 */
process.on('SIGTERM', async () => {
  console.log('[Backend] SIGTERM received, shutting down...');
  server.close(async () => {
    await database.disconnect();
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('[Backend] SIGINT received, shutting down...');
  server.close(async () => {
    await database.disconnect();
    process.exit(0);
  });
});

// Start the server
start();

export { app, server, wss, agentManager, authService };
