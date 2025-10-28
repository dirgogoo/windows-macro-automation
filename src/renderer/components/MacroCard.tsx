import { useState } from 'react'
import { Play, Edit, Trash2, Clock, Zap } from 'lucide-react'
import { Macro } from '../types'
import { formatDistanceToNow } from 'date-fns'

interface MacroCardProps {
  macro: Macro
  onExecute: (id: string) => Promise<void>
  onEdit: (macro: Macro) => void
  onDelete: (id: string) => Promise<void>
}

export function MacroCard({ macro, onExecute, onEdit, onDelete }: MacroCardProps) {
  const [executing, setExecuting] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const handleExecute = async () => {
    try {
      setExecuting(true)
      await onExecute(macro.id)
    } catch (error) {
      console.error('Execution failed:', error)
    } finally {
      setExecuting(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm(`Tem certeza que deseja deletar "${macro.name}"?`)) return

    try {
      setDeleting(true)
      await onDelete(macro.id)
    } catch (error) {
      console.error('Delete failed:', error)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="border border-border rounded-lg p-6 bg-card hover:bg-card/80 transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-foreground mb-1">{macro.name}</h3>
          {macro.description && (
            <p className="text-sm text-muted-foreground">{macro.description}</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-4 text-xs">
        {macro.hotkey && (
          <div className="flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-md">
            <Zap className="w-3 h-3" />
            <span>{macro.hotkey}</span>
          </div>
        )}
        <div className="flex items-center gap-1 px-2 py-1 bg-secondary rounded-md text-secondary-foreground">
          <span>{macro.steps.length} steps</span>
        </div>
        {macro.last_run && (
          <div className="flex items-center gap-1 px-2 py-1 bg-secondary rounded-md text-secondary-foreground">
            <Clock className="w-3 h-3" />
            <span>{formatDistanceToNow(new Date(macro.last_run), { addSuffix: true })}</span>
          </div>
        )}
        <div className="flex items-center gap-1 px-2 py-1 bg-secondary rounded-md text-secondary-foreground">
          <span>✓ {macro.run_count} runs</span>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={handleExecute}
          disabled={executing || deleting}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Play className="w-4 h-4" />
          {executing ? 'Executando...' : 'Executar'}
        </button>
        <button
          onClick={() => onEdit(macro)}
          disabled={executing || deleting}
          className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors disabled:opacity-50"
        >
          <Edit className="w-4 h-4" />
        </button>
        <button
          onClick={handleDelete}
          disabled={executing || deleting}
          className="px-4 py-2 bg-destructive text-destructive-foreground rounded-md hover:bg-destructive/90 transition-colors disabled:opacity-50"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
