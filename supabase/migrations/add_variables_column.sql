-- Add variables column to macros table
ALTER TABLE macros ADD COLUMN IF NOT EXISTS variables JSONB DEFAULT '[]'::jsonb;

-- Add comment
COMMENT ON COLUMN macros.variables IS 'Array of variable declarations with name, type, and initial value';
