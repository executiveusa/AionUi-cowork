/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../auth/AuthService';

/**
 * Auth middleware - verify JWT token
 */
export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    const token = new AuthService(null as any).extractToken(authHeader);

    if (!token) {
      return res.status(401).json({ error: 'Missing authentication token' });
    }

    // Note: In production, you'd have access to authService instance
    // For now, we'll attach token to request and verify in routes
    (req as any).token = token;
    (req as any).authHeader = authHeader;

    next();
  } catch (error: any) {
    res.status(401).json({ error: error.message });
  }
}

/**
 * Error handler middleware
 */
export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  console.error('[Error Handler]', err);

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';

  res.status(statusCode).json({
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}
