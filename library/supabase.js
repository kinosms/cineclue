import { createClient } from '@supabase/supabase-js'
import { monitoredFetch } from './networkManager'

export const ENABLE_SOCIAL_LOGIN = false

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY || ''

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY,
  {
    global: { fetch: monitoredFetch },
    auth: {
      flowType: 'pkce',
      detectSessionInUrl: ENABLE_SOCIAL_LOGIN,
      persistSession: true,
      autoRefreshToken: true
    }
  }
)