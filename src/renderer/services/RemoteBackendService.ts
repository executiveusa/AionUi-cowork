/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Remote Backend Configuration
 * Enable Electron app to connect to backend deployed on VPS with Coolify
 */

export interface RemoteBackendConfig {
  enabled: boolean;
  apiUrl: string;
  wsUrl: string;
  apiKey?: string;
  jwtToken?: string;
}

export class RemoteBackendService {
  private static instance: RemoteBackendService;
  private config: RemoteBackendConfig;

  private constructor() {
    this.config = this.loadConfig();
  }

  public static getInstance(): RemoteBackendService {
    if (!RemoteBackendService.instance) {
      RemoteBackendService.instance = new RemoteBackendService();
    }
    return RemoteBackendService.instance;
  }

  /**
   * Load remote backend configuration from env or localStorage
   */
  private loadConfig(): RemoteBackendConfig {
    // Check environment variables first
    const apiUrl = process.env.REACT_APP_API_URL || process.env.VITE_API_URL;
    const wsUrl = process.env.REACT_APP_WS_URL || process.env.VITE_WS_URL;

    // Fall back to localStorage if available
    const stored = typeof window !== 'undefined' ? localStorage.getItem('aionui-remote-backend') : null;
    const storedConfig = stored ? JSON.parse(stored) : {};

    return {
      enabled: !!apiUrl || storedConfig.enabled || false,
      apiUrl: apiUrl || storedConfig.apiUrl || 'http://localhost:3000',
      wsUrl: wsUrl || storedConfig.wsUrl || 'ws://localhost:3000/ws',
      apiKey: storedConfig.apiKey,
      jwtToken: storedConfig.jwtToken,
    };
  }

  /**
   * Set remote backend configuration
   */
  public setConfig(config: Partial<RemoteBackendConfig>): void {
    this.config = { ...this.config, ...config };
    
    if (typeof window !== 'undefined') {
      localStorage.setItem('aionui-remote-backend', JSON.stringify(this.config));
    }
  }

  /**
   * Get current configuration
   */
  public getConfig(): RemoteBackendConfig {
    return this.config;
  }

  /**
   * Check if remote backend is enabled
   */
  public isEnabled(): boolean {
    return this.config.enabled;
  }

  /**
   * Get API base URL
   */
  public getApiUrl(): string {
    return this.config.apiUrl;
  }

  /**
   * Get WebSocket URL
   */
  public getWsUrl(): string {
    return this.config.wsUrl;
  }

  /**
   * Get authorization header
   */
  public getAuthHeader(): Record<string, string> {
    if (this.config.jwtToken) {
      return {
        'Authorization': `Bearer ${this.config.jwtToken}`,
      };
    }
    return {};
  }

  /**
   * Set JWT token
   */
  public setJwtToken(token: string): void {
    this.config.jwtToken = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('aionui-remote-backend', JSON.stringify(this.config));
    }
  }

  /**
   * Clear JWT token
   */
  public clearJwtToken(): void {
    this.config.jwtToken = undefined;
    if (typeof window !== 'undefined') {
      localStorage.setItem('aionui-remote-backend', JSON.stringify(this.config));
    }
  }

  /**
   * Test connection to remote backend
   */
  public async testConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.config.apiUrl}/health`);
      return response.ok;
    } catch (error) {
      console.error('[RemoteBackend] Connection test failed:', error);
      return false;
    }
  }

  /**
   * Make authenticated API request
   */
  public async request(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<any> {
    const url = `${this.config.apiUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...this.getAuthHeader(),
      ...options.headers,
    };

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.statusCode}`);
    }

    return response.json();
  }

  /**
   * Create WebSocket connection with authentication
   */
  public createWebSocket(): WebSocket | null {
    if (!this.config.jwtToken) {
      console.warn('[RemoteBackend] WebSocket: No JWT token available');
      return null;
    }

    const url = `${this.config.wsUrl}?token=${encodeURIComponent(this.config.jwtToken)}`;
    return new WebSocket(url);
  }
}

export default RemoteBackendService.getInstance();
