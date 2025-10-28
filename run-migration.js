import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'

const SUPABASE_URL = 'https://ojxwprpwvkjnbrpqyhaz.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9qeHdwcnB3dmtqbmJycHF5aGF6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAxMDY4MTUsImV4cCI6MjA3NTY4MjgxNX0.ukN6e_hh68arjHWCAhDLdMat9h6zQcOm0Sgsw67nGy8'

const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

async function runMigration() {
  try {
    console.log('📝 Reading migration file...')
    const sql = readFileSync('./supabase/migrations/add_variables_column.sql', 'utf-8')

    console.log('🚀 Executing migration...')
    const { data, error } = await client.rpc('exec_sql', { query: sql })

    if (error) {
      console.error('❌ Migration failed:', error)
      process.exit(1)
    }

    console.log('✅ Migration completed successfully!')
    process.exit(0)
  } catch (err) {
    console.error('❌ Error:', err)
    process.exit(1)
  }
}

runMigration()
