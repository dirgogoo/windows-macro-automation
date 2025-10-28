import { Macro } from './schemas/macro'

export const macroTemplates: Omit<Macro, 'id' | 'created_at' | 'updated_at' | 'last_run'>[] = [
  {
    name: 'Open Notepad',
    description: 'Launches Notepad and waits 1 second',
    tags: ['basic', 'notepad'],
    run_count: 0,
    steps: [
      {
        tool: 'mcp__windows-mcp__Launch-Tool',
        params: { name: 'notepad' }
      },
      {
        tool: 'mcp__windows-mcp__Wait-Tool',
        params: { duration: 1 }
      }
    ]
  },
  {
    name: 'Type Hello World',
    description: 'Opens Notepad and types "Hello World"',
    tags: ['basic', 'notepad', 'typing'],
    run_count: 0,
    steps: [
      {
        tool: 'mcp__windows-mcp__Launch-Tool',
        params: { name: 'notepad' }
      },
      {
        tool: 'mcp__windows-mcp__Wait-Tool',
        params: { duration: 1.5 }
      },
      {
        tool: 'mcp__windows-mcp__Click-Tool',
        params: { loc: [400, 300], button: 'left', clicks: 1 }
      },
      {
        tool: 'mcp__windows-mcp__Type-Tool',
        params: { loc: [400, 300], text: 'Hello World!', clear: false, press_enter: false }
      }
    ]
  },
  {
    name: 'Open Chrome & Google',
    description: 'Opens Chrome, navigates to google.com',
    tags: ['browser', 'chrome', 'google'],
    run_count: 0,
    steps: [
      {
        tool: 'mcp__windows-mcp__Launch-Tool',
        params: { name: 'chrome' }
      },
      {
        tool: 'mcp__windows-mcp__Wait-Tool',
        params: { duration: 2 }
      },
      {
        tool: 'mcp__windows-mcp__Click-Tool',
        params: { loc: [400, 100], button: 'left', clicks: 1 }
      },
      {
        tool: 'mcp__windows-mcp__Type-Tool',
        params: { loc: [400, 100], text: 'google.com', clear: true, press_enter: true }
      }
    ]
  },
  {
    name: 'Take Screenshot',
    description: 'Takes a screenshot using Win+PrintScreen',
    tags: ['screenshot', 'utility'],
    run_count: 0,
    steps: [
      {
        tool: 'mcp__windows-mcp__Shortcut-Tool',
        params: { shortcut: ['win', 'printscreen'] }
      },
      {
        tool: 'mcp__windows-mcp__Wait-Tool',
        params: { duration: 0.5 }
      }
    ]
  },
  {
    name: 'Copy & Paste',
    description: 'Copies selected text and pastes it',
    tags: ['clipboard', 'utility'],
    run_count: 0,
    steps: [
      {
        tool: 'mcp__windows-mcp__Shortcut-Tool',
        params: { shortcut: ['ctrl', 'c'] }
      },
      {
        tool: 'mcp__windows-mcp__Wait-Tool',
        params: { duration: 0.5 }
      },
      {
        tool: 'mcp__windows-mcp__Shortcut-Tool',
        params: { shortcut: ['ctrl', 'v'] }
      }
    ]
  },
  {
    name: 'Minimize All Windows',
    description: 'Shows desktop by minimizing all windows',
    tags: ['windows', 'utility'],
    run_count: 0,
    steps: [
      {
        tool: 'mcp__windows-mcp__Shortcut-Tool',
        params: { shortcut: ['win', 'd'] }
      }
    ]
  },
  {
    name: 'Open Calculator',
    description: 'Launches Windows Calculator',
    tags: ['basic', 'calculator'],
    run_count: 0,
    steps: [
      {
        tool: 'mcp__windows-mcp__Launch-Tool',
        params: { name: 'calc' }
      },
      {
        tool: 'mcp__windows-mcp__Wait-Tool',
        params: { duration: 1 }
      }
    ]
  },
  {
    name: 'Scroll Down Page',
    description: 'Scrolls down 5 times on active window',
    tags: ['scroll', 'navigation'],
    run_count: 0,
    steps: [
      {
        tool: 'mcp__windows-mcp__Scroll-Tool',
        params: { direction: 'down', wheel_times: 5 }
      },
      {
        tool: 'mcp__windows-mcp__Wait-Tool',
        params: { duration: 0.5 }
      }
    ]
  },
  {
    name: 'Close Active Window',
    description: 'Closes the currently active window using Alt+F4',
    tags: ['windows', 'utility'],
    run_count: 0,
    steps: [
      {
        tool: 'mcp__windows-mcp__Shortcut-Tool',
        params: { shortcut: ['alt', 'f4'] }
      }
    ]
  },
  {
    name: 'Switch to Chrome',
    description: 'Switches focus to Chrome browser',
    tags: ['browser', 'chrome', 'switching'],
    run_count: 0,
    steps: [
      {
        tool: 'mcp__windows-mcp__Switch-Tool',
        params: { name: 'chrome' }
      },
      {
        tool: 'mcp__windows-mcp__Wait-Tool',
        params: { duration: 0.5 }
      }
    ]
  }
]

// Helper to get a template by name
export function getTemplateByName(name: string) {
  return macroTemplates.find(t => t.name === name)
}

// Helper to get all template names
export function getTemplateNames() {
  return macroTemplates.map(t => t.name)
}
