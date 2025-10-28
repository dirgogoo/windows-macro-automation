# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Windows Automation Manager is an Electron-based desktop application that enables Windows automation through a visual macro editor. It combines Windows automation APIs, AI-powered verification/actions (via OpenAI), and persistent storage (Supabase) to create, execute, and manage automation macros.

**Stack:**
- **Frontend:** React 19 + TypeScript + Vite + TailwindCSS
- **Backend:** Electron (main process) + Node.js
- **Database:** Supabase (PostgreSQL)
- **AI:** OpenAI GPT-4 Vision (for screenshot analysis and action generation)
- **Automation:** Windows automation via PowerShell, nutjs, uiohook-napi

## Architecture

### Electron Process Architecture

This is a standard Electron app with three processes:

1. **Main Process** (`src/main/`)
   - Entry point: `src/main/index.ts`
   - IPC handlers: `src/main/ipc/handlers.ts`
   - Windows automation client: `src/main/mcp/windows-client.ts`
   - Supabase client: `src/main/mcp/supabase-client.ts`
   - Execution engine: `src/main/executor/engine.ts`
   - AI executor: `src/main/ai/ai-executor.ts`
   - Event recorder: `src/main/mcp/event-recorder.ts`

2. **Preload Process** (`src/preload/`)
   - Bridge between main and renderer: `src/preload/index.ts`
   - Exposes safe IPC APIs to renderer via `window.electron`

3. **Renderer Process** (`src/renderer/`)
   - React app entry: `src/renderer/main.tsx`
   - Main component: `src/renderer/App.tsx`
   - Dashboard: `src/renderer/components/Dashboard.tsx`
   - Macro editor: `src/renderer/pages/MacroEditor.tsx`

### Key Systems

**Execution Engine** (`src/main/executor/engine.ts`):
- Executes macro steps sequentially
- Handles variable interpolation (`{{variableName}}`)
- Evaluates conditions for control flow (If/Else, While)
- Supports control flow: For loops, While loops, Try/Catch, If/Else
- Logs execution progress and sends to renderer via IPC
- Tracks applications to close after execution

**Windows Client** (`src/main/mcp/windows-client.ts`):
- Wraps Windows automation operations (click, type, launch, etc.)
- Uses PowerShell for launching apps
- Uses nutjs for mouse/keyboard operations
- Records user events (clicks, keypresses, scrolls)
- Integrates with AI executor for verification/action steps

**AI Integration** (`src/main/ai/ai-executor.ts`):
- **Verification Tool**: Analyzes screenshots and returns boolean/string/number based on user prompt
- **Action Tool**: Takes user goal + screenshot, generates multi-step automation plan
- Uses OpenAI GPT-4 Vision API with structured outputs (Zod schemas)

**Supabase Client** (`src/main/mcp/supabase-client.ts`):
- Manages macros (CRUD operations)
- Creates and updates execution records
- Schema: `macros` table (id, name, description, steps, variables, hotkey, run_count, etc.)
- Schema: `executions` table (id, macro_id, status, started_at, finished_at, logs, error, etc.)

**Macro Structure:**
```typescript
{
  id: string
  name: string
  description?: string
  steps: Step[]          // Array of automation steps
  variables: Variable[]  // Array of variable declarations
  hotkey?: string
  run_count: number
  last_run?: string
}
```

**Step Structure:**
- Every step has `tool` (e.g., `mcp__windows-mcp__Click-Tool`) and `params` (object with tool-specific parameters)
- Steps can contain nested steps (control flow like If/Else, For loops)
- Steps support `goto` parameter for jumping to specific step numbers

## Development Commands

### Setup
```bash
npm install
```

### Development
```bash
npm run dev
# Starts electron-vite in dev mode
# Opens DevTools automatically
# Loads from http://localhost:5173
```

### Build
```bash
npm run build
# Builds all three processes (main, preload, renderer)
# Output: dist-electron/
```

### Package
```bash
npm run pack
# Packages app for current platform (no installer)
# Output: dist/
```

### Distribution
```bash
npm run dist
# Creates distributable installer for current platform
# Uses electron-builder configuration from electron-builder.yml
```

### Database Migration
```bash
node run-migration.js
# Runs SQL migrations in supabase/migrations/
# Currently: add_variables_column.sql
```

## Environment Variables

Required environment variables (create `.env` file):

```bash
# Supabase (hardcoded in supabase-client.ts - consider moving to .env)
VITE_SUPABASE_URL=https://ojxwprpwvkjnbrpqyhaz.supabase.co
VITE_SUPABASE_ANON_KEY=your_key_here

# OpenAI (required for AI Verification/Action tools)
OPENAI_API_KEY=your_openai_api_key_here
```

**Note:** The Supabase credentials are currently hardcoded in `src/main/mcp/supabase-client.ts` (lines 3-4) and `run-migration.js` (lines 4-5). Consider moving these to environment variables for better security.

## Key Features

### Macro System
- **Visual Editor**: Drag-and-drop step ordering using @dnd-kit
- **Step Types**: Click, Type, Wait, Launch, Scroll, Key, Shortcut, Move, Drag, Resize, Switch
- **Control Flow**: If/Else, For loops, While loops, Try/Catch blocks
- **Variables**: Declare variables with types (string, number, boolean), use `{{varName}}` in step parameters
- **Templates**: Pre-built macro templates (e.g., "Open Calculator")
- **Recording**: Record mouse/keyboard events and convert to macro steps

### AI Tools
1. **AI Verification**:
   - Takes screenshot + user prompt
   - Returns boolean/string/number
   - Can save result to variable
   - Example: "Is the calculator window open?" → true/false

2. **AI Action**:
   - Takes screenshot + user goal
   - Generates multi-step automation plan
   - Steps are executed inline during macro execution
   - Example: "Fill out the form with name John Doe" → generates Click + Type steps

### Execution System
- **Execution Speed Modes**: Safe (slower, more reliable), Balanced (default), Fast
- **Real-time Logging**: Execution logs streamed to UI via IPC
- **Error Handling**: Try/Catch blocks, execution status tracking (running/success/failed)
- **App Lifecycle**: Track launched apps and close them after execution (if `closeOnFinish=true`)

## IPC Communication

The app uses Electron IPC for main ↔ renderer communication. Key channels:

**From Renderer to Main:**
- `macro:get-all` → Get all macros
- `macro:get` → Get single macro by ID
- `macro:create` → Create new macro
- `macro:update` → Update existing macro
- `macro:delete` → Delete macro
- `macro:execute` → Execute macro by ID
- `recording:start` → Start recording events
- `recording:stop` → Stop recording
- `recording:get-steps` → Get recorded steps
- `speed:get` → Get current execution speed
- `speed:set` → Set execution speed

**From Main to Renderer:**
- `execution-log` → Real-time execution logs
- `recording-event` → Recording events (clicks, keypresses, etc.)

## Common Patterns

### Adding a New Tool/Step Type

1. Add tool definition in step form modal (`StepFormModal.tsx`)
2. Add case in execution engine (`executor/engine.ts` → `executeStep()`)
3. Implement tool logic in windows client (`windows-client.ts`)
4. Add corresponding step card component if needed (e.g., `IfElseStepCard.tsx`)

### Variable Interpolation

Variables use double curly braces: `{{variableName}}`
- Declared in macro's `variables` array
- Interpolated in `executor/engine.ts` → `interpolateVariables()`
- Can be set via "Set Variable" step or AI Verification output

### Control Flow Execution

Control flow steps (If/Else, For, While) contain nested `steps` arrays:
- Nested steps are executed recursively via `executeStep()`
- Each nested step supports full feature set (including more control flow)
- Loop variables are temporary (cleaned up after loop completes)

## Testing

No automated tests currently. Testing is manual:
1. Run `npm run dev`
2. Create macro in visual editor
3. Execute and verify behavior
4. Check execution logs in UI

## Known Limitations

1. **Windows Only**: Uses Windows-specific APIs (PowerShell, nutjs)
2. **Single Screen**: Screenshot capture only captures first screen
3. **Hardcoded Credentials**: Supabase URL/key in source code (security concern)
4. **No Hotkey System Yet**: Hotkey field exists but not wired up to global hotkey listener
5. **No MCP Server**: Despite the folder name `mcp/`, this is not an MCP server—it's a standalone Electron app

## Code Style Notes

- TypeScript strict mode enabled
- React 19 with functional components + hooks
- Tailwind for styling (config in `tailwind.config.js`)
- Async/await preferred over promises
- Console logging for debugging (`✅`, `❌`, `🤖` emojis used)
