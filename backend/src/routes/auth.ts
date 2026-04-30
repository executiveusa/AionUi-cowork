/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Request, Response } from 'express';
import { AuthService } from '../auth/AuthService';

/**
 * Create auth routes
 */
export function authRoutes(authService: AuthService): Router {
  const router = Router();

  /**
   * POST /api/auth/register - Register new user
   */
  router.post('/register', async (req: Request, res: Response) => {
    try {
      const { username, password, email } = req.body;

      if (!username || !password) {
        return res.status(400).json({ error: 'Missing username or password' });
      }

      const user = await authService.register(username, password, email);
      res.status(201).json({ user });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  /**
   * POST /api/auth/login - Login user
   */
  router.post('/login', async (req: Request, res: Response) => {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({ error: 'Missing username or password' });
      }

      const result = await authService.login(username, password);

      res.json({
        user: result.user,
        token: result.token,
        message: 'Login successful',
      });
    } catch (error: any) {
      res.status(401).json({ error: error.message });
    }
  });

  /**
   * POST /api/auth/verify - Verify token
   */
  router.post('/verify', async (req: Request, res: Response) => {
    try {
      const authHeader = req.headers.authorization;
      const token = authService.extractToken(authHeader);

      if (!token) {
        return res.status(401).json({ error: 'Missing token' });
      }

      const payload = authService.verifyToken(token);
      res.json({ valid: true, payload });
    } catch (error: any) {
      res.status(401).json({ error: error.message });
    }
  });

  return router;
}
