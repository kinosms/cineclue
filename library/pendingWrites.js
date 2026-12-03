import { markNetworkFailure } from './networkManager'
const tails = new Map()
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
function uuid() {
  const b = crypto.getRandomValues(new Uint8Array(16)); b[6]=(b[6]&15)|64; b[8]=(b[8]&63)|128
  const s=Array.from(b,x=>x.toString(16).padStart(2,'0')).join('')
  return `${s.slice(0,8)}-${s.slice(8,12)}-${s.slice(12,16)}-${s.slice(16,20)}-${s.slice(20)}`
}
export function saveOnce(supabase, userId, operation, payload) {
  const requestId=uuid(), key=String(userId)
  const args={p_request_id:requestId,p_operation:operation,p_payload:JSON.parse(JSON.stringify(payload))}
  const run=async()=>{
    for (;;) {
      const {data:session}=await supabase.auth.getSession()
      if (session?.session?.user?.id!==key) throw new Error('Account changed; write cancelled')
      const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),8000)
      let result
      try { result=await supabase.rpc('cineclue_save_once',args).abortSignal(controller.signal) }
      catch(error) { result={error,status:0} }
      finally { clearTimeout(timer) }
      if (!result.error) return result.data
      if (![0,408,429,502,503,504].includes(result.status)) throw result.error
      markNetworkFailure(); await sleep(2000)
    }
  }
  const task=(tails.get(key)||Promise.resolve()).catch(()=>{}).then(run)
  tails.set(key,task)
  const cleanup=()=>{if(tails.get(key)===task)tails.delete(key)}
  task.then(cleanup,cleanup)
  return task
}
