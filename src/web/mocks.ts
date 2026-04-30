// Mock @office-ai/platform for web environment
const storageCache: Record<string, any> = {}

const buildStorage = <T = any>(key: string) => ({
  get: async (subKey?: string): Promise<any> => {
    const storageKey = subKey ? `${key}.${subKey}` : key
    const cached = storageCache[storageKey]
    if (cached !== undefined) return cached
    
    try {
      const stored = localStorage.getItem(`storage_${storageKey}`)
      if (stored) {
        const parsed = JSON.parse(stored)
        storageCache[storageKey] = parsed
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
      localStorage.setItem(`storage_${storageKey}`, JSON.stringify(value))
    } catch (error) {
      console.error('[v0] Storage set error:', error)
    }
  },
  
  remove: async (subKey?: string): Promise<void> => {
    const storageKey = subKey ? `${key}.${subKey}` : key
    delete storageCache[storageKey]
    try {
      localStorage.removeItem(`storage_${storageKey}`)
    } catch (error) {
      console.error('[v0] Storage remove error:', error)
    }
  },

  clear: async (): Promise<void> => {
    Object.keys(storageCache).forEach(k => {
      if (k.startsWith(key)) {
        delete storageCache[k]
        localStorage.removeItem(`storage_${k}`)
      }
    })
  },
})

// Mock the @office-ai/platform module
window.__MOCK_STORAGE__ = {
  storage: {
    buildStorage,
  }
}

// Also expose commonly needed globals
window.__MOCK_IPC_BRIDGE__ = {
  application: {
    getVersion: () => Promise.resolve('1.7.3-web'),
    getAppPath: () => Promise.resolve('/app'),
    reinitStorage: {
      invoke: () => Promise.resolve(true),
    },
  },
  config: {
    get: (key: string) => Promise.resolve(null),
    set: (key: string, value: any) => Promise.resolve(true),
  },
}

export {}
