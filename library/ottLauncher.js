import { Capacitor, registerPlugin } from '@capacitor/core'
import { AppLauncher } from '@capacitor/app-launcher'

const OttLauncher = registerPlugin('OttLauncher')

const providers = {
  netflix: {
    name: '넷플릭스',
    packageName: 'com.netflix.mediaclient',
    appStoreId: '363590051',
    ios: id => `nflx://www.netflix.com/title/${id}`,
    android: id => `https://www.netflix.com/title/${id}`
  },

  disneyplus: {
    name: '디즈니+',
    packageName: 'com.disney.disneyplus',
    appStoreId: '1446075923',
    ios: id => `https://www.disneyplus.com/browse/entity-${id}`,
    android: id => `https://www.disneyplus.com/browse/entity-${id}`
  },

  tving: {
    name: '티빙',
    packageName: 'net.cj.cjhv.gs.tving',
    appStoreId: '400101401',
    ios: id => `tvingapp://play?ver=0&type=mv&cd=${id}`,
    android: id => `https://www.tving.com/contents/${id}`
  },

  coupangplay: {
    name: '쿠팡플레이',
    packageName: 'com.coupang.mobile.play',
    appStoreId: '1536885649',
    ios: id => `coupangplay://cdp?title_id=${id}`,
    android: id => `coupangplay://cdp?title_id=${id}`
  },

  wavve: {
    name: '웨이브',
    packageName: 'kr.co.captv.pooqV2',
    appStoreId: '987782077',
    ios: id => `https://deep.wavve.com/content/${id}?contentType=movie`,
    android: id => `https://deep.wavve.com/content/${id}?contentType=movie`
  },

  watcha: {
    name: '왓챠',
    packageName: 'com.frograms.wplay',
    appStoreId: '1096493180',
    ios: id => `watchaplay://contents/${id}`,
    android: id => `https://watcha.com/ko/contents/${id}`
  }
}

const appOnlyProviders = new Set(['tving', 'wavve', 'watcha'])

const iosAppUrls = {
  tving: 'tvingapp://',
  wavve: 'https://deep.wavve.com/',
  watcha: 'watchaplay://'
}

export function canOpenOttTitle(provider, contentId, mediaType) {
  if (
    Capacitor.isNativePlatform() &&
    appOnlyProviders.has(provider)
  ) {
    return true
  }

  return (
    Capacitor.isNativePlatform() &&
    ['netflix', 'disneyplus'].includes(provider) &&
    Object.prototype.hasOwnProperty.call(providers, provider) &&
    /^[a-zA-Z0-9_-]{1,128}$/.test(String(contentId ?? '')) &&
    mediaType !== 'tv'
  )
}

export async function openOttTitle(provider, contentId, mediaType) {
  if (!canOpenOttTitle(provider, contentId, mediaType)) {
    throw new Error('작품 연결 정보를 확인할 수 없습니다.')
  }

  const platform = Capacitor.getPlatform()
  const config = providers[provider]
  if (platform === 'android' && appOnlyProviders.has(provider)) {
    return await OttLauncher.openApp({
      packageName: config.packageName
    })
  }

  if (platform === 'ios' && appOnlyProviders.has(provider)) {
    return await OttLauncher.openTitle({
      url: iosAppUrls[provider],
      packageName: config.packageName
    })
  }

  const id = encodeURIComponent(String(contentId))
  const url = config[platform](id)

  return await OttLauncher.openTitle({
    url,
    packageName: config.packageName
  })
}

export async function openOttStore(provider) {
  if (
    !Capacitor.isNativePlatform() ||
    !Object.prototype.hasOwnProperty.call(providers, provider)
  ) {
    throw new Error('지원하지 않는 OTT입니다.')
  }

  const config = providers[provider]
  const platform = Capacitor.getPlatform()

  const url = platform === 'ios'
    ? `itms-apps://itunes.apple.com/app/id${config.appStoreId}`
    : `market://details?id=${config.packageName}`

  const result = await AppLauncher.openUrl({ url })

  if (!result.completed) {
    throw new Error('스토어를 열 수 없습니다.')
  }

  return result
}
