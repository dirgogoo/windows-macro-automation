import { uIOhook, UiohookKey, UiohookMouseEvent, UiohookKeyboardEvent } from 'uiohook-napi'

interface RecordedEvent {
  type: 'click' | 'keypress' | 'wheel'
  timestamp: number
  data: any
}

class EventRecorder {
  private isRecording = false
  private events: RecordedEvent[] = []
  private typingBuffer: string[] = []
  private lastTypingLocation: number[] | null = null
  private lastEventTime = 0
  private typingTimeout: NodeJS.Timeout | null = null
  private TYPING_DELAY = 1000 // 1 segundo sem digitar = novo step
  private isHookStarted = false

  startRecording() {
    console.log('🎬 Starting event recording...')
    this.isRecording = true
    this.events = []
    this.typingBuffer = []
    this.lastTypingLocation = null
    this.lastEventTime = Date.now()

    // Start the hook only if not already started
    if (!this.isHookStarted) {
      try {
        console.log('📝 Registering event handlers...')

        // Universal input listener - handles ALL events
        uIOhook.on('input', (e: any) => {
          if (!this.isRecording) return

          // Event types from uiohook-napi
          const EVENT_KEY_PRESSED = 4
          const EVENT_KEY_RELEASED = 5
          const EVENT_MOUSE_CLICKED = 6
          const EVENT_MOUSE_PRESSED = 7
          const EVENT_MOUSE_RELEASED = 8
          const EVENT_MOUSE_MOVED = 9
          const EVENT_MOUSE_WHEEL = 11

          // Handle mouse press (clicks)
          if (e.type === EVENT_MOUSE_PRESSED) {
            console.log(`🖱️ MOUSE PRESSED at [${e.x}, ${e.y}] button=${e.button}`)

            this.flushTypingBuffer()

            const event: RecordedEvent = {
              type: 'click',
              timestamp: Date.now(),
              data: {
                x: e.x,
                y: e.y,
                button: this.mapButton(e.button as number),
                clicks: 1
              }
            }
            this.events.push(event)
            console.log(`✅ Click recorded! Total steps: ${this.events.length}`)
          }

          // Handle keyboard press
          else if (e.type === EVENT_KEY_PRESSED) {
            console.log(`⌨️ KEY PRESSED: keycode=${e.keycode}`)

            const char = this.mapKeyCode(e.keycode)
            if (char) {
              if (!this.lastTypingLocation) {
                this.lastTypingLocation = [960, 540]
              }

              this.typingBuffer.push(char)
              this.resetTypingTimeout()
              this.lastEventTime = Date.now()
              console.log(`📝 Typing buffer: "${this.typingBuffer.join('')}"`)
            }
          }

          // Handle mouse wheel
          else if (e.type === EVENT_MOUSE_WHEEL) {
            console.log(`🎡 WHEEL at [${e.x}, ${e.y}] rotation=${e.rotation}`)

            this.flushTypingBuffer()

            const event: RecordedEvent = {
              type: 'wheel',
              timestamp: Date.now(),
              data: {
                x: e.x,
                y: e.y,
                rotation: e.rotation,
                direction: e.rotation > 0 ? 'up' : 'down'
              }
            }
            this.events.push(event)
            console.log(`✅ Scroll recorded! Total steps: ${this.events.length}`)
          }

          // Debug: show mouse move occasionally
          else if (e.type === EVENT_MOUSE_MOVED) {
            if (Date.now() % 500 < 20) { // Show roughly every 500ms
              console.log('🐭 Mouse move detected')
            }
          }
        })

        console.log('🚀 Starting uIOhook...')
        try {
          uIOhook.start()
          this.isHookStarted = true
          console.log('✅ uIOhook started successfully!')

          // Test if events are actually being received
          setTimeout(() => {
            console.log('🔍 Testing event listeners...')
            console.log(`📊 Current state: isRecording=${this.isRecording}, isHookStarted=${this.isHookStarted}`)
            console.log('💡 Try moving your mouse or clicking now!')
          }, 1000)
        } catch (err) {
          console.error('❌ CRITICAL ERROR starting uIOhook:', err)
          console.error('Stack:', err.stack)
          throw err
        }
      } catch (error) {
        console.error('❌ Failed to start uIOhook:', error)
        throw error
      }
    } else {
      console.log('ℹ️ uIOhook already running, just enabling recording')
    }

    console.log('✅ Event recording started - Try clicking or typing now!')
  }

  stopRecording() {
    console.log('🛑 Stopping event recording...')
    this.isRecording = false
    this.flushTypingBuffer() // Flush any remaining typing

    // Don't stop the hook or remove listeners - just stop processing events
    // The isRecording flag in each handler will prevent further event processing

    // Convert events to steps
    const steps = this.convertEventsToSteps()
    console.log(`✅ Recording stopped. Captured ${steps.length} steps`)

    // Clear state but keep a copy of events for the return
    const eventsCopy = [...this.events]
    this.events = []
    this.typingBuffer = []
    this.lastTypingLocation = null

    return steps
  }

  private resetTypingTimeout() {
    if (this.typingTimeout) {
      clearTimeout(this.typingTimeout)
    }

    this.typingTimeout = setTimeout(() => {
      this.flushTypingBuffer()
    }, this.TYPING_DELAY)
  }

  private flushTypingBuffer() {
    if (this.typingBuffer.length > 0 && this.lastTypingLocation) {
      const text = this.typingBuffer.join('')
      const event: RecordedEvent = {
        type: 'keypress',
        timestamp: Date.now(),
        data: {
          text,
          location: this.lastTypingLocation
        }
      }
      this.events.push(event)
      console.log(`⌨️ Typing recorded: "${text}"`)

      this.typingBuffer = []
    }

    if (this.typingTimeout) {
      clearTimeout(this.typingTimeout)
      this.typingTimeout = null
    }
  }

  private mapButton(button: number): string {
    switch (button) {
      case 1: return 'left'
      case 2: return 'right'
      case 3: return 'middle'
      default: return 'left'
    }
  }

  private mapKeyCode(keycode: number): string | null {
    // Map common keycodes to characters
    // This is a simplified mapping - you may need to expand it

    // Letters (a-z)
    if (keycode >= 65 && keycode <= 90) {
      return String.fromCharCode(keycode + 32) // lowercase
    }

    // Numbers (0-9)
    if (keycode >= 48 && keycode <= 57) {
      return String.fromCharCode(keycode)
    }

    // Space
    if (keycode === 32) {
      return ' '
    }

    // Special keys - return null for now (could be mapped to special steps)
    return null
  }

  private convertEventsToSteps() {
    const steps: any[] = []

    for (const event of this.events) {
      switch (event.type) {
        case 'click':
          steps.push({
            tool: 'mcp__windows-mcp__Click-Tool',
            params: {
              loc: [event.data.x, event.data.y],
              button: event.data.button,
              clicks: event.data.clicks
            }
          })
          break

        case 'keypress':
          steps.push({
            tool: 'mcp__windows-mcp__Type-Tool',
            params: {
              loc: event.data.location,
              text: event.data.text,
              clear: false,
              press_enter: false
            }
          })
          break

        case 'wheel':
          steps.push({
            tool: 'mcp__windows-mcp__Scroll-Tool',
            params: {
              direction: event.data.direction,
              wheel_times: 1,
              loc: [event.data.x, event.data.y]
            }
          })
          break
      }
    }

    return steps
  }

  getEvents() {
    return this.events
  }

  isCurrentlyRecording() {
    return this.isRecording
  }
}

export const eventRecorder = new EventRecorder()
