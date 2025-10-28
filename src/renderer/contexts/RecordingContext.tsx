import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react'
import { Step } from '../lib/schemas/macro'

interface RecordingContextType {
  isRecording: boolean
  recordedSteps: (Step & { id: string })[]
  startRecording: () => Promise<void>
  stopRecording: () => Promise<void>
  clearSteps: () => void
}

const RecordingContext = createContext<RecordingContextType | undefined>(undefined)

export function RecordingProvider({ children }: { children: ReactNode }) {
  const [isRecording, setIsRecording] = useState(false)
  const [recordedSteps, setRecordedSteps] = useState<(Step & { id: string })[]>([])

  // Poll for new steps while recording
  useEffect(() => {
    if (!isRecording) return

    const interval = setInterval(async () => {
      try {
        const steps = await window.electron.getRecordedSteps()
        setRecordedSteps(steps.map((step: Step, i: number) => ({
          ...step,
          id: `recorded-${i}-${Date.now()}`
        })))
      } catch (error) {
        console.error('Error polling recorded steps:', error)
      }
    }, 500) // Poll every 500ms

    return () => clearInterval(interval)
  }, [isRecording])

  const startRecording = useCallback(async () => {
    try {
      await window.electron.startRecording()
      setIsRecording(true)
      setRecordedSteps([])
      console.log('✅ Recording started')
    } catch (error) {
      console.error('❌ Failed to start recording:', error)
      throw error
    }
  }, [])

  const stopRecording = useCallback(async () => {
    try {
      const steps = await window.electron.stopRecording()
      setIsRecording(false)
      setRecordedSteps(steps.map((step: Step, i: number) => ({
        ...step,
        id: `recorded-${i}-${Date.now()}`
      })))
      console.log(`✅ Recording stopped with ${steps.length} steps`)
    } catch (error) {
      console.error('❌ Failed to stop recording:', error)
      setIsRecording(false)
      throw error
    }
  }, [])

  const clearSteps = useCallback(() => {
    setRecordedSteps([])
  }, [])

  return (
    <RecordingContext.Provider
      value={{
        isRecording,
        recordedSteps,
        startRecording,
        stopRecording,
        clearSteps
      }}
    >
      {children}
    </RecordingContext.Provider>
  )
}

export function useRecording() {
  const context = useContext(RecordingContext)
  if (!context) {
    throw new Error('useRecording must be used within RecordingProvider')
  }
  return context
}
