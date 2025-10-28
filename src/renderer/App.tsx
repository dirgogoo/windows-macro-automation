import { useState, useEffect } from 'react'
import { Bot, Settings, MessageSquare, Zap } from 'lucide-react'
import { Dashboard } from './components/Dashboard'
import { MacroEditor } from './pages/MacroEditor'
import { Macro } from './types'

function App() {
  const [activeView, setActiveView] = useState<'dashboard' | 'chat' | 'settings' | 'editor'>('dashboard')
  const [editingMacro, setEditingMacro] = useState<Macro | null>(null)
  const [executionSpeed, setExecutionSpeed] = useState<'safe' | 'balanced' | 'fast'>('balanced')

  // Load current speed on mount
  useEffect(() => {
    window.electron.getExecutionSpeed().then((result: { speed: 'safe' | 'balanced' | 'fast' }) => {
      setExecutionSpeed(result.speed)
    })
  }, [])

  const handleCreateNew = () => {
    setEditingMacro(null)
    setActiveView('editor')
  }

  const handleEditMacro = (macro: Macro) => {
    setEditingMacro(macro)
    setActiveView('editor')
  }

  const handleOpenChat = () => {
    setActiveView('chat')
  }

  const handleSpeedChange = async (speed: 'safe' | 'balanced' | 'fast') => {
    await window.electron.setExecutionSpeed(speed)
    setExecutionSpeed(speed)
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-background text-foreground">
        {/* Header */}
        <header className="h-14 border-b border-border flex items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <Bot className="w-6 h-6 text-primary" />
          <h1 className="text-lg font-semibold">Windows Automation Manager</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveView('dashboard')}
            className={`px-4 py-2 rounded-md transition-colors ${
              activeView === 'dashboard'
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-secondary'
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveView('chat')}
            className={`px-4 py-2 rounded-md transition-colors flex items-center gap-2 ${
              activeView === 'chat'
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-secondary'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            Chat com Claude
          </button>
          <button
            onClick={() => setActiveView('settings')}
            className={`p-2 rounded-md transition-colors ${
              activeView === 'settings'
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-secondary'
            }`}
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-auto p-6">
        {activeView === 'dashboard' && (
          <Dashboard
            onCreateNew={handleCreateNew}
            onEditMacro={handleEditMacro}
            onOpenChat={handleOpenChat}
          />
        )}

        {activeView === 'editor' && (
          <MacroEditor
            editingMacro={editingMacro}
            onBack={() => setActiveView('dashboard')}
          />
        )}

        {activeView === 'chat' && (
          <div className="max-w-4xl mx-auto">
            <div className="border border-border rounded-lg p-6">
              <h2 className="text-xl font-semibold mb-4">Chat com Claude</h2>
              <p className="text-muted-foreground">
                Chat interface será implementado aqui
              </p>
            </div>
          </div>
        )}

        {activeView === 'settings' && (
          <div className="max-w-4xl mx-auto">
            <div className="border border-border rounded-lg p-6">
              <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Configurações
              </h2>

              {/* Execution Speed */}
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium flex items-center gap-2 mb-3">
                    <Zap className="w-4 h-4 text-primary" />
                    Velocidade de Execução
                  </label>
                  <p className="text-sm text-muted-foreground mb-4">
                    Controla os delays entre operações. Velocidades mais rápidas podem ser instáveis em aplicativos lentos.
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    <button
                      onClick={() => handleSpeedChange('safe')}
                      className={`p-4 rounded-lg border-2 transition-all ${
                        executionSpeed === 'safe'
                          ? 'border-primary bg-primary/10'
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <div className="text-center">
                        <div className="text-2xl mb-2">🐌</div>
                        <div className="font-medium">Safe</div>
                        <div className="text-xs text-muted-foreground mt-1">
                          Mais lento, mais confiável
                        </div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleSpeedChange('balanced')}
                      className={`p-4 rounded-lg border-2 transition-all ${
                        executionSpeed === 'balanced'
                          ? 'border-primary bg-primary/10'
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <div className="text-center">
                        <div className="text-2xl mb-2">⚡</div>
                        <div className="font-medium">Balanced</div>
                        <div className="text-xs text-muted-foreground mt-1">
                          Recomendado (padrão)
                        </div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleSpeedChange('fast')}
                      className={`p-4 rounded-lg border-2 transition-all ${
                        executionSpeed === 'fast'
                          ? 'border-primary bg-primary/10'
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <div className="text-center">
                        <div className="text-2xl mb-2">🚀</div>
                        <div className="font-medium">Fast</div>
                        <div className="text-xs text-muted-foreground mt-1">
                          Máxima velocidade
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* Speed info */}
                  <div className="mt-4 p-4 bg-secondary/30 rounded-lg">
                    <div className="text-sm space-y-1">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Ganho estimado vs Safe:</span>
                        <span className="font-medium">
                          {executionSpeed === 'safe' && '0%'}
                          {executionSpeed === 'balanced' && '~60-70% mais rápido'}
                          {executionSpeed === 'fast' && '~80-85% mais rápido'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default App
