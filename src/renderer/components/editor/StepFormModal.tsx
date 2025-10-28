import { X } from 'lucide-react'
import { useState, useEffect } from 'react'
import { Step, getStepTypeInfo, normalizeToolName } from '../../lib/schemas/macro'
import { PositionPicker } from './PositionPicker'

interface StepFormModalProps {
  isOpen: boolean
  step: (Step & { id: string }) | null
  onClose: () => void
  onSave: (step: Step & { id: string }) => void
}

export function StepFormModal({ isOpen, step, onClose, onSave }: StepFormModalProps) {
  const [formData, setFormData] = useState<any>({})
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (step) {
      setFormData({ ...step.params })
      setErrors({})
    }
  }, [step])

  if (!isOpen || !step) return null

  const typeInfo = getStepTypeInfo(step.tool)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const newErrors: Record<string, string> = {}

    // Validate based on step type (normalize tool name)
    const normalizedTool = normalizeToolName(step.tool)
    switch (normalizedTool) {
      case 'mcp__windows-mcp__Launch-Tool':
      case 'mcp__windows-mcp__Switch-Tool':
        if (!formData.name?.trim()) newErrors.name = 'Name is required'
        break
      case 'mcp__windows-mcp__Click-Tool':
      case 'mcp__windows-mcp__Move-Tool':
        if (!formData.loc || formData.loc.length !== 2) newErrors.loc = 'Valid coordinates required'
        break
      case 'mcp__windows-mcp__Type-Tool':
        if (!formData.loc || formData.loc.length !== 2) newErrors.loc = 'Valid coordinates required'
        if (!formData.text?.trim()) newErrors.text = 'Text is required'
        break
      case 'mcp__windows-mcp__Wait-Tool':
        if (!formData.duration || formData.duration <= 0) newErrors.duration = 'Duration must be > 0'
        break
      case 'mcp__windows-mcp__Key-Tool':
        if (!formData.key?.trim()) newErrors.key = 'Key is required'
        break
      case 'mcp__windows-mcp__Shortcut-Tool':
        if (!formData.shortcut || formData.shortcut.length === 0) newErrors.shortcut = 'At least one key required'
        break
      case 'mcp__windows-mcp__Drag-Tool':
        if (!formData.from_loc || formData.from_loc.length !== 2) newErrors.from_loc = 'Valid coordinates required'
        if (!formData.to_loc || formData.to_loc.length !== 2) newErrors.to_loc = 'Valid coordinates required'
        break
      case 'mcp__ai__Verification-Tool':
        if (!formData.prompt?.trim()) newErrors.prompt = 'Prompt is required'
        if (!formData.ifTrue || formData.ifTrue < 1) newErrors.ifTrue = 'Step number must be at least 1'
        if (!formData.ifFalse || formData.ifFalse < 1) newErrors.ifFalse = 'Step number must be at least 1'
        break
      case 'mcp__ai__Action-Tool':
        if (!formData.prompt?.trim()) newErrors.prompt = 'Prompt is required'
        break
      case 'mcp__control__SetVariable-Tool':
        if (!formData.name?.trim()) newErrors.name = 'Variable name is required'
        if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(formData.name || '')) {
          newErrors.name = 'Variable name must be a valid identifier (letters, numbers, underscores)'
        }
        if (formData.value === undefined || formData.value === '') newErrors.value = 'Value is required'
        break
      case 'mcp__control__GetVariable-Tool':
        if (!formData.name?.trim()) newErrors.name = 'Variable name is required'
        break
      case 'mcp__control__IfElse-Tool':
        if (!formData.condition?.trim()) newErrors.condition = 'Condition is required'
        break
      case 'mcp__control__ForLoop-Tool':
        if (!formData.variableName?.trim()) newErrors.variableName = 'Variable name is required'
        if (formData.start === undefined || formData.start === '') newErrors.start = 'Start value is required'
        if (formData.end === undefined || formData.end === '') newErrors.end = 'End value is required'
        if (!formData.step || formData.step === 0) newErrors.step = 'Step must be non-zero'
        break
      case 'mcp__control__WhileLoop-Tool':
        if (!formData.condition?.trim()) newErrors.condition = 'Condition is required'
        if (!formData.maxIterations || formData.maxIterations < 1) newErrors.maxIterations = 'Max iterations must be at least 1'
        break
      case 'mcp__control__TryCatch-Tool':
        if (!formData.errorVariable?.trim()) newErrors.errorVariable = 'Error variable name is required'
        break
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    onSave({ ...step, params: formData })
    onClose()
  }

  const renderGotoField = () => (
    <div>
      <label className="block text-sm font-medium mb-2">
        Go to Step # (optional)
      </label>
      <input
        type="number"
        min="1"
        value={formData.goto || ''}
        onChange={(e) => setFormData({ ...formData, goto: parseInt(e.target.value) || undefined })}
        className="w-full px-3 py-2 border border-border rounded-md bg-background"
        placeholder="Leave empty for next step"
      />
      <p className="text-xs text-muted-foreground mt-1">
        Jump to a specific step number after this step completes
      </p>
    </div>
  )

  const renderFormFields = () => {
    const normalizedTool = normalizeToolName(step.tool)
    switch (normalizedTool) {
      case 'mcp__windows-mcp__Launch-Tool':
        return (
          <>
            <div>
              <label className="block text-sm font-medium mb-2">
                Application Name
              </label>
              <input
                type="text"
                value={formData.name || ''}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md bg-background"
                placeholder="e.g., notepad, chrome, calc, or full path C:\...\app.exe"
              />
              {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
              <p className="text-xs text-muted-foreground mt-1">
                Common apps: notepad, calc, chrome, firefox, edge, excel, word, powerpoint
              </p>
            </div>

            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.maximized || false}
                  onChange={(e) => setFormData({ ...formData, maximized: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-sm">Open Maximized</span>
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.closeOnFinish || false}
                  onChange={(e) => setFormData({ ...formData, closeOnFinish: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-sm">Close when macro finishes</span>
              </label>
            </div>
            {renderGotoField()}
          </>
        )

      case 'mcp__windows-mcp__Switch-Tool':
        return (
          <>
            <div>
              <label className="block text-sm font-medium mb-2">
                Application Name
              </label>
              <input
                type="text"
                value={formData.name || ''}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md bg-background"
                placeholder="e.g., notepad, chrome, calc"
              />
              {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
            </div>
            {renderGotoField()}
          </>
        )

      case 'mcp__windows-mcp__Click-Tool':
        return (
          <>
            <PositionPicker
              label="Click Position"
              value={formData.loc || [0, 0]}
              onChange={(loc) => setFormData({ ...formData, loc })}
            />
            {errors.loc && <p className="text-xs text-destructive mt-1">{errors.loc}</p>}
            <div>
              <label className="block text-sm font-medium mb-2">
                Button
              </label>
              <select
                value={formData.button || 'left'}
                onChange={(e) => setFormData({ ...formData, button: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md bg-background"
              >
                <option value="left">Left</option>
                <option value="right">Right</option>
                <option value="middle">Middle</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                Clicks
              </label>
              <input
                type="number"
                min="1"
                value={formData.clicks || 1}
                onChange={(e) => setFormData({ ...formData, clicks: parseInt(e.target.value) || 1 })}
                className="w-full px-3 py-2 border border-border rounded-md bg-background"
              />
            </div>
            {renderGotoField()}
          </>
        )

      case 'mcp__windows-mcp__Type-Tool':
        return (
          <>
            <PositionPicker
              label="Type Position"
              value={formData.loc || [0, 0]}
              onChange={(loc) => setFormData({ ...formData, loc })}
            />
            {errors.loc && <p className="text-xs text-destructive mt-1">{errors.loc}</p>}
            <div>
              <label className="block text-sm font-medium mb-2">
                Text
              </label>
              <textarea
                value={formData.text || ''}
                onChange={(e) => setFormData({ ...formData, text: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md bg-background"
                rows={3}
                placeholder="Text to type..."
              />
              {errors.text && <p className="text-xs text-destructive mt-1">{errors.text}</p>}
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.clear || false}
                  onChange={(e) => setFormData({ ...formData, clear: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-sm">Clear existing text</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.press_enter || false}
                  onChange={(e) => setFormData({ ...formData, press_enter: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-sm">Press Enter after</span>
              </label>
            </div>
            {renderGotoField()}
          </>
        )

      case 'mcp__windows-mcp__Wait-Tool':
        return (
          <div>
            <label className="block text-sm font-medium mb-2">
              Duration (seconds)
            </label>
            <input
              type="number"
              step="0.1"
              min="0.1"
              value={formData.duration || 1}
              onChange={(e) => setFormData({ ...formData, duration: parseFloat(e.target.value) || 1 })}
              className="w-full px-3 py-2 border border-border rounded-md bg-background"
            />
            {errors.duration && <p className="text-xs text-destructive mt-1">{errors.duration}</p>}
            {renderGotoField()}
          </div>
        )

      case 'mcp__windows-mcp__State-Tool':
        return (
          <>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.use_vision || false}
                onChange={(e) => setFormData({ ...formData, use_vision: e.target.checked })}
                className="w-4 h-4"
              />
              <span className="text-sm">Use Vision (experimental)</span>
            </label>
            {renderGotoField()}
          </>
        )

      case 'mcp__windows-mcp__Scroll-Tool':
        return (
          <>
            <div>
              <label className="block text-sm font-medium mb-2">
                Direction
              </label>
              <select
                value={formData.direction || 'down'}
                onChange={(e) => setFormData({ ...formData, direction: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md bg-background"
              >
                <option value="up">Up</option>
                <option value="down">Down</option>
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                Wheel Times
              </label>
              <input
                type="number"
                min="1"
                value={formData.wheel_times || 1}
                onChange={(e) => setFormData({ ...formData, wheel_times: parseInt(e.target.value) || 1 })}
                className="w-full px-3 py-2 border border-border rounded-md bg-background"
              />
            </div>
            {renderGotoField()}
          </>
        )

      case 'mcp__windows-mcp__Key-Tool':
        return (
          <div>
            <label className="block text-sm font-medium mb-2">
              Key
            </label>
            <input
              type="text"
              value={formData.key || ''}
              onChange={(e) => setFormData({ ...formData, key: e.target.value })}
              className="w-full px-3 py-2 border border-border rounded-md bg-background"
              placeholder="e.g., enter, escape, f1, space"
            />
            {errors.key && <p className="text-xs text-destructive mt-1">{errors.key}</p>}
            <p className="text-xs text-muted-foreground mt-1">
              Supported: enter, escape, tab, space, backspace, delete, up, down, left, right, home, end, pageup, pagedown, f1-f12
            </p>
            {renderGotoField()}
          </div>
        )

      case 'mcp__windows-mcp__Shortcut-Tool':
        const availableKeys = ['ctrl', 'alt', 'shift', 'win', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'f9', 'f10', 'f11', 'f12']
        return (
          <div>
            <label className="block text-sm font-medium mb-2">
              Keys
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {(formData.shortcut || []).map((key: string, i: number) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded text-sm"
                >
                  {key}
                  <button
                    type="button"
                    onClick={() => {
                      const newShortcut = [...(formData.shortcut || [])]
                      newShortcut.splice(i, 1)
                      setFormData({ ...formData, shortcut: newShortcut })
                    }}
                    className="hover:text-destructive"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <select
              onChange={(e) => {
                if (e.target.value && !(formData.shortcut || []).includes(e.target.value)) {
                  setFormData({ ...formData, shortcut: [...(formData.shortcut || []), e.target.value] })
                }
                e.target.value = ''
              }}
              className="w-full px-3 py-2 border border-border rounded-md bg-background"
            >
              <option value="">Add key...</option>
              {availableKeys.map(key => (
                <option key={key} value={key}>{key}</option>
              ))}
            </select>
            {errors.shortcut && <p className="text-xs text-destructive mt-1">{errors.shortcut}</p>}
            {renderGotoField()}
          </div>
        )

      case 'mcp__windows-mcp__Move-Tool':
        return (
          <>
            <PositionPicker
              label="Move to Position"
              value={formData.to_loc || [0, 0]}
              onChange={(to_loc) => setFormData({ ...formData, to_loc })}
            />
            {renderGotoField()}
          </>
        )

      case 'mcp__windows-mcp__Drag-Tool':
        return (
          <>
            <PositionPicker
              label="From Position"
              value={formData.from_loc || [0, 0]}
              onChange={(from_loc) => setFormData({ ...formData, from_loc })}
            />
            {errors.from_loc && <p className="text-xs text-destructive mt-1">{errors.from_loc}</p>}
            <PositionPicker
              label="To Position"
              value={formData.to_loc || [0, 0]}
              onChange={(to_loc) => setFormData({ ...formData, to_loc })}
            />
            {errors.to_loc && <p className="text-xs text-destructive mt-1">{errors.to_loc}</p>}
            {renderGotoField()}
          </>
        )

      case 'mcp__windows-mcp__Resize-Tool':
        return (
          <>
            <div>
              <label className="block text-sm font-medium mb-2">
                Size (Width, Height) - Optional
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={formData.size?.[0] || ''}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) || undefined
                    setFormData({ ...formData, size: val ? [val, formData.size?.[1] || 600] : undefined })
                  }}
                  className="w-full px-3 py-2 border border-border rounded-md bg-background"
                  placeholder="Width"
                />
                <input
                  type="number"
                  value={formData.size?.[1] || ''}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) || undefined
                    setFormData({ ...formData, size: val ? [formData.size?.[0] || 800, val] : undefined })
                  }}
                  className="w-full px-3 py-2 border border-border rounded-md bg-background"
                  placeholder="Height"
                />
              </div>
            </div>
            <PositionPicker
              label="Position (optional)"
              value={formData.loc || [0, 0]}
              onChange={(loc) => setFormData({ ...formData, loc })}
            />
            {renderGotoField()}
          </>
        )

      case 'mcp__ai__Verification-Tool':
        return (
          <>
            <div>
              <label className="block text-sm font-medium mb-2">
                AI Prompt
              </label>
              <textarea
                value={formData.prompt || ''}
                onChange={(e) => setFormData({ ...formData, prompt: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md bg-background"
                rows={4}
                placeholder="e.g., 'Is the login button visible?' or 'Extract the username from the form'"
              />
              {errors.prompt && <p className="text-xs text-destructive mt-1">{errors.prompt}</p>}
              <p className="text-xs text-muted-foreground mt-1">
                Claude will analyze a screenshot based on this prompt
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Return Type
                </label>
                <select
                  value={formData.returnType || 'boolean'}
                  onChange={(e) => setFormData({ ...formData, returnType: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-md bg-background"
                >
                  <option value="boolean">Boolean (true/false)</option>
                  <option value="string">String (text)</option>
                  <option value="number">Number</option>
                </select>
                <p className="text-xs text-muted-foreground mt-1">
                  {formData.returnType === 'boolean' ? 'Returns true or false' : formData.returnType === 'string' ? 'Extracts text from screen' : 'Extracts a number'}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Output Variable (optional)
                </label>
                <input
                  type="text"
                  value={formData.outputVariable || ''}
                  onChange={(e) => setFormData({ ...formData, outputVariable: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-md bg-background"
                  placeholder="e.g., extractedText"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Save result to this variable
                </p>
              </div>
            </div>
            {renderGotoField()}
          </>
        )

      case 'mcp__ai__Action-Tool':
        return (
          <div>
            <label className="block text-sm font-medium mb-2">
              AI Prompt
            </label>
            <textarea
              value={formData.prompt || ''}
              onChange={(e) => setFormData({ ...formData, prompt: e.target.value })}
              className="w-full px-3 py-2 border border-border rounded-md bg-background"
              rows={4}
              placeholder="e.g., 'Fill all form fields with test data' or 'Click the submit button'"
            />
            {errors.prompt && <p className="text-xs text-destructive mt-1">{errors.prompt}</p>}
            <p className="text-xs text-muted-foreground mt-1">
              Claude will analyze a screenshot and generate a list of automation steps to accomplish this task
            </p>
            {renderGotoField()}
          </div>
        )

      case 'mcp__control__SetVariable-Tool':
        return (
          <>
            <div>
              <label className="block text-sm font-medium mb-2">
                Variable Name
              </label>
              <input
                type="text"
                value={formData.name || ''}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md bg-background"
                placeholder="e.g., username, counter, total"
              />
              {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
              <p className="text-xs text-muted-foreground mt-1">
                Must start with letter or underscore, can contain letters, numbers, and underscores
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                Value
              </label>
              <input
                type="text"
                value={formData.value || ''}
                onChange={(e) => {
                  const val = e.target.value
                  // Try to parse as number or boolean
                  let parsedValue: string | number | boolean = val
                  if (val === 'true') parsedValue = true
                  else if (val === 'false') parsedValue = false
                  else if (!isNaN(Number(val)) && val !== '') parsedValue = Number(val)
                  setFormData({ ...formData, value: parsedValue })
                }}
                className="w-full px-3 py-2 border border-border rounded-md bg-background"
                placeholder="e.g., 'Hello', 42, true"
              />
              {errors.value && <p className="text-xs text-destructive mt-1">{errors.value}</p>}
              <p className="text-xs text-muted-foreground mt-1">
                Can be text, number, or boolean (true/false). Use {`{{otherVar}}`} to reference other variables.
              </p>
            </div>
            {renderGotoField()}
          </>
        )

      case 'mcp__control__GetVariable-Tool':
        return (
          <>
            <div>
              <label className="block text-sm font-medium mb-2">
                Variable Name
              </label>
              <input
                type="text"
                value={formData.name || ''}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md bg-background"
                placeholder="e.g., username, counter, total"
              />
              {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
              <p className="text-xs text-muted-foreground mt-1">
                Read the value of a previously set variable (mainly for logging/debugging)
              </p>
            </div>
            {renderGotoField()}
          </>
        )

      case 'mcp__control__IfElse-Tool':
        return (
          <>
            <div>
              <label className="block text-sm font-medium mb-2">
                Condition
              </label>
              <input
                type="text"
                value={formData.condition || ''}
                onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md bg-background font-mono"
                placeholder='e.g., {{myVar}} == "value" or {{count}} > 5'
              />
              {errors.condition && <p className="text-xs text-destructive mt-1">{errors.condition}</p>}
              <p className="text-xs text-muted-foreground mt-1">
                Supported operators: ==, !=, &gt;, &lt;, &gt;=, &lt;=, &&, ||
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-secondary/20 rounded-md">
                <p className="text-sm font-medium mb-2">Then Steps (if true)</p>
                <p className="text-xs text-muted-foreground">
                  {(formData.thenSteps?.length || 0)} steps configured
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  Note: For now, configure steps by editing the macro JSON directly. Visual editor coming soon.
                </p>
              </div>
              <div className="p-4 bg-secondary/20 rounded-md">
                <p className="text-sm font-medium mb-2">Else Steps (if false)</p>
                <p className="text-xs text-muted-foreground">
                  {(formData.elseSteps?.length || 0)} steps configured
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  Note: For now, configure steps by editing the macro JSON directly. Visual editor coming soon.
                </p>
              </div>
            </div>
            {renderGotoField()}
          </>
        )

      case 'mcp__control__ForLoop-Tool':
        return (
          <>
            <div>
              <label className="block text-sm font-medium mb-2">
                Variable Name
              </label>
              <input
                type="text"
                value={formData.variableName || ''}
                onChange={(e) => setFormData({ ...formData, variableName: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md bg-background font-mono"
                placeholder="e.g., i, index, counter"
              />
              {errors.variableName && <p className="text-xs text-destructive mt-1">{errors.variableName}</p>}
              <p className="text-xs text-muted-foreground mt-1">
                Loop variable accessible as {`{{variableName}}`} inside loop steps
              </p>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Start
                </label>
                <input
                  type="number"
                  value={formData.start ?? 0}
                  onChange={(e) => setFormData({ ...formData, start: parseInt(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-border rounded-md bg-background"
                />
                {errors.start && <p className="text-xs text-destructive mt-1">{errors.start}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  End
                </label>
                <input
                  type="number"
                  value={formData.end ?? 10}
                  onChange={(e) => setFormData({ ...formData, end: parseInt(e.target.value) || 10 })}
                  className="w-full px-3 py-2 border border-border rounded-md bg-background"
                />
                {errors.end && <p className="text-xs text-destructive mt-1">{errors.end}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Step
                </label>
                <input
                  type="number"
                  value={formData.step ?? 1}
                  onChange={(e) => setFormData({ ...formData, step: parseInt(e.target.value) || 1 })}
                  className="w-full px-3 py-2 border border-border rounded-md bg-background"
                />
                {errors.step && <p className="text-xs text-destructive mt-1">{errors.step}</p>}
              </div>
            </div>
            <div className="p-4 bg-secondary/20 rounded-md">
              <p className="text-sm font-medium mb-2">Loop Body</p>
              <p className="text-xs text-muted-foreground">
                {(formData.loopSteps?.length || 0)} steps configured
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Drag steps into the loop body using the visual editor
              </p>
            </div>
            {renderGotoField()}
          </>
        )

      case 'mcp__control__WhileLoop-Tool':
        return (
          <>
            <div>
              <label className="block text-sm font-medium mb-2">
                Condition
              </label>
              <input
                type="text"
                value={formData.condition || ''}
                onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md bg-background font-mono"
                placeholder='e.g., {{counter}} < 100 or {{status}} == "active"'
              />
              {errors.condition && <p className="text-xs text-destructive mt-1">{errors.condition}</p>}
              <p className="text-xs text-muted-foreground mt-1">
                Supported operators: ==, !=, &gt;, &lt;, &gt;=, &lt;=, &&, ||
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                Max Iterations (safety limit)
              </label>
              <input
                type="number"
                min="1"
                value={formData.maxIterations ?? 100}
                onChange={(e) => setFormData({ ...formData, maxIterations: parseInt(e.target.value) || 100 })}
                className="w-full px-3 py-2 border border-border rounded-md bg-background"
              />
              {errors.maxIterations && <p className="text-xs text-destructive mt-1">{errors.maxIterations}</p>}
              <p className="text-xs text-muted-foreground mt-1">
                Prevents infinite loops by limiting iterations
              </p>
            </div>
            <div className="p-4 bg-secondary/20 rounded-md">
              <p className="text-sm font-medium mb-2">Loop Body</p>
              <p className="text-xs text-muted-foreground">
                {(formData.loopSteps?.length || 0)} steps configured
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Drag steps into the loop body using the visual editor
              </p>
            </div>
            {renderGotoField()}
          </>
        )

      case 'mcp__control__TryCatch-Tool':
        return (
          <>
            <div>
              <label className="block text-sm font-medium mb-2">
                Error Variable Name
              </label>
              <input
                type="text"
                value={formData.errorVariable || ''}
                onChange={(e) => setFormData({ ...formData, errorVariable: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-md bg-background font-mono"
                placeholder="e.g., error, errorMessage"
              />
              {errors.errorVariable && <p className="text-xs text-destructive mt-1">{errors.errorVariable}</p>}
              <p className="text-xs text-muted-foreground mt-1">
                Error message accessible as {`{{errorVariable}}`} in catch block
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-secondary/20 rounded-md">
                <p className="text-sm font-medium mb-2">Try Block</p>
                <p className="text-xs text-muted-foreground">
                  {(formData.trySteps?.length || 0)} steps configured
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  Steps to execute (may fail)
                </p>
              </div>
              <div className="p-4 bg-secondary/20 rounded-md">
                <p className="text-sm font-medium mb-2">Catch Block</p>
                <p className="text-xs text-muted-foreground">
                  {(formData.catchSteps?.length || 0)} steps configured
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  Steps to run if error occurs
                </p>
              </div>
            </div>
            {renderGotoField()}
          </>
        )

      default:
        return <p className="text-muted-foreground">No configuration needed for this step type.</p>
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-background border border-border rounded-lg max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{typeInfo.icon}</span>
            <h2 className="text-xl font-semibold">{typeInfo.label}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-md hover:bg-secondary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-auto p-6 space-y-4">
          {renderFormFields()}
        </form>

        {/* Footer */}
        <div className="p-4 border-t border-border flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  )
}
