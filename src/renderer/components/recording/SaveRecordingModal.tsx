import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import { useRecording } from '../../contexts/RecordingContext'

interface SaveRecordingModalProps {
  isOpen: boolean
  onClose: () => void
}

export function SaveRecordingModal({ isOpen, onClose }: SaveRecordingModalProps) {
  const { recordedSteps, clearSteps } = useRecording()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setName('')
      setDescription('')
    }
  }, [isOpen])

  const handleSave = async () => {
    if (!name.trim()) return

    setIsSaving(true)
    try {
      const macro = {
        name: name.trim(),
        description: description.trim() || undefined,
        steps: recordedSteps.map(({ id, ...step }) => step), // Remove temporary IDs
        tags: ['recorded']
      }

      const created = await window.electron.createMacro(macro)
      console.log('✅ Macro saved:', created)

      clearSteps()
      onClose()

      // Reload the page to show the new macro
      window.location.reload()
    } catch (error) {
      console.error('❌ Error saving macro:', error)
      alert('Erro ao salvar macro. Tente novamente.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    clearSteps()
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-background border border-border rounded-lg shadow-lg w-full max-w-md p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Salvar Gravação</h2>
          <button
            onClick={handleCancel}
            className="p-1 rounded-md hover:bg-secondary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Info */}
        <div className="mb-4 p-3 bg-secondary/50 rounded-lg">
          <p className="text-sm text-muted-foreground">
            {recordedSteps.length} steps gravados
          </p>
        </div>

        {/* Form */}
        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm font-medium mb-1.5">
              Nome da Macro *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Abrir Notepad e escrever texto"
              className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">
              Descrição (opcional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descrição da macro..."
              rows={3}
              className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary resize-none"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={handleCancel}
            className="flex-1 px-4 py-2 border border-border rounded-lg hover:bg-secondary transition-colors"
            disabled={isSaving}
          >
            Descartar
          </button>
          <button
            onClick={handleSave}
            disabled={!name.trim() || isSaving}
            className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </div>
    </div>
  )
}
