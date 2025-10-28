import { createClient, SupabaseClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://ojxwprpwvkjnbrpqyhaz.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9qeHdwcnB3dmtqbmJycHF5aGF6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAxMDY4MTUsImV4cCI6MjA3NTY4MjgxNX0.ukN6e_hh68arjHWCAhDLdMat9h6zQcOm0Sgsw67nGy8'

class SupabaseClient {
  private client: SupabaseClient

  constructor() {
    this.client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    console.log('✅ Supabase Client initialized')
  }

  // Macros
  async getMacros() {
    const { data, error } = await this.client
      .from('macros')
      .select('*')
      .order('updated_at', { ascending: false })

    if (error) throw error

    // Ensure variables is always an array
    const macros = data || []
    return macros.map(macro => ({
      ...macro,
      variables: macro.variables || []
    }))
  }

  async getMacro(id: string) {
    const { data, error } = await this.client
      .from('macros')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error

    // Ensure variables is always an array
    if (data) {
      data.variables = data.variables || []
    }

    return data
  }

  async createMacro(macro: any) {
    const { data, error } = await this.client
      .from('macros')
      .insert({
        name: macro.name,
        description: macro.description || null,
        steps: macro.steps,
        variables: macro.variables || [],
        params: macro.params || null,
        hotkey: macro.hotkey || null
      })
      .select()
      .single()

    if (error) throw error
    return data
  }

  async updateMacro(id: string, updates: any) {
    const payload: any = {}

    if (updates.name !== undefined) payload.name = updates.name
    if (updates.description !== undefined) payload.description = updates.description
    if (updates.steps !== undefined) payload.steps = updates.steps
    if (updates.variables !== undefined) payload.variables = updates.variables
    if (updates.params !== undefined) payload.params = updates.params
    if (updates.hotkey !== undefined) payload.hotkey = updates.hotkey
    if (updates.last_run !== undefined) payload.last_run = updates.last_run
    if (updates.run_count !== undefined) payload.run_count = updates.run_count

    payload.updated_at = new Date().toISOString()

    const { data, error } = await this.client
      .from('macros')
      .update(payload)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  }

  async deleteMacro(id: string) {
    const { error } = await this.client
      .from('macros')
      .delete()
      .eq('id', id)

    if (error) throw error
  }

  // Executions
  async createExecution(macroId: string) {
    const { data, error } = await this.client
      .from('executions')
      .insert({
        macro_id: macroId,
        status: 'running'
      })
      .select()
      .single()

    if (error) throw error
    return data
  }

  async updateExecution(id: string, updates: any) {
    const payload: any = {}

    if (updates.status !== undefined) payload.status = updates.status
    if (updates.finished_at) payload.finished_at = new Date().toISOString()
    if (updates.error !== undefined) payload.error = updates.error
    if (updates.logs !== undefined) payload.logs = updates.logs
    if (updates.screenshots !== undefined) payload.screenshots = updates.screenshots

    const { error } = await this.client
      .from('executions')
      .update(payload)
      .eq('id', id)

    if (error) throw error
  }

  async getExecutions(macroId?: string) {
    let query = this.client
      .from('executions')
      .select('*')
      .order('started_at', { ascending: false })
      .limit(50)

    if (macroId) {
      query = query.eq('macro_id', macroId)
    }

    const { data, error } = await query

    if (error) throw error
    return data || []
  }
}

export const supabaseClient = new SupabaseClient()
