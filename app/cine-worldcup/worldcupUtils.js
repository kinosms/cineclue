export const CANDIDATE_LIMIT = 100
export const TOURNAMENT_SIZE = 50
export const RESULT_SIZE = 10
export const GENRES = [
  ['all','전체'], ['drama_romance','드라마/로맨스'], ['action','액션'],
  ['comedy','코미디'], ['horror','공포'], ['sf_fantasy','SF/판타지'], ['thriller','스릴러']
].map(([key,label]) => ({key,label}))
export const PERIODS = [['all','전체'], ['1970-1999','70~90년대'], ['2000+','2000년대 이후']].map(([key,label]) => ({key,label}))
export function posterUrl(path) {
  const value = path?.trim()
  return value ? `https://image.tmdb.org/t/p/w500/${value.replace(/^\/+/, '')}` : ''
}

export const ROUNDS = ['QUALIFYING ROUND','FIRST ROUND','SECOND ROUND','KNOCKOUT ROUND','SEMI-FINAL','FINAL']
export function shuffle(items) {
  const a = [...items]
  for (let i=a.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]] }
  return a
}
export function newRound(movies, round=0, history={}) {
  const queue=shuffle(movies), winners=[]
  if(queue.length%2) winners.push(queue.pop())
  return {...history,round,queue,winners,deferred:[],losers:[],done:0,total:Math.floor(movies.length/2),champion:null}
}
// Placement groups run before the next main round. Random pairs, no repeated full ranking tournament.
function placement(g, pool, rank, end, resume) {
  const queue=shuffle(pool)
  return {...g,round:6,placementRank:rank,placementEnd:end,resume,queue,winners:[],deferred:[],losers:[],done:0,total:rank===8?5:rank===5?2:1,champion:null,placementMode:'select',placementPicked:[]}
}
function resumeMain(g, ranked) {
  const ranks=[...(g.ranks||[])]; ranked.forEach((m,i)=>{ranks[g.placementRank-1+i]=m})
  return newRound(g.resume.movies,g.resume.round,{...g,ranks,placementRank:null,placementEnd:null,resume:null})
}
export function advance(game, choice) {
  const [a,b,...rest]=game.queue
  if(!a||!b)return game
  const next={...game,queue:rest,winners:[...game.winners],deferred:[...game.deferred],losers:[...game.losers],matches:[...(game.matches||[])]}
  if(choice===null)next.deferred.push(a,b)
  else {const w=choice===0?a:b,l=choice===0?b:a;next.winners.push(w);next.losers.push(l);next.done++;next.matches.push({round:game.round,placement:game.placementRank||null,left:a.movie_id,right:b.movie_id,winner:w.movie_id})}
  if(next.queue.length)return next
  if(next.deferred.length)return {...next,queue:shuffle(next.deferred),deferred:[]}
  if(game.round===6){
    // 8–10: three random pairs select three finalists, then two comparisons rank them.
    if(game.placementRank===8 && game.placementMode==='select'){
      const [a,b,c]=shuffle(next.winners);return {...next,queue:[a,b],winners:[],losers:[],placementMode:'rank-three',third:c}
    }
    if(game.placementRank===5 && game.placementMode==='select')throw new Error('Unexpected placement state')
    if(game.placementMode==='rank-three')return {...next,queue:[next.winners[0],game.third],winners:[],losers:[],placementMode:'rank-final',third:next.losers[0]}
    if(game.placementMode==='rank-final')return resumeMain(next,[next.winners[0],next.losers[0],game.third])
    return resumeMain(next,[next.winners[0],next.losers[0]])
  }
  next.eliminated={...next.eliminated,[game.round]:next.losers}
  if(game.round===5){const ranks=[...next.ranks];ranks[0]=next.winners[0];ranks[1]=next.losers[0];return {...next,ranks,champion:ranks[0]}}
  const resume={movies:next.winners,round:game.round+1}
  if(game.round===2)return placement(next,next.losers,8,10,resume)
  if(game.round===3){const g=placement(next,next.losers,5,7,resume);const [a,b,c]=g.queue;return {...g,queue:[a,b],third:c,placementMode:'rank-three'}}
  if(game.round===4)return placement(next,next.losers,3,4,resume)
  return newRound(next.winners,game.round+1,next)
}
