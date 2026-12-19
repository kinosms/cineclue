'use client'

export const SNS_SERVICES = [
  {id:'google', name:'구글', icon:'/google.webp', background:'#fff'},
  {id:'kakao', name:'카카오톡', icon:'/kakao.webp', background:'#fee500'}
]
export default function SNSButton({service, label, disabled, onClick, loading=false}) {
  return <button disabled={disabled} onClick={onClick} style={{width:'100%',minHeight:44,marginTop:8,padding:'8px 6px',display:'flex',alignItems:'center',justifyContent:'center',gap:8,border:'1px solid #d6bd8c',borderRadius:8,background:service.background,color:'#000',fontSize:12,fontWeight:700,opacity:disabled ? .5 : 1}}>
    <img src={service.icon} alt="" style={{width:service.id==='google'?20:24,height:service.id==='google'?20:24,objectFit:'contain',flexShrink:0}}/>
    <span>{loading ? '인증 처리 중…' : service.name + ' ' + label}</span>
  </button>
}
