'use client'

import { useEffect } from 'react'
import { Capacitor } from '@capacitor/core'

export default function NativePlatform() {
  useEffect(() => {
    const platform = Capacitor.getPlatform()

    if (Capacitor.isNativePlatform()) {
      document.documentElement.classList.add(
        'native-' + platform
      )
    }
  }, [])

  return null
}
