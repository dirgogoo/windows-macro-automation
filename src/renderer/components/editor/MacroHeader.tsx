import { Sparkles } from 'lucide-react'

interface MacroHeaderProps {
  name: string
  description: string
  tags: string[]
  onNameChange: (name: string) => void
  onDescriptionChange: (description: string) => void
  onTagsChange: (tags: string[]) => void
  onOpenTemplates: () => void
}

export function MacroHeader({
  name,
  description,
  tags,
  onNameChange,
  onDescriptionChange,
  onTagsChange,
  onOpenTemplates
}: MacroHeaderProps) {
  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && e.currentTarget.value.trim()) {
      e.preventDefault()
      const newTag = e.currentTarget.value.trim()
      if (!tags.includes(newTag)) {
        onTagsChange([...tags, newTag])
      }
      e.currentTarget.value = ''
    }
  }

  const handleRemoveTag = (tagToRemove: string) => {
    onTagsChange(tags.filter(tag => tag !== tagToRemove))
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Nome da Macro
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-md bg-background text-lg font-medium"
              placeholder="Ex: Abrir Notepad e digitar mensagem"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Descrição (opcional)
            </label>
            <textarea
              value={description}
              onChange={(e) => onDescriptionChange(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-md bg-background"
              rows={2}
              placeholder="Breve descrição do que essa macro faz..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Tags (opcional)
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {tags.map((tag, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary rounded-full text-sm"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="hover:text-destructive transition-colors"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <input
              type="text"
              onKeyDown={handleAddTag}
              className="w-full px-3 py-2 border border-border rounded-md bg-background"
              placeholder="Digite uma tag e pressione Enter"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenTemplates}
          className="px-4 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:from-purple-600 hover:to-pink-600 transition-all shadow-lg flex items-center gap-2 whitespace-nowrap"
        >
          <Sparkles className="w-5 h-5" />
          <span className="font-medium">Use Template</span>
        </button>
      </div>
    </div>
  )
}
