export interface MacroStep {
  tool: string
  params: Record<string, any>
}

export interface Macro {
  id: string
  name: string
  description?: string
  steps: MacroStep[]
  params?: string[]
  hotkey?: string
  created_at: string
  updated_at: string
  last_run?: string
  run_count: number
}

export interface Execution {
  id: string
  macro_id: string
  status: 'running' | 'success' | 'failed'
  started_at: string
  finished_at?: string
  error?: string
  logs?: any[]
  screenshots?: any[]
}

export interface Schedule {
  id: string
  macro_id: string
  cron_expression: string
  enabled: boolean
  params?: any
  next_run?: string
  created_at: string
}

declare global {
  interface Window {
    electron: {
      // Macros
      getMacros: () => Promise<Macro[]>
      getMacro: (id: string) => Promise<Macro>
      createMacro: (macro: Omit<Macro, 'id' | 'created_at' | 'updated_at' | 'run_count'>) => Promise<Macro>
      updateMacro: (id: string, macro: Partial<Macro>) => Promise<Macro>
      deleteMacro: (id: string) => Promise<void>

      // Executor
      executeMacro: (id: string, params?: any) => Promise<Execution>
      stopExecution: (executionId: string) => Promise<void>

      // Execution Logs
      getExecutions: (macroId?: string) => Promise<Execution[]>
      onExecutionLog: (callback: (log: any) => void) => void

      // Claude Integration
      sendClaudeMessage: (message: string) => Promise<void>
      onClaudeResponse: (callback: (response: any) => void) => void
      startRecording: () => Promise<void>
      stopRecording: () => Promise<MacroStep[]>

      // Scheduler
      scheduleMacro: (macroId: string, cronExpression: string, params?: any) => Promise<Schedule>
      getSchedules: () => Promise<Schedule[]>
      deleteSchedule: (scheduleId: string) => Promise<void>

      // Hotkeys
      registerHotkey: (macroId: string, hotkey: string) => Promise<void>
      unregisterHotkey: (macroId: string) => Promise<void>

      // Settings
      getSettings: () => Promise<Record<string, any>>
      setSetting: (key: string, value: any) => Promise<void>
    }
  }
}

export {}
