# Windows Macro Automation

A powerful Windows automation tool built with Electron that enables you to create, record, and execute automation macros with AI-powered capabilities.

## Features

- **Visual Macro Editor** - Drag-and-drop interface for building automation workflows
- **Event Recording** - Record mouse clicks, keypresses, and scrolling into macros
- **AI Integration** - GPT-4 Vision for screenshot analysis and action generation
- **Control Flow** - Support for If/Else, For loops, While loops, and Try/Catch blocks
- **Variables** - Declare and use variables throughout your macros
- **Persistent Storage** - Save macros to Supabase database
- **Execution Tracking** - Real-time logs and execution history

## Tech Stack

- **Frontend:** React 19 + TypeScript + Vite + TailwindCSS
- **Backend:** Electron + Node.js
- **Database:** Supabase (PostgreSQL)
- **AI:** OpenAI GPT-4 Vision API
- **Automation:** Windows PowerShell, nutjs, uiohook-napi

## Setup

### Prerequisites

- Node.js 18+ and npm
- Windows OS
- OpenAI API key
- Supabase account

### Installation

1. Clone the repository:
```bash
git clone https://github.com/dirgogoo/windows-macro-automation.git
cd windows-macro-automation
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```bash
cp .env.example .env
```

4. Add your credentials to `.env`:
```env
VITE_SUPABASE_URL=your_supabase_url_here
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key_here
OPENAI_API_KEY=your_openai_api_key_here
```

5. Run database migration:
```bash
node run-migration.js
```

## Development

```bash
npm run dev
```

Opens the app in development mode with DevTools enabled.

## Build

```bash
npm run build    # Build all processes
npm run pack     # Package app (no installer)
npm run dist     # Create distributable installer
```

## Available Automation Steps

- **Launch** - Open applications
- **Click** - Mouse clicks (left, right, double)
- **Type** - Type text at location
- **Wait** - Delay execution
- **Scroll** - Mouse wheel scrolling
- **Key** - Press individual keys
- **Shortcut** - Press key combinations (Ctrl+C, etc.)
- **Move** - Move mouse to position
- **Drag** - Drag from one position to another
- **Resize** - Resize windows
- **Switch** - Switch between applications

## AI Tools

- **AI Verification** - Analyze screenshots and return boolean/string/number values
- **AI Action** - Generate multi-step automation from natural language goals

## License

ISC
