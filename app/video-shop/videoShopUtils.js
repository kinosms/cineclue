import { fetchMovieOtt } from '../../library/movieOtt'
import { supabase } from '../../library/supabase'
export function getClient(){return supabase}
export const normalize=s=>String(s||'').toLowerCase().replace(/[\s:!"',.·~…()\[\]/\\_-]/g,'')
export async function catalog(signal){const rows=[];for(let i=0;;i+=1000){const {data,error}=await getClient().from('movies').select('id,title,year').order('id').range(i,i+999).abortSignal(signal);if(error)throw error;rows.push(...data);if(data.length<1000)return rows}}
export async function detail(id,signal){const {data:m,error}=await getClient().from('movies').select('*').eq('id',id).abortSignal(signal).single();if(error)throw error;return {...m,original_title:m.title_en,credits:{
  ...(m.tmdb_credits || {}),
  crew:m.tmdb_credits?.crew?.some(
    p=>p.job==='Director' && p.name
  )
    ? m.tmdb_credits.crew
    : [{job:'Director',name:m.director||'-'}],
  cast:m.tmdb_credits?.cast?.some(p=>p.name)
    ? m.tmdb_credits.cast
    : (m.cast||'').split(/\s*[·,]\s*/)
        .filter(Boolean)
        .map(name=>({name}))
},production_countries:m.tmdb_production_countries||[],genres:[],youtubeKey:m.youtube_key}}
export function pages(m){const p=m.shopkeeper_comment?.pages;if(Array.isArray(p)&&p.length>=1&&p.length<=3&&p.every(s=>typeof s==='string'&&s.trim()&&Array.from(s).length<=48&&!/[\r\n]/.test(s)))return p;return ['아, 이 영화 있지! 테이프를 한번 봐봐.']}
export async function providers(m){
 let timer;
 try {
  return await Promise.race([
   fetchMovieOtt(m.id),
   new Promise(resolve => {
    timer=setTimeout(()=>resolve([]),2000)
   })
  ]);
 } finally {clearTimeout(timer)}
}

export async function fetchTrailer(m){
 const existing=String(m.youtubeKey||m.youtube_key||'').trim();
 if(existing)return existing;
 if(!m.tmdb_id)return null;
 const c=new AbortController();const t=setTimeout(()=>c.abort(),8000);
 try{
  const type=m.tmdb_media_type==='tv'?'tv':'movie';
  const r=await fetch(`https://api.themoviedb.org/3/${type}/${m.tmdb_id}?api_key=${process.env.NEXT_PUBLIC_TMDB_KEY}&language=ko-KR&append_to_response=videos`,{signal:c.signal});
  if(!r.ok)return null;
  const d=await r.json();const videos=d.videos?.results||[];
  return (videos.find(v=>v.site==='YouTube'&&v.type==='Trailer')||videos.find(v=>v.site==='YouTube'))?.key||null;
 }catch{return null}finally{clearTimeout(t)}
}
