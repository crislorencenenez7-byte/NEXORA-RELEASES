import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { friendly, supabase, thumbnailUrl, type Game } from './supabase'

export default function GameDetails({ game, session, onSignIn, onPlay }: {
  game: Game; session: Session | null; onSignIn: () => void; onPlay: () => void
}) {
  const [liked, setLiked] = useState(false)
  const [count, setCount] = useState(game.like_count)
  const [version, setVersion] = useState<{ number: number; engine_version: string } | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const userId = session?.user.id

  useEffect(() => {
    if (userId) void supabase.from('likes').select('game_id').eq('game_id', game.id).maybeSingle()
      .then(({ data }) => setLiked(Boolean(data)))
    if (game.current_version_id) void supabase.from('game_versions').select('number,engine_version')
      .eq('id', game.current_version_id).maybeSingle().then(({ data }) => setVersion(data))
  }, [game.id, game.current_version_id, userId])

  const toggle = async () => {
    if (!userId) { onSignIn(); return }
    setBusy(true)
    setMessage('')
    const { error } = liked
      ? await supabase.from('likes').delete().eq('game_id', game.id).eq('user_id', userId)
      : await supabase.from('likes').insert({ game_id: game.id })
    if (error) setMessage(error.code === '23503' ? 'Finish your profile first.' : friendly(error))
    else setLiked(!liked)
    const fresh = await supabase.from('games').select('like_count').eq('id', game.id).maybeSingle()
    if (fresh.data) setCount(fresh.data.like_count)
    setBusy(false)
  }

  return (
    <article className="card">
      {game.thumbnail_path && <img className="hero" src={thumbnailUrl(game.thumbnail_path)} alt="" />}
      <h2>{game.title}</h2>
      <p className="muted">by {game.developer?.display_name ?? 'Unknown developer'}</p>
      <p className="description">{game.description || 'No description yet.'}</p>
      {window.NexoraAndroid?.play
        ? <button className="primary play" onClick={onPlay}>▶ Play</button>
        : <p className="muted">Playing needs the Android app.</p>}
      <button aria-pressed={liked} disabled={busy} onClick={toggle}>{liked ? '♥ Liked' : '♡ Like'} · {count}</button>
      {message && <p role="alert">{message}</p>}
      <p className="muted">{version ? `Version ${version.number} · engine ${version.engine_version} · Android` : ''}
        {' '}Updated {new Date(game.updated_at).toLocaleDateString()}</p>
      {userId && <button className="link" onClick={async () => {
        const { error } = await supabase.from('reports').insert({ game_id: game.id, reason: 'Reported from the app' })
        setMessage(!error || error.code === '23505' ? 'Thanks. This game was reported.' : friendly(error))
      }}>Report this game</button>}
    </article>
  )
}
