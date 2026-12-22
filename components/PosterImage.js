import { posterSrc, fallbackPoster } from '../library/posters'
export default function PosterImage({movie, size='w500', onError, ...props}) {
  return <img {...props} src={posterSrc(movie,size)} onError={e=>{
    if (fallbackPoster(e.currentTarget,movie,size)) return
    if (onError) onError(e)
    else if (!e.currentTarget.src.endsWith('/no_poster.webp')) e.currentTarget.src='/no_poster.webp'
  }}/>
}
