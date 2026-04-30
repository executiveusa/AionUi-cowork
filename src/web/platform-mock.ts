// Mock implementation of @office-ai/platform for web environment
const storageCache: Record<string, any> = {}

const buildStorage = <T = any>(key: string) => ({
  get: async (subKey?: string): Promise<any> => {
    const storageKey = subKey ? `${key}.${subKey}` : key
    const cached = storageCache[storageKey]
    if (cached !== undefined) return cached
    
    try {
      const stored = localStorage.getItem(`aion_${storageKey}`)
      if (stored) {
        const parsed = JSON.parse(stored)
        storageCache[storageKey] = parsed
        console.log('[v0] Storage retrieved:', storageKey, parsed)
        return parsed
      }
    } catch (error) {
      console.error('[v0] Storage get error:', error)
    }
    return undefined
  },
  
  set: async (subKey: string, value: any): Promise<void> => {
    const storageKey = `${key}.${subKey}`
    storageCache[storageKey] = value
    try {
      localStorage.setItem(`aion_${storageKey}`, JSON.stringify(value))
      console.log('[v0] Storage set:', storageKey)
    } catch (error) {
      console.error('[v0] Storage set error:', error)
    }
  },
  
  remove: async (subKey?: string): Promise<void> => {
    const storageKey = subKey ? `${key}.${subKey}` : key
    delete storageCache[storageKey]
    try {
      localStorage.removeItem(`aion_${storageKey}`)
      console.log('[v0] Storage removed:', storageKey)
    } catch (error) {
      console.error('[v0] Storage remove error:', error)
    }
  },

  clear: async (): Promise<void> => {
    Object.keys(storageCache).forEach(k => {
      if (k.startsWith(key)) {
        delete storageCache[k]
        localStorage.removeItem(`aion_${k}`)
      }
    })
    console.log('[v0] Storage cleared for key:', key)
  },
})

// Mock logger
const logger = {
  log: (...args: any[]) => console.log('[aionui]', ...args),
  warn: (...args: any[]) => console.warn('[aionui]', ...args),
  error: (...args: any[]) => console.error('[aionui]', ...args),
  debug: (...args: any[]) => console.debug('[aionui]', ...args),
  info: (...args: any[]) => console.info('[aionui]', ...args),
}

// Mock bridge for IPC communication
const bridge = {
  invoke: async (channel: string, ...args: any[]) => {
    console.log('[v0] Bridge invoke:', channel, args)
    if (window.ipcBridge && (window.ipcBridge as any)[channel]) {
      return (window.ipcBridge as any)[channel](...args)
    }
    return undefined
  },
  send: (channel: string, ...args: any[]) => {
    console.log('[v0] Bridge send:', channel, args)
  },
  on: (channel: string, callback: any) => {
    console.log('[v0] Bridge on:', channel)
    return () => {}
  },
}

// Mock theme
const theme = {
  isDark: () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
  getTheme: () => 'light',
  setTheme: (theme: string) => {},
  onThemeChange: (callback: any) => () => {},
  primaryColor: '#1890ff',
  textColor: '#000',
  backgroundColor: '#fff',
}

export const storage = {
  buildStorage,
}

export {
  logger,
  bridge,
  theme,
}

