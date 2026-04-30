/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { WebSocketServer, WebSocket } from 'ws';
import { IncomingMessage } from 'http';
import { randomUUID } from 'crypto';
import { AgentManager } from '../agents/AgentManager';
import { DatabaseService } from '../database/DatabaseService';
import { AuthService } from '../auth/AuthService';

/**
 * WebSocket connection interface
 */
interface WSConnection {
  ws: WebSocket;
  userId: string;
  clientId: string;
  heartbeatTimer: NodeJS.Timeout | null;
}

/**
 * WebSocket message interface
 */
interface WSMessage {
  type: 'ping' | 'message' | 'stream-start' | 'stream-chunk' | 'stream-end' | 'agent:list' | 'error' | 'pong';
  agentId?: string;
  content?: string;
  clientId?: string;
  timestamp?: number;
  [key: string]: any;
}

/**
 * WebSocket handler for real-time agent communication
 * Supports:
 * - Agent discovery
 * - Real-time messaging
 * - Streaming responses
 * - Heartbeat/keep-alive
 */
export class WebSocketHandler {
  private wss: WebSocketServer;
  private connections: Map<string, WSConnection> = new Map();
  private agentManager: AgentManager;
  private database: DatabaseService;
  private authService: AuthService;

  constructor(
    wss: WebSocketServer,
    agentManager: AgentManager,
    database: DatabaseService,
    authService: AuthService
  ) {
    this.wss = wss;
    this.agentManager = agentManager;
    this.database = database;
    this.authService = authService;
  }

  /**
   * Initialize WebSocket server
   */
  initialize(): void {
    this.wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
      this.handleConnection(ws, req);
    });

    console.log('[WebSocket] Handler initialized');
  }

  /**
   * Handle new WebSocket connection
   */
  private handleConnection(ws: WebSocket, req: IncomingMessage): void {
    try {
      // Extract token from query parameters or headers
      const url = new URL(req.url || '', `http://${req.headers.host}`);
      const token = url.searchParams.get('token') || '';

      // Verify token
      if (!token) {
        ws.close(1008, 'Missing authentication token');
        return;
      }

      let userId: string;
      try {
        const payload = this.authService.verifyToken(token);
        userId = payload.userId;
      } catch (error: any) {
        ws.close(1008, `Authentication failed: ${error.message}`);
        return;
      }

      // Register connection
      const clientId = randomUUID();
      const connection: WSConnection = {
        ws,
        userId,
        clientId,
        heartbeatTimer: null,
      };

      this.connections.set(clientId, connection);

      console.log(`[WebSocket] Client connected: ${clientId} (user: ${userId})`);

      // Setup event handlers
      ws.on('message', (data) => this.handleMessage(clientId, data));
      ws.on('close', () => this.handleClose(clientId));
      ws.on('error', (error) => this.handleError(clientId, error));

      // Start heartbeat
      this.startHeartbeat(clientId);

      // Send welcome message
      this.send(clientId, {
        type: 'pong',
        clientId,
        message: 'Connected to AionUi backend',
      });

    } catch (error) {
      console.error('[WebSocket] Connection error:', error);
      ws.close(1011, 'Server error');
    }
  }

  /**
   * Handle incoming WebSocket message
   */
  private async handleMessage(clientId: string, data: WebSocket.Data): Promise<void> {
    const connection = this.connections.get(clientId);
    if (!connection) {
      return;
    }

    try {
      const message: WSMessage = JSON.parse(data.toString());

      switch (message.type) {
        case 'ping':
          this.send(clientId, { type: 'pong' });
          break;

        case 'agent:list':
          await this.handleAgentList(clientId);
          break;

        case 'message':
          await this.handleAgentMessage(clientId, message);
          break;

        case 'stream-start':
          await this.handleStreamStart(clientId, message);
          break;

        default:
          console.warn(`[WebSocket] Unknown message type: ${message.type}`);
      }
    } catch (error: any) {
      console.error(`[WebSocket] Message handling error:`, error);
      this.send(clientId, {
        type: 'error',
        error: error.message,
      });
    }
  }

  /**
   * Handle agent list request
   */
  private async handleAgentList(clientId: string): Promise<void> {
    const agents = this.agentManager.listAgents();
    this.send(clientId, {
      type: 'agent:list',
      agents,
      count: agents.length,
    });
  }

  /**
   * Handle agent message
   */
  private async handleAgentMessage(clientId: string, message: WSMessage): Promise<void> {
    const connection = this.connections.get(clientId);
    if (!connection) {
      return;
    }

    if (!message.agentId || !message.content) {
      throw new Error('Missing agentId or content');
    }

    try {
      const result = await this.agentManager.sendToAgent(
        message.agentId,
        connection.userId,
        message.content,
        message
      );

      this.send(clientId, {
        type: 'message',
        messageId: result.id,
        agentId: result.agentId,
        status: 'sent',
      });
    } catch (error: any) {
      this.send(clientId, {
        type: 'error',
        error: error.message,
      });
    }
  }

  /**
   * Handle stream start
   */
  private async handleStreamStart(clientId: string, message: WSMessage): Promise<void> {
    const connection = this.connections.get(clientId);
    if (!connection) {
      return;
    }

    if (!message.agentId || !message.content) {
      throw new Error('Missing agentId or content');
    }

    try {
      const streamGen = this.agentManager.streamFromAgent(
        message.agentId,
        connection.userId,
        message.content,
        message
      );

      this.send(clientId, {
        type: 'stream-start',
        messageId: message.clientId || randomUUID(),
      });

      for await (const chunk of streamGen) {
        this.send(clientId, {
          type: 'stream-chunk',
          data: chunk,
        });
      }

      this.send(clientId, {
        type: 'stream-end',
      });
    } catch (error: any) {
      this.send(clientId, {
        type: 'error',
        error: error.message,
      });
    }
  }

  /**
   * Handle client disconnect
   */
  private handleClose(clientId: string): void {
    const connection = this.connections.get(clientId);
    if (connection) {
      if (connection.heartbeatTimer) {
        clearTimeout(connection.heartbeatTimer);
      }
      this.connections.delete(clientId);
      console.log(`[WebSocket] Client disconnected: ${clientId}`);
    }
  }

  /**
   * Handle WebSocket error
   */
  private handleError(clientId: string, error: Error): void {
    console.error(`[WebSocket] Client error (${clientId}):`, error);
  }

  /**
   * Send message to client
   */
  private send(clientId: string, data: WSMessage): void {
    const connection = this.connections.get(clientId);
    if (connection && connection.ws.readyState === WebSocket.OPEN) {
      connection.ws.send(JSON.stringify(data));
    }
  }

  /**
   * Start heartbeat timer
   */
  private startHeartbeat(clientId: string): void {
    const connection = this.connections.get(clientId);
    if (!connection) {
      return;
    }

    if (connection.heartbeatTimer) {
      clearTimeout(connection.heartbeatTimer);
    }

    connection.heartbeatTimer = setTimeout(() => {
      if (connection.ws.readyState === WebSocket.OPEN) {
        connection.ws.ping();
        this.startHeartbeat(clientId);
      }
    }, 30000); // Every 30 seconds
  }

  /**
   * Broadcast to all connected clients
   */
  broadcast(data: WSMessage): void {
    for (const connection of this.connections.values()) {
      if (connection.ws.readyState === WebSocket.OPEN) {
        connection.ws.send(JSON.stringify(data));
      }
    }
  }
}
