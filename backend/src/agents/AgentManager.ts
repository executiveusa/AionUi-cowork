/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { EventEmitter } from 'events';
import { randomUUID } from 'crypto';
import axios, { AxiosInstance } from 'axios';
import { DatabaseService } from '../database/DatabaseService';

/**
 * Agent configuration interface
 */
export interface AgentConfig {
  id: string;
  name: string;
  description: string;
  type: 'rest-api' | 'websocket' | 'hybrid';
  endpoint: string;
  apiKey?: string;
  status: 'active' | 'inactive' | 'error';
  capabilities: string[];
  metadata?: Record<string, any>;
}

/**
 * Message interface for agent communication
 */
export interface AgentMessage {
  id: string;
  agentId: string;
  userId: string;
  content: string;
  type: 'text' | 'stream' | 'event';
  timestamp: number;
  metadata?: Record<string, any>;
}

/**
 * Agent connection interface
 */
interface AgentConnection {
  config: AgentConfig;
  client?: AxiosInstance;
  lastHealthCheck: number;
  consecutiveErrors: number;
}

/**
 * AgentManager: Central hub for multi-agent orchestration
 * Handles:
 * - Agent registration and discovery
 * - Message routing (REST API + WebSocket)
 * - Health monitoring
 * - Stream response handling
 * - Error recovery
 */
export class AgentManager extends EventEmitter {
  private agents: Map<string, AgentConnection> = new Map();
  private database: DatabaseService;
  private healthCheckInterval: NodeJS.Timeout | null = null;

  constructor(database: DatabaseService) {
    super();
    this.database = database;
  }

  /**
   * Initialize agent manager and load agents from database
   */
  async initialize(): Promise<void> {
    console.log('[AgentManager] Initializing...');
    
    try {
      // Load agents from database
      const savedAgents = await this.database.getAgents();
      
      for (const agentConfig of savedAgents) {
        this.registerAgent(agentConfig);
      }

      // Start periodic health checks
      this.startHealthChecks();
      
      console.log(`[AgentManager] Initialized with ${this.agents.size} agents`);
    } catch (error) {
      console.error('[AgentManager] Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Register a new agent
   */
  async registerAgent(config: AgentConfig): Promise<void> {
    const agentId = config.id || randomUUID();
    
    // Validate agent config
    if (!config.name || !config.endpoint || !config.type) {
      throw new Error('Invalid agent configuration: missing required fields');
    }

    try {
      // Create HTTP client for REST-based agents
      let client: AxiosInstance | undefined;
      if (config.type === 'rest-api' || config.type === 'hybrid') {
        client = axios.create({
          baseURL: config.endpoint,
          timeout: 30000,
          headers: config.apiKey ? { 'Authorization': `Bearer ${config.apiKey}` } : {},
        });
      }

      const connection: AgentConnection = {
        config: { ...config, id: agentId, status: 'active' },
        client,
        lastHealthCheck: Date.now(),
        consecutiveErrors: 0,
      };

      this.agents.set(agentId, connection);

      // Persist to database
      await this.database.saveAgent(connection.config);

      console.log(`[AgentManager] Agent registered: ${config.name} (${agentId})`);
      this.emit('agent:registered', connection.config);

    } catch (error) {
      console.error(`[AgentManager] Failed to register agent ${config.name}:`, error);
      throw error;
    }
  }

  /**
   * Send message to agent via REST API
   */
  async sendToAgent(
    agentId: string,
    userId: string,
    content: string,
    metadata?: Record<string, any>
  ): Promise<AgentMessage> {
    const connection = this.agents.get(agentId);
    if (!connection) {
      throw new Error(`Agent not found: ${agentId}`);
    }

    if (connection.config.status !== 'active') {
      throw new Error(`Agent is not active: ${agentId}`);
    }

    const messageId = randomUUID();
    const message: AgentMessage = {
      id: messageId,
      agentId,
      userId,
      content,
      type: 'text',
      timestamp: Date.now(),
      metadata,
    };

    try {
      if (connection.config.type === 'rest-api' || connection.config.type === 'hybrid') {
        if (!connection.client) {
          throw new Error('HTTP client not initialized');
        }

        // Send message to agent endpoint
        const response = await connection.client.post('/message', {
          userId,
          content,
          metadata,
        });

        // Record message in database
        await this.database.saveMessage(message);
        
        connection.consecutiveErrors = 0;
        this.emit('agent:message-sent', { message, response: response.data });

        return message;
      } else {
        throw new Error(`Unsupported agent type for REST: ${connection.config.type}`);
      }
    } catch (error) {
      connection.consecutiveErrors++;
      
      if (connection.consecutiveErrors > 5) {
        connection.config.status = 'error';
        this.emit('agent:error', { agentId, error });
      }

      console.error(`[AgentManager] Failed to send message to agent ${agentId}:`, error);
      throw error;
    }
  }

  /**
   * Stream message from agent
   */
  async *streamFromAgent(
    agentId: string,
    userId: string,
    content: string,
    metadata?: Record<string, any>
  ) {
    const connection = this.agents.get(agentId);
    if (!connection) {
      throw new Error(`Agent not found: ${agentId}`);
    }

    if (!connection.client) {
      throw new Error('Agent does not support streaming');
    }

    try {
      const response = await connection.client.post('/stream', {
        userId,
        content,
        metadata,
      }, {
        responseType: 'stream',
      });

      for await (const chunk of response.data) {
        yield chunk.toString();
      }

      connection.consecutiveErrors = 0;
    } catch (error) {
      connection.consecutiveErrors++;
      console.error(`[AgentManager] Stream error from agent ${agentId}:`, error);
      throw error;
    }
  }

  /**
   * List all registered agents
   */
  listAgents(): AgentConfig[] {
    return Array.from(this.agents.values()).map(conn => conn.config);
  }

  /**
   * Get agent by ID
   */
  getAgent(agentId: string): AgentConfig | undefined {
    return this.agents.get(agentId)?.config;
  }

  /**
   * Perform health check on agent
   */
  async healthCheckAgent(agentId: string): Promise<boolean> {
    const connection = this.agents.get(agentId);
    if (!connection) {
      return false;
    }

    try {
      if (connection.client) {
        const response = await connection.client.get('/health', { timeout: 5000 });
        connection.config.status = 'active';
        connection.lastHealthCheck = Date.now();
        connection.consecutiveErrors = 0;
        return true;
      }
      return true; // WebSocket agents considered healthy if registered
    } catch (error) {
      connection.consecutiveErrors++;
      if (connection.consecutiveErrors > 3) {
        connection.config.status = 'error';
      }
      return false;
    }
  }

  /**
   * Start periodic health checks
   */
  private startHealthChecks(): void {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }

    this.healthCheckInterval = setInterval(async () => {
      for (const agentId of this.agents.keys()) {
        try {
          await this.healthCheckAgent(agentId);
        } catch (error) {
          console.error(`[AgentManager] Health check failed for ${agentId}:`, error);
        }
      }
    }, 60000); // Check every minute
  }

  /**
   * Stop agent manager
   */
  async stop(): Promise<void> {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }
  }
}
