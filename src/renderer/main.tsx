import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './globals.css'

// Verificar se window.electron está disponível
if (!window.electron) {
  const errorHtml = `
    <div style="padding: 40px; background: #1e1e1e; color: #fff; font-family: monospace;">
      <h1 style="color: #ff6b6b; margin-bottom: 20px;">❌ ERROR: Preload Script Failed</h1>
      <p style="margin-bottom: 10px;"><strong>window.electron</strong> is undefined.</p>
      <p style="margin-bottom: 20px;">The preload script did not load correctly.</p>
      <details style="margin-top: 20px;">
        <summary style="cursor: pointer; color: #4ecdc4;">🔍 Debug Info</summary>
        <pre style="background: #2d2d2d; padding: 15px; border-radius: 5px; margin-top: 10px; overflow-x: auto;">
Window object keys: ${Object.keys(window).join(', ')}
        </pre>
      </details>
    </div>
  `
  document.body.innerHTML = errorHtml
  throw new Error('Preload script failed to load - window.electron is undefined')
}

console.log('✅ Renderer: window.electron is available')
console.log('Available methods:', Object.keys(window.electron))

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
