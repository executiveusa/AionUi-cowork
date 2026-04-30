import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

// Initialize web mocks first
console.log('[v0] Initializing web environment...')

// Mock Electron IPC Bridge
if (!window.ipcBridge) {
  window.ipcBridge = {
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
}

// Initialize bootstrap patches
import '../renderer/bootstrap/runtimePatches'
import '../adapter/browser'

// Import styles before app
import '../renderer/styles/themes/index.css'
import 'uno.css'

// Import main app component
import App from '../renderer/main'

console.log('[v0] App component loaded, rendering...')

const root = ReactDOM.createRoot(document.getElementById('root')!)

root.render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
)

console.log('[v0] App rendered successfully')
