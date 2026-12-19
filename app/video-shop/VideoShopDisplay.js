'use client'
import {useEffect,useRef} from 'react'
import {supabase} from '../../library/supabase'
import {GENRES,PERIODS} from '../cine-worldcup/worldcupUtils'

const W=373,H=100, HOLD=5000, SWEEP=800
const combinations=PERIODS.flatMap(p=>GENRES.map(g=>({p,g})))
function frame(page){
 const source=document.createElement('canvas'); source.width=W;source.height=H
 const c=source.getContext('2d')
 function text(value,x,y,color,maxWidth,align='left',size=19,minSize=12){
  let t=String(value??'');c.textAlign=align;c.textBaseline='middle';c.fillStyle=color
  const font=()=>{c.font=`800 ${size}px sans-serif`};font()
  while(size>minSize&&c.measureText(t).width>maxWidth){size--;font()}
  if(c.measureText(t).width>maxWidth){const chars=Array.from(t);while(chars.length&&c.measureText(chars.join('')+'…').width>maxWidth)chars.pop();t=chars.join('')+'…'}
  c.shadowColor=color;c.shadowBlur=1.5;c.fillText(t,x,y);c.shadowBlur=0
 }
 text('씨네월드컵',8,13,'#75ff55',105,'left',17,14)
 text(page?.label||'통합 랭킹 TOP 10',W-8,13,'#fff16a',W-122,'right',17,12)
 if(page?.movies?.length){page.movies.forEach((m,i)=>{
  const col=Math.floor(i/3),x=8+col*184,y=38+(i%3)*24
  text(String(m.ranking??(page.offset+i+1)).padStart(2,'0'),x,y,'#ff6259',28,'left',19,15)
  text(m.title,x+31,y,'#ffd071',145,'left',19,12)
 })}
 else text(page?.message||'랭킹 집계 중',W/2,57,'#ffd071',W-16,'center',19)
 return source
}
export default function VideoShopDisplay({onClick,disabled=false} = {}){
 const ref=useRef(null)
 useEffect(()=>{
  let stopped=false,timer=0,raf=0,index=0,current, pages=[]
  const controller=new AbortController(), canvas=ref.current, ctx=canvas.getContext('2d')
  const paint=f=>{ctx.clearRect(0,0,W,H);ctx.drawImage(f,0,0)}
  current=frame({message:'랭킹 불러오는 중'});paint(current)
  function schedule(){if(!stopped&&pages.length>1)timer=setTimeout(next,HOLD)}
  function next(){
   if(stopped)return
   index=(index+1)%pages.length;const incoming=frame(pages[index]);const start=performance.now()
   if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){current=incoming;paint(current);schedule();return}
   function tick(now){if(stopped)return;const cut=now-start>=SWEEP?W:Math.floor((now-start)/SWEEP*W/2)*2;ctx.clearRect(0,0,W,H);ctx.drawImage(current,0,0);if(cut>0){ctx.clearRect(0,0,cut,H);ctx.drawImage(incoming,0,0,cut,H,0,0,cut,H)}if(cut<W)raf=requestAnimationFrame(tick);else{current=incoming;paint(current);schedule()}}
   raf=requestAnimationFrame(tick)
  }
  async function load(){
   const found=[];let failures=0
   // Reuse the existing ranking RPC, with at most three requests in flight.
   for(let i=0;i<combinations.length&&!stopped;i+=3){
    const batch=await Promise.all(combinations.slice(i,i+3).map(async({p,g})=>{
     try{const {data,error}=await supabase.rpc('cineclue_worldcup_ranking',{p_genre:g.key,p_period:p.key}).abortSignal(controller.signal);if(error)throw error;if(data?.genre!==g.key||data?.period!==p.key||!Array.isArray(data.movies))return null;const movies=data.movies.slice(0,10);if(!movies.length)return null;return {label:`${p.key==='all'?'역대':p.label} ${g.key==='all'?'영화':g.label} TOP 10`,movies,lastPlayedAt:Date.parse(data.last_played_at)||0}}catch{failures++;return null}
    }));found.push(...batch.filter(Boolean))
   }
   if(stopped)return;found.sort((a,b)=>b.lastPlayedAt-a.lastPlayedAt);pages=found.flatMap(({label,movies})=>[0,6].filter(offset=>movies.length>offset).map(offset=>({label,movies:movies.slice(offset,offset+6),offset})));index=0;current=frame(pages[0]||{message:failures?'랭킹을 불러오지 못했어요':'아직 집계된 랭킹이 없어요'});paint(current);schedule()
  }
  load();return()=>{stopped=true;controller.abort();clearTimeout(timer);cancelAnimationFrame(raf)}
 },[])
 const Tag=onClick?'button':'div'
 return <Tag className="vs-display" {...(onClick?{type:'button',onClick,disabled}:{})} aria-label="씨네월드컵 통합 랭킹 전광판"><img src="/video-shop/display.webp" alt="" draggable={false}/><canvas ref={ref} width={W} height={H}/></Tag>
}
