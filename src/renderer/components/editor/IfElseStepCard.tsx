import { useState } from 'react'
import { Edit, Copy, Trash2, GripVertical, ChevronDown, ChevronRight } from 'lucide-react'
import { Step, getStepTypeInfo } from '../../lib/schemas/macro'
import {
  useDroppable
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { StepCard } from './StepCard'

interface IfElseStepCardProps {
  step: Step & { id: string }
  index: number
  onEdit: () => void
  onDuplicate: () => void
  onDelete: () => void
  isDragging?: boolean
  dragHandleProps?: any
  onEditNestedStep: (step: Step & { id: string }, branch: 'then' | 'else') => void
  onDuplicateNestedStep: (step: Step & { id: string }, branch: 'then' | 'else') => void
  onDeleteNestedStep: (stepId: string, branch: 'then' | 'else') => void
}

function SortableNestedStepCard({
  step,
  index,
  onEdit,
  onDuplicate,
  onDelete,
  isNested
}: {
  step: Step & { id: string }
  index: number
  onEdit: () => void
  onDuplicate: () => void
  onDelete: () => void
  isNested?: boolean
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: step.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  }

  return (
    <div ref={setNodeRef} style={style} {...attributes} className={isNested ? 'ml-4' : ''}>
      <StepCard
        step={step}
        index={index}
        onEdit={onEdit}
        onDuplicate={onDuplicate}
        onDelete={onDelete}
        isDragging={isDragging}
        dragHandleProps={listeners}
      />
    </div>
  )
}

export function IfElseStepCard({
  step,
  index,
  onEdit,
  onDuplicate,
  onDelete,
  isDragging,
  dragHandleProps,
  onEditNestedStep,
  onDuplicateNestedStep,
  onDeleteNestedStep
}: IfElseStepCardProps) {
  const [isExpanded, setIsExpanded] = useState(true)

  const params = step.params as any
  const condition = params.condition || 'empty'
  const thenSteps = (params.thenSteps || []) as (Step & { id: string })[]
  const elseSteps = (params.elseSteps || []) as (Step & { id: string })[]

  // Droppable zones for Then and Else
  const { setNodeRef: setThenRef, isOver: isThenOver } = useDroppable({
    id: `then-${step.id}`,
    data: { type: 'then-branch', stepId: step.id }
  })

  const { setNodeRef: setElseRef, isOver: isElseOver } = useDroppable({
    id: `else-${step.id}`,
    data: { type: 'else-branch', stepId: step.id }
  })

  return (
    <div
      className={`group border-2 border-primary/40 rounded-lg transition-all ${
        isDragging ? 'opacity-50 scale-95' : 'hover:border-primary/60'
      }`}
    >
      {/* Header */}
      <div className="flex items-start gap-3 p-4 bg-primary/5">
        {/* Drag Handle */}
        <div
          {...dragHandleProps}
          className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground transition-colors mt-1"
        >
          <GripVertical className="w-5 h-5" />
        </div>

        {/* Step Number & Icon */}
        <div className="flex flex-col items-center gap-1 min-w-[2.5rem]">
          <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center text-sm font-medium">
            {index + 1}
          </div>
          <span className="text-2xl">🔀</span>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1 hover:bg-secondary rounded transition-colors"
            >
              {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
            <h4 className="font-medium">If/Else</h4>
          </div>
          <p className="text-sm text-muted-foreground font-mono truncate">
            Condition: {condition}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Then: {thenSteps.length} steps | Else: {elseSteps.length} steps
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={onEdit}
            className="p-2 rounded-md hover:bg-secondary transition-colors"
            title="Edit condition"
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

      {/* Nested Steps */}
      {isExpanded && (
        <div className="p-4 space-y-4 bg-secondary/5">
          {/* Then Branch */}
          <div
            ref={setThenRef}
            className={`border border-green-500/30 rounded-lg transition-all ${
              isThenOver ? 'bg-green-500/20 border-green-500/60' : 'bg-green-500/5'
            }`}
          >
            <div className="flex items-center justify-between p-3 border-b border-green-500/30">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-green-600 dark:text-green-400">✓ THEN</span>
                <span className="text-xs text-muted-foreground">({thenSteps.length} steps)</span>
              </div>
              <span className="text-xs text-muted-foreground italic">Drag steps here</span>
            </div>
            <div className="p-3 min-h-[100px]">
              {thenSteps.length === 0 ? (
                <div className="border-2 border-dashed border-green-500/30 rounded-lg p-8 text-center">
                  <p className="text-sm text-muted-foreground">
                    {isThenOver ? '📦 Drop step here' : 'Drag steps here'}
                  </p>
                </div>
              ) : (
                <SortableContext items={thenSteps.map(s => s.id)} strategy={verticalListSortingStrategy}>
                  <div className="space-y-2">
                    {thenSteps.map((nestedStep, idx) => (
                      <SortableNestedStepCard
                        key={nestedStep.id}
                        step={nestedStep}
                        index={idx}
                        onEdit={() => onEditNestedStep(nestedStep, 'then')}
                        onDuplicate={() => onDuplicateNestedStep(nestedStep, 'then')}
                        onDelete={() => onDeleteNestedStep(nestedStep.id, 'then')}
                        isNested
                      />
                    ))}
                  </div>
                </SortableContext>
              )}
            </div>
          </div>

          {/* Else Branch */}
          <div
            ref={setElseRef}
            className={`border border-red-500/30 rounded-lg transition-all ${
              isElseOver ? 'bg-red-500/20 border-red-500/60' : 'bg-red-500/5'
            }`}
          >
            <div className="flex items-center justify-between p-3 border-b border-red-500/30">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-red-600 dark:text-red-400">✗ ELSE</span>
                <span className="text-xs text-muted-foreground">({elseSteps.length} steps)</span>
              </div>
              <span className="text-xs text-muted-foreground italic">Drag steps here</span>
            </div>
            <div className="p-3 min-h-[100px]">
              {elseSteps.length === 0 ? (
                <div className="border-2 border-dashed border-red-500/30 rounded-lg p-8 text-center">
                  <p className="text-sm text-muted-foreground">
                    {isElseOver ? '📦 Drop step here' : 'Drag steps here'}
                  </p>
                </div>
              ) : (
                <SortableContext items={elseSteps.map(s => s.id)} strategy={verticalListSortingStrategy}>
                  <div className="space-y-2">
                    {elseSteps.map((nestedStep, idx) => (
                      <SortableNestedStepCard
                        key={nestedStep.id}
                        step={nestedStep}
                        index={idx}
                        onEdit={() => onEditNestedStep(nestedStep, 'else')}
                        onDuplicate={() => onDuplicateNestedStep(nestedStep, 'else')}
                        onDelete={() => onDeleteNestedStep(nestedStep.id, 'else')}
                        isNested
                      />
                    ))}
                  </div>
                </SortableContext>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
