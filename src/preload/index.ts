import { contextBridge, ipcRenderer } from 'electron'

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electron', {
  // Macros
  getMacros: () => ipcRenderer.invoke('get-macros'),
  getMacro: (id: string) => ipcRenderer.invoke('get-macro', id),
  createMacro: (macro: any) => ipcRenderer.invoke('create-macro', macro),
  updateMacro: (id: string, macro: any) => ipcRenderer.invoke('update-macro', id, macro),
  deleteMacro: (id: string) => ipcRenderer.invoke('delete-macro', id),

  // Executor
  executeMacro: (id: string, params?: any) => ipcRenderer.invoke('execute-macro', id, params),
  stopExecution: (executionId: string) => ipcRenderer.invoke('stop-execution', executionId),

  // Execution Logs
  getExecutions: (macroId?: string) => ipcRenderer.invoke('get-executions', macroId),
  onExecutionLog: (callback: (log: any) => void) => {
    ipcRenderer.on('execution-log', (_, log) => callback(log))
  },

  // Claude Integration
  sendClaudeMessage: (message: string) => ipcRenderer.invoke('send-claude-message', message),
  onClaudeResponse: (callback: (response: any) => void) => {
    ipcRenderer.on('claude-response', (_, response) => callback(response))
  },
  startRecording: () => ipcRenderer.invoke('start-recording'),
  stopRecording: () => ipcRenderer.invoke('stop-recording'),
  getRecordedSteps: () => ipcRenderer.invoke('get-recorded-steps'),
  pickMousePosition: () => ipcRenderer.invoke('pick-mouse-position'),

  // Scheduler
  scheduleMacro: (macroId: string, cronExpression: string, params?: any) =>
    ipcRenderer.invoke('schedule-macro', macroId, cronExpression, params),
  getSchedules: () => ipcRenderer.invoke('get-schedules'),
  deleteSchedule: (scheduleId: string) => ipcRenderer.invoke('delete-schedule', scheduleId),

  // Hotkeys
  registerHotkey: (macroId: string, hotkey: string) =>
    ipcRenderer.invoke('register-hotkey', macroId, hotkey),
  unregisterHotkey: (macroId: string) => ipcRenderer.invoke('unregister-hotkey', macroId),

  // Settings
  getSettings: () => ipcRenderer.invoke('get-settings'),
  setSetting: (key: string, value: any) => ipcRenderer.invoke('set-setting', key, value),

  // Execution Speed
  setExecutionSpeed: (speed: 'safe' | 'balanced' | 'fast') => ipcRenderer.invoke('set-execution-speed', speed),
  getExecutionSpeed: () => ipcRenderer.invoke('get-execution-speed')
})

console.log('✅ Preload script loaded - electron API exposed')
console.log('Available methods:', Object.keys({
  getMacros: () => {},
  getMacro: () => {},
  createMacro: () => {},
  updateMacro: () => {},
  deleteMacro: () => {},
  executeMacro: () => {},
  stopExecution: () => {},
  getExecutions: () => {},
  onExecutionLog: () => {},
  sendClaudeMessage: () => {},
  onClaudeResponse: () => {},
  startRecording: () => {},
  stopRecording: () => {},
  getRecordedSteps: () => {},
  pickMousePosition: () => {},
  scheduleMacro: () => {},
  getSchedules: () => {},
  deleteSchedule: () => {},
  registerHotkey: () => {},
  unregisterHotkey: () => {},
  getSettings: () => {},
  setSetting: () => {},
  setExecutionSpeed: () => {},
  getExecutionSpeed: () => {}
}))
