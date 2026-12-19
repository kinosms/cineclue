import { useEffect, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { supabase, getNativeRestoreClient, NATIVE_RESTORE_STORAGE } from './supabase'
import { restorePendingWrites } from './pendingWrites'

const MARKER = 'cineclue_native_record_pending'
const UNLINK_HANDOFF = 'cineclue_unlink_handoff'
const REDIRECT = 'com.cineclue.app://auth'
const providers = ['google', 'kakao']
const providerName = provider => provider === 'kakao' ? '카카오톡' : '구글'
function readPending() {
  try {
    return JSON.parse(localStorage.getItem(MARKER) || 'null')
  } catch {
    return null
  }
}

function clearIsolated() {
  localStorage.removeItem(NATIVE_RESTORE_STORAGE)
  localStorage.removeItem(NATIVE_RESTORE_STORAGE + '-code-verifier')
}
function clearSnapshot() {
  for (const key of ['cineclue_session','cineclue_current_session','cineclue_app_snapshot']) localStorage.removeItem(key)
}
export function useNativeRecordBackup() {
  const [busy, setBusy] = useState(false)
  const [handoffRecovering, setHandoffRecovering] = useState(() =>
    Capacitor.isNativePlatform() &&
    typeof window !== 'undefined' &&
    !!localStorage.getItem(UNLINK_HANDOFF)
  )
  const handoffRecoveryRef = useRef(handoffRecovering)
  const [operation, setOperation] = useState(null)
  const [dialog, setDialog] = useState(null)
  const dialogResolver = useRef(null)

  function askDialog(options) {
    return new Promise(resolve => {
      dialogResolver.current = resolve
      setDialog(options)
    })
  }

  function resolveDialog(value) {
    if (dialog?.loading) return
    const resolve = dialogResolver.current
    dialogResolver.current = null
    setDialog(null)
    resolve?.(value)
  }
  useEffect(() => {
    if (!dialog?.loading) return

    let disposed = false
    let listener = null

    const preventEscape = event => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopImmediatePropagation()
      }
    }

    window.addEventListener('keydown', preventEscape, true)

    if (Capacitor.getPlatform() === 'android') {
      App.addListener('backButton', () => {})
        .then(handle => {
          if (disposed) handle.remove()
          else listener = handle
        })
        .catch(() => {})
    }

    return () => {
      disposed = true
      window.removeEventListener('keydown', preventEscape, true)
      listener?.remove()
    }
  }, [dialog?.loading])

  const lock = useRef(false)
  const handling = useRef(false)
  const cancelTimer = useRef(null)
  function finish() {
    clearTimeout(cancelTimer.current)
    localStorage.removeItem(MARKER)
    clearIsolated()
    setDialog(current => current?.loading ? null : current)

    lock.current = false
    handling.current = false
    setBusy(false); setOperation(null)
  }
  async function reauthenticate(provider = 'google') {
    if (!Capacitor.isNativePlatform() || lock.current || !providers.includes(provider)) return
    lock.current = true
    setBusy(true)
    setOperation(`reauth:${provider}`)

    try {
      const owner = localStorage.getItem('cineclue_auth_owner')
      if (!owner) throw new Error('기존 계정을 확인할 수 없습니다.')

      clearIsolated()
      localStorage.setItem(MARKER, JSON.stringify({
        kind:'reauth',
        provider,
        sourceId:owner,
        started:Date.now()
      }))

      const result = await getNativeRestoreClient().auth.signInWithOAuth({
        provider,
        options:{
          redirectTo:REDIRECT,
          skipBrowserRedirect:true,
          queryParams:provider === 'google' ? {prompt:'select_account'} : {}
        }
      })

      if (result.error || !result.data?.url) {
        throw result.error || new Error('인증 URL 없음')
      }

      await Browser.open({url:result.data.url})
    } catch(e) {
      await askDialog({title:'계정 연결 실패',message:providerName(provider) + ' 인증을 시작하지 못했습니다.',confirm:false,recovery:true})
      finish()
    }
  }

  async function start(kind, provider) {
    if (!Capacitor.isNativePlatform() || lock.current || !providers.includes(provider)) return

    lock.current = true; setBusy(true)
    setOperation(`${kind}:${provider}`)
    try {
      const {data, error} = await supabase.auth.getUser()
      if (error || !data?.user) throw error || new Error('현재 계정을 확인할 수 없습니다.')
      const user = data.user
      const linkedSNS = (user.identities || []).filter(
        i => providers.includes(i.provider)
      )

      if (kind === 'link' && linkedSNS.length > 0) {
        throw new Error(
          '이미 연동된 계정이 있습니다.\n' +
          '새로운 계정을 연동하려면 기존 계정 연동을 해제해 주세요.'
        )
      }
      const check = await supabase.rpc('cineclue_check_session')
      if (check.error) throw check.error
      if (kind === 'link' && check.data !== true) throw new Error('비활성 세션입니다.')
      if (kind === 'recover' && check.data !== false) throw new Error('비활성 세션이 아닙니다.')
      if (kind !== 'recover' && check.data !== true) throw new Error('기존 기록을 다시 불러와 주세요.')
      if (check.data === true) await restorePendingWrites(supabase, user.id)
      clearIsolated()
      localStorage.setItem(MARKER, JSON.stringify({
        kind,
        provider,
        sourceId:user.id,
        started:Date.now()
      }))

      const options = {redirectTo:REDIRECT, skipBrowserRedirect:true, queryParams:provider === 'google' ? {prompt:'select_account'} : {}}
      const result = kind === 'link' ? await supabase.auth.linkIdentity({provider, options}) : await getNativeRestoreClient().auth.signInWithOAuth({provider, options})
      if (result.error || !result.data?.url) throw result.error || new Error('인증 URL 없음')
      await Browser.open({url:result.data.url})
    } catch(e) {
      try {
        await askDialog({
          title:'계정 연결 실패',
          message:e.message || '다시 시도해 주세요.',
          confirm:false
        })
      } finally {
        finish()
      }
    }
  }
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let disposed = false, listeners = []
    async function callback(event) {
      let url, pending
      try { url = new URL(event.url); pending = readPending() } catch { return }
      if (url.protocol !== 'com.cineclue.app:' || url.hostname !== 'auth' || !pending || handling.current) return
      handling.current = true; lock.current = true; setBusy(true); clearTimeout(cancelTimer.current)
      setOperation(`${pending.kind}:${pending.provider}`)
      let reload = false
      try {
        if (Date.now()-pending.started > 30*60*1000) throw new Error('인증 시간이 만료되었습니다.')
        const code = url.searchParams.get('code')
        if (!code) {
          const params = new URLSearchParams(url.hash.slice(1))
          const errorCode = url.searchParams.get('error_code') || params.get('error_code') || ''
          const description = url.searchParams.get('error_description') || params.get('error_description') || ''

          if (
            pending.kind === 'link' &&
            (
              errorCode === 'identity_already_exists' ||
              /identity is already linked/i.test(description)
            )
          ) {
            throw new Error('이미 게임 기록이 보관된 계정입니다.\n기존 게임 기록 불러오기를 이용해 주세요.')
          }

          throw new Error('인증이 취소되었거나 실패했습니다.')
        }
        if (pending.kind === 'reauth' || pending.kind === 'unlink') {
          if (localStorage.getItem('cineclue_auth_owner') !== pending.sourceId) {
            throw new Error('기존 계정 정보가 변경되었습니다.')
          }

          const isolated = getNativeRestoreClient()
          const {data,error} = await isolated.auth.exchangeCodeForSession(code)

          if (error || !data?.session || !data?.user) {
            throw error || new Error(providerName(pending.provider) + ' 인증 실패')
          }

          if (
            data.user.id !== pending.sourceId ||
            !data.user.identities?.some(i => i.provider === pending.provider && (pending.kind !== 'unlink' || i.identity_id === pending.identityId))
          ) {
            throw new Error('기존에 연동했던 ' + providerName(pending.provider) + ' 계정을 선택해 주세요.')
          }

          const profile = await isolated.from('characters')
            .select('nickname,score')
            .eq('auth_user_id',pending.sourceId)
            .single()

          if (profile.error || !profile.data) {
            throw new Error('기존 게임 기록을 확인할 수 없습니다.')
          }

          await Browser.close().catch(()=>{})

          if (pending.kind !== 'unlink' && !await askDialog({title:'기존 게임 기록',profile:profile.data,message:'기존 기록을 다시 연결하시겠습니까?',confirm:true,confirmLabel:'다시 연결', recovery:true})) return

          if (localStorage.getItem('cineclue_auth_owner') !== pending.sourceId) {
            throw new Error('기존 계정 정보가 변경되었습니다.')
          }

          const activation = await isolated.rpc('cineclue_activate_session')
          if (activation.error || activation.data !== true) {
            throw new Error('활성 세션 등록 실패')
          }

          const result = await supabase.auth.setSession({
            access_token:data.session.access_token,
            refresh_token:data.session.refresh_token
          })

          if (result.error || result.data?.user?.id !== pending.sourceId) {
            throw new Error('기존 계정 연결 실패')
          }

          if (pending.kind === 'unlink') {
            await completeUnlink(pending.provider, pending.sourceId, pending.identityId)
          }
          reload = true
          return
        }

        const current = await supabase.auth.getUser()
        if (current.error || current.data?.user?.id !== pending.sourceId) throw new Error('현재 계정이 변경되었습니다.')
        if (pending.kind === 'link') {
          const {data,error} = await supabase.auth.exchangeCodeForSession(code)
          if (error || data?.user?.id !== pending.sourceId || !data.user.identities?.some(i => i.provider === pending.provider)) throw error || new Error('연동 계정 확인 실패')
          const activation = await supabase.rpc('cineclue_activate_session')
          if (activation.error || activation.data !== true) throw activation.error || new Error('활성 세션 등록 실패')
          reload = true
        } else {
          const isolated = getNativeRestoreClient()
          const {data,error} = await isolated.auth.exchangeCodeForSession(code)
          if (error || !data?.session || !data.user || !data.user.identities?.some(i => i.provider === pending.provider)) throw error || new Error('SNS 계정 확인 실패')
          if (pending.kind === 'recover' && data.user.id !== pending.sourceId) throw new Error('기존에 연동한 계정을 선택해 주세요.')
          const profile = await isolated.from('characters')
            .select('nickname,score')
            .eq('auth_user_id',data.user.id)
            .maybeSingle()

          if (profile.error) {
            throw new Error('게임 기록을 확인하지 못했습니다. 다시 시도해 주세요.')
          }

          if (!profile.data) {
            if (data.user.id !== pending.sourceId) {
              const cleanup = await isolated.rpc(
                'cineclue_cleanup_empty_auth',
                { p_source_id: pending.sourceId }
              )

              if (cleanup.error || cleanup.data !== true) {
                console.warn('Empty auth cleanup skipped', cleanup.error)
              }
            }

            await Browser.close().catch(()=>{})
            await askDialog({
              title: '게임 기록 확인',
              message: '불러올 게임 기록이 없습니다.',
              confirm: false
            })
            return
          }
          await Browser.close().catch(()=>{})
          if (pending.kind === 'restore' && data.user.id === pending.sourceId) {
            await askDialog({title:'게임 기록', message:'현재 사용 중인 게임 기록입니다.', confirm:false})
            return
          }
          if (!await askDialog({
            title:'기존 게임 기록',
            profile:profile.data,
            message:'이 기록을 불러오시겠습니까?\n현재 기록과 합산되지 않습니다.',
            confirm:true
          })) return
          const source = await supabase.auth.getUser()
          if (source.error || source.data?.user?.id !== pending.sourceId) throw new Error('현재 계정이 변경되었습니다.')
          if (pending.kind !== 'recover') await restorePendingWrites(supabase, pending.sourceId)
          const activation = await isolated.rpc('cineclue_activate_session')
          if (activation.error || activation.data !== true) throw activation.error || new Error('활성 세션 등록 실패')
          const result = await supabase.auth.setSession({access_token:data.session.access_token,refresh_token:data.session.refresh_token})
          if (result.error) throw result.error

          if (result.data?.user?.id !== data.user.id) {
            throw new Error('복원 계정 확인 실패')
          }

          localStorage.setItem('cineclue_auth_owner', data.user.id)
          reload = true
        }
      } catch(e) {
        await Browser.close().catch(()=>{})
        if (pending.kind === 'reauth' || pending.kind === 'unlink') {
          await askDialog({title:pending.kind === 'unlink' ? '계정 연동 해제' : '계정 연결 실패',message:e.message || providerName(pending.provider) + ' 재인증 실패',confirm:false,recovery:true})
          return
        }
        await askDialog({
          title:'계정 연결 실패',
          message:e.message || '다시 시도해 주세요.',
          confirm:false
        })
      }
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
    async function recoverUnlinkHandoff() {
      if (!Capacitor.isNativePlatform() || lock.current) return
      if (localStorage.getItem(MARKER)) return

      const raw = localStorage.getItem(UNLINK_HANDOFF)
      if (!raw) return

      lock.current = true
      setBusy(true)
      setOperation('unlink:recovery')

      try {
        const pending = JSON.parse(raw)
        const owner = localStorage.getItem('cineclue_auth_owner')

        if (!owner || pending.owner !== owner) {
          localStorage.removeItem(UNLINK_HANDOFF)
          return
        }

        const result = await supabase.auth.getUser()

        if (result.error || result.data?.user?.id !== owner) return

        let active = await supabase.rpc('cineclue_check_session')

        if (active.error || active.data !== true) {
          await supabase.functions.invoke(
            'prepare-account-unlink',
            {
              body: {
                action: 'finalize',
                request_id: pending.requestId
              }
            }
          )

          active = await supabase.rpc('cineclue_check_session')
        }

        if (!active.error && active.data === true) {
          localStorage.removeItem(UNLINK_HANDOFF)
        }
      } catch {
        console.warn('연동 해제 세션 복구 실패')
      } finally {
        lock.current = false
        setBusy(false)
        setOperation(null)
      }
    }

    setup()
      .then(recoverUnlinkHandoff)
      .catch(console.error)
      .finally(() => {
        handoffRecoveryRef.current = false
        if (!disposed) {
          setHandoffRecovering(false)
          window.dispatchEvent(new Event('cineclue-auth-recheck'))
        }
      })
    return ()=>{disposed=true; clearTimeout(cancelTimer.current); listeners.forEach(l=>l.remove())}
  }, [])
  async function completeUnlink(provider, owner, identityId) {
      const preparedUser = await supabase.auth.getUser()
      if (preparedUser.error) throw preparedUser.error

      const verified = preparedUser.data?.user
      const identity = verified?.identities?.find(i => i.provider === provider)

      if (
        verified?.id !== owner ||
        !identity ||
        identity.identity_id !== identityId ||
        verified.email !== owner + "@backup.invalid" ||
        !verified.identities?.some(i => i.provider === 'email')
      ) {
        throw new Error('서버 준비 후 인증 정보 확인 실패')
      }

      const activeCheck = await supabase.rpc('cineclue_check_session')
      if (activeCheck.error || activeCheck.data !== true) {
        throw new Error('현재 연결을 다시 확인해 주세요.')
      }

      const result = await supabase.auth.unlinkIdentity(identity)
      if (result.error) throw result.error

      const after = await supabase.auth.getUser()
      if (after.error) throw after.error

      if (
        after.data.user.id !== owner ||
        after.data.user.identities?.some(i => i.provider === provider) ||
        !after.data.user.identities?.some(i => i.provider === 'email')
      ) {
        throw new Error('연동 해제 후 인증 상태 확인 실패')
      }

      const refreshed = await supabase.auth.refreshSession()
      if (refreshed.error) throw refreshed.error

      const refreshedUser = refreshed.data?.user

      if (
        refreshedUser?.id !== owner ||
        refreshedUser.identities?.some(i => i.provider === provider) ||
        !refreshedUser.identities?.some(i => i.provider === 'email')
      ) {
        throw new Error('세션 갱신 후 인증 상태 확인 실패')
      }

      const remainingSNS = (refreshedUser.identities || []).filter(
        i => providers.includes(i.provider)
      )

      await askDialog({title:'연동 해제 완료',message:providerName(provider) + ' 계정 연동이 해제되었습니다.' + (remainingSNS.length ? '\n다른 연동 계정으로 기록을 불러올 수 있습니다.' : ''),confirm:false,recovery:true})
  }
  async function unlinkProvider(provider) {
    if (!Capacitor.isNativePlatform() || lock.current || !providers.includes(provider)) return

    lock.current = true
    setBusy(true)
    setOperation(`unlink:${provider}`)
    let handedOff = false

    try {
      const {data, error} = await supabase.auth.getUser()
      if (error) throw error

      const user = data?.user
      if (!user?.id) {
        throw new Error('현재 계정을 확인할 수 없습니다.')
      }

      const originalIdentity = user.identities?.find(i => i.provider === provider)
      if (!originalIdentity?.identity_id) {
        throw new Error(providerName(provider) + ' 연동 계정이 아닙니다.')
      }

      const check = await supabase.rpc('cineclue_check_session')
      if (check.error || check.data !== true) {
        throw new Error('활성 세션이 아닙니다.')
      }

      const remaining = (user.identities || []).filter(
        i => providers.includes(i.provider) && i.provider !== provider
      )

      const message = remaining.length
        ? providerName(provider) + ' 계정 연동을 해제하시겠습니까?\n현재 게임 기록은 유지되며, ' +
          remaining.map(i => providerName(i.provider)).join(', ') +
          ' 계정으로 기록을 불러올 수 있습니다.'
        : providerName(provider) + ' 계정 연동을 해제하시겠습니까?\n현재 기기의 게임 기록은 유지됩니다.\n단, 앱 삭제 또는 기기 변경 시 기록을 복구할 수 없습니다.'

      if (!await askDialog({title:'계정 연동 해제',message,confirm:true,confirmLabel:'연동 해제'})) return

      setDialog({
        title:'계정 연동 해제 중...',
        message:'잠시만 기다려 주세요.\n게임 기록은 안전하게 유지됩니다.',
        loading:true,
        recovery:true
      })

      await restorePendingWrites(supabase, user.id)

      const prepared = await supabase.functions.invoke(
        'prepare-account-unlink',
        {body: {session_handoff: true}}
      )

      if (prepared.error) throw prepared.error

      if (prepared.data?.success !== true) {
        throw new Error('서버 연동 해제 준비 실패')
      }



      if (prepared.data.reused !== true && prepared.data.reused !== false) {
        throw new Error('서버 준비 상태 확인 실패')
      }
      if (prepared.data.reused === false &&
          (prepared.data.access_token || prepared.data.refresh_token)) {

        if (
          prepared.data.user_id !== user.id ||
          !prepared.data.access_token ||
          !prepared.data.refresh_token ||
          !prepared.data.request_id ||
          localStorage.getItem('cineclue_auth_owner') !== user.id
        ) {
          throw new Error('새 인증 세션 확인 실패')
        }

        localStorage.setItem(UNLINK_HANDOFF, JSON.stringify({
          owner: user.id,
          requestId: prepared.data.request_id,
          provider,
          identityId: originalIdentity.identity_id,
          started: Date.now()
        }))

        const applied = await supabase.auth.setSession({
          access_token: prepared.data.access_token,
          refresh_token: prepared.data.refresh_token
        })

        if (applied.error || applied.data?.user?.id !== user.id) {
          throw new Error('새 인증 세션 적용 실패')
        }

        let activated = false

        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            await supabase.functions.invoke(
              'prepare-account-unlink',
              {
                body: {
                  action: 'finalize',
                  request_id: prepared.data.request_id
                },
                headers: {
                  Authorization: 'Bearer ' + applied.data.session.access_token
                }
              }
            )
          } catch {}

          const active = await supabase.rpc('cineclue_check_session')

          if (!active.error && active.data === true) {
            activated = true
            break
          }

          if (attempt === 0) {
            await new Promise(resolve => setTimeout(resolve, 1000))
          }
        }

        if (!activated) {
          throw new Error('새 활성 세션 확인 실패')
        }

      } else if (prepared.data.reused === false) {
        const refreshed = await supabase.auth.refreshSession()
        if (refreshed.error || refreshed.data?.user?.id !== user.id) {
          if (!await askDialog({title:'계정 연동 해제',message:'안전한 연동 해제를 위해 기존 ' + providerName(provider) + ' 계정을 한 번 더 인증해 주세요.',confirm:true,confirmLabel:'다시 인증',recovery:true})) return
          if (localStorage.getItem('cineclue_auth_owner') !== user.id) throw new Error('기존 계정 정보가 변경되었습니다.')
          clearIsolated()
          localStorage.setItem(MARKER, JSON.stringify({kind:'unlink',provider,sourceId:user.id,identityId:originalIdentity.identity_id,started:Date.now()}))
          const oauth = await getNativeRestoreClient().auth.signInWithOAuth({provider,options:{redirectTo:REDIRECT,skipBrowserRedirect:true,queryParams:provider === 'google' ? {prompt:'select_account'} : {}}})
          if (oauth.error || !oauth.data?.url) throw oauth.error || new Error('인증 URL 없음')
          handedOff = true
          try { await Browser.open({url:oauth.data.url}) } catch (e) { handedOff = false; throw e }
          return
        }
      }

      await completeUnlink(provider, user.id, originalIdentity.identity_id)
      localStorage.removeItem(UNLINK_HANDOFF)
      window.location.reload()
    } catch (e) {
      console.error('unlink failed', e)
      await askDialog({title:'계정 연동 해제',message:'연동 상태를 확인해 주세요. 문제가 지속되면 다시 시도해 주세요.',confirm:false,recovery:true})
    } finally {
      if (!handedOff) finish()
    }
  }

  return {busy, operation, handoffRecovering, isBusy: () => lock.current || handoffRecoveryRef.current, start, unlinkProvider, unlinkGoogle: () => unlinkProvider('google'), reauthenticate, dialog, resolveDialog}
}
