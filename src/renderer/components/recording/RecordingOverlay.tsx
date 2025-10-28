import { Circle } from 'lucide-react'
import { useRecording } from '../../contexts/RecordingContext'
import { useEffect, useState } from 'react'

export function RecordingOverlay() {
  const { isRecording, recordedSteps } = useRecording()
  const [isPulsing, setIsPulsing] = useState(false)

  // Pulse animation every second
  useEffect(() => {
    if (!isRecording) return

    const interval = setInterval(() => {
      setIsPulsing(true)
      setTimeout(() => setIsPulsing(false), 300)
    }, 1000)

    return () => clearInterval(interval)
  }, [isRecording])

  if (!isRecording) return null

  return (
    <div className="fixed top-4 right-4 z-50 pointer-events-none">
      <div className="bg-destructive text-destructive-foreground rounded-lg shadow-lg px-4 py-3 flex items-center gap-3">
        <Circle
          className={`w-3 h-3 fill-current transition-transform ${
            isPulsing ? 'scale-125' : 'scale-100'
          }`}
        />
        <div className="flex flex-col">
          <span className="text-xs font-medium">GRAVANDO</span>
          <span className="text-lg font-bold">{recordedSteps.length} steps</span>
        </div>
      </div>
    </div>
  )
}
