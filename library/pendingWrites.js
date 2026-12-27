import { markNetworkFailure } from './networkManager'
const tails = new Map()
const paused = new Set()
const controllers = new Map()
function assertActive(id) { if (paused.has(id)) throw new Error('Account deletion in progress') }
export async function pausePendingWrites(userId) {
  const id = String(userId)
  paused.add(id)
  controllers.get(id)?.abort()
  await tails.get(id)?.catch(() => {})
}
export function resumePendingWrites(userId) { paused.delete(String(userId)) }
export function discardPendingWrites(userId) {
  const id = String(userId)
  paused.add(id)
  localStorage.removeItem(storageKey(id))
}
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const storageKey = id => `cineclue_pending_writes_v1:${id}`
function read(id) { const rows = JSON.parse(localStorage.getItem(storageKey(id)) || '[]'); if (!Array.isArray(rows)) throw new Error('Invalid pending queue'); return rows }
function write(id, rows) { localStorage.setItem(storageKey(id), JSON.stringify(rows)) }
function uuid() {
  const b = crypto.getRandomValues(new Uint8Array(16)); b[6]=(b[6]&15)|64; b[8]=(b[8]&63)|128
  const s=Array.from(b,x=>x.toString(16).padStart(2,'0')).join('')
  return `${s.slice(0,8)}-${s.slice(8,12)}-${s.slice(12,16)}-${s.slice(16,20)}-${s.slice(20)}`
}
function serialize(id, fn) {
  const task = (tails.get(id) || Promise.resolve()).catch(()=>{}).then(fn)
  tails.set(id, task)
  const cleanup = () => { if (tails.get(id) === task) tails.delete(id) }
  task.then(cleanup, cleanup)
  return task
}
function sessionId(session) {
  const part = session?.access_token?.split('.')[1]
  if (!part) throw new Error('SESSION_ID_MISSING')
  const base = part.replace(/-/g, '+').replace(/_/g, '/')
  const sid = JSON.parse(atob(base.padEnd(Math.ceil(base.length / 4) * 4, '='))).session_id
  if (!sid) throw new Error('SESSION_ID_MISSING')
  return sid
}
async function currentSession(supabase, id) {
  const {data, error} = await supabase.auth.getSession()
  if (error) throw error
  if (data?.session?.user?.id !== id) throw new Error('Account changed; pending write retained')
  return data.session
}
async function send(supabase, id, row, sid) {
  const { session_id: boundSession, ...args } = row
  if (boundSession !== sid) throw new Error('SESSION_NOT_ACTIVE')
  for (;;) {
    assertActive(id)
    if (sessionId(await currentSession(supabase, id)) !== sid) throw new Error('SESSION_NOT_ACTIVE')
    assertActive(id)
    const controller = new AbortController(), timer = setTimeout(()=>controller.abort(),8000)
    controllers.set(id, controller)
    let result
    try {
      if (['trophy_redeem', 'fake_trophy_redeem'].includes(args.p_operation)) {
        const rpcName = args.p_operation === 'fake_trophy_redeem'
          ? 'cineclue_redeem_fake_trophy'
          : 'cineclue_redeem_trophy'
        result = await supabase.rpc(rpcName, {
          p_request_id: args.p_request_id,
          p_benefit_type: args.p_payload.benefit_type
        }).abortSignal(controller.signal)
      } else {
        result = await supabase.rpc('cineclue_save_once', args)
          .abortSignal(controller.signal)
      }
    }
    catch(error) { result = {error,status:0} }
    finally { clearTimeout(timer); controllers.delete(id) }
    assertActive(id)
    if (!result.error) return result.data
    if (/SESSION_NOT_ACTIVE|SESSION_REAUTH_REQUIRED/i.test(result.error.message || '')) throw result.error
    if (![0,408,429,500,502,503,504].includes(result.status)) throw result.error
    markNetworkFailure(); await sleep(2000)
  }
}
// Keep old-session and unverified legacy rows on disk, but never replay them into a new session.
async function prepare(supabase, id) {
  const session = await currentSession(supabase, id)
  const sid = sessionId(session)
  const check = await supabase.rpc('cineclue_check_session')
  if (check.error) throw check.error
  if (check.data !== true) throw new Error('SESSION_NOT_ACTIVE')
  if (sessionId(await currentSession(supabase, id)) !== sid) throw new Error('SESSION_NOT_ACTIVE')
  const rows = read(id)
  if (rows.some(row => !row.session_id)) {
    const legacy = await supabase.rpc('cineclue_legacy_queue_allowed')
    if (legacy.error) throw legacy.error
    if (sessionId(await currentSession(supabase, id)) !== sid) throw new Error('SESSION_NOT_ACTIVE')
    if (legacy.data === true) write(id, read(id).map(row => row.session_id ? row : {...row, session_id:sid}))
    else console.warn('Legacy pending writes retained; session ownership cannot be verified')
  }
  return sid
}
async function drain(supabase,id,target,sid) {
  for (;;) {
    assertActive(id)
    const row = read(id).find(x => x.session_id === sid)
    if (!row) return
    const data = await send(supabase,id,row,sid)
    write(id,read(id).filter(x=>x.p_request_id!==row.p_request_id))
    if (row.p_request_id===target) return data
  }
}
export function restorePendingWrites(supabase,userId) {
  const id=String(userId)
  if (paused.has(id)) return Promise.reject(new Error('Account deletion in progress'))
  return serialize(id,async()=>{
    const sid=await prepare(supabase,id)
    const last=read(id).filter(x=>x.session_id===sid).at(-1)?.p_request_id
    if (last) return drain(supabase,id,last,sid)
  })
}
export async function saveOnce(supabase,userId,operation,payload) {
  const id=String(userId), requestId=uuid()
  assertActive(id)
  const sid=sessionId(await currentSession(supabase,id))
  assertActive(id)
  const args={p_request_id:requestId,p_operation:operation,p_payload:JSON.parse(JSON.stringify(payload)),session_id:sid}
  write(id,[...read(id),args])
  return serialize(id,async()=>{
    if (await prepare(supabase,id)!==sid) throw new Error('SESSION_NOT_ACTIVE')
    return drain(supabase,id,requestId,sid)
  })
}
