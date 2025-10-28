import { useState, useEffect } from 'react'
import { ArrowLeft, Save, Eye, EyeOff } from 'lucide-react'
import { Macro, Step, VariableDeclaration, createDefaultStepParams, normalizeToolName } from '../lib/schemas/macro'
import { MacroHeader } from '../components/editor/MacroHeader'
import { StepList } from '../components/editor/StepList'
import { AddStepMenu } from '../components/editor/AddStepMenu'
import { StepFormModal } from '../components/editor/StepFormModal'
import { TemplateGallery } from '../components/editor/TemplateGallery'
import { VariablesPanel } from '../components/editor/VariablesPanel'
import { StepCard } from '../components/editor/StepCard'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  useDroppable
} from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'

interface MacroEditorProps {
  editingMacro: Macro | null
  onBack: () => void
}

// Droppable wrapper for main list
function MainListDroppable({ children, steps }: { children: React.ReactNode; steps: any[] }) {
  const { setNodeRef, isOver } = useDroppable({
    id: 'main-list',
    data: { type: 'main-list' }
  })

  return (
    <div
      ref={setNodeRef}
      className={`transition-all rounded-lg min-h-[100px] ${
        isOver ? 'ring-4 ring-blue-500/60 bg-blue-500/10' : ''
      }`}
    >
      {children}
      {isOver && steps.length > 0 && (
        <div className="border-2 border-dashed border-blue-500/50 rounded-lg p-8 mt-3 text-center bg-blue-500/5">
          <p className="text-sm text-blue-600 dark:text-blue-400 font-medium">
            📦 Solte aqui para mover para a lista principal
          </p>
        </div>
      )}
    </div>
  )
}

export function MacroEditor({ editingMacro, onBack }: MacroEditorProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [variables, setVariables] = useState<VariableDeclaration[]>([])
  const [steps, setSteps] = useState<(Step & { id: string })[]>([])
  const [showTemplates, setShowTemplates] = useState(false)
  const [editingStep, setEditingStep] = useState<(Step & { id: string }) | null>(null)
  const [showJsonPreview, setShowJsonPreview] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [activeId, setActiveId] = useState<string | null>(null)

  // Helper to ensure all steps have IDs (including nested)
  const ensureStepIds = (step: Step, index: number): Step & { id: string } => {
    const stepWithId = {
      ...step,
      tool: normalizeToolName(step.tool),
      id: (step as any).id || `step-${index}-${Date.now()}`
    } as Step & { id: string }

    // If this is an If/Else step, ensure nested steps have IDs
    if (step.tool === 'mcp__control__IfElse-Tool') {
      const params = step.params as any
      return {
        ...stepWithId,
        params: {
          ...params,
          thenSteps: (params.thenSteps || []).map((ns: Step, i: number) => ensureStepIds(ns, i)),
          elseSteps: (params.elseSteps || []).map((ns: Step, i: number) => ensureStepIds(ns, i))
        }
      }
    }

    // For Loop - ensure nested steps have IDs
    if (step.tool === 'mcp__control__ForLoop-Tool') {
      const params = step.params as any
      return {
        ...stepWithId,
        params: {
          ...params,
          loopSteps: (params.loopSteps || []).map((ns: Step, i: number) => ensureStepIds(ns, i))
        }
      }
    }

    // While Loop - ensure nested steps have IDs
    if (step.tool === 'mcp__control__WhileLoop-Tool') {
      const params = step.params as any
      return {
        ...stepWithId,
        params: {
          ...params,
          loopSteps: (params.loopSteps || []).map((ns: Step, i: number) => ensureStepIds(ns, i))
        }
      }
    }

    // Try/Catch - ensure nested steps have IDs
    if (step.tool === 'mcp__control__TryCatch-Tool') {
      const params = step.params as any
      return {
        ...stepWithId,
        params: {
          ...params,
          trySteps: (params.trySteps || []).map((ns: Step, i: number) => ensureStepIds(ns, i)),
          catchSteps: (params.catchSteps || []).map((ns: Step, i: number) => ensureStepIds(ns, i))
        }
      }
    }

    return stepWithId
  }

  // Load existing macro for editing
  useEffect(() => {
    if (editingMacro) {
      setName(editingMacro.name)
      setDescription(editingMacro.description || '')
      setTags(editingMacro.tags || [])
      setVariables(editingMacro.variables || [])
      setSteps(editingMacro.steps.map((step, i) => ensureStepIds(step, i)))
    } else {
      // Reset for new macro
      setName('')
      setDescription('')
      setTags([])
      setVariables([])
      setSteps([])
    }
  }, [editingMacro])

  const handleSelectTemplate = (template: Omit<Macro, 'id' | 'created_at' | 'updated_at' | 'last_run'>) => {
    setName(template.name)
    setDescription(template.description || '')
    setTags(template.tags || [])
    setVariables(template.variables || [])
    setSteps(template.steps.map((step, i) => ensureStepIds(step, i)))
  }

  const handleAddStep = (tool: string) => {
    const newStep = {
      id: `step-${Date.now()}`,
      tool,
      params: createDefaultStepParams(tool)
    } as Step & { id: string }

    setSteps([...steps, newStep])
    setEditingStep(newStep)
  }

  const handleEditStep = (step: Step & { id: string }) => {
    setEditingStep(step)
  }

  const handleSaveStep = (updatedStep: Step & { id: string }) => {
    // Check if this is a nested step
    const isNested = steps.some(s => {
      if (s.tool === 'mcp__control__IfElse-Tool') {
        const params = s.params as any
        const thenSteps = params.thenSteps || []
        const elseSteps = params.elseSteps || []
        return thenSteps.some((ns: Step & { id: string }) => ns.id === updatedStep.id) ||
               elseSteps.some((ns: Step & { id: string }) => ns.id === updatedStep.id)
      }
      if (s.tool === 'mcp__control__ForLoop-Tool' || s.tool === 'mcp__control__WhileLoop-Tool') {
        const params = s.params as any
        const loopSteps = params.loopSteps || []
        return loopSteps.some((ns: Step & { id: string }) => ns.id === updatedStep.id)
      }
      if (s.tool === 'mcp__control__TryCatch-Tool') {
        const params = s.params as any
        const trySteps = params.trySteps || []
        const catchSteps = params.catchSteps || []
        return trySteps.some((ns: Step & { id: string }) => ns.id === updatedStep.id) ||
               catchSteps.some((ns: Step & { id: string }) => ns.id === updatedStep.id)
      }
      return false
    })

    if (isNested) {
      handleSaveNestedStep(updatedStep)
    } else {
      setSteps(steps.map(s => s.id === updatedStep.id ? updatedStep : s))
      setEditingStep(null)
    }
  }

  const handleDuplicateStep = (step: Step & { id: string }) => {
    const duplicated = {
      ...step,
      id: `step-${Date.now()}`
    }
    const index = steps.findIndex(s => s.id === step.id)
    const newSteps = [...steps]
    newSteps.splice(index + 1, 0, duplicated)
    setSteps(newSteps)
  }

  const handleDeleteStep = (stepId: string) => {
    setSteps(steps.filter(s => s.id !== stepId))
  }



  const handleEditNestedStep = (stepId: string, nestedStep: Step & { id: string }, branch: 'then' | 'else' | 'try' | 'catch' | 'loop' | 'while-loop') => {
    setEditingStep(nestedStep)
  }

  const handleSaveNestedStep = (updatedStep: Step & { id: string }) => {
    setSteps(steps.map(s => {
      if (s.tool === 'mcp__control__IfElse-Tool') {
        const params = s.params as any
        return {
          ...s,
          params: {
            ...params,
            thenSteps: (params.thenSteps || []).map((ns: Step & { id: string }) =>
              ns.id === updatedStep.id ? updatedStep : ns
            ),
            elseSteps: (params.elseSteps || []).map((ns: Step & { id: string }) =>
              ns.id === updatedStep.id ? updatedStep : ns
            )
          }
        }
      }
      if (s.tool === 'mcp__control__ForLoop-Tool' || s.tool === 'mcp__control__WhileLoop-Tool') {
        const params = s.params as any
        return {
          ...s,
          params: {
            ...params,
            loopSteps: (params.loopSteps || []).map((ns: Step & { id: string }) =>
              ns.id === updatedStep.id ? updatedStep : ns
            )
          }
        }
      }
      if (s.tool === 'mcp__control__TryCatch-Tool') {
        const params = s.params as any
        return {
          ...s,
          params: {
            ...params,
            trySteps: (params.trySteps || []).map((ns: Step & { id: string }) =>
              ns.id === updatedStep.id ? updatedStep : ns
            ),
            catchSteps: (params.catchSteps || []).map((ns: Step & { id: string }) =>
              ns.id === updatedStep.id ? updatedStep : ns
            )
          }
        }
      }
      return s
    }))
    setEditingStep(null)
  }

  const handleDuplicateNestedStep = (stepId: string, nestedStep: Step & { id: string }, branch: 'then' | 'else' | 'try' | 'catch' | 'loop' | 'while-loop') => {
    const duplicated = {
      ...nestedStep,
      id: `nested-${Date.now()}`
    }

    setSteps(steps.map(s => {
      if (s.id !== stepId) return s

      // If/Else
      if (s.tool === 'mcp__control__IfElse-Tool') {
        const params = s.params as any
        const stepsArray = branch === 'then' ? params.thenSteps || [] : params.elseSteps || []
        const index = stepsArray.findIndex((ns: Step & { id: string }) => ns.id === nestedStep.id)
        const newArray = [...stepsArray]
        newArray.splice(index + 1, 0, duplicated)

        return {
          ...s,
          params: {
            ...params,
            [branch === 'then' ? 'thenSteps' : 'elseSteps']: newArray
          }
        }
      }

      // For Loop / While Loop
      if (s.tool === 'mcp__control__ForLoop-Tool' || s.tool === 'mcp__control__WhileLoop-Tool') {
        const params = s.params as any
        const loopSteps = params.loopSteps || []
        const index = loopSteps.findIndex((ns: Step & { id: string }) => ns.id === nestedStep.id)
        const newArray = [...loopSteps]
        newArray.splice(index + 1, 0, duplicated)

        return {
          ...s,
          params: {
            ...params,
            loopSteps: newArray
          }
        }
      }

      // Try/Catch
      if (s.tool === 'mcp__control__TryCatch-Tool') {
        const params = s.params as any
        const stepsArray = branch === 'try' ? params.trySteps || [] : params.catchSteps || []
        const index = stepsArray.findIndex((ns: Step & { id: string }) => ns.id === nestedStep.id)
        const newArray = [...stepsArray]
        newArray.splice(index + 1, 0, duplicated)

        return {
          ...s,
          params: {
            ...params,
            [branch === 'try' ? 'trySteps' : 'catchSteps']: newArray
          }
        }
      }

      return s
    }))
  }

  const handleDeleteNestedStep = (stepId: string, nestedStepId: string, branch: 'then' | 'else' | 'try' | 'catch' | 'loop' | 'while-loop') => {
    setSteps(steps.map(s => {
      if (s.id !== stepId) return s

      // If/Else
      if (s.tool === 'mcp__control__IfElse-Tool') {
        const params = s.params as any
        return {
          ...s,
          params: {
            ...params,
            [branch === 'then' ? 'thenSteps' : 'elseSteps']: (
              branch === 'then' ? params.thenSteps || [] : params.elseSteps || []
            ).filter((ns: Step & { id: string }) => ns.id !== nestedStepId)
          }
        }
      }

      // For Loop / While Loop
      if (s.tool === 'mcp__control__ForLoop-Tool' || s.tool === 'mcp__control__WhileLoop-Tool') {
        const params = s.params as any
        return {
          ...s,
          params: {
            ...params,
            loopSteps: (params.loopSteps || []).filter((ns: Step & { id: string }) => ns.id !== nestedStepId)
          }
        }
      }

      // Try/Catch
      if (s.tool === 'mcp__control__TryCatch-Tool') {
        const params = s.params as any
        return {
          ...s,
          params: {
            ...params,
            [branch === 'try' ? 'trySteps' : 'catchSteps']: (
              branch === 'try' ? params.trySteps || [] : params.catchSteps || []
            ).filter((ns: Step & { id: string }) => ns.id !== nestedStepId)
          }
        }
      }

      return s
    }))
  }

  // Drag & Drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor)
  )

  // Handle drag start
  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string)
  }

  // Get the currently dragged step (for DragOverlay)
  const getActiveStep = (): (Step & { id: string }) | null => {
    if (!activeId) return null

    // Check main list
    let step = steps.find(s => s.id === activeId)
    if (step) return step

    // Check nested steps
    for (const s of steps) {
      if (s.tool === 'mcp__control__IfElse-Tool') {
        const params = s.params as any
        const thenSteps = params.thenSteps || []
        const elseSteps = params.elseSteps || []

        const inThen = thenSteps.find((ns: Step & { id: string }) => ns.id === activeId)
        if (inThen) return inThen

        const inElse = elseSteps.find((ns: Step & { id: string }) => ns.id === activeId)
        if (inElse) return inElse
      } else if (s.tool === 'mcp__control__ForLoop-Tool' || s.tool === 'mcp__control__WhileLoop-Tool') {
        const params = s.params as any
        const loopSteps = params.loopSteps || []

        const inLoop = loopSteps.find((ns: Step & { id: string }) => ns.id === activeId)
        if (inLoop) return inLoop
      } else if (s.tool === 'mcp__control__TryCatch-Tool') {
        const params = s.params as any
        const trySteps = params.trySteps || []
        const catchSteps = params.catchSteps || []

        const inTry = trySteps.find((ns: Step & { id: string }) => ns.id === activeId)
        if (inTry) return inTry

        const inCatch = catchSteps.find((ns: Step & { id: string }) => ns.id === activeId)
        if (inCatch) return inCatch
      }
    }

    return null
  }

  // Handle drag end for cross-context dragging
  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null)
    const { active, over } = event

    if (!over) return

    const activeId = active.id as string
    const overId = over.id as string

    // Find the dragged step (could be in main list or nested)
    let draggedStep: (Step & { id: string }) | null = null
    let sourceLocation: { type: 'main' | 'then' | 'else' | 'try' | 'catch' | 'loop' | 'while-loop'; parentId?: string } = { type: 'main' }

    // Check main list
    draggedStep = steps.find(s => s.id === activeId) || null
    if (!draggedStep) {
      // Check nested steps
      for (const step of steps) {
        if (step.tool === 'mcp__control__IfElse-Tool') {
          const params = step.params as any
          const thenSteps = params.thenSteps || []
          const elseSteps = params.elseSteps || []

          const inThen = thenSteps.find((s: Step & { id: string }) => s.id === activeId)
          if (inThen) {
            draggedStep = inThen
            sourceLocation = { type: 'then', parentId: step.id }
            break
          }

          const inElse = elseSteps.find((s: Step & { id: string }) => s.id === activeId)
          if (inElse) {
            draggedStep = inElse
            sourceLocation = { type: 'else', parentId: step.id }
            break
          }
        } else if (step.tool === 'mcp__control__ForLoop-Tool') {
          const params = step.params as any
          const loopSteps = params.loopSteps || []
          const inLoop = loopSteps.find((s: Step & { id: string }) => s.id === activeId)
          if (inLoop) {
            draggedStep = inLoop
            sourceLocation = { type: 'loop', parentId: step.id }
            break
          }
        } else if (step.tool === 'mcp__control__WhileLoop-Tool') {
          const params = step.params as any
          const loopSteps = params.loopSteps || []
          const inLoop = loopSteps.find((s: Step & { id: string }) => s.id === activeId)
          if (inLoop) {
            draggedStep = inLoop
            sourceLocation = { type: 'while-loop', parentId: step.id }
            break
          }
        } else if (step.tool === 'mcp__control__TryCatch-Tool') {
          const params = step.params as any
          const trySteps = params.trySteps || []
          const catchSteps = params.catchSteps || []

          const inTry = trySteps.find((s: Step & { id: string }) => s.id === activeId)
          if (inTry) {
            draggedStep = inTry
            sourceLocation = { type: 'try', parentId: step.id }
            break
          }

          const inCatch = catchSteps.find((s: Step & { id: string }) => s.id === activeId)
          if (inCatch) {
            draggedStep = inCatch
            sourceLocation = { type: 'catch', parentId: step.id }
            break
          }
        }
      }
    }

    if (!draggedStep) return

    // Determine drop target
    const dropData = over.data.current

    // Dropping back to main list
    if (dropData?.type === 'main-list') {
      // Only handle if coming from nested steps
      if (sourceLocation.type !== 'main' && sourceLocation.parentId) {
        // Remove from nested and add to main in ONE state update
        setSteps(steps.map(s => {
          if (s.id === sourceLocation.parentId) {
            const params = s.params as any

            // Handle IfElse
            if (s.tool === 'mcp__control__IfElse-Tool') {
              return {
                ...s,
                params: {
                  ...params,
                  [sourceLocation.type === 'then' ? 'thenSteps' : 'elseSteps']: (
                    sourceLocation.type === 'then' ? params.thenSteps || [] : params.elseSteps || []
                  ).filter((ns: Step & { id: string }) => ns.id !== activeId)
                }
              }
            }

            // Handle ForLoop
            if (s.tool === 'mcp__control__ForLoop-Tool' && sourceLocation.type === 'loop') {
              return {
                ...s,
                params: {
                  ...params,
                  loopSteps: (params.loopSteps || []).filter((ns: Step & { id: string }) => ns.id !== activeId)
                }
              }
            }

            // Handle WhileLoop
            if (s.tool === 'mcp__control__WhileLoop-Tool' && sourceLocation.type === 'while-loop') {
              return {
                ...s,
                params: {
                  ...params,
                  loopSteps: (params.loopSteps || []).filter((ns: Step & { id: string }) => ns.id !== activeId)
                }
              }
            }

            // Handle TryCatch
            if (s.tool === 'mcp__control__TryCatch-Tool') {
              return {
                ...s,
                params: {
                  ...params,
                  [sourceLocation.type === 'try' ? 'trySteps' : 'catchSteps']: (
                    sourceLocation.type === 'try' ? params.trySteps || [] : params.catchSteps || []
                  ).filter((ns: Step & { id: string }) => ns.id !== activeId)
                }
              }
            }
          }
          return s
        }).concat(draggedStep)) // Add to end of main list
      }
      return
    }

    // Dropping into Then branch
    if (dropData?.type === 'then-branch') {
      const targetStepId = dropData.stepId

      // Handle in one state update
      if (sourceLocation.type === 'main') {
        // Remove from main and add to Then
        setSteps(steps.filter(s => s.id !== activeId).map(s => {
          if (s.id === targetStepId && s.tool === 'mcp__control__IfElse-Tool') {
            const params = s.params as any
            return {
              ...s,
              params: {
                ...params,
                thenSteps: [...(params.thenSteps || []), draggedStep]
              }
            }
          }
          return s
        }))
      } else if (sourceLocation.parentId) {
        // Remove from nested and add to Then
        setSteps(steps.map(s => {
          // Remove from source
          if (s.id === sourceLocation.parentId && s.tool === 'mcp__control__IfElse-Tool') {
            const params = s.params as any
            return {
              ...s,
              params: {
                ...params,
                [sourceLocation.type === 'then' ? 'thenSteps' : 'elseSteps']: (
                  sourceLocation.type === 'then' ? params.thenSteps || [] : params.elseSteps || []
                ).filter((ns: Step & { id: string }) => ns.id !== activeId)
              }
            }
          }
          // Add to target Then
          if (s.id === targetStepId && s.tool === 'mcp__control__IfElse-Tool') {
            const params = s.params as any
            return {
              ...s,
              params: {
                ...params,
                thenSteps: [...(params.thenSteps || []), draggedStep]
              }
            }
          }
          return s
        }))
      }
      return
    }

    // Dropping into Else branch
    if (dropData?.type === 'else-branch') {
      const targetStepId = dropData.stepId

      // Handle in one state update
      if (sourceLocation.type === 'main') {
        // Remove from main and add to Else
        setSteps(steps.filter(s => s.id !== activeId).map(s => {
          if (s.id === targetStepId && s.tool === 'mcp__control__IfElse-Tool') {
            const params = s.params as any
            return {
              ...s,
              params: {
                ...params,
                elseSteps: [...(params.elseSteps || []), draggedStep]
              }
            }
          }
          return s
        }))
      } else if (sourceLocation.parentId) {
        // Remove from nested and add to Else
        setSteps(steps.map(s => {
          // Remove from source
          if (s.id === sourceLocation.parentId && s.tool === 'mcp__control__IfElse-Tool') {
            const params = s.params as any
            return {
              ...s,
              params: {
                ...params,
                [sourceLocation.type === 'then' ? 'thenSteps' : 'elseSteps']: (
                  sourceLocation.type === 'then' ? params.thenSteps || [] : params.elseSteps || []
                ).filter((ns: Step & { id: string }) => ns.id !== activeId)
              }
            }
          }
          // Add to target Else
          if (s.id === targetStepId && s.tool === 'mcp__control__IfElse-Tool') {
            const params = s.params as any
            return {
              ...s,
              params: {
                ...params,
                elseSteps: [...(params.elseSteps || []), draggedStep]
              }
            }
          }
          return s
        }))
      }
      return
    }

    // Dropping into For Loop branch
    if (dropData?.type === 'loop-branch') {
      const targetStepId = dropData.stepId

      if (sourceLocation.type === 'main') {
        // Remove from main and add to loop
        setSteps(steps.filter(s => s.id !== activeId).map(s => {
          if (s.id === targetStepId && s.tool === 'mcp__control__ForLoop-Tool') {
            const params = s.params as any
            return {
              ...s,
              params: {
                ...params,
                loopSteps: [...(params.loopSteps || []), draggedStep]
              }
            }
          }
          return s
        }))
      } else if (sourceLocation.parentId) {
        // Remove from nested and add to loop
        setSteps(steps.map(s => {
          // Remove from source
          if (s.id === sourceLocation.parentId) {
            const params = s.params as any
            if (s.tool === 'mcp__control__IfElse-Tool') {
              return {
                ...s,
                params: {
                  ...params,
                  [sourceLocation.type === 'then' ? 'thenSteps' : 'elseSteps']: (
                    sourceLocation.type === 'then' ? params.thenSteps || [] : params.elseSteps || []
                  ).filter((ns: Step & { id: string }) => ns.id !== activeId)
                }
              }
            } else if (s.tool === 'mcp__control__ForLoop-Tool' || s.tool === 'mcp__control__WhileLoop-Tool') {
              return {
                ...s,
                params: {
                  ...params,
                  loopSteps: (params.loopSteps || []).filter((ns: Step & { id: string }) => ns.id !== activeId)
                }
              }
            } else if (s.tool === 'mcp__control__TryCatch-Tool') {
              return {
                ...s,
                params: {
                  ...params,
                  [sourceLocation.type === 'try' ? 'trySteps' : 'catchSteps']: (
                    sourceLocation.type === 'try' ? params.trySteps || [] : params.catchSteps || []
                  ).filter((ns: Step & { id: string }) => ns.id !== activeId)
                }
              }
            }
          }
          // Add to target loop
          if (s.id === targetStepId && s.tool === 'mcp__control__ForLoop-Tool') {
            const params = s.params as any
            return {
              ...s,
              params: {
                ...params,
                loopSteps: [...(params.loopSteps || []), draggedStep]
              }
            }
          }
          return s
        }))
      }
      return
    }

    // Dropping into While Loop branch
    if (dropData?.type === 'while-loop-branch') {
      const targetStepId = dropData.stepId

      if (sourceLocation.type === 'main') {
        setSteps(steps.filter(s => s.id !== activeId).map(s => {
          if (s.id === targetStepId && s.tool === 'mcp__control__WhileLoop-Tool') {
            const params = s.params as any
            return {
              ...s,
              params: {
                ...params,
                loopSteps: [...(params.loopSteps || []), draggedStep]
              }
            }
          }
          return s
        }))
      } else if (sourceLocation.parentId) {
        setSteps(steps.map(s => {
          if (s.id === sourceLocation.parentId) {
            const params = s.params as any
            if (s.tool === 'mcp__control__IfElse-Tool') {
              return {
                ...s,
                params: {
                  ...params,
                  [sourceLocation.type === 'then' ? 'thenSteps' : 'elseSteps']: (
                    sourceLocation.type === 'then' ? params.thenSteps || [] : params.elseSteps || []
                  ).filter((ns: Step & { id: string }) => ns.id !== activeId)
                }
              }
            } else if (s.tool === 'mcp__control__ForLoop-Tool' || s.tool === 'mcp__control__WhileLoop-Tool') {
              return {
                ...s,
                params: {
                  ...params,
                  loopSteps: (params.loopSteps || []).filter((ns: Step & { id: string }) => ns.id !== activeId)
                }
              }
            } else if (s.tool === 'mcp__control__TryCatch-Tool') {
              return {
                ...s,
                params: {
                  ...params,
                  [sourceLocation.type === 'try' ? 'trySteps' : 'catchSteps']: (
                    sourceLocation.type === 'try' ? params.trySteps || [] : params.catchSteps || []
                  ).filter((ns: Step & { id: string }) => ns.id !== activeId)
                }
              }
            }
          }
          if (s.id === targetStepId && s.tool === 'mcp__control__WhileLoop-Tool') {
            const params = s.params as any
            return {
              ...s,
              params: {
                ...params,
                loopSteps: [...(params.loopSteps || []), draggedStep]
              }
            }
          }
          return s
        }))
      }
      return
    }

    // Dropping into Try branch
    if (dropData?.type === 'try-branch') {
      const targetStepId = dropData.stepId

      if (sourceLocation.type === 'main') {
        setSteps(steps.filter(s => s.id !== activeId).map(s => {
          if (s.id === targetStepId && s.tool === 'mcp__control__TryCatch-Tool') {
            const params = s.params as any
            return {
              ...s,
              params: {
                ...params,
                trySteps: [...(params.trySteps || []), draggedStep]
              }
            }
          }
          return s
        }))
      } else if (sourceLocation.parentId) {
        setSteps(steps.map(s => {
          if (s.id === sourceLocation.parentId) {
            const params = s.params as any
            if (s.tool === 'mcp__control__IfElse-Tool') {
              return {
                ...s,
                params: {
                  ...params,
                  [sourceLocation.type === 'then' ? 'thenSteps' : 'elseSteps']: (
                    sourceLocation.type === 'then' ? params.thenSteps || [] : params.elseSteps || []
                  ).filter((ns: Step & { id: string }) => ns.id !== activeId)
                }
              }
            } else if (s.tool === 'mcp__control__ForLoop-Tool' || s.tool === 'mcp__control__WhileLoop-Tool') {
              return {
                ...s,
                params: {
                  ...params,
                  loopSteps: (params.loopSteps || []).filter((ns: Step & { id: string }) => ns.id !== activeId)
                }
              }
            } else if (s.tool === 'mcp__control__TryCatch-Tool') {
              return {
                ...s,
                params: {
                  ...params,
                  [sourceLocation.type === 'try' ? 'trySteps' : 'catchSteps']: (
                    sourceLocation.type === 'try' ? params.trySteps || [] : params.catchSteps || []
                  ).filter((ns: Step & { id: string }) => ns.id !== activeId)
                }
              }
            }
          }
          if (s.id === targetStepId && s.tool === 'mcp__control__TryCatch-Tool') {
            const params = s.params as any
            return {
              ...s,
              params: {
                ...params,
                trySteps: [...(params.trySteps || []), draggedStep]
              }
            }
          }
          return s
        }))
      }
      return
    }

    // Dropping into Catch branch
    if (dropData?.type === 'catch-branch') {
      const targetStepId = dropData.stepId

      if (sourceLocation.type === 'main') {
        setSteps(steps.filter(s => s.id !== activeId).map(s => {
          if (s.id === targetStepId && s.tool === 'mcp__control__TryCatch-Tool') {
            const params = s.params as any
            return {
              ...s,
              params: {
                ...params,
                catchSteps: [...(params.catchSteps || []), draggedStep]
              }
            }
          }
          return s
        }))
      } else if (sourceLocation.parentId) {
        setSteps(steps.map(s => {
          if (s.id === sourceLocation.parentId) {
            const params = s.params as any
            if (s.tool === 'mcp__control__IfElse-Tool') {
              return {
                ...s,
                params: {
                  ...params,
                  [sourceLocation.type === 'then' ? 'thenSteps' : 'elseSteps']: (
                    sourceLocation.type === 'then' ? params.thenSteps || [] : params.elseSteps || []
                  ).filter((ns: Step & { id: string }) => ns.id !== activeId)
                }
              }
            } else if (s.tool === 'mcp__control__ForLoop-Tool' || s.tool === 'mcp__control__WhileLoop-Tool') {
              return {
                ...s,
                params: {
                  ...params,
                  loopSteps: (params.loopSteps || []).filter((ns: Step & { id: string }) => ns.id !== activeId)
                }
              }
            } else if (s.tool === 'mcp__control__TryCatch-Tool') {
              return {
                ...s,
                params: {
                  ...params,
                  [sourceLocation.type === 'try' ? 'trySteps' : 'catchSteps']: (
                    sourceLocation.type === 'try' ? params.trySteps || [] : params.catchSteps || []
                  ).filter((ns: Step & { id: string }) => ns.id !== activeId)
                }
              }
            }
          }
          if (s.id === targetStepId && s.tool === 'mcp__control__TryCatch-Tool') {
            const params = s.params as any
            return {
              ...s,
              params: {
                ...params,
                catchSteps: [...(params.catchSteps || []), draggedStep]
              }
            }
          }
          return s
        }))
      }
      return
    }

    // Reordering in main list
    if (sourceLocation.type === 'main' && activeId !== overId) {
      const oldIndex = steps.findIndex(s => s.id === activeId)
      const newIndex = steps.findIndex(s => s.id === overId)
      setSteps(arrayMove(steps, oldIndex, newIndex))
      return
    }

    // Reordering within Then branch
    if (sourceLocation.type === 'then' && sourceLocation.parentId) {
      const parentStep = steps.find(s => s.id === sourceLocation.parentId)
      if (parentStep && parentStep.tool === 'mcp__control__IfElse-Tool') {
        const params = parentStep.params as any
        const thenSteps = params.thenSteps || []
        const oldIndex = thenSteps.findIndex((s: Step & { id: string }) => s.id === activeId)
        const newIndex = thenSteps.findIndex((s: Step & { id: string }) => s.id === overId)

        if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
          setSteps(steps.map(s => {
            if (s.id === sourceLocation.parentId) {
              return {
                ...s,
                params: {
                  ...params,
                  thenSteps: arrayMove(thenSteps, oldIndex, newIndex)
                }
              }
            }
            return s
          }))
        }
      }
      return
    }

    // Reordering within Else branch
    if (sourceLocation.type === 'else' && sourceLocation.parentId) {
      const parentStep = steps.find(s => s.id === sourceLocation.parentId)
      if (parentStep && parentStep.tool === 'mcp__control__IfElse-Tool') {
        const params = parentStep.params as any
        const elseSteps = params.elseSteps || []
        const oldIndex = elseSteps.findIndex((s: Step & { id: string }) => s.id === activeId)
        const newIndex = elseSteps.findIndex((s: Step & { id: string }) => s.id === overId)

        if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
          setSteps(steps.map(s => {
            if (s.id === sourceLocation.parentId) {
              return {
                ...s,
                params: {
                  ...params,
                  elseSteps: arrayMove(elseSteps, oldIndex, newIndex)
                }
              }
            }
            return s
          }))
        }
      }
      return
    }
  }

  const validate = () => {
    const newErrors: Record<string, string> = {}

    if (!name.trim() || name.length < 3) {
      newErrors.name = 'Nome deve ter pelo menos 3 caracteres'
    }

    if (steps.length === 0) {
      newErrors.steps = 'Adicione pelo menos 1 step'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = async () => {
    if (!validate()) {
      return
    }

    setIsSaving(true)

    try {
      const macroData = {
        name,
        description,
        tags,
        variables,
        steps: steps.map(({ id, ...step }) => step) // Remove IDs temporários
      }

      if (editingMacro) {
        // Update existing
        await window.electron.updateMacro(editingMacro.id!, macroData)
      } else {
        // Create new
        await window.electron.createMacro(macroData)
      }

      onBack()
    } catch (error) {
      console.error('Error saving macro:', error)
      alert(`Erro ao salvar macro: ${error}`)
    } finally {
      setIsSaving(false)
    }
  }

  const jsonPreview = {
    name,
    description,
    tags,
    variables,
    steps: steps.map(({ id, ...step }) => step)
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="border border-border rounded-lg overflow-hidden">
        {/* Header */}
        <div className="bg-secondary/30 border-b border-border p-6">
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              Voltar
            </button>
            <h1 className="text-2xl font-bold">
              {editingMacro ? 'Editar Macro' : 'Nova Macro'}
            </h1>
            <div className="w-20" /> {/* Spacer for centering */}
          </div>

          <MacroHeader
            name={name}
            description={description}
            tags={tags}
            onNameChange={setName}
            onDescriptionChange={setDescription}
            onTagsChange={setTags}
            onOpenTemplates={() => setShowTemplates(true)}
          />

          {errors.name && (
            <p className="text-sm text-destructive mt-2">{errors.name}</p>
          )}
        </div>

        {/* Steps */}
        <div className="p-6 space-y-4">
          {/* Variables Panel */}
          <VariablesPanel
            variables={variables}
            onChange={setVariables}
          />

          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              Steps ({steps.length})
            </h2>
            <button
              onClick={() => setShowJsonPreview(!showJsonPreview)}
              className="flex items-center gap-2 px-3 py-1.5 text-sm bg-secondary hover:bg-secondary/80 rounded-md transition-colors"
            >
              {showJsonPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {showJsonPreview ? 'Ocultar JSON' : 'Mostrar JSON'}
            </button>
          </div>

          {errors.steps && (
            <p className="text-sm text-destructive">{errors.steps}</p>
          )}

          {showJsonPreview && (
            <div className="border border-border rounded-lg p-4 bg-secondary/20">
              <pre className="text-xs overflow-auto max-h-64">
                {JSON.stringify(jsonPreview, null, 2)}
              </pre>
            </div>
          )}

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <MainListDroppable steps={steps}>
              <StepList
                steps={steps}
                onEditStep={handleEditStep}
                onDuplicateStep={handleDuplicateStep}
                onDeleteStep={handleDeleteStep}
                onEditNestedStep={handleEditNestedStep}
                onDuplicateNestedStep={handleDuplicateNestedStep}
                onDeleteNestedStep={handleDeleteNestedStep}
              />
            </MainListDroppable>

            <DragOverlay>
              {activeId ? (
                <div className="opacity-80">
                  <StepCard
                    step={getActiveStep()!}
                    index={0}
                    onEdit={() => {}}
                    onDuplicate={() => {}}
                    onDelete={() => {}}
                    isDragging={true}
                  />
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>

          <AddStepMenu onSelectType={handleAddStep} />
        </div>

        {/* Footer */}
        <div className="border-t border-border p-4 bg-secondary/30 flex justify-between items-center">
          <p className="text-sm text-muted-foreground">
            {steps.length === 0 ? 'Adicione steps para continuar' : `${steps.length} step${steps.length === 1 ? '' : 's'} configurado${steps.length === 1 ? '' : 's'}`}
          </p>
          <div className="flex gap-2">
            <button
              onClick={onBack}
              className="px-6 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-6 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              {isSaving ? 'Salvando...' : 'Salvar Macro'}
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      <TemplateGallery
        isOpen={showTemplates}
        onClose={() => setShowTemplates(false)}
        onSelectTemplate={handleSelectTemplate}
      />

      <StepFormModal
        isOpen={!!editingStep}
        step={editingStep}
        onClose={() => setEditingStep(null)}
        onSave={handleSaveStep}
      />
    </div>
  )
}
