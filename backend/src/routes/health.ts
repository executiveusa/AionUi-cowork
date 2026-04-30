/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Request, Response } from 'express';

/**
 * Create health check routes
 */
export function healthRoutes(): Router {
  const router = Router();

  /**
   * GET /health - Health check endpoint
   */
  router.get('/', (req: Request, res: Response) => {
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
    });
  });

  /**
   * GET /health/ready - Readiness check
   */
  router.get('/ready', (req: Request, res: Response) => {
    res.json({ ready: true });
  });

  return router;
}
