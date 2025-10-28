import { execa } from 'execa'

/**
 * Captures the next mouse click position globally on Windows.
 * Uses PowerShell to create a temporary form that captures click coordinates.
 *
 * @returns Promise resolving to [x, y] coordinates of the click
 */
export async function pickMousePosition(): Promise<[number, number]> {
  try {
    // PowerShell script that creates a transparent overlay and captures mouse click
    const psScript = `
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

# Create transparent full-screen form
$form = New-Object System.Windows.Forms.Form
$form.FormBorderStyle = 'None'
$form.WindowState = 'Maximized'
$form.BackColor = [System.Drawing.Color]::Black
$form.Opacity = 0.01  # Almost invisible
$form.TopMost = $true
$form.Cursor = [System.Windows.Forms.Cursors]::Cross

# Variable to store click position
$global:clickX = -1
$global:clickY = -1

# Mouse click event handler
$form.Add_MouseClick({
    param($sender, $e)
    $global:clickX = $e.X
    $global:clickY = $e.Y
    $form.Close()
})

# Show form and wait for click
$form.ShowDialog() | Out-Null

# Output coordinates as JSON using PowerShell ConvertTo-Json
@{x=$global:clickX;y=$global:clickY} | ConvertTo-Json -Compress
`

    console.log('📍 Starting mouse position picker...')

    const { stdout } = await execa('powershell', [
      '-NoProfile',
      '-Command',
      psScript
    ])

    console.log('📍 Raw output:', stdout)

    // Parse JSON output
    const match = stdout.match(/\{[^}]+\}/)
    if (!match) {
      throw new Error('Failed to parse mouse position from PowerShell output')
    }

    const result = JSON.parse(match[0])
    const x = parseInt(result.x, 10)
    const y = parseInt(result.y, 10)

    if (isNaN(x) || isNaN(y) || x < 0 || y < 0) {
      throw new Error('Invalid coordinates received')
    }

    console.log(`📍 Mouse position captured: [${x}, ${y}]`)
    return [x, y]

  } catch (error: any) {
    console.error('❌ Failed to pick mouse position:', error.message)
    throw error
  }
}
