import OpenAI from 'openai'
import { app } from 'electron'
import * as fs from 'fs'
import * as path from 'path'

export interface VerificationResult {
  result: boolean | string | number
  reasoning: string
  extractedValue?: any
}

export interface ActionStep {
  tool: string
  params: Record<string, any>
  reasoning?: string
}

/**
 * Get OpenAI client instance
 * Creates client on-demand so dotenv variables are loaded first
 */
function getClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY

  if (!apiKey) {
    throw new Error('OPENAI_API_KEY not found in environment variables. Please check your .env file.')
  }

  return new OpenAI({ apiKey })
}

/**
 * Captures a screenshot and saves it temporarily
 */
async function captureScreenshot(): Promise<string> {
  const { desktopCapturer } = await import('electron')
  const sources = await desktopCapturer.getSources({
    types: ['screen'],
    thumbnailSize: { width: 1920, height: 1080 }
  })

  if (sources.length === 0) {
    throw new Error('No screen sources available')
  }

  // Get the first screen
  const screenshot = sources[0].thumbnail.toPNG()

  // Save to temp file
  const tempDir = app.getPath('temp')
  const tempFile = path.join(tempDir, `screenshot-${Date.now()}.png`)
  fs.writeFileSync(tempFile, screenshot)

  return tempFile
}

/**
 * Converts image file to base64
 */
function imageToBase64(filePath: string): string {
  const imageBuffer = fs.readFileSync(filePath)
  return imageBuffer.toString('base64')
}

/**
 * Executes AI verification - analyzes screenshot and returns value based on returnType
 */
export async function executeVerification(
  userPrompt: string,
  returnType: 'boolean' | 'string' | 'number' = 'boolean'
): Promise<VerificationResult> {
  console.log('🤖 AI Verification - Starting...')
  console.log('📝 Prompt:', userPrompt)

  try {
    // Capture screenshot
    const screenshotPath = await captureScreenshot()
    console.log('📸 Screenshot captured:', screenshotPath)

    const imageBase64 = imageToBase64(screenshotPath)

    // Call GPT-4 with vision
    const client = getClient()
    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: {
                url: `data:image/png;base64,${imageBase64}`
              }
            },
            {
              type: 'text',
              text: returnType === 'boolean'
                ? `Analyze this screenshot and determine if the following condition is true or false:

"${userPrompt}"

You MUST respond ONLY with a JSON object in this exact format:
{
  "result": true or false,
  "reasoning": "Brief explanation of why you determined this result"
}

Do NOT include any other text outside the JSON object.`
                : `Analyze this screenshot and extract the following information:

"${userPrompt}"

You MUST respond ONLY with a JSON object in this exact format:
{
  "result": ${returnType === 'string' ? '"the extracted text value"' : 'the extracted number value'},
  "reasoning": "Brief explanation of what you found and where"
}

CRITICAL:
- result must be a ${returnType} type (${returnType === 'string' ? 'text in quotes' : 'number without quotes'})
- If you cannot find the requested information, ${returnType === 'string' ? 'return an empty string ""' : 'return 0'}
- Do NOT include any other text outside the JSON object.`
            }
          ]
        }
      ]
    })

    // Clean up temp file
    fs.unlinkSync(screenshotPath)

    // Parse response
    const content = response.choices[0].message.content
    if (!content) {
      throw new Error('Unexpected empty response from GPT-4')
    }

    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('Could not extract JSON from GPT-4 response')
    }

    const result: VerificationResult = JSON.parse(jsonMatch[0])
    console.log('✅ Verification result:', result)

    return result
  } catch (error: any) {
    console.error('❌ AI Verification failed:', error)
    throw new Error(`AI Verification failed: ${error.message}`)
  }
}

/**
 * Executes AI action - analyzes screenshot and generates steps to accomplish task
 */
export async function executeAction(
  userPrompt: string
): Promise<ActionStep[]> {
  console.log('🤖 AI Action - Starting...')
  console.log('📝 Prompt:', userPrompt)

  // Detectar se é solicitação de geração de conteúdo
  const contentGenerationKeywords = [
    'escreva', 'escrever', 'escreve',
    'crie', 'criar', 'cria',
    'gere', 'gerar', 'gera',
    'redija', 'redigir',
    'componha', 'compor',
    'digite o texto', 'digite um texto',
    'write', 'create', 'generate', 'compose'
  ]

  const isContentGeneration = contentGenerationKeywords.some(kw =>
    userPrompt.toLowerCase().includes(kw)
  )

  if (isContentGeneration) {
    console.log('🎨 Content generation detected - enhanced prompt active')
  }

  try {
    // Capture screenshot
    const screenshotPath = await captureScreenshot()
    console.log('📸 Screenshot captured:', screenshotPath)

    const imageBase64 = imageToBase64(screenshotPath)

    // Call GPT-4 with vision
    const client = getClient()
    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      max_tokens: 4096,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: {
                url: `data:image/png;base64,${imageBase64}`
              }
            },
            {
              type: 'text',
              text: `Analyze this screenshot and generate a sequence of automation steps to accomplish this task:

"${userPrompt}"
${isContentGeneration ? `
🎯 CONTENT GENERATION DETECTED:
The user wants you to GENERATE actual content (text, code, data, creative writing) and type it into the UI.

CRITICAL RULES FOR CONTENT GENERATION:
1. First CREATE the actual content requested by the user
2. Then TYPE that real, generated content into the application
3. DO NOT just type the user's request as literal text
4. DO NOT repeat phrases like "Escreva..." or "Write..." or "Create..."
5. Generate REAL content that fulfills the user's request

Example - WRONG ❌:
User: "Escreva um poema sobre a lua"
Wrong response: Type "Escreva um poema sobre a lua" (this is just repeating the request!)

Example - CORRECT ✅:
User: "Escreva um poema sobre a lua"
Correct response: Type "A lua brilha no céu escuro,
Prateada luz a reluzir,
Silenciosa testemunha dos sonhos,
Que só ela pode ouvir." (this is REAL generated content!)

Your task: Generate the REAL content that the user asked for, then type it.
` : ''}
Available tools:
- mcp__windows-mcp__Click-Tool: Click at coordinates
  params: { loc: [x, y], button: "left"|"right"|"middle", clicks: 1|2|3 }

- mcp__windows-mcp__Type-Tool: Type text at coordinates
  params: { loc: [x, y], text: string, clear: boolean, press_enter: boolean }

- mcp__windows-mcp__Scroll-Tool: Scroll at coordinates
  params: { direction: "up"|"down", wheel_times: number, loc: [x, y] }

- mcp__windows-mcp__Key-Tool: Press a key
  params: { key: string }

- mcp__windows-mcp__Wait-Tool: Wait for N seconds
  params: { duration: number }

You MUST respond ONLY with a JSON array of steps in this exact format:
[
  {
    "tool": "mcp__windows-mcp__Click-Tool",
    "params": { "loc": [100, 200], "button": "left", "clicks": 1 },
    "reasoning": "Click the submit button to proceed with the form"
  },
  {
    "tool": "mcp__windows-mcp__Type-Tool",
    "params": { "loc": [150, 250], "text": "example", "clear": false, "press_enter": false },
    "reasoning": "Type the username into the input field"
  }
]

CRITICAL RULES:
- Your response MUST be ONLY a valid JSON array, nothing else
- Do NOT include any explanatory text before or after the JSON
- Do NOT use markdown code blocks (no \`\`\`json)
- Analyze the screenshot carefully to find the exact coordinates of UI elements
- Each step MUST include a "reasoning" field explaining WHY this action is being performed
- Return an empty array [] if the task cannot be accomplished
- Your ENTIRE response should be parseable as JSON

RESPONSE FORMAT: Start your response with [ and end with ]`
            }
          ]
        }
      ]
    })

    // Clean up temp file
    fs.unlinkSync(screenshotPath)

    // Parse response
    const content = response.choices[0].message.content
    if (!content) {
      throw new Error('Unexpected empty response from GPT-4')
    }

    console.log('📄 GPT-4 Full Response:', content)

    // Try to extract JSON array - look for the last complete array in the response
    const jsonMatch = content.match(/\[[\s\S]*\]/g)
    if (!jsonMatch || jsonMatch.length === 0) {
      console.error('❌ Could not find JSON array in response:', content)
      throw new Error('Could not extract JSON array from GPT-4 response')
    }

    // Use the last match (in case there are multiple arrays)
    const jsonString = jsonMatch[jsonMatch.length - 1]
    console.log('📋 Extracted JSON:', jsonString)

    const steps: ActionStep[] = JSON.parse(jsonString)
    console.log(`✅ Generated ${steps.length} steps:`, JSON.stringify(steps, null, 2))

    // Limit to maximum 5 steps for reliability
    if (steps.length > 5) {
      console.warn(`⚠️ AI generated ${steps.length} steps, limiting to first 5 for safety`)
      return steps.slice(0, 5)
    }

    return steps
  } catch (error: any) {
    console.error('❌ AI Action failed:', error)
    throw new Error(`AI Action failed: ${error.message}`)
  }
}
