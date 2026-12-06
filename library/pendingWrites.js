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
async function send(supabase, id, args) {
  for (;;) {
    assertActive(id)
    const {data, error} = await supabase.auth.getSession()
    if (error) throw error
    if (data?.session?.user?.id !== id) throw new Error('Account changed; pending write retained')
    assertActive(id)
    const controller = new AbortController(), timer = setTimeout(()=>controller.abort(),8000)
    controllers.set(id, controller)
    let result
    try { result = await supabase.rpc('cineclue_save_once',args).abortSignal(controller.signal) }
    catch(error) { result = {error,status:0} }
    finally { clearTimeout(timer); controllers.delete(id) }
    assertActive(id)
    if (!result.error) return result.data
    if (![0,408,429,500,502,503,504].includes(result.status)) throw result.error
    markNetworkFailure(); await sleep(2000)
  }
}
async function drain(supabase,id,target) {
  let response
  for (;;) {
    assertActive(id)
    const args = read(id)[0]
    if (!args) return response
    const data = await send(supabase,id,args)
    write(id,read(id).filter(x=>x.p_request_id!==args.p_request_id))
    if (args.p_request_id===target) return data
  }
}
export function restorePendingWrites(supabase,userId) {
  const id=String(userId)
  if (paused.has(id)) return Promise.reject(new Error('Account deletion in progress'))
  const last = read(id).at(-1)?.p_request_id
  return last ? serialize(id,()=>drain(supabase,id,last)) : Promise.resolve()
}
export function saveOnce(supabase,userId,operation,payload) {
  const id=String(userId), requestId=uuid()
  if (paused.has(id)) return Promise.reject(new Error('Account deletion in progress'))
  const args={p_request_id:requestId,p_operation:operation,p_payload:JSON.parse(JSON.stringify(payload))}
  // Persist synchronously before the first network attempt. Never silently discard a failed write.
  try { write(id,[...read(id),args]) } catch(error) { return Promise.reject(error) }
  return serialize(id,()=>drain(supabase,id,requestId))
}
