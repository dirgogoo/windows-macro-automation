import { windowsClient } from '../mcp/windows-client'
import { supabaseClient } from '../mcp/supabase-client'
import { BrowserWindow } from 'electron'

interface ExecutionLog {
  timestamp: string
  step: number
  tool: string
  status: 'running' | 'success' | 'failed'
  message: string
  error?: string
}

interface ExecutionContext {
  variables: Map<string, any>
  currentStep: number
}

class ExecutorEngine {
  private currentExecutionId: string | null = null
  private logs: ExecutionLog[] = []
  private context: ExecutionContext = {
    variables: new Map<string, any>(),
    currentStep: 0
  }

  private interpolateVariables(value: any): any {
    if (typeof value === 'string') {
      let result = value
      for (const [key, val] of this.context.variables) {
        result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), String(val))
      }
      return result
    }
    if (Array.isArray(value)) {
      return value.map(item => this.interpolateVariables(item))
    }
    if (typeof value === 'object' && value !== null) {
      const result: any = {}
      for (const [key, val] of Object.entries(value)) {
        result[key] = this.interpolateVariables(val)
      }
      return result
    }
    return value
  }

  private evaluateCondition(condition: string): boolean {
    try {
      // First interpolate variables
      let expr = this.interpolateVariables(condition)

      // Parse and evaluate the condition
      // Support operators: ==, !=, >, <, >=, <=, &&, ||

      // Handle logical OR (||)
      if (expr.includes('||')) {
        const parts = expr.split('||').map((p: string) => p.trim())
        return parts.some((part: string) => this.evaluateCondition(part))
      }

      // Handle logical AND (&&)
      if (expr.includes('&&')) {
        const parts = expr.split('&&').map((p: string) => p.trim())
        return parts.every((part: string) => this.evaluateCondition(part))
      }

      // Handle comparison operators
      const operators = ['==', '!=', '>=', '<=', '>', '<']
      for (const op of operators) {
        if (expr.includes(op)) {
          const [left, right] = expr.split(op).map((s: string) => s.trim())
          const leftVal = this.parseValue(left)
          const rightVal = this.parseValue(right)

          switch (op) {
            case '==': return leftVal === rightVal
            case '!=': return leftVal !== rightVal
            case '>': return Number(leftVal) > Number(rightVal)
            case '<': return Number(leftVal) < Number(rightVal)
            case '>=': return Number(leftVal) >= Number(rightVal)
            case '<=': return Number(leftVal) <= Number(rightVal)
          }
        }
      }

      // If no operator, treat as truthy check
      return !!this.parseValue(expr)
    } catch (error: any) {
      console.error(`❌ Error evaluating condition: ${condition}`, error)
      return false
    }
  }

  private parseValue(value: string): any {
    value = value.trim()

    // Remove quotes if string literal
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      return value.slice(1, -1)
    }

    // Parse boolean
    if (value === 'true') return true
    if (value === 'false') return false

    // Parse number
    if (!isNaN(Number(value))) {
      return Number(value)
    }

    // Return as string
    return value
  }

  async executeMacro(macroId: string, params?: any, mainWindow?: BrowserWindow) {
    try {
      // Get macro from Supabase
      const macro = await supabaseClient.getMacro(macroId)
      if (!macro) {
        throw new Error(`Macro ${macroId} not found`)
      }

      // Create execution record
      const execution = await supabaseClient.createExecution(macroId)
      this.currentExecutionId = execution.id
      this.logs = []

      // Reset execution context and initialize variables
      this.context = {
        variables: new Map<string, any>(),
        currentStep: 0
      }

      // Initialize declared variables with their initial values
      if (macro.variables && macro.variables.length > 0) {
        for (const variable of macro.variables) {
          this.context.variables.set(variable.name, variable.initialValue)
          console.log(`📝 Initialized variable: ${variable.name} = ${JSON.stringify(variable.initialValue)}`)
        }
      }

      this.addLog(0, 'system', 'running', `Starting execution of macro: ${macro.name}`)
      this.sendLog(mainWindow)

      // Execute steps with support for goto and expansion
      let steps = [...macro.steps] // Copy steps array to allow dynamic expansion
      let currentIndex = 0

      while (currentIndex < steps.length) {
        const step = steps[currentIndex]
        const stepNumber = currentIndex + 1

        // Update context
        this.context.currentStep = stepNumber

        this.addLog(stepNumber, step.tool, 'running', `Executing step ${stepNumber}/${steps.length}`)
        this.sendLog(mainWindow)

        try {
          const result = await this.executeStep(step, params)

          // AI Verification no longer has conditional goto (removed)

          // Handle AI Action step expansion
          if (step.tool === 'mcp__ai__Action-Tool' && result?.expandedSteps) {
            this.addLog(stepNumber, step.tool, 'success', `AI generated ${result.expandedSteps.length} steps - executing`)
            this.sendLog(mainWindow)

            // Execute generated steps INLINE without inserting into list
            for (let i = 0; i < result.expandedSteps.length; i++) {
              const generatedStep = result.expandedSteps[i]
              const reasoning = generatedStep.reasoning || 'No description provided'
              this.addLog(stepNumber, step.tool, 'running', `AI step ${i + 1}/${result.expandedSteps.length}: ${reasoning}`)
              this.sendLog(mainWindow)
              await this.executeStep(generatedStep, params)
            }

            this.addLog(stepNumber, step.tool, 'success', `AI Action completed - all ${result.expandedSteps.length} steps executed`)
            this.sendLog(mainWindow)
            currentIndex++ // Move to next original step
            continue
          }

          // Handle goto for ALL steps (if defined)
          if (step.params.goto !== undefined && step.params.goto > 0) {
            this.addLog(stepNumber, step.tool, 'success', `Step ${stepNumber} completed - jumping to step ${step.params.goto}`)
            this.sendLog(mainWindow)
            currentIndex = step.params.goto - 1 // -1 because we increment at end of loop
            continue
          }

          this.addLog(stepNumber, step.tool, 'success', `Step ${stepNumber} completed`)
          this.sendLog(mainWindow)
          currentIndex++
        } catch (error: any) {
          this.addLog(stepNumber, step.tool, 'failed', `Step ${stepNumber} failed`, error.message)
          this.sendLog(mainWindow)
          throw error
        }
      }

      // Close tracked applications before finishing
      if (windowsClient.appsToClose && windowsClient.appsToClose.length > 0) {
        this.addLog(steps.length + 1, 'system', 'running', `Closing ${windowsClient.appsToClose.length} tracked application(s)...`)
        this.sendLog(mainWindow)
        await windowsClient.closeTrackedApps()
      }

      // Update execution as success
      await supabaseClient.updateExecution(execution.id, {
        status: 'success',
        finished_at: true,
        logs: this.logs
      })

      // Update macro last_run and run_count
      await supabaseClient.updateMacro(macroId, {
        last_run: new Date().toISOString(),
        run_count: macro.run_count + 1
      })

      this.addLog(macro.steps.length + 1, 'system', 'success', `Execution completed successfully`)
      this.sendLog(mainWindow)

      return execution
    } catch (error: any) {
      // Update execution as failed
      if (this.currentExecutionId) {
        await supabaseClient.updateExecution(this.currentExecutionId, {
          status: 'failed',
          finished_at: true,
          error: error.message,
          logs: this.logs
        })
      }

      this.addLog(0, 'system', 'failed', `Execution failed: ${error.message}`)
      this.sendLog(mainWindow)

      throw error
    } finally {
      this.currentExecutionId = null
    }
  }

  private async executeStep(step: any, params?: any) {
    // Replace params if needed
    let stepParams = { ...step.params }
    if (params) {
      stepParams = this.replaceParams(stepParams, params)
    }

    // Apply variable interpolation
    stepParams = this.interpolateVariables(stepParams)

    // Handle AI tools separately
    if (step.tool === 'mcp__ai__Verification-Tool') {
      const returnType = stepParams.returnType || 'boolean'
      const result = await windowsClient.aiVerification(stepParams.prompt, returnType)

      // Save result to variable if outputVariable is specified
      if (stepParams.outputVariable && stepParams.outputVariable.trim()) {
        this.context.variables.set(stepParams.outputVariable, result.result)
        console.log(`📝 Saved AI result to variable: ${stepParams.outputVariable} = ${JSON.stringify(result.result)}`)
      }

      // Just return result (no conditional goto anymore)
      return undefined
    }

    if (step.tool === 'mcp__ai__Action-Tool') {
      const result = await windowsClient.aiAction(stepParams.prompt)
      // Return with expanded steps
      return {
        expandedSteps: result.steps
      }
    }

    // Handle control flow tools (variables)
    if (step.tool === 'mcp__control__SetVariable-Tool') {
      this.context.variables.set(stepParams.name, stepParams.value)
      console.log(`✅ Set variable: ${stepParams.name} = ${JSON.stringify(stepParams.value)}`)
      return undefined
    }

    if (step.tool === 'mcp__control__GetVariable-Tool') {
      const value = this.context.variables.get(stepParams.name)
      console.log(`✅ Get variable: ${stepParams.name} = ${JSON.stringify(value)}`)
      return undefined
    }

    // Handle If/Else control flow
    if (step.tool === 'mcp__control__IfElse-Tool') {
      const condition = stepParams.condition
      const conditionResult = this.evaluateCondition(condition)
      console.log(`🔀 If/Else: condition "${condition}" = ${conditionResult}`)

      // Execute appropriate branch
      const stepsToExecute = conditionResult ? stepParams.thenSteps : stepParams.elseSteps
      if (stepsToExecute && stepsToExecute.length > 0) {
        console.log(`  → Executing ${conditionResult ? 'THEN' : 'ELSE'} branch (${stepsToExecute.length} steps)`)
        for (const nestedStep of stepsToExecute) {
          await this.executeStep(nestedStep, params)
        }
      }

      return undefined
    }

    // Handle For Loop control flow
    if (step.tool === 'mcp__control__ForLoop-Tool') {
      const variableName = stepParams.variableName || 'i'
      const start = stepParams.start ?? 0
      const end = stepParams.end ?? 10
      const stepValue = stepParams.step ?? 1
      const loopSteps = stepParams.loopSteps || []

      console.log(`🔁 For Loop: ${variableName} from ${start} to ${end} step ${stepValue}`)

      for (let i = start; i < end; i += stepValue) {
        // Set loop variable in context
        this.context.variables.set(variableName, i)
        console.log(`  → Iteration ${i}: executing ${loopSteps.length} steps`)

        // Execute loop body
        for (const nestedStep of loopSteps) {
          await this.executeStep(nestedStep, params)
        }
      }

      // Clean up loop variable
      this.context.variables.delete(variableName)
      console.log(`✅ For Loop completed`)

      return undefined
    }

    // Handle While Loop control flow
    if (step.tool === 'mcp__control__WhileLoop-Tool') {
      const condition = stepParams.condition
      const maxIterations = stepParams.maxIterations ?? 100
      const loopSteps = stepParams.loopSteps || []

      console.log(`🔄 While Loop: condition "${condition}" (max ${maxIterations} iterations)`)

      let iterations = 0
      while (this.evaluateCondition(condition) && iterations < maxIterations) {
        iterations++
        console.log(`  → Iteration ${iterations}: executing ${loopSteps.length} steps`)

        // Execute loop body
        for (const nestedStep of loopSteps) {
          await this.executeStep(nestedStep, params)
        }
      }

      if (iterations >= maxIterations) {
        console.log(`⚠️ While Loop reached max iterations (${maxIterations})`)
      } else {
        console.log(`✅ While Loop completed after ${iterations} iterations`)
      }

      return undefined
    }

    // Handle Try/Catch control flow
    if (step.tool === 'mcp__control__TryCatch-Tool') {
      const trySteps = stepParams.trySteps || []
      const catchSteps = stepParams.catchSteps || []
      const errorVariable = stepParams.errorVariable || 'error'

      console.log(`🛡️ Try/Catch: executing try block with ${trySteps.length} steps`)

      try {
        // Execute try block
        for (const nestedStep of trySteps) {
          await this.executeStep(nestedStep, params)
        }
        console.log(`✅ Try block completed successfully`)
      } catch (error: any) {
        // Catch block
        console.log(`⚠️ Try block failed: ${error.message}`)
        console.log(`  → Executing catch block with ${catchSteps.length} steps`)

        // Set error variable in context
        this.context.variables.set(errorVariable, error.message)

        // Execute catch block
        for (const nestedStep of catchSteps) {
          await this.executeStep(nestedStep, params)
        }

        console.log(`✅ Catch block completed`)

        // Clean up error variable
        this.context.variables.delete(errorVariable)

        // Don't propagate the error - it was handled
      }

      return undefined
    }

    // Execute based on tool type
    const toolName = step.tool.replace('mcp__windows-mcp__', '').replace('-Tool', '')

    switch (toolName) {
      case 'Launch':
        await windowsClient.launch(stepParams.name, stepParams.customPath, stepParams.maximized, stepParams.closeOnFinish)
        break
      case 'Click':
        await windowsClient.click(stepParams.loc, stepParams.button, stepParams.clicks)
        break
      case 'Type':
        await windowsClient.type(stepParams.loc, stepParams.text, stepParams.clear, stepParams.press_enter)
        break
      case 'Wait':
        await windowsClient.wait(stepParams.duration)
        break
      case 'State':
        await windowsClient.getState(stepParams.use_vision)
        break
      case 'Scroll':
        await windowsClient.scroll(stepParams.direction, stepParams.wheel_times, stepParams.loc)
        break
      case 'Key':
        await windowsClient.key(stepParams.key)
        break
      case 'Shortcut':
        await windowsClient.shortcut(stepParams.shortcut)
        break
      case 'Move':
        await windowsClient.move(stepParams.to_loc)
        break
      case 'Drag':
        await windowsClient.drag(stepParams.from_loc, stepParams.to_loc)
        break
      case 'Resize':
        await windowsClient.resize(stepParams.size, stepParams.loc)
        break
      case 'Switch':
        await windowsClient.switchApp(stepParams.name)
        break
      default:
        throw new Error(`Unknown tool: ${step.tool}`)
    }

    return undefined
  }

  private replaceParams(obj: any, params: any): any {
    if (typeof obj === 'string') {
      return obj.replace(/\{\{(\w+)\}\}/g, (_, key) => params[key] || '')
    }
    if (Array.isArray(obj)) {
      return obj.map(item => this.replaceParams(item, params))
    }
    if (typeof obj === 'object' && obj !== null) {
      const result: any = {}
      for (const [key, value] of Object.entries(obj)) {
        result[key] = this.replaceParams(value, params)
      }
      return result
    }
    return obj
  }

  private addLog(step: number, tool: string, status: 'running' | 'success' | 'failed', message: string, error?: string) {
    this.logs.push({
      timestamp: new Date().toISOString(),
      step,
      tool,
      status,
      message,
      error
    })
  }

  private sendLog(mainWindow?: BrowserWindow) {
    if (mainWindow) {
      mainWindow.webContents.send('execution-log', {
        executionId: this.currentExecutionId,
        logs: this.logs
      })
    }
  }
}

export const executorEngine = new ExecutorEngine()
