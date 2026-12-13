import { createClient } from '@supabase/supabase-js'
import { monitoredFetch } from './networkManager'

export const ENABLE_SOCIAL_LOGIN = false
// Temporary web-only PKCE callback for the designated linking test.
export const LINK_TEST_USER = '0339a3b5-cd08-490f-a76c-bd98ed9edeab'
export const LINK_TEST_MARKER = 'cineclue_google_link_test'
function isLinkTestCallback() {
  try {
    return typeof window !== 'undefined' &&
      !window.Capacitor?.isNativePlatform?.() &&
      sessionStorage.getItem(LINK_TEST_MARKER) === LINK_TEST_USER &&
      new URLSearchParams(window.location.search).has('code')
  } catch { return false }
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY || ''

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY,
  {
    global: { fetch: monitoredFetch },
    auth: {
      flowType: 'pkce',
      detectSessionInUrl: ENABLE_SOCIAL_LOGIN || isLinkTestCallback(),
      persistSession: true,
      autoRefreshToken: true
    }
  }
)