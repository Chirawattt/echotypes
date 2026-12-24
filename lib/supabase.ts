import { createClient } from '@supabase/supabase-js'

// Server only: this key skips row level security. Never import this file from a component or hook.
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)
