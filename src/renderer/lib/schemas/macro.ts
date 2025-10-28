import { z } from 'zod'

// Base step schema
const baseStepSchema = z.object({
  id: z.string().optional(),
  tool: z.string(),
  params: z.record(z.any())
})

// Specific step schemas
export const launchStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__windows-mcp__Launch-Tool'),
  params: z.object({
    name: z.string().min(1, 'Application name or path is required'),
    customPath: z.string().optional(),
    maximized: z.boolean().default(false),
    closeOnFinish: z.boolean().default(false),
    goto: z.number().int().min(1).optional()
  })
})

export const clickStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__windows-mcp__Click-Tool'),
  params: z.object({
    loc: z.tuple([z.number().int().min(0), z.number().int().min(0)]),
    button: z.enum(['left', 'right', 'middle']).default('left'),
    clicks: z.number().int().min(1).default(1),
    goto: z.number().int().min(1).optional()
  })
})

export const typeStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__windows-mcp__Type-Tool'),
  params: z.object({
    loc: z.tuple([z.number().int().min(0), z.number().int().min(0)]),
    text: z.string().min(1, 'Text is required'),
    clear: z.boolean().default(false),
    press_enter: z.boolean().default(false),
    goto: z.number().int().min(1).optional()
  })
})

export const waitStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__windows-mcp__Wait-Tool'),
  params: z.object({
    duration: z.number().min(0.1, 'Duration must be at least 0.1 seconds'),
    goto: z.number().int().min(1).optional()
  })
})

export const stateStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__windows-mcp__State-Tool'),
  params: z.object({
    use_vision: z.boolean().default(false),
    goto: z.number().int().min(1).optional()
  })
})

export const scrollStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__windows-mcp__Scroll-Tool'),
  params: z.object({
    direction: z.enum(['up', 'down', 'left', 'right']).default('down'),
    wheel_times: z.number().int().min(1).default(1),
    loc: z.tuple([z.number().int().min(0), z.number().int().min(0)]).optional(),
    goto: z.number().int().min(1).optional()
  })
})

export const keyStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__windows-mcp__Key-Tool'),
  params: z.object({
    key: z.string().min(1, 'Key is required'),
    goto: z.number().int().min(1).optional()
  })
})

export const shortcutStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__windows-mcp__Shortcut-Tool'),
  params: z.object({
    shortcut: z.array(z.string()).min(1, 'At least one key is required'),
    goto: z.number().int().min(1).optional()
  })
})

export const moveStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__windows-mcp__Move-Tool'),
  params: z.object({
    to_loc: z.tuple([z.number().int().min(0), z.number().int().min(0)]),
    goto: z.number().int().min(1).optional()
  })
})

export const dragStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__windows-mcp__Drag-Tool'),
  params: z.object({
    from_loc: z.tuple([z.number().int().min(0), z.number().int().min(0)]),
    to_loc: z.tuple([z.number().int().min(0), z.number().int().min(0)]),
    goto: z.number().int().min(1).optional()
  })
})

export const resizeStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__windows-mcp__Resize-Tool'),
  params: z.object({
    size: z.tuple([z.number().int().min(1), z.number().int().min(1)]).optional(),
    loc: z.tuple([z.number().int().min(0), z.number().int().min(0)]).optional(),
    goto: z.number().int().min(1).optional()
  })
})

export const switchStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__windows-mcp__Switch-Tool'),
  params: z.object({
    name: z.string().min(1, 'Application name is required'),
    goto: z.number().int().min(1).optional()
  })
})

export const aiVerificationStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__ai__Verification-Tool'),
  params: z.object({
    prompt: z.string().min(1, 'Prompt is required'),
    returnType: z.enum(['boolean', 'string', 'number']).default('boolean'),
    outputVariable: z.string().optional(),
    goto: z.number().int().min(1).optional()
  })
})

export const aiActionStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__ai__Action-Tool'),
  params: z.object({
    prompt: z.string().min(1, 'Prompt is required'),
    goto: z.number().int().min(1).optional()
  })
})

export const setVariableStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__control__SetVariable-Tool'),
  params: z.object({
    name: z.string().min(1, 'Variable name is required').regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/, 'Variable name must be a valid identifier'),
    value: z.union([z.string(), z.number(), z.boolean()]),
    goto: z.number().int().min(1).optional()
  })
})

export const getVariableStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__control__GetVariable-Tool'),
  params: z.object({
    name: z.string().min(1, 'Variable name is required'),
    goto: z.number().int().min(1).optional()
  })
})

export const ifElseStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__control__IfElse-Tool'),
  params: z.object({
    condition: z.string().min(1, 'Condition is required'),
    thenSteps: z.array(z.lazy(() => stepSchema)).default([]),
    elseSteps: z.array(z.lazy(() => stepSchema)).default([]),
    goto: z.number().int().min(1).optional()
  })
})

export const forLoopStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__control__ForLoop-Tool'),
  params: z.object({
    variableName: z.string().min(1, 'Variable name is required'),
    start: z.number().int().default(0),
    end: z.number().int().default(10),
    step: z.number().int().default(1),
    loopSteps: z.array(z.lazy(() => stepSchema)).default([]),
    goto: z.number().int().min(1).optional()
  })
})

export const whileLoopStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__control__WhileLoop-Tool'),
  params: z.object({
    condition: z.string().min(1, 'Condition is required'),
    maxIterations: z.number().int().min(1).default(100),
    loopSteps: z.array(z.lazy(() => stepSchema)).default([]),
    goto: z.number().int().min(1).optional()
  })
})

export const tryCatchStepSchema = z.object({
  id: z.string().optional(),
  tool: z.literal('mcp__control__TryCatch-Tool'),
  params: z.object({
    trySteps: z.array(z.lazy(() => stepSchema)).default([]),
    catchSteps: z.array(z.lazy(() => stepSchema)).default([]),
    errorVariable: z.string().default('error'),
    goto: z.number().int().min(1).optional()
  })
})

// Union of all step types
export const stepSchema = z.discriminatedUnion('tool', [
  launchStepSchema,
  clickStepSchema,
  typeStepSchema,
  waitStepSchema,
  stateStepSchema,
  scrollStepSchema,
  keyStepSchema,
  shortcutStepSchema,
  moveStepSchema,
  dragStepSchema,
  resizeStepSchema,
  switchStepSchema,
  aiVerificationStepSchema,
  aiActionStepSchema,
  setVariableStepSchema,
  getVariableStepSchema,
  ifElseStepSchema,
  forLoopStepSchema,
  whileLoopStepSchema,
  tryCatchStepSchema
])

// Variable declaration schema
export const variableDeclarationSchema = z.object({
  name: z.string().min(1, 'Variable name is required').regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/, 'Variable name must be a valid identifier'),
  type: z.enum(['string', 'number', 'boolean', 'array', 'object']),
  initialValue: z.union([z.string(), z.number(), z.boolean(), z.array(z.any()), z.record(z.any())])
})

// Macro schema
export const macroSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(3, 'Name must be at least 3 characters').max(100),
  description: z.string().max(500).optional(),
  tags: z.array(z.string()).default([]),
  variables: z.array(variableDeclarationSchema).default([]),
  steps: z.array(stepSchema).min(1, 'At least one step is required'),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
  last_run: z.string().optional().nullable(),
  run_count: z.number().int().min(0).default(0)
})

// Types
export type Step = z.infer<typeof stepSchema>
export type Macro = z.infer<typeof macroSchema>
export type VariableDeclaration = z.infer<typeof variableDeclarationSchema>
export type LaunchStep = z.infer<typeof launchStepSchema>
export type ClickStep = z.infer<typeof clickStepSchema>
export type TypeStep = z.infer<typeof typeStepSchema>
export type WaitStep = z.infer<typeof waitStepSchema>
export type StateStep = z.infer<typeof stateStepSchema>
export type ScrollStep = z.infer<typeof scrollStepSchema>
export type KeyStep = z.infer<typeof keyStepSchema>
export type ShortcutStep = z.infer<typeof shortcutStepSchema>
export type MoveStep = z.infer<typeof moveStepSchema>
export type DragStep = z.infer<typeof dragStepSchema>
export type ResizeStep = z.infer<typeof resizeStepSchema>
export type SwitchStep = z.infer<typeof switchStepSchema>
export type AIVerificationStep = z.infer<typeof aiVerificationStepSchema>
export type AIActionStep = z.infer<typeof aiActionStepSchema>
export type SetVariableStep = z.infer<typeof setVariableStepSchema>
export type GetVariableStep = z.infer<typeof getVariableStepSchema>
export type IfElseStep = z.infer<typeof ifElseStepSchema>
export type ForLoopStep = z.infer<typeof forLoopStepSchema>
export type WhileLoopStep = z.infer<typeof whileLoopStepSchema>
export type TryCatchStep = z.infer<typeof tryCatchStepSchema>

// Step type definitions for UI
export const stepTypes = [
  { value: 'mcp__windows-mcp__Launch-Tool', label: 'Launch App', icon: '🚀' },
  { value: 'mcp__windows-mcp__Click-Tool', label: 'Click', icon: '🖱️' },
  { value: 'mcp__windows-mcp__Type-Tool', label: 'Type Text', icon: '⌨️' },
  { value: 'mcp__windows-mcp__Wait-Tool', label: 'Wait', icon: '⏱️' },
  { value: 'mcp__windows-mcp__State-Tool', label: 'Get State', icon: '📊' },
  { value: 'mcp__windows-mcp__Scroll-Tool', label: 'Scroll', icon: '📜' },
  { value: 'mcp__windows-mcp__Key-Tool', label: 'Press Key', icon: '🔑' },
  { value: 'mcp__windows-mcp__Shortcut-Tool', label: 'Shortcut', icon: '⚡' },
  { value: 'mcp__windows-mcp__Move-Tool', label: 'Move Mouse', icon: '↔️' },
  { value: 'mcp__windows-mcp__Drag-Tool', label: 'Drag & Drop', icon: '👆' },
  { value: 'mcp__windows-mcp__Resize-Tool', label: 'Resize Window', icon: '📐' },
  { value: 'mcp__windows-mcp__Switch-Tool', label: 'Switch App', icon: '🔄' },
  { value: 'mcp__ai__Verification-Tool', label: 'AI Verification', icon: '🤖' },
  { value: 'mcp__ai__Action-Tool', label: 'AI Action', icon: '✨' },
  { value: 'mcp__control__SetVariable-Tool', label: 'Set Variable', icon: '📝' },
  { value: 'mcp__control__GetVariable-Tool', label: 'Get Variable', icon: '📖' },
  { value: 'mcp__control__IfElse-Tool', label: 'If/Else', icon: '🔀' },
  { value: 'mcp__control__ForLoop-Tool', label: 'For Loop', icon: '🔁' },
  { value: 'mcp__control__WhileLoop-Tool', label: 'While Loop', icon: '🔄' },
  { value: 'mcp__control__TryCatch-Tool', label: 'Try/Catch', icon: '🛡️' }
] as const

// Helper to normalize tool name (accept both formats)
export function normalizeToolName(tool: string): string {
  // If already has prefix, return as is
  if (tool.startsWith('mcp__windows-mcp__') || tool.startsWith('mcp__ai__') || tool.startsWith('mcp__control__')) {
    return tool
  }
  // Add prefix to old format
  return `mcp__windows-mcp__${tool}`
}

// Helper to get step type info
export function getStepTypeInfo(tool: string) {
  const normalizedTool = normalizeToolName(tool)
  return stepTypes.find(t => t.value === normalizedTool) || { label: 'Unknown', icon: '❓', value: tool }
}

// Helper to create default step params
export function createDefaultStepParams(tool: string): any {
  const normalizedTool = normalizeToolName(tool)
  switch (normalizedTool) {
    case 'mcp__windows-mcp__Launch-Tool':
      return { name: '', customPath: '', maximized: false, closeOnFinish: false }
    case 'mcp__windows-mcp__Click-Tool':
      return { loc: [0, 0], button: 'left', clicks: 1 }
    case 'mcp__windows-mcp__Type-Tool':
      return { loc: [0, 0], text: '', clear: false, press_enter: false }
    case 'mcp__windows-mcp__Wait-Tool':
      return { duration: 1 }
    case 'mcp__windows-mcp__State-Tool':
      return { use_vision: false }
    case 'mcp__windows-mcp__Scroll-Tool':
      return { direction: 'down', wheel_times: 1, loc: undefined }
    case 'mcp__windows-mcp__Key-Tool':
      return { key: '' }
    case 'mcp__windows-mcp__Shortcut-Tool':
      return { shortcut: [] }
    case 'mcp__windows-mcp__Move-Tool':
      return { to_loc: [0, 0] }
    case 'mcp__windows-mcp__Drag-Tool':
      return { from_loc: [0, 0], to_loc: [0, 0] }
    case 'mcp__windows-mcp__Resize-Tool':
      return { size: undefined, loc: undefined }
    case 'mcp__windows-mcp__Switch-Tool':
      return { name: '' }
    case 'mcp__ai__Verification-Tool':
      return { prompt: '', returnType: 'boolean', outputVariable: '' }
    case 'mcp__ai__Action-Tool':
      return { prompt: '' }
    case 'mcp__control__SetVariable-Tool':
      return { name: '', value: '' }
    case 'mcp__control__GetVariable-Tool':
      return { name: '' }
    case 'mcp__control__IfElse-Tool':
      return { condition: '', thenSteps: [], elseSteps: [] }
    case 'mcp__control__ForLoop-Tool':
      return { variableName: 'i', start: 0, end: 10, step: 1, loopSteps: [] }
    case 'mcp__control__WhileLoop-Tool':
      return { condition: '', maxIterations: 100, loopSteps: [] }
    case 'mcp__control__TryCatch-Tool':
      return { trySteps: [], catchSteps: [], errorVariable: 'error' }
    default:
      return {}
  }
}
