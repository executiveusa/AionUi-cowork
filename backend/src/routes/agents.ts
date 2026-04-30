/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Request, Response } from 'express';
import { AgentManager, AgentConfig } from '../agents/AgentManager';
import { DatabaseService } from '../database/DatabaseService';

/**
 * Create agent API routes
 */
export function agentRoutes(agentManager: AgentManager, database: DatabaseService): Router {
  const router = Router();

  /**
   * GET /api/agents - List all agents
   */
  router.get('/', (req: Request, res: Response) => {
    try {
      const agents = agentManager.listAgents();
      res.json({ agents, count: agents.length });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  /**
   * GET /api/agents/:agentId - Get specific agent
   */
  router.get('/:agentId', (req: Request, res: Response) => {
    try {
      const agent = agentManager.getAgent(req.params.agentId);
      if (!agent) {
        return res.status(404).json({ error: 'Agent not found' });
      }
      res.json({ agent });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  /**
   * POST /api/agents - Register new agent
   */
  router.post('/', async (req: Request, res: Response) => {
    try {
      const { name, description, type, endpoint, apiKey, capabilities, metadata }: AgentConfig = req.body;

      if (!name || !type || !endpoint) {
        return res.status(400).json({ error: 'Missing required fields: name, type, endpoint' });
      }

      const config: AgentConfig = {
        id: undefined as any,
        name,
        description,
        type,
        endpoint,
        apiKey,
        status: 'active',
        capabilities: capabilities || [],
        metadata,
      };

      await agentManager.registerAgent(config);
      res.status(201).json({ message: 'Agent registered successfully', agent: config });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  /**
   * POST /api/agents/:agentId/message - Send message to agent
   */
  router.post('/:agentId/message', async (req: Request, res: Response) => {
    try {
      const { content, metadata } = req.body;
      const userId = (req as any).userId || 'anonymous';

      if (!content) {
        return res.status(400).json({ error: 'Missing content' });
      }

      const message = await agentManager.sendToAgent(
        req.params.agentId,
        userId,
        content,
        metadata
      );

      res.json({ message, status: 'sent' });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  /**
   * GET /api/agents/:agentId/health - Health check
   */
  router.get('/:agentId/health', async (req: Request, res: Response) => {
    try {
      const healthy = await agentManager.healthCheckAgent(req.params.agentId);
      res.json({ agentId: req.params.agentId, healthy, timestamp: Date.now() });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  /**
   * GET /api/agents/:agentId/history - Get message history
   */
  router.get('/:agentId/history', async (req: Request, res: Response) => {
    try {
      const userId = (req as any).userId || 'anonymous';
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 500);

      const messages = await database.getMessages(req.params.agentId, userId, limit);
      res.json({ messages, count: messages.length });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  return router;
}
