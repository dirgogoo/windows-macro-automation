import { useState } from 'react'
import { Crosshair, Loader2 } from 'lucide-react'

interface PositionPickerProps {
  label: string
  value: [number, number]
  onChange: (position: [number, number]) => void
  className?: string
}

export function PositionPicker({ label, value, onChange, className = '' }: PositionPickerProps) {
  const [isPicking, setIsPicking] = useState(false)
  const [x, y] = value

  const handlePick = async () => {
    try {
      setIsPicking(true)
      const position = await window.electron.pickMousePosition()
      onChange(position as [number, number])
    } catch (error: any) {
      console.error('Failed to pick position:', error)
      alert(`Failed to pick position: ${error.message}`)
    } finally {
      setIsPicking(false)
    }
  }

  const handleXChange = (newX: string) => {
    const parsed = parseInt(newX, 10)
    onChange([isNaN(parsed) ? 0 : parsed, y])
  }

  const handleYChange = (newY: string) => {
    const parsed = parseInt(newY, 10)
    onChange([x, isNaN(parsed) ? 0 : parsed])
  }

  return (
    <div className={className}>
      <label className="block text-sm font-medium mb-2">{label}</label>
      <div className="flex items-center gap-2">
        <div className="flex-1 grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs text-muted-foreground mb-1">X</label>
            <input
              type="number"
              min="0"
              value={x}
              onChange={(e) => handleXChange(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-md bg-background"
              placeholder="0"
              disabled={isPicking}
            />
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1">Y</label>
            <input
              type="number"
              min="0"
              value={y}
              onChange={(e) => handleYChange(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-md bg-background"
              placeholder="0"
              disabled={isPicking}
            />
          </div>
        </div>
        <div className="pt-5">
          <button
            type="button"
            onClick={handlePick}
            disabled={isPicking}
            className="p-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            title="Pick position by clicking on screen"
          >
            {isPicking ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Crosshair className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground mt-1">
        Click the crosshair button to pick a position by clicking anywhere on your screen
      </p>
    </div>
  )
}
