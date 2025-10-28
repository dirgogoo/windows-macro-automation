import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Step } from '../../lib/schemas/macro'
import { StepCard } from './StepCard'
import { IfElseStepCard } from './IfElseStepCard'
import { ForLoopStepCard } from './ForLoopStepCard'
import { WhileLoopStepCard } from './WhileLoopStepCard'
import { TryCatchStepCard } from './TryCatchStepCard'

type NestedBranch = 'then' | 'else' | 'try' | 'catch' | 'loop' | 'while-loop'

interface StepListProps {
  steps: (Step & { id: string })[]
  onReorder?: (newSteps: (Step & { id: string })[]) => void
  onEditStep: (step: Step & { id: string }) => void
  onDuplicateStep: (step: Step & { id: string }) => void
  onDeleteStep: (stepId: string) => void
  onEditNestedStep?: (stepId: string, nestedStep: Step & { id: string }, branch: NestedBranch) => void
  onDuplicateNestedStep?: (stepId: string, nestedStep: Step & { id: string }, branch: NestedBranch) => void
  onDeleteNestedStep?: (stepId: string, nestedStepId: string, branch: NestedBranch) => void
}

function SortableStepCard({
  step,
  index,
  onEdit,
  onDuplicate,
  onDelete,
  onEditNestedStep,
  onDuplicateNestedStep,
  onDeleteNestedStep
}: {
  step: Step & { id: string }
  index: number
  onEdit: () => void
  onDuplicate: () => void
  onDelete: () => void
  onEditNestedStep?: (nestedStep: Step & { id: string }, branch: NestedBranch) => void
  onDuplicateNestedStep?: (nestedStep: Step & { id: string }, branch: NestedBranch) => void
  onDeleteNestedStep?: (nestedStepId: string, branch: NestedBranch) => void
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

  // Check if this is an If/Else step
  if (step.tool === 'mcp__control__IfElse-Tool') {
    return (
      <div ref={setNodeRef} style={style} {...attributes}>
        <IfElseStepCard
          step={step}
          index={index}
          onEdit={onEdit}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
          isDragging={isDragging}
          dragHandleProps={listeners}
          onEditNestedStep={onEditNestedStep || (() => {})}
          onDuplicateNestedStep={onDuplicateNestedStep || (() => {})}
          onDeleteNestedStep={onDeleteNestedStep || (() => {})}
        />
      </div>
    )
  }

  // Check if this is a For Loop step
  if (step.tool === 'mcp__control__ForLoop-Tool') {
    return (
      <div ref={setNodeRef} style={style} {...attributes}>
        <ForLoopStepCard
          step={step}
          index={index}
          onEdit={onEdit}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
          isDragging={isDragging}
          dragHandleProps={listeners}
          onEditNestedStep={(s) => onEditNestedStep?.(s, 'loop')}
          onDuplicateNestedStep={(s) => onDuplicateNestedStep?.(s, 'loop')}
          onDeleteNestedStep={(id) => onDeleteNestedStep?.(id, 'loop')}
        />
      </div>
    )
  }

  // Check if this is a While Loop step
  if (step.tool === 'mcp__control__WhileLoop-Tool') {
    return (
      <div ref={setNodeRef} style={style} {...attributes}>
        <WhileLoopStepCard
          step={step}
          index={index}
          onEdit={onEdit}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
          isDragging={isDragging}
          dragHandleProps={listeners}
          onEditNestedStep={(s) => onEditNestedStep?.(s, 'while-loop')}
          onDuplicateNestedStep={(s) => onDuplicateNestedStep?.(s, 'while-loop')}
          onDeleteNestedStep={(id) => onDeleteNestedStep?.(id, 'while-loop')}
        />
      </div>
    )
  }

  // Check if this is a Try/Catch step
  if (step.tool === 'mcp__control__TryCatch-Tool') {
    return (
      <div ref={setNodeRef} style={style} {...attributes}>
        <TryCatchStepCard
          step={step}
          index={index}
          onEdit={onEdit}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
          isDragging={isDragging}
          dragHandleProps={listeners}
          onEditNestedStep={onEditNestedStep || (() => {})}
          onDuplicateNestedStep={onDuplicateNestedStep || (() => {})}
          onDeleteNestedStep={onDeleteNestedStep || (() => {})}
        />
      </div>
    )
  }

  return (
    <div ref={setNodeRef} style={style} {...attributes}>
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

export function StepList({
  steps,
  onEditStep,
  onDuplicateStep,
  onDeleteStep,
  onEditNestedStep,
  onDuplicateNestedStep,
  onDeleteNestedStep
}: StepListProps) {
  if (steps.length === 0) {
    return (
      <div className="border-2 border-dashed border-border rounded-lg p-12 text-center">
        <p className="text-muted-foreground">
          Nenhum step adicionado. Clique em "Adicionar Step" abaixo para começar.
        </p>
      </div>
    )
  }

  return (
    <SortableContext items={steps.map(s => s.id)} strategy={verticalListSortingStrategy}>
      <div className="space-y-3">
        {steps.map((step, index) => (
          <SortableStepCard
            key={step.id}
            step={step}
            index={index}
            onEdit={() => onEditStep(step)}
            onDuplicate={() => onDuplicateStep(step)}
            onDelete={() => onDeleteStep(step.id)}
            onEditNestedStep={onEditNestedStep ? (nestedStep, branch) => onEditNestedStep(step.id, nestedStep, branch) : undefined}
            onDuplicateNestedStep={onDuplicateNestedStep ? (nestedStep, branch) => onDuplicateNestedStep(step.id, nestedStep, branch) : undefined}
            onDeleteNestedStep={onDeleteNestedStep ? (nestedStepId, branch) => onDeleteNestedStep(step.id, nestedStepId, branch) : undefined}
          />
        ))}
      </div>
    </SortableContext>
  )
}
