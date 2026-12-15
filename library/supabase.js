import { createClient } from '@supabase/supabase-js'
import { monitoredFetch } from './networkManager'

export const ENABLE_SOCIAL_LOGIN = false
// Temporary web-only PKCE callback for the designated linking test.
export const LINK_TEST_USER = '0339a3b5-cd08-490f-a76c-bd98ed9edeab'
export const KAKAO_TEST_USER = 'e9b73dd8-4917-4e45-b37c-164cddd30df8'
export const LINK_TEST_USERS = [LINK_TEST_USER, KAKAO_TEST_USER]
export const testProvider = id => id === KAKAO_TEST_USER ? 'kakao' : 'google'
export const LINK_TEST_MARKER = 'cineclue_google_link_test'
function isLinkTestCallback() {
  try {
    return typeof window !== 'undefined' &&
      !window.Capacitor?.isNativePlatform?.() &&
      ['localhost','127.0.0.1','[::1]'].includes(window.location.hostname) &&
      LINK_TEST_USERS.includes(sessionStorage.getItem(LINK_TEST_MARKER)) &&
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

export const RESTORE_TEST_USERS = [

  'cc2c255f-2c3a-4647-a5be-d5ecb1ae2dfe',

  'e024f733-e780-4e0f-b69f-a62e195a5687',

  '431d8d1b-ad29-4894-9ea5-03b1bfb79769'

];
export const RESTORE_TEST_MARKER = 'cineclue_restore_test_pending'
let restoreClient
export function getRestoreTestClient() {
  if (!restoreClient) restoreClient = createClient(SUPABASE_URL, SUPABASE_KEY, {
    global: { fetch: monitoredFetch },
    auth: { flowType: 'pkce', detectSessionInUrl: false, persistSession: true,
      autoRefreshToken: false, storage: window.sessionStorage,
      storageKey: 'cineclue-restore-test-auth' }
  })
  return restoreClient
}

// Separate PKCE storage: a restore preview must never replace the current game session.
export const NATIVE_RESTORE_STORAGE = 'cineclue-native-restore-auth'
let nativeRestoreClient
export function getNativeRestoreClient() {
  if (!nativeRestoreClient) nativeRestoreClient = createClient(SUPABASE_URL, SUPABASE_KEY, {
    global: { fetch: monitoredFetch },
    auth: { flowType: 'pkce', detectSessionInUrl: false, persistSession: true,
      autoRefreshToken: false, storage: window.localStorage, storageKey: NATIVE_RESTORE_STORAGE }
  })
  return nativeRestoreClient
}
