/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import Database from 'better-sqlite3';
import { Pool } from 'pg';
import type { AgentConfig, AgentMessage } from '../agents/AgentManager';

/**
 * Database abstraction layer supporting both SQLite (dev) and PostgreSQL (prod)
 */
export class DatabaseService {
  private dbType: 'sqlite' | 'postgresql';
  private sqliteDb: Database.Database | null = null;
  private pgPool: Pool | null = null;

  constructor() {
    this.dbType = (process.env.DATABASE_TYPE as 'sqlite' | 'postgresql') || 'sqlite';
  }

  /**
   * Initialize database connection and create tables
   */
  async initialize(): Promise<void> {
    console.log(`[Database] Initializing ${this.dbType} database...`);

    if (this.dbType === 'sqlite') {
      this.initializeSQLite();
    } else if (this.dbType === 'postgresql') {
      await this.initializePostgreSQL();
    }

    await this.createTables();
    console.log('[Database] Initialized successfully');
  }

  /**
   * Initialize SQLite
   */
  private initializeSQLite(): void {
    const dbPath = process.env.DATABASE_PATH || './data/aionui.db';
    this.sqliteDb = new Database(dbPath);
    this.sqliteDb.pragma('journal_mode = WAL');
  }

  /**
   * Initialize PostgreSQL
   */
  private async initializePostgreSQL(): Promise<void> {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL not set for PostgreSQL');
    }

    this.pgPool = new Pool({ connectionString });
    
    try {
      await this.pgPool.query('SELECT NOW()');
      console.log('[Database] PostgreSQL connection successful');
    } catch (error) {
      console.error('[Database] PostgreSQL connection failed:', error);
      throw error;
    }
  }

  /**
   * Create tables (idempotent)
   */
  private async createTables(): Promise<void> {
    if (this.dbType === 'sqlite') {
      this.sqliteDb!.exec(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          username TEXT UNIQUE NOT NULL,
          email TEXT UNIQUE,
          password_hash TEXT NOT NULL,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS agents (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          type TEXT NOT NULL,
          endpoint TEXT NOT NULL,
          api_key TEXT,
          status TEXT NOT NULL DEFAULT 'active',
          capabilities TEXT,
          metadata TEXT,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS messages (
          id TEXT PRIMARY KEY,
          agent_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          content TEXT NOT NULL,
          type TEXT NOT NULL,
          metadata TEXT,
          created_at INTEGER NOT NULL,
          FOREIGN KEY (agent_id) REFERENCES agents(id),
          FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE INDEX IF NOT EXISTS idx_messages_agent ON messages(agent_id);
        CREATE INDEX IF NOT EXISTS idx_messages_user ON messages(user_id);
        CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at);
      `);
    } else {
      await this.pgPool!.query(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          username TEXT UNIQUE NOT NULL,
          email TEXT UNIQUE,
          password_hash TEXT NOT NULL,
          created_at BIGINT NOT NULL,
          updated_at BIGINT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS agents (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          type TEXT NOT NULL,
          endpoint TEXT NOT NULL,
          api_key TEXT,
          status TEXT NOT NULL DEFAULT 'active',
          capabilities TEXT,
          metadata TEXT,
          created_at BIGINT NOT NULL,
          updated_at BIGINT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS messages (
          id TEXT PRIMARY KEY,
          agent_id TEXT NOT NULL REFERENCES agents(id),
          user_id TEXT NOT NULL REFERENCES users(id),
          content TEXT NOT NULL,
          type TEXT NOT NULL,
          metadata TEXT,
          created_at BIGINT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_messages_agent ON messages(agent_id);
        CREATE INDEX IF NOT EXISTS idx_messages_user ON messages(user_id);
        CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at);
      `);
    }
  }

  /**
   * Execute query (abstracted)
   */
  private async query(sql: string, params?: any[]): Promise<any> {
    if (this.dbType === 'sqlite') {
      const stmt = this.sqliteDb!.prepare(sql);
      if (sql.trim().toUpperCase().startsWith('SELECT')) {
        return stmt.all(...(params || []));
      } else {
        return stmt.run(...(params || []));
      }
    } else {
      const result = await this.pgPool!.query(sql, params);
      return result.rows;
    }
  }

  /**
   * Save user
   */
  async saveUser(userId: string, username: string, passwordHash: string, email?: string): Promise<void> {
    const now = Date.now();
    await this.query(
      `INSERT OR REPLACE INTO users (id, username, email, password_hash, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, username, email, passwordHash, now, now]
    );
  }

  /**
   * Get user by username
   */
  async getUserByUsername(username: string): Promise<any> {
    const result = await this.query(
      'SELECT * FROM users WHERE username = ?',
      [username]
    );
    return result[0];
  }

  /**
   * Save agent
   */
  async saveAgent(agent: AgentConfig): Promise<void> {
    const now = Date.now();
    await this.query(
      `INSERT OR REPLACE INTO agents 
       (id, name, description, type, endpoint, api_key, status, capabilities, metadata, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        agent.id,
        agent.name,
        agent.description,
        agent.type,
        agent.endpoint,
        agent.apiKey,
        agent.status,
        JSON.stringify(agent.capabilities || []),
        JSON.stringify(agent.metadata || {}),
        now,
        now,
      ]
    );
  }

  /**
   * Get all agents
   */
  async getAgents(): Promise<AgentConfig[]> {
    const result = await this.query('SELECT * FROM agents');
    return result.map((row: any) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      type: row.type,
      endpoint: row.endpoint,
      apiKey: row.api_key,
      status: row.status,
      capabilities: JSON.parse(row.capabilities || '[]'),
      metadata: JSON.parse(row.metadata || '{}'),
    }));
  }

  /**
   * Save message
   */
  async saveMessage(message: AgentMessage): Promise<void> {
    await this.query(
      `INSERT INTO messages (id, agent_id, user_id, content, type, metadata, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        message.id,
        message.agentId,
        message.userId,
        message.content,
        message.type,
        JSON.stringify(message.metadata || {}),
        message.timestamp,
      ]
    );
  }

  /**
   * Get message history
   */
  async getMessages(agentId: string, userId: string, limit: number = 50): Promise<AgentMessage[]> {
    const result = await this.query(
      `SELECT * FROM messages 
       WHERE agent_id = ? AND user_id = ?
       ORDER BY created_at DESC
       LIMIT ?`,
      [agentId, userId, limit]
    );

    return result.map((row: any) => ({
      id: row.id,
      agentId: row.agent_id,
      userId: row.user_id,
      content: row.content,
      type: row.type,
      timestamp: row.created_at,
      metadata: JSON.parse(row.metadata || '{}'),
    }));
  }

  /**
   * Disconnect from database
   */
  async disconnect(): Promise<void> {
    if (this.dbType === 'sqlite') {
      this.sqliteDb?.close();
    } else {
      await this.pgPool?.end();
    }
  }
}
