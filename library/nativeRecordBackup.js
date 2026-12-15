import { useEffect, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { supabase, getNativeRestoreClient, NATIVE_RESTORE_STORAGE } from './supabase'
import { restorePendingWrites } from './pendingWrites'

const MARKER = 'cineclue_native_record_pending'
const REDIRECT = 'com.cineclue.app://auth'
const providers = ['google', 'kakao']
function clearIsolated() {
  localStorage.removeItem(NATIVE_RESTORE_STORAGE)
  localStorage.removeItem(NATIVE_RESTORE_STORAGE + '-code-verifier')
}
function clearSnapshot() {
  for (const key of ['cineclue_session','cineclue_current_session','cineclue_app_snapshot']) localStorage.removeItem(key)
}
export function useNativeRecordBackup() {
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const handling = useRef(false)
  const cancelTimer = useRef(null)
  function finish() {
    clearTimeout(cancelTimer.current)
    localStorage.removeItem(MARKER)
    clearIsolated()
    lock.current = false
    handling.current = false
    setBusy(false)
  }
  async function start(kind, provider) {
    if (!Capacitor.isNativePlatform() || lock.current || !providers.includes(provider)) return
    lock.current = true; setBusy(true)
    try {
      const {data, error} = await supabase.auth.getUser()
      if (error || !data?.user) throw error || new Error('현재 계정을 확인할 수 없습니다.')
      const user = data.user
      if (kind === 'link' && !user.is_anonymous) throw new Error('이미 연동된 계정입니다.')
      const check = await supabase.rpc('cineclue_check_session')
      if (check.error) throw check.error
      if (kind === 'link' && check.data !== true) throw new Error('비활성 세션입니다.')
      if (kind === 'recover' && check.data !== false) throw new Error('비활성 세션이 아닙니다.')
      if (kind !== 'recover' && check.data !== true) throw new Error('기존 기록을 다시 불러와 주세요.')
      if (check.data === true) await restorePendingWrites(supabase, user.id)
      clearIsolated()
      localStorage.setItem(MARKER, JSON.stringify({kind, provider, sourceId:user.id, started:Date.now()}))
      const options = {redirectTo:REDIRECT, skipBrowserRedirect:true, queryParams:provider === 'google' ? {prompt:'select_account'} : {}}
      const result = kind === 'link' ? await supabase.auth.linkIdentity({provider, options}) : await getNativeRestoreClient().auth.signInWithOAuth({provider, options})
      if (result.error || !result.data?.url) throw result.error || new Error('인증 URL 없음')
      await Browser.open({url:result.data.url})
    } catch(e) { finish(); alert('게임 기록 인증 실패: '+e.message) }
  }
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let disposed = false, listeners = []
    async function callback(event) {
      let url, pending
      try { url = new URL(event.url); pending = JSON.parse(localStorage.getItem(MARKER) || 'null') } catch { return }
      if (url.protocol !== 'com.cineclue.app:' || url.hostname !== 'auth' || !pending || handling.current) return
      handling.current = true; lock.current = true; setBusy(true); clearTimeout(cancelTimer.current)
      let reload = false
      try {
        if (Date.now()-pending.started > 30*60*1000) throw new Error('인증 시간이 만료되었습니다.')
        const code = url.searchParams.get('code')
        if (!code) throw new Error('인증이 취소되었거나 실패했습니다.')
        const current = await supabase.auth.getUser()
        if (current.error || current.data?.user?.id !== pending.sourceId) throw new Error('현재 계정이 변경되었습니다.')
        if (pending.kind === 'link') {
          const {data,error} = await supabase.auth.exchangeCodeForSession(code)
          if (error || data?.user?.id !== pending.sourceId || data.user.is_anonymous) throw error || new Error('연동 계정 확인 실패')
          const activation = await supabase.rpc('cineclue_activate_session')
          if (activation.error || activation.data !== true) throw activation.error || new Error('활성 세션 등록 실패')
          reload = true
        } else {
          const isolated = getNativeRestoreClient()
          const {data,error} = await isolated.auth.exchangeCodeForSession(code)
          if (error || !data?.session || !data.user || data.user.is_anonymous) throw error || new Error('SNS 계정 확인 실패')
          if (pending.kind === 'recover' && data.user.id !== pending.sourceId) throw new Error('기존에 연동한 계정을 선택해 주세요.')
          const profile = await isolated.from('characters').select('nickname,score').eq('auth_user_id',data.user.id).single()
          if (profile.error || !profile.data) throw new Error('불러올 게임 기록이 없습니다.')
          await Browser.close().catch(()=>{})
          if (!window.confirm(`기존 게임 기록\n닉네임: ${profile.data.nickname}\n점수: ${profile.data.score}점\n\n현재 기록과 합산되지 않습니다. 불러오시겠습니까?`)) return
          const source = await supabase.auth.getUser()
          if (source.error || source.data?.user?.id !== pending.sourceId) throw new Error('현재 계정이 변경되었습니다.')
          if (pending.kind !== 'recover') await restorePendingWrites(supabase, pending.sourceId)
          const activation = await isolated.rpc('cineclue_activate_session')
          if (activation.error || activation.data !== true) throw activation.error || new Error('활성 세션 등록 실패')
          const result = await supabase.auth.setSession({access_token:data.session.access_token,refresh_token:data.session.refresh_token})
          if (result.error) throw result.error
          reload = true
        }
      } catch(e) { alert('게임 기록 인증 실패: '+e.message) }
      finally {
        await Browser.close().catch(()=>{})
        finish()
        if (reload) { clearSnapshot(); window.location.reload() }
      }
    }
    async function setup() {
      const add = async promise => { const l = await promise; if (disposed) await l.remove(); else listeners.push(l) }
      await add(App.addListener('appUrlOpen', callback))
      await add(Browser.addListener('browserFinished', () => {
        clearTimeout(cancelTimer.current)
        cancelTimer.current = setTimeout(()=>{ if (!handling.current && localStorage.getItem(MARKER)) finish() }, 1500)
      }))
      if (disposed) return
      const launch = await App.getLaunchUrl()
      if (launch?.url) await callback(launch)
      if (!handling.current && localStorage.getItem(MARKER)) finish()
    }
    setup().catch(console.error)
    return ()=>{disposed=true; clearTimeout(cancelTimer.current); listeners.forEach(l=>l.remove())}
  }, [])
  return {busy, start}
}
