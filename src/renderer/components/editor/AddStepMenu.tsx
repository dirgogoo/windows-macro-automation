import { Plus } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'
import { stepTypes } from '../../lib/schemas/macro'

interface AddStepMenuProps {
  onSelectType: (tool: string) => void
}

export function AddStepMenu({ onSelectType }: AddStepMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const handleSelectType = (tool: string) => {
    onSelectType(tool)
    setIsOpen(false)
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-3 border-2 border-dashed border-border rounded-lg hover:bg-secondary/50 hover:border-primary/50 transition-all flex items-center justify-center gap-2 text-muted-foreground hover:text-foreground"
      >
        <Plus className="w-5 h-5" />
        <span className="font-medium">Adicionar Step</span>
      </button>

      {isOpen && (
        <div className="absolute bottom-full left-0 right-0 mb-2 bg-background border border-border rounded-lg shadow-lg overflow-hidden z-10 max-h-80 overflow-y-auto">
          <div className="grid grid-cols-2 gap-1 p-2">
            {stepTypes.map((type) => (
              <button
                key={type.value}
                onClick={() => handleSelectType(type.value)}
                className="flex items-center gap-3 p-3 rounded-md hover:bg-secondary transition-colors text-left"
              >
                <span className="text-2xl">{type.icon}</span>
                <span className="text-sm font-medium">{type.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
