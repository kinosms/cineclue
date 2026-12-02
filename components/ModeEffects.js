'use client'

export default function ModeEffects({ modeKey, active = true }) {
  if (!active || !['horror','anime','2010s','sf','thriller'].includes(modeKey)) return null
  return <span aria-hidden="true" className="cc-mode-fx" style={{position:'absolute',inset:0,overflow:'hidden',pointerEvents:'none'}}>
    <style>{`
      .cc-mode-fx span { position:absolute; display:block; pointer-events:none; }
      .cc-lamp { inset:0; background:radial-gradient(ellipse at 50% 2%,rgba(0,0,0,.85),rgba(0,0,0,.45) 12%,transparent 45%); animation:ccLamp 3s infinite; }
      @keyframes ccLamp { 0%,72%,76%,81%,100% {opacity:0} 74%,79% {opacity:.85} }
      .cc-star { width:24%; aspect-ratio:1; background:radial-gradient(circle,#fff 0%,rgba(255,225,190,.8) 5%,rgba(255,170,220,.3) 19%,transparent 65%); animation:ccStar 3s ease-in-out infinite; }
      @keyframes ccStar { 0%,60%,90%,100% {opacity:0;transform:translate(-50%,-50%) scale(.65)} 75% {opacity:.9;transform:translate(-50%,-50%) scale(1.15)} }
      .cc-code { width:2%; height:38%; top:-38%; background:linear-gradient(transparent,rgba(95,255,130,.1),rgba(170,255,190,.8),transparent); animation:ccCode 6s linear infinite; }
      @keyframes ccCode { 0%,30% {opacity:0;transform:translateY(0)} 35% {opacity:.7} 85% {opacity:.5} 95%,100% {opacity:0;transform:translateY(365%)} }
      .cc-code-mask {inset:0;clip-path:polygon(0 0,100% 0,100% 40%,0 40%,0 60%,100% 60%,100% 100%,0 100%);}
      .cc-fog {top:0;left:-65%;width:65%;height:40%;background:radial-gradient(ellipse,rgba(145,190,205,.22),transparent 70%);animation:ccFog 4s ease-in-out infinite;}
      @keyframes ccFog {0%,35% {opacity:0;transform:translateX(0)} 55% {opacity:.8} 85%,100% {opacity:0;transform:translateX(255%)} }
      .cc-blackhole {

  inset: 0;

  background: radial-gradient(

    ellipse at 75% 45%,

    rgba(255, 210, 150, .65) 0%,

    rgba(255, 130, 40, .35) 40%,

    transparent 80%

  );

  mix-blend-mode: screen;

  animation: ccBlackhole 5s ease-in-out infinite;

}

@keyframes ccBlackhole {

  0%, 100% { opacity: 0; }

  50% { opacity: 1; }

}
      @media(prefers-reduced-motion:reduce){.cc-mode-fx{display:none!important}}
    `}</style>
    {modeKey === 'horror' && <span className="cc-lamp" />}
    {modeKey === 'anime' && <><span className="cc-star" style={{left:'49.6%',top:'73%'}}/><span className="cc-star" style={{left:'58.5%',top:'44%',width:'12%',animationDelay:'1.2s'}}/></>}
    {modeKey === 'sf' && <span className="cc-code-mask">{[5,14,24,37,52,65,78,90,96].map((x,i)=><span key={x} className="cc-code" style={{left:`${x}%`,animationDelay:`${-i*.63}s`}}/>)}</span>}
    {modeKey === 'thriller' && <span className="cc-fog"/>}
    {modeKey === '2010s' && <span className="cc-blackhole" />}
  </span>
}
