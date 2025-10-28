// Execution speed configuration
export type ExecutionSpeed = 'safe' | 'balanced' | 'fast'

export interface SpeedConfig {
  clickDelay: number
  clickInterval: number
  typeDelay: number
  typeClearDelay: number
  typeEnterDelay: number
  scrollDelay: number
  dragDelay: number
}

export const SPEED_CONFIGS: Record<ExecutionSpeed, SpeedConfig> = {
  safe: {
    clickDelay: 50,
    clickInterval: 100,
    typeDelay: 200,
    typeClearDelay: 100,
    typeEnterDelay: 100,
    scrollDelay: 100,
    dragDelay: 100
  },
  balanced: {
    clickDelay: 10,
    clickInterval: 30,
    typeDelay: 50,
    typeClearDelay: 30,
    typeEnterDelay: 30,
    scrollDelay: 30,
    dragDelay: 30
  },
  fast: {
    clickDelay: 5,
    clickInterval: 10,
    typeDelay: 20,
    typeClearDelay: 10,
    typeEnterDelay: 10,
    scrollDelay: 10,
    dragDelay: 10
  }
}

// Global speed setting (can be overridden per macro)
let currentSpeed: ExecutionSpeed = 'balanced'

export function setExecutionSpeed(speed: ExecutionSpeed) {
  currentSpeed = speed
  console.log(`⚡ Execution speed set to: ${speed}`)
}

export function getExecutionSpeed(): ExecutionSpeed {
  return currentSpeed
}

export function getSpeedConfig(): SpeedConfig {
  return SPEED_CONFIGS[currentSpeed]
}
