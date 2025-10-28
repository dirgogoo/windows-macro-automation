import { Plus, Edit, Trash2 } from 'lucide-react'
import { VariableDeclaration } from '../../lib/schemas/macro'
import { useState } from 'react'

interface VariablesPanelProps {
  variables: VariableDeclaration[]
  onChange: (variables: VariableDeclaration[]) => void
}

export function VariablesPanel({ variables, onChange }: VariablesPanelProps) {
  const [isAddingNew, setIsAddingNew] = useState(false)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)

  const handleAdd = () => {
    setIsAddingNew(true)
    setEditingIndex(null)
  }

  const handleEdit = (index: number) => {
    setEditingIndex(index)
    setIsAddingNew(false)
  }

  const handleDelete = (index: number) => {
    onChange(variables.filter((_, i) => i !== index))
  }

  const handleSave = (variable: VariableDeclaration, index?: number) => {
    if (index !== undefined) {
      // Edit existing
      const newVariables = [...variables]
      newVariables[index] = variable
      onChange(newVariables)
    } else {
      // Add new
      onChange([...variables, variable])
    }
    setIsAddingNew(false)
    setEditingIndex(null)
  }

  const handleCancel = () => {
    setIsAddingNew(false)
    setEditingIndex(null)
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'string': return '📝'
      case 'number': return '🔢'
      case 'boolean': return '✓'
      case 'array': return '📚'
      case 'object': return '📦'
      default: return '❓'
    }
  }

  const getDefaultValue = (type: string) => {
    switch (type) {
      case 'string': return ''
      case 'number': return 0
      case 'boolean': return false
      case 'array': return []
      case 'object': return {}
      default: return ''
    }
  }

  return (
    <div className="border border-border rounded-lg p-4 mb-6 bg-secondary/20">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <span className="text-lg">📝</span>
          Variables
        </h3>
        <button
          onClick={handleAdd}
          className="flex items-center gap-1 px-3 py-1 text-xs bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-3 h-3" />
          Add Variable
        </button>
      </div>

      {variables.length === 0 && !isAddingNew && (
        <p className="text-xs text-muted-foreground text-center py-4">
          No variables declared. Click "Add Variable" to create one.
        </p>
      )}

      <div className="space-y-2">
        {variables.map((variable, index) => (
          editingIndex === index ? (
            <VariableForm
              key={index}
              variable={variable}
              onSave={(v) => handleSave(v, index)}
              onCancel={handleCancel}
              existingNames={variables.filter((_, i) => i !== index).map(v => v.name)}
            />
          ) : (
            <div
              key={index}
              className="flex items-center justify-between p-2 bg-background border border-border rounded-md group hover:bg-secondary/30 transition-colors"
            >
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <span className="text-base">{getTypeIcon(variable.type)}</span>
                <code className="text-sm font-mono text-primary">{variable.name}</code>
                <span className="text-xs text-muted-foreground">({variable.type})</span>
                <span className="text-xs text-muted-foreground">=</span>
                <code className="text-xs font-mono text-muted-foreground truncate">
                  {JSON.stringify(variable.initialValue)}
                </code>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => handleEdit(index)}
                  className="p-1 rounded hover:bg-secondary transition-colors"
                  title="Edit variable"
                >
                  <Edit className="w-3 h-3" />
                </button>
                <button
                  onClick={() => handleDelete(index)}
                  className="p-1 rounded hover:bg-destructive/20 text-destructive transition-colors"
                  title="Delete variable"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          )
        ))}

        {isAddingNew && (
          <VariableForm
            onSave={(v) => handleSave(v)}
            onCancel={handleCancel}
            existingNames={variables.map(v => v.name)}
          />
        )}
      </div>
    </div>
  )
}

interface VariableFormProps {
  variable?: VariableDeclaration
  onSave: (variable: VariableDeclaration) => void
  onCancel: () => void
  existingNames: string[]
}

function VariableForm({ variable, onSave, onCancel, existingNames }: VariableFormProps) {
  const [name, setName] = useState(variable?.name || '')
  const [type, setType] = useState<VariableDeclaration['type']>(variable?.type || 'string')
  const [initialValue, setInitialValue] = useState(
    variable?.initialValue !== undefined
      ? typeof variable.initialValue === 'object'
        ? JSON.stringify(variable.initialValue)
        : String(variable.initialValue)
      : ''
  )
  const [errors, setErrors] = useState<{ name?: string; value?: string }>({})

  const handleSave = () => {
    const newErrors: { name?: string; value?: string } = {}

    // Validate name
    if (!name.trim()) {
      newErrors.name = 'Name is required'
    } else if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
      newErrors.name = 'Must start with letter/underscore, only letters, numbers, underscores'
    } else if (existingNames.includes(name)) {
      newErrors.name = 'Variable name already exists'
    }

    // Parse and validate value based on type
    let parsedValue: any
    try {
      switch (type) {
        case 'string':
          parsedValue = initialValue
          break
        case 'number':
          parsedValue = Number(initialValue)
          if (isNaN(parsedValue)) {
            newErrors.value = 'Must be a valid number'
          }
          break
        case 'boolean':
          if (initialValue === 'true') parsedValue = true
          else if (initialValue === 'false') parsedValue = false
          else {
            newErrors.value = 'Must be "true" or "false"'
          }
          break
        case 'array':
          parsedValue = JSON.parse(initialValue || '[]')
          if (!Array.isArray(parsedValue)) {
            newErrors.value = 'Must be a valid JSON array'
          }
          break
        case 'object':
          parsedValue = JSON.parse(initialValue || '{}')
          if (Array.isArray(parsedValue) || typeof parsedValue !== 'object') {
            newErrors.value = 'Must be a valid JSON object'
          }
          break
      }
    } catch (e) {
      newErrors.value = 'Invalid JSON'
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    onSave({ name, type, initialValue: parsedValue })
  }

  const getPlaceholder = () => {
    switch (type) {
      case 'string': return 'e.g., "Hello World"'
      case 'number': return 'e.g., 42'
      case 'boolean': return 'true or false'
      case 'array': return 'e.g., [1, 2, 3]'
      case 'object': return 'e.g., {"key": "value"}'
      default: return ''
    }
  }

  return (
    <div className="p-3 bg-background border-2 border-primary/50 rounded-md space-y-2">
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="block text-xs font-medium mb-1">Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-2 py-1 text-sm border border-border rounded bg-background"
            placeholder="myVariable"
          />
          {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as VariableDeclaration['type'])}
            className="w-full px-2 py-1 text-sm border border-border rounded bg-background"
          >
            <option value="string">String</option>
            <option value="number">Number</option>
            <option value="boolean">Boolean</option>
            <option value="array">Array</option>
            <option value="object">Object</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Initial Value</label>
          <input
            type="text"
            value={initialValue}
            onChange={(e) => setInitialValue(e.target.value)}
            className="w-full px-2 py-1 text-sm border border-border rounded bg-background"
            placeholder={getPlaceholder()}
          />
          {errors.value && <p className="text-xs text-destructive mt-1">{errors.value}</p>}
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button
          onClick={onCancel}
          className="px-3 py-1 text-xs border border-border rounded hover:bg-secondary transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          className="px-3 py-1 text-xs bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors"
        >
          Save
        </button>
      </div>
    </div>
  )
}
