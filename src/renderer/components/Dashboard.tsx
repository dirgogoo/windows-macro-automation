import { useState } from 'react'
import { Bot, MessageSquare, Plus, Loader2 } from 'lucide-react'
import { useMacros } from '../hooks/useMacros'
import { MacroCard } from './MacroCard'
import { Macro } from '../types'

interface DashboardProps {
  onCreateNew: () => void
  onEditMacro: (macro: Macro) => void
  onOpenChat: () => void
}

export function Dashboard({ onCreateNew, onEditMacro, onOpenChat }: DashboardProps) {
  const { macros, loading, error, executeMacro, deleteMacro } = useMacros()
  const [executingId, setExecutingId] = useState<string | null>(null)

  const handleExecute = async (id: string) => {
    try {
      setExecutingId(id)
      await executeMacro(id)
    } finally {
      setExecutingId(null)
    }
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <span className="ml-3 text-muted-foreground">Carregando macros...</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="border border-destructive rounded-lg p-6 bg-destructive/10">
          <h3 className="text-lg font-semibold text-destructive mb-2">Erro ao carregar macros</h3>
          <p className="text-sm text-destructive/80">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-destructive text-destructive-foreground rounded-md hover:bg-destructive/90"
          >
            Recarregar
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">Suas Macros</h2>
          <p className="text-muted-foreground">
            {macros.length === 0
              ? 'Nenhuma macro criada ainda'
              : `${macros.length} ${macros.length === 1 ? 'macro' : 'macros'} disponíveis`
            }
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onCreateNew}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Nova Macro
          </button>
        </div>
      </div>

      {macros.length === 0 ? (
        <div className="border border-border rounded-lg p-12 text-center">
          <Bot className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-xl font-semibold mb-2">Nenhuma macro criada ainda</h3>
          <p className="text-muted-foreground mb-6">
            Comece criando sua primeira automação ou converse com Claude para criar uma
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={onCreateNew}
              className="px-6 py-3 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors inline-flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Criar Manualmente
            </button>
            <button
              onClick={onOpenChat}
              className="px-6 py-3 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors inline-flex items-center gap-2"
            >
              <MessageSquare className="w-5 h-5" />
              Criar com Claude
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {macros.map(macro => (
            <MacroCard
              key={macro.id}
              macro={macro}
              onExecute={handleExecute}
              onEdit={onEditMacro}
              onDelete={deleteMacro}
            />
          ))}
        </div>
      )}
    </div>
  )
}
