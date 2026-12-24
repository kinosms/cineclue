import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'

function parseVersion(version) {
  const value = String(version || '').trim()

  if (!/^\d+\.\d+\.\d+$/.test(value)) {
    throw new Error('Invalid app version')
  }

  return value.split('.').map(Number)
}

export function compareVersions(current, minimum) {
  const a = parseVersion(current)
  const b = parseVersion(minimum)

  for (let i = 0; i < 3; i++) {
    if (a[i] > b[i]) return 1
    if (a[i] < b[i]) return -1
  }

  return 0
}

export async function checkAppUpdatePolicy() {
  if (!Capacitor.isNativePlatform()) {
    return { required: false }
  }

  const platform = Capacitor.getPlatform()

  if (!['ios', 'android'].includes(platform)) {
    return { required: false }
  }

  const info = await App.getInfo()
  const currentVersion = info.version

  parseVersion(currentVersion)

  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_KEY

  if (!baseUrl || !key) {
    throw new Error('Update policy configuration missing')
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 10000)

  try {
    const url = new URL(
      '/rest/v1/app_update_policy',
      baseUrl
    )

    url.searchParams.set('platform', `eq.${platform}`)
    url.searchParams.set('select', 'min_supported_version')

    const response = await fetch(url.toString(), {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`
      },
      cache: 'no-store',
      signal: controller.signal
    })

    if (!response.ok) {
      throw new Error('Update policy request failed')
    }

    const rows = await response.json()

    if (!Array.isArray(rows) || rows.length !== 1) {
      throw new Error('Update policy missing')
    }

    const minimumVersion = rows[0].min_supported_version

    return {
      platform,
      currentVersion,
      minimumVersion,
      required: minimumVersion !== null &&
        compareVersions(currentVersion, minimumVersion) < 0
    }
  } finally {
    clearTimeout(timeout)
  }
}
