'use client'

import { useEffect, useState } from 'react'

export default function TrophyLifeEffect({
  amount, lives, maxLives, selChar, CharAvatar
}) {
  const [showFinal, setShowFinal] = useState(false)

  useEffect(() => {
    setShowFinal(false)
    const timer = setTimeout(() => {
      setShowFinal(true)
    }, 1800)
    return () => clearTimeout(timer)
  }, [amount, lives, maxLives])

  if (!(amount > 0)) return null

  return (
    <div className="trophy-life-effect" aria-hidden="true">
      <style>{`
        .trophy-life-effect{
          position:fixed;
          inset:0;
          z-index:45;
          display:flex;
          align-items:center;
          justify-content:center;
          pointer-events:auto;
          background:rgba(0,0,0,.25);
          animation:trophyLifeFade 3.5s ease both;
        }
        .trophy-life-content{
          display:flex;
          flex-direction:column;
          align-items:center;
          gap:12px;
        }
        .trophy-life-avatar{
          position:relative;
          width:150px;
          height:150px;
          filter:drop-shadow(0 0 18px rgba(255,220,130,.65));
          animation:trophyLifeAppear .45s ease-out both;
        }
        .trophy-life-ring{
          position:absolute;
          inset:-5px;
          border-radius:50%;
          background:conic-gradient(
            transparent 0deg,
            transparent 210deg,
            rgba(255,210,100,.3) 280deg,
            #FFD36A 330deg,
            #FFFFFF 350deg,
            transparent 360deg
          );
          -webkit-mask:radial-gradient(
            farthest-side,transparent calc(100% - 4px),
            #000 calc(100% - 3px)
          );
          mask:radial-gradient(
            farthest-side,transparent calc(100% - 4px),
            #000 calc(100% - 3px)
          );
          animation:trophyLifeSpin 1.8s linear forwards;
        }
        .trophy-life-amount{
          display:flex;
          align-items:center;
          gap:7px;
          color:#fff;
          font-size:25px;
          font-weight:900;
          text-shadow:0 0 12px rgba(255,220,130,.8);
          animation:trophyLifeFloat 1.5s ease-out both;
        }
        .trophy-life-heart{
          color:#ff4768;
          font-size:31px;
          text-shadow:0 0 12px rgba(255,71,104,.7);
        }
        .trophy-life-final{
          color:#fff;
          font-size:30px;
          font-weight:900;
          animation:trophyLifeFinal .35s ease-out both;
        }
        @keyframes trophyLifeFinal{
          from{opacity:0;transform:scale(.8)}
          60%{opacity:1;transform:scale(1.12)}
          to{opacity:1;transform:scale(1)}
        }
        @keyframes trophyLifeFade{
          0%,100%{opacity:0}
          10%,91%{opacity:1}
        }
        @keyframes trophyLifeAppear{
          from{opacity:0;transform:scale(.8)}
          to{opacity:1;transform:scale(1)}
        }
        @keyframes trophyLifeSpin{
          from{transform:rotate(0deg)}
          to{transform:rotate(360deg)}
        }
        @keyframes trophyLifeFloat{
          from{opacity:0;transform:translateY(8px) scale(.8)}
          35%{opacity:1;transform:translateY(-4px) scale(1.2)}
          to{opacity:1;transform:translateY(-10px) scale(1)}
        }
        @media(prefers-reduced-motion:reduce){
          .trophy-life-effect,
          .trophy-life-avatar,
          .trophy-life-ring,
          .trophy-life-amount{
            animation:none!important;
          }
        }
      `}</style>

      <div className="trophy-life-content">
        <div className="trophy-life-avatar">
          <CharAvatar charId={selChar} size={150}/>
          <div className="trophy-life-ring"/>
        </div>
        <div className="trophy-life-amount">
          <span className="trophy-life-heart">♥</span>
          {showFinal ? (
            <span key="final" className="trophy-life-final">
              {lives}
            </span>
          ) : (
            <span key="added">+{amount}</span>
          )}
        </div>
      </div>
    </div>
  )
}
