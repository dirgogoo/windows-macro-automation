import { Edit, Copy, Trash2, GripVertical } from 'lucide-react'
import { Step, getStepTypeInfo } from '../../lib/schemas/macro'

interface StepCardProps {
  step: Step & { id: string }
  index: number
  onEdit: () => void
  onDuplicate: () => void
  onDelete: () => void
  isDragging?: boolean
  dragHandleProps?: any
}

export function StepCard({ step, index, onEdit, onDuplicate, onDelete, isDragging, dragHandleProps }: StepCardProps) {
  const typeInfo = getStepTypeInfo(step.tool)

  // Generate preview text based on step type
  const getPreviewText = () => {
    const params = step.params as any
    const gotoText = params.goto ? ` → Go to #${params.goto}` : ''

    switch (step.tool) {
      case 'mcp__windows-mcp__Launch-Tool':
        const appDisplay = params.customPath || params.name || '(empty)'
        const flags = []
        if (params.maximized) flags.push('📐 Max')
        if (params.closeOnFinish) flags.push('❌ Close')
        const flagText = flags.length > 0 ? ` [${flags.join(', ')}]` : ''
        return `Launch: ${appDisplay}${flagText}${gotoText}`
      case 'mcp__windows-mcp__Click-Tool':
        return `Click at [${params.loc?.[0] || 0}, ${params.loc?.[1] || 0}] (${params.button || 'left'})${gotoText}`
      case 'mcp__windows-mcp__Type-Tool':
        return `Type: "${params.text?.substring(0, 30) || '(empty)'}${params.text?.length > 30 ? '...' : ''}"${gotoText}`
      case 'mcp__windows-mcp__Wait-Tool':
        return `Wait ${params.duration || 0}s${gotoText}`
      case 'mcp__windows-mcp__State-Tool':
        return `Get State ${params.use_vision ? '(with vision)' : ''}${gotoText}`
      case 'mcp__windows-mcp__Scroll-Tool':
        return `Scroll ${params.direction || 'down'} (${params.wheel_times || 1}x)${gotoText}`
      case 'mcp__windows-mcp__Key-Tool':
        return `Press: ${params.key || '(empty)'}${gotoText}`
      case 'mcp__windows-mcp__Shortcut-Tool':
        return `Shortcut: ${params.shortcut?.join('+') || '(empty)'}${gotoText}`
      case 'mcp__windows-mcp__Move-Tool':
        return `Move to [${params.to_loc?.[0] || 0}, ${params.to_loc?.[1] || 0}]${gotoText}`
      case 'mcp__windows-mcp__Drag-Tool':
        return `Drag [${params.from_loc?.[0] || 0}, ${params.from_loc?.[1] || 0}] → [${params.to_loc?.[0] || 0}, ${params.to_loc?.[1] || 0}]${gotoText}`
      case 'mcp__windows-mcp__Resize-Tool':
        return `Resize ${params.size ? `${params.size[0]}x${params.size[1]}` : 'window'}${gotoText}`
      case 'mcp__windows-mcp__Switch-Tool':
        return `Switch to: ${params.name || '(empty)'}${gotoText}`
      case 'mcp__ai__Verification-Tool':
        const outputVarText = params.outputVariable ? ` → ${params.outputVariable}` : ''
        const typeIcon = params.returnType === 'string' ? '📝' : params.returnType === 'number' ? '🔢' : '✓✗'
        return `AI ${typeIcon}: "${params.prompt?.substring(0, 35) || '(empty)'}${params.prompt?.length > 35 ? '...' : ''}"${outputVarText}${gotoText}`
      case 'mcp__ai__Action-Tool':
        return `AI Action: "${params.prompt?.substring(0, 50) || '(empty)'}${params.prompt?.length > 50 ? '...' : ''}${gotoText}"`
      case 'mcp__control__SetVariable-Tool':
        return `Set ${params.name || '(empty)'} = ${JSON.stringify(params.value) || '(empty)'}${gotoText}`
      case 'mcp__control__GetVariable-Tool':
        return `Get ${params.name || '(empty)'}${gotoText}`
      case 'mcp__control__IfElse-Tool':
        const thenCount = params.thenSteps?.length || 0
        const elseCount = params.elseSteps?.length || 0
        return `If (${params.condition || 'empty'}) → Then: ${thenCount} steps${elseCount > 0 ? ` | Else: ${elseCount} steps` : ''}${gotoText}`
      default:
        return 'Unknown step'
    }
  }

  return (
    <div
      className={`group border border-border rounded-lg p-4 transition-all ${
        isDragging ? 'opacity-50 scale-95' : 'hover:bg-secondary/30'
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Drag Handle */}
        <div
          {...dragHandleProps}
          className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground transition-colors mt-1"
        >
          <GripVertical className="w-5 h-5" />
        </div>

        {/* Step Number & Icon */}
        <div className="flex flex-col items-center gap-1 min-w-[2.5rem]">
          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-medium">
            {index + 1}
          </div>
          <span className="text-2xl">{typeInfo.icon}</span>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <h4 className="font-medium mb-1">{typeInfo.label}</h4>
          <p className="text-sm text-muted-foreground truncate">{getPreviewText()}</p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={onEdit}
            className="p-2 rounded-md hover:bg-secondary transition-colors"
            title="Edit step"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={onDuplicate}
            className="p-2 rounded-md hover:bg-secondary transition-colors"
            title="Duplicate step"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            onClick={onDelete}
            className="p-2 rounded-md hover:bg-destructive/20 text-destructive transition-colors"
            title="Delete step"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
