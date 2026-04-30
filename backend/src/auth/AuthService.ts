/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { DatabaseService } from '../database/DatabaseService';

/**
 * User data interface
 */
export interface User {
  id: string;
  username: string;
  email?: string;
}

/**
 * JWT token payload interface
 */
export interface TokenPayload {
  userId: string;
  username: string;
  iat: number;
  exp: number;
}

/**
 * AuthService: Handle user authentication and JWT tokens
 */
export class AuthService {
  private database: DatabaseService;
  private jwtSecret: string;
  private jwtExpiry: string;

  constructor(database: DatabaseService) {
    this.database = database;
    this.jwtSecret = process.env.JWT_SECRET || 'change-me-in-production';
    this.jwtExpiry = process.env.JWT_EXPIRY || '24h';

    if (this.jwtSecret === 'change-me-in-production') {
      console.warn('[AuthService] ⚠️  Using default JWT secret - not secure for production!');
    }
  }

  /**
   * Register a new user
   */
  async register(username: string, password: string, email?: string): Promise<User> {
    // Check if user already exists
    const existingUser = await this.database.getUserByUsername(username);
    if (existingUser) {
      throw new Error('Username already exists');
    }

    // Validate password
    if (password.length < 8) {
      throw new Error('Password must be at least 8 characters');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user
    const userId = randomUUID();
    await this.database.saveUser(userId, username, passwordHash, email);

    return { id: userId, username, email };
  }

  /**
   * Login user
   */
  async login(username: string, password: string): Promise<{ user: User; token: string }> {
    // Get user from database
    const user = await this.database.getUserByUsername(username);
    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      throw new Error('Invalid credentials');
    }

    // Generate JWT token
    const token = this.generateToken({
      userId: user.id,
      username: user.username,
    });

    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
      },
      token,
    };
  }

  /**
   * Generate JWT token
   */
  generateToken(payload: Omit<TokenPayload, 'iat' | 'exp'>): string {
    return jwt.sign(payload, this.jwtSecret, {
      expiresIn: this.jwtExpiry,
    });
  }

  /**
   * Verify JWT token
   */
  verifyToken(token: string): TokenPayload {
    try {
      return jwt.verify(token, this.jwtSecret) as TokenPayload;
    } catch (error: any) {
      throw new Error(`Invalid token: ${error.message}`);
    }
  }

  /**
   * Extract token from Authorization header
   */
  extractToken(authHeader?: string): string | null {
    if (!authHeader) {
      return null;
    }

    const parts = authHeader.split(' ');
    if (parts.length === 2 && parts[0] === 'Bearer') {
      return parts[1];
    }

    return null;
  }
}
