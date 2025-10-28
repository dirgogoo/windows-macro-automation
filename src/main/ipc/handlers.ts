import { ipcMain, BrowserWindow } from 'electron'
import { supabaseClient } from '../mcp/supabase-client'
import { windowsClient } from '../mcp/windows-client'
import { executorEngine } from '../executor/engine'
import { pickMousePosition } from '../utils/mouse-picker'
import { setExecutionSpeed, getExecutionSpeed, type ExecutionSpeed } from '../types/execution'

export function setupIpcHandlers(mainWindow: BrowserWindow) {
  // Macros
  ipcMain.handle('get-macros', async () => {
    try {
      return await supabaseClient.getMacros()
    } catch (error: any) {
      console.error('Error getting macros:', error)
      throw error
    }
  })

  ipcMain.handle('get-macro', async (_, id: string) => {
    try {
      return await supabaseClient.getMacro(id)
    } catch (error: any) {
      console.error('Error getting macro:', error)
      throw error
    }
  })

  ipcMain.handle('create-macro', async (_, macro: any) => {
    try {
      return await supabaseClient.createMacro(macro)
    } catch (error: any) {
      console.error('Error creating macro:', error)
      throw error
    }
  })

  ipcMain.handle('update-macro', async (_, id: string, macro: any) => {
    try {
      return await supabaseClient.updateMacro(id, macro)
    } catch (error: any) {
      console.error('Error updating macro:', error)
      throw error
    }
  })

  ipcMain.handle('delete-macro', async (_, id: string) => {
    try {
      await supabaseClient.deleteMacro(id)
    } catch (error: any) {
      console.error('Error deleting macro:', error)
      throw error
    }
  })

  // Executor
  ipcMain.handle('execute-macro', async (_, id: string, params?: any) => {
    try {
      return await executorEngine.executeMacro(id, params, mainWindow)
    } catch (error: any) {
      console.error('Error executing macro:', error)
      throw error
    }
  })

  // Executions
  ipcMain.handle('get-executions', async (_, macroId?: string) => {
    try {
      return await supabaseClient.getExecutions(macroId)
    } catch (error: any) {
      console.error('Error getting executions:', error)
      throw error
    }
  })

  // Recording
  ipcMain.handle('start-recording', async () => {
    try {
      windowsClient.startRecording()
      return { success: true }
    } catch (error: any) {
      console.error('Error starting recording:', error)
      throw error
    }
  })

  ipcMain.handle('stop-recording', async () => {
    try {
      return windowsClient.stopRecording()
    } catch (error: any) {
      console.error('Error stopping recording:', error)
      throw error
    }
  })

  ipcMain.handle('get-recorded-steps', async () => {
    try {
      return windowsClient.getRecordedSteps()
    } catch (error: any) {
      console.error('Error getting recorded steps:', error)
      throw error
    }
  })

  // Mouse Position Picker
  ipcMain.handle('pick-mouse-position', async () => {
    try {
      // Minimize window before picking
      mainWindow.minimize()

      // Wait a bit for window to minimize
      await new Promise(resolve => setTimeout(resolve, 300))

      // Pick position
      const position = await pickMousePosition()

      // Restore window
      mainWindow.restore()
      mainWindow.focus()

      return position
    } catch (error: any) {
      console.error('Error picking mouse position:', error)
      // Restore window even on error
      mainWindow.restore()
      mainWindow.focus()
      throw error
    }
  })

  // Execution Speed
  ipcMain.handle('set-execution-speed', async (_, speed: ExecutionSpeed) => {
    try {
      setExecutionSpeed(speed)
      return { success: true, speed }
    } catch (error: any) {
      console.error('Error setting execution speed:', error)
      throw error
    }
  })

  ipcMain.handle('get-execution-speed', async () => {
    try {
      return { speed: getExecutionSpeed() }
    } catch (error: any) {
      console.error('Error getting execution speed:', error)
      throw error
    }
  })

  console.log('✅ IPC Handlers registered')
}
