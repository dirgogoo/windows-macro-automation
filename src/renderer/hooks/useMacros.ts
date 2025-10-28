import { useState, useEffect, useCallback } from 'react'
import { Macro } from '../types'

export function useMacros() {
  const [macros, setMacros] = useState<Macro[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchMacros = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await window.electron.getMacros()
      setMacros(data)
    } catch (err: any) {
      setError(err.message || 'Failed to fetch macros')
      console.error('Error fetching macros:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchMacros()
  }, [fetchMacros])

  const createMacro = useCallback(async (macro: Omit<Macro, 'id' | 'created_at' | 'updated_at' | 'run_count'>) => {
    try {
      const newMacro = await window.electron.createMacro(macro)
      setMacros(prev => [newMacro, ...prev])
      return newMacro
    } catch (err: any) {
      setError(err.message || 'Failed to create macro')
      throw err
    }
  }, [])

  const updateMacro = useCallback(async (id: string, updates: Partial<Macro>) => {
    try {
      const updated = await window.electron.updateMacro(id, updates)
      setMacros(prev => prev.map(m => m.id === id ? updated : m))
      return updated
    } catch (err: any) {
      setError(err.message || 'Failed to update macro')
      throw err
    }
  }, [])

  const deleteMacro = useCallback(async (id: string) => {
    try {
      await window.electron.deleteMacro(id)
      setMacros(prev => prev.filter(m => m.id !== id))
    } catch (err: any) {
      setError(err.message || 'Failed to delete macro')
      throw err
    }
  }, [])

  const executeMacro = useCallback(async (id: string, params?: any) => {
    try {
      const execution = await window.electron.executeMacro(id, params)
      // Refresh macros to update run_count and last_run
      await fetchMacros()
      return execution
    } catch (err: any) {
      setError(err.message || 'Failed to execute macro')
      throw err
    }
  }, [fetchMacros])

  return {
    macros,
    loading,
    error,
    fetchMacros,
    createMacro,
    updateMacro,
    deleteMacro,
    executeMacro
  }
}
