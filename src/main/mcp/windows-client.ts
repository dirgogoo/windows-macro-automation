import { execa } from 'execa'
import { eventRecorder } from './event-recorder'
import { executeVerification, executeAction } from '../ai/ai-executor'
import { getSpeedConfig } from '../types/execution'

class WindowsClient {
  public appsToClose: string[] = []

  // Recording mode
  startRecording() {
    eventRecorder.startRecording()
  }

  stopRecording() {
    return eventRecorder.stopRecording()
  }

  getRecordedSteps() {
    return eventRecorder.getEvents().map((event: any) => {
      // Convert events to step format
      switch (event.type) {
        case 'click':
          return {
            tool: 'mcp__windows-mcp__Click-Tool',
            params: {
              loc: [event.data.x, event.data.y],
              button: event.data.button,
              clicks: event.data.clicks
            }
          }
        case 'keypress':
          return {
            tool: 'mcp__windows-mcp__Type-Tool',
            params: {
              loc: event.data.location,
              text: event.data.text,
              clear: false,
              press_enter: false
            }
          }
        case 'wheel':
          return {
            tool: 'mcp__windows-mcp__Scroll-Tool',
            params: {
              direction: event.data.direction,
              wheel_times: 1,
              loc: [event.data.x, event.data.y]
            }
          }
        default:
          return null
      }
    }).filter((step: any) => step !== null)
  }

  isCurrentlyRecording() {
    return eventRecorder.isCurrentlyRecording()
  }

  // Windows Operations - Simplified implementation using PowerShell
  async launch(name: string, customPath?: string, maximized?: boolean, closeOnFinish?: boolean) {

    try {
      // Determinar caminho do executável
      let exePath = customPath || name

      // Lista expandida de apps comuns
      const commonApps = [
        // Windows nativos
        'notepad', 'calc', 'mspaint', 'wordpad', 'explorer', 'cmd', 'powershell',
        // Navegadores
        'chrome', 'firefox', 'edge', 'brave',
        // Office
        'excel', 'word', 'powerpoint', 'outlook'
      ]

      // Adicionar .exe se necessário
      if (!customPath && commonApps.includes(name.toLowerCase()) && !name.toLowerCase().endsWith('.exe')) {
        exePath = `${name}.exe`
      }

      // Construir comando PowerShell
      let command = `Start-Process "${exePath}"`

      // Adicionar -WindowStyle Maximized se solicitado
      if (maximized) {
        command += ' -WindowStyle Maximized'
      }

      await execa('powershell', ['-Command', command])

      // Guardar info para fechar depois (se closeOnFinish = true)
      if (closeOnFinish) {
        this.appsToClose.push(exePath)
      }

      console.log(`✅ Launched: ${exePath}${maximized ? ' (maximized)' : ''}${closeOnFinish ? ' [will close on finish]' : ''}`)
      return { success: true }
    } catch (error: any) {
      console.error(`❌ Failed to launch ${name}:`, error.message)
      throw error
    }
  }

  async click(loc: number[], button = 'left', clicks = 1) {

    try {
      const config = getSpeedConfig()
      const [x, y] = loc
      const buttonMap: any = {
        'left': 0x2, // Left button down
        'right': 0x8, // Right button down
        'middle': 0x20 // Middle button down
      }

      const psScript = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class MouseOps {
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
    [DllImport("user32.dll")] public static extern void mouse_event(int dwFlags, int dx, int dy, int cButtons, int dwExtraInfo);
}
"@

[MouseOps]::SetCursorPos(${x}, ${y})
Start-Sleep -Milliseconds ${config.clickDelay}

for ($i = 0; $i -lt ${clicks}; $i++) {
    [MouseOps]::mouse_event(${buttonMap[button]}, 0, 0, 0, 0)
    [MouseOps]::mouse_event(${buttonMap[button] * 2}, 0, 0, 0, 0)
    Start-Sleep -Milliseconds ${config.clickInterval}
}
`

      await execa('powershell', ['-Command', psScript])
      console.log(`✅ Click at [${x}, ${y}] (${button}, ${clicks}x)`)
      return { success: true }
    } catch (error: any) {
      console.error(`❌ Failed to click:`, error.message)
      throw error
    }
  }

  async type(loc: number[], text: string, clear = false, press_enter = false) {

    try {
      const config = getSpeedConfig()

      // Click at location first
      await this.click(loc)
      await new Promise(resolve => setTimeout(resolve, config.typeDelay))

      // Clear existing text if requested
      if (clear) {
        await execa('powershell', [
          '-Command',
          'Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait("^a"); [System.Windows.Forms.SendKeys]::SendWait("{DELETE}")'
        ])
        await new Promise(resolve => setTimeout(resolve, config.typeClearDelay))
      }

      // Type the text
      // IMPORTANT: Escape {} FIRST, before creating new {} with other escapes
      const escapedText = text
        .replace(/\\/g, '\\\\')
        .replace(/"/g, '\\"')
        .replace(/\{/g, '{{')  // Escape { as {{
        .replace(/\}/g, '}}')  // Escape } as }}
        .replace(/\+/g, '{+}')  // Now safe to create {+}
        .replace(/\^/g, '{^}')
        .replace(/%/g, '{%}')
        .replace(/~/g, '{~}')
        .replace(/\(/g, '{(}')
        .replace(/\)/g, '{)}')
        .replace(/\[/g, '{[}')
        .replace(/\]/g, '{]}')

      await execa('powershell', [
        '-Command',
        `Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait("${escapedText}")`
      ])

      // Press enter if requested
      if (press_enter) {
        await new Promise(resolve => setTimeout(resolve, config.typeEnterDelay))
        await execa('powershell', [
          '-Command',
          'Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")'
        ])
      }

      console.log(`✅ Typed "${text}" at [${loc}]`)
      return { success: true }
    } catch (error: any) {
      console.error(`❌ Failed to type:`, error.message)
      throw error
    }
  }

  async wait(duration: number) {
    console.log(`⏱️ Wait ${duration}s`)
    await new Promise(resolve => setTimeout(resolve, duration * 1000))
    return { success: true }
  }

  async getState(use_vision = false) {

    try {
      const psScript = `
$windows = Get-Process | Where-Object {$_.MainWindowTitle -ne ""} | Select-Object Id, ProcessName, MainWindowTitle
$windows | ConvertTo-Json -Compress
`

      const { stdout } = await execa('powershell', ['-Command', psScript])
      const windows = JSON.parse(stdout || '[]')

      console.log(`📊 Got state: ${windows.length} windows`)
      return { success: true, windows }
    } catch (error: any) {
      console.error(`❌ Failed to get state:`, error.message)
      throw error
    }
  }

  async scroll(direction = 'down', wheel_times = 1, loc?: number[]) {

    try {
      const config = getSpeedConfig()

      // Move to location if provided
      if (loc) {
        await this.move(loc)
        await new Promise(resolve => setTimeout(resolve, config.scrollDelay))
      }

      const WHEEL_DELTA = 120
      const amount = wheel_times * WHEEL_DELTA
      const directionMultiplier = (direction === 'down' || direction === 'right') ? -1 : 1
      const scrollAmount = amount * directionMultiplier

      const psScript = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class MouseOps {
    [DllImport("user32.dll")] public static extern void mouse_event(int dwFlags, int dx, int dy, int cButtons, int dwExtraInfo);
}
"@

[MouseOps]::mouse_event(0x0800, 0, 0, ${scrollAmount}, 0)
`

      await execa('powershell', ['-Command', psScript])
      console.log(`✅ Scrolled ${direction} (${wheel_times}x)`)
      return { success: true }
    } catch (error: any) {
      console.error(`❌ Failed to scroll:`, error.message)
      throw error
    }
  }

  async key(key: string) {

    try {
      const keyMap: any = {
        'enter': '{ENTER}',
        'escape': '{ESC}',
        'tab': '{TAB}',
        'space': ' ',
        'backspace': '{BACKSPACE}',
        'delete': '{DELETE}',
        'up': '{UP}',
        'down': '{DOWN}',
        'left': '{LEFT}',
        'right': '{RIGHT}',
        'home': '{HOME}',
        'end': '{END}',
        'pageup': '{PGUP}',
        'pagedown': '{PGDN}',
        'f1': '{F1}',
        'f2': '{F2}',
        'f3': '{F3}',
        'f4': '{F4}',
        'f5': '{F5}',
        'f6': '{F6}',
        'f7': '{F7}',
        'f8': '{F8}',
        'f9': '{F9}',
        'f10': '{F10}',
        'f11': '{F11}',
        'f12': '{F12}'
      }

      const sendKey = keyMap[key.toLowerCase()] || key

      await execa('powershell', [
        '-Command',
        `Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait("${sendKey}")`
      ])

      console.log(`✅ Pressed key: ${key}`)
      return { success: true }
    } catch (error: any) {
      console.error(`❌ Failed to press key:`, error.message)
      throw error
    }
  }

  async shortcut(shortcut: string[]) {

    try {
      const modifierMap: any = {
        'ctrl': '^',
        'alt': '%',
        'shift': '+',
        'win': '^{ESC}'
      }

      let keys = ''
      for (const key of shortcut) {
        const lowerKey = key.toLowerCase()
        if (modifierMap[lowerKey]) {
          keys += modifierMap[lowerKey]
        } else {
          keys += key
        }
      }

      await execa('powershell', [
        '-Command',
        `Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait("${keys}")`
      ])

      console.log(`✅ Pressed shortcut: ${shortcut.join('+')}`)
      return { success: true }
    } catch (error: any) {
      console.error(`❌ Failed to press shortcut:`, error.message)
      throw error
    }
  }

  async move(to_loc: number[]) {

    try {
      const [x, y] = to_loc

      const psScript = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class MouseOps {
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
}
"@

[MouseOps]::SetCursorPos(${x}, ${y})
`

      await execa('powershell', ['-Command', psScript])
      console.log(`✅ Moved mouse to [${x}, ${y}]`)
      return { success: true }
    } catch (error: any) {
      console.error(`❌ Failed to move mouse:`, error.message)
      throw error
    }
  }

  async drag(from_loc: number[], to_loc: number[]) {

    try {
      const config = getSpeedConfig()
      const [x1, y1] = from_loc
      const [x2, y2] = to_loc

      const psScript = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class MouseOps {
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
    [DllImport("user32.dll")] public static extern void mouse_event(int dwFlags, int dx, int dy, int cButtons, int dwExtraInfo);
}
"@

# Move to start position
[MouseOps]::SetCursorPos(${x1}, ${y1})
Start-Sleep -Milliseconds ${config.dragDelay}

# Press left button
[MouseOps]::mouse_event(0x0002, 0, 0, 0, 0)
Start-Sleep -Milliseconds ${config.dragDelay}

# Move to end position
[MouseOps]::SetCursorPos(${x2}, ${y2})
Start-Sleep -Milliseconds ${config.dragDelay}

# Release left button
[MouseOps]::mouse_event(0x0004, 0, 0, 0, 0)
`

      await execa('powershell', ['-Command', psScript])
      console.log(`✅ Dragged from [${x1}, ${y1}] to [${x2}, ${y2}]`)
      return { success: true }
    } catch (error: any) {
      console.error(`❌ Failed to drag:`, error.message)
      throw error
    }
  }

  async resize(size?: number[], loc?: number[]) {

    try {
      let psScript = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class WindowOps {
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr hWnd, int X, int Y, int nWidth, int nHeight, bool bRepaint);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
}
public struct RECT {
    public int Left;
    public int Top;
    public int Right;
    public int Bottom;
}
"@

$hwnd = [WindowOps]::GetForegroundWindow()
$rect = New-Object RECT
[WindowOps]::GetWindowRect($hwnd, [ref]$rect) | Out-Null

$currentX = $rect.Left
$currentY = $rect.Top
$currentWidth = $rect.Right - $rect.Left
$currentHeight = $rect.Bottom - $rect.Top
`

      if (size) {
        const [width, height] = size
        psScript += `
$newWidth = ${width}
$newHeight = ${height}
`
      } else {
        psScript += `
$newWidth = $currentWidth
$newHeight = $currentHeight
`
      }

      if (loc) {
        const [x, y] = loc
        psScript += `
$newX = ${x}
$newY = ${y}
`
      } else {
        psScript += `
$newX = $currentX
$newY = $currentY
`
      }

      psScript += `
[WindowOps]::MoveWindow($hwnd, $newX, $newY, $newWidth, $newHeight, $true)
`

      await execa('powershell', ['-Command', psScript])
      console.log(`✅ Resized/moved window`)
      return { success: true }
    } catch (error: any) {
      console.error(`❌ Failed to resize window:`, error.message)
      throw error
    }
  }

  async switchApp(name: string) {

    try {
      // Try to switch to the application window
      await execa('powershell', [
        '-Command',
        `$app = Get-Process "${name}" -ErrorAction SilentlyContinue; if ($app) { [Microsoft.VisualBasic.Interaction]::AppActivate($app.Id) }`
      ])
      console.log(`✅ Switched to: ${name}`)
      return { success: true }
    } catch (error: any) {
      console.error(`❌ Failed to switch to ${name}:`, error.message)
      // Don't throw, just log - app might still work
      return { success: false, message: error.message }
    }
  }

  // AI-powered operations
  async aiVerification(prompt: string, returnType: 'boolean' | 'string' | 'number' = 'boolean') {
    try {
      console.log(`🤖 AI Verification: "${prompt}" (type: ${returnType})`)
      const result = await executeVerification(prompt, returnType)
      console.log(`✅ AI Verification result: ${JSON.stringify(result.result)} - ${result.reasoning}`)
      return { success: true, result: result.result, reasoning: result.reasoning }
    } catch (error: any) {
      console.error(`❌ Failed AI verification:`, error.message)
      throw error
    }
  }

  async aiAction(prompt: string) {
    try {
      console.log(`✨ AI Action: "${prompt}"`)
      const steps = await executeAction(prompt)
      console.log(`✅ AI Action generated ${steps.length} steps`)
      return { success: true, steps }
    } catch (error: any) {
      console.error(`❌ Failed AI action:`, error.message)
      throw error
    }
  }

  async closeTrackedApps() {
    for (const appPath of this.appsToClose) {
      try {
        // Extract app name from path
        const appName = appPath.split('\\').pop()?.replace('.exe', '') || appPath.replace('.exe', '')

        await execa('powershell', [
          '-Command',
          `Stop-Process -Name "${appName}" -Force -ErrorAction SilentlyContinue`
        ])
        console.log(`✅ Closed: ${appName}`)
      } catch (error: any) {
        console.warn(`⚠️ Could not close ${appPath}:`, error.message)
      }
    }
    this.appsToClose = []
  }
}

export const windowsClient = new WindowsClient()
