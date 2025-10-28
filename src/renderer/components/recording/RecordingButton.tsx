import { Circle, Square } from 'lucide-react'
import { useRecording } from '../../contexts/RecordingContext'

export function RecordingButton() {
  const { isRecording, startRecording, stopRecording } = useRecording()

  const handleClick = async () => {
    try {
      if (isRecording) {
        await stopRecording()
      } else {
        await startRecording()
      }
    } catch (error) {
      console.error('Error toggling recording:', error)
    }
  }

  return (
    <button
      onClick={handleClick}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
        isRecording
          ? 'bg-destructive hover:bg-destructive/90 text-destructive-foreground'
          : 'bg-primary hover:bg-primary/90 text-primary-foreground'
      }`}
    >
      {isRecording ? (
        <>
          <Square className="w-4 h-4 fill-current" />
          <span>Parar Gravação</span>
        </>
      ) : (
        <>
          <Circle className="w-4 h-4 fill-current" />
          <span>Iniciar Gravação</span>
        </>
      )}
    </button>
  )
}
