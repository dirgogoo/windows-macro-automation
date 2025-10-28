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

interface TryCatchStepCardProps {
  step: Step & { id: string }
  index: number
  onEdit: () => void
  onDuplicate: () => void
  onDelete: () => void
  isDragging?: boolean
  dragHandleProps?: any
  onEditNestedStep: (step: Step & { id: string }, branch: 'try' | 'catch') => void
  onDuplicateNestedStep: (step: Step & { id: string }, branch: 'try' | 'catch') => void
  onDeleteNestedStep: (stepId: string, branch: 'try' | 'catch') => void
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

export function TryCatchStepCard({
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
}: TryCatchStepCardProps) {
  const [isExpanded, setIsExpanded] = useState(true)

  const params = step.params as any
  const errorVariable = params.errorVariable || 'error'
  const trySteps = (params.trySteps || []) as (Step & { id: string })[]
  const catchSteps = (params.catchSteps || []) as (Step & { id: string })[]

  // Droppable zones for Try and Catch
  const { setNodeRef: setTryRef, isOver: isTryOver } = useDroppable({
    id: `try-${step.id}`,
    data: { type: 'try-branch', stepId: step.id }
  })

  const { setNodeRef: setCatchRef, isOver: isCatchOver } = useDroppable({
    id: `catch-${step.id}`,
    data: { type: 'catch-branch', stepId: step.id }
  })

  return (
    <div
      className={`group border-2 border-amber-500/40 rounded-lg transition-all ${
        isDragging ? 'opacity-50 scale-95' : 'hover:border-amber-500/60'
      }`}
    >
      {/* Header */}
      <div className="flex items-start gap-3 p-4 bg-amber-500/5">
        {/* Drag Handle */}
        <div
          {...dragHandleProps}
          className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground transition-colors mt-1"
        >
          <GripVertical className="w-5 h-5" />
        </div>

        {/* Step Number & Icon */}
        <div className="flex flex-col items-center gap-1 min-w-[2.5rem]">
          <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-600 flex items-center justify-center text-sm font-medium">
            {index + 1}
          </div>
          <span className="text-2xl">🛡️</span>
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
            <h4 className="font-medium">Try/Catch</h4>
          </div>
          <p className="text-sm text-muted-foreground font-mono truncate">
            Error → ${errorVariable}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Try: {trySteps.length} steps | Catch: {catchSteps.length} steps
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={onEdit}
            className="p-2 rounded-md hover:bg-secondary transition-colors"
            title="Edit error variable"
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
          {/* Try Branch */}
          <div
            ref={setTryRef}
            className={`border border-green-500/30 rounded-lg transition-all ${
              isTryOver ? 'bg-green-500/20 border-green-500/60' : 'bg-green-500/5'
            }`}
          >
            <div className="flex items-center justify-between p-3 border-b border-green-500/30">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-green-600 dark:text-green-400">✓ TRY</span>
                <span className="text-xs text-muted-foreground">({trySteps.length} steps)</span>
              </div>
              <span className="text-xs text-muted-foreground italic">Drag steps here</span>
            </div>
            <div className="p-3 min-h-[100px]">
              {trySteps.length === 0 ? (
                <div className="border-2 border-dashed border-green-500/30 rounded-lg p-8 text-center">
                  <p className="text-sm text-muted-foreground">
                    {isTryOver ? '📦 Drop step here' : 'Drag steps here'}
                  </p>
                </div>
              ) : (
                <SortableContext items={trySteps.map(s => s.id)} strategy={verticalListSortingStrategy}>
                  <div className="space-y-2">
                    {trySteps.map((nestedStep, idx) => (
                      <SortableNestedStepCard
                        key={nestedStep.id}
                        step={nestedStep}
                        index={idx}
                        onEdit={() => onEditNestedStep(nestedStep, 'try')}
                        onDuplicate={() => onDuplicateNestedStep(nestedStep, 'try')}
                        onDelete={() => onDeleteNestedStep(nestedStep.id, 'try')}
                        isNested
                      />
                    ))}
                  </div>
                </SortableContext>
              )}
            </div>
          </div>

          {/* Catch Branch */}
          <div
            ref={setCatchRef}
            className={`border border-red-500/30 rounded-lg transition-all ${
              isCatchOver ? 'bg-red-500/20 border-red-500/60' : 'bg-red-500/5'
            }`}
          >
            <div className="flex items-center justify-between p-3 border-b border-red-500/30">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-red-600 dark:text-red-400">⚠️ CATCH</span>
                <span className="text-xs text-muted-foreground">({catchSteps.length} steps)</span>
              </div>
              <span className="text-xs text-muted-foreground italic">Drag steps here</span>
            </div>
            <div className="p-3 min-h-[100px]">
              {catchSteps.length === 0 ? (
                <div className="border-2 border-dashed border-red-500/30 rounded-lg p-8 text-center">
                  <p className="text-sm text-muted-foreground">
                    {isCatchOver ? '📦 Drop step here' : 'Drag steps here'}
                  </p>
                </div>
              ) : (
                <SortableContext items={catchSteps.map(s => s.id)} strategy={verticalListSortingStrategy}>
                  <div className="space-y-2">
                    {catchSteps.map((nestedStep, idx) => (
                      <SortableNestedStepCard
                        key={nestedStep.id}
                        step={nestedStep}
                        index={idx}
                        onEdit={() => onEditNestedStep(nestedStep, 'catch')}
                        onDuplicate={() => onDuplicateNestedStep(nestedStep, 'catch')}
                        onDelete={() => onDeleteNestedStep(nestedStep.id, 'catch')}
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
